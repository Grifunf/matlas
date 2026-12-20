import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { cp, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, '.artifacts')
const gitArgs = ['-c', `safe.directory=${root.replaceAll('\\', '/').replace(/\/$/, '')}`]
const npm = process.env.npm_execpath
const tar = process.platform === 'win32' ? 'tar.exe' : 'tar'
const [ref = 'HEAD', ...extra] = process.argv.slice(2)

assert.equal(extra.length, 0, 'Usage: npm run verify:release -- [revision]')
assert.equal(process.versions.node.split('.')[0], '22', 'Use Node 22 to verify a release.')
assert.ok(npm, 'Run this command through npm run verify:release.')

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', windowsHide: true })
  if (result.error) throw result.error
  assert.equal(result.status, 0, `${command} ${args.slice(0, 2).join(' ')} failed${result.signal ? ` (${result.signal})` : ''}.`)
}

async function sha256(path) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex')
}

async function inventory(directory) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true })
  const files = []
  for (const entry of entries) {
    if (entry.isDirectory()) continue
    assert.ok(entry.isFile(), `Unexpected archive entry: ${entry.name}`)
    const path = join(entry.parentPath, entry.name)
    const name = relative(directory, path).replaceAll('\\', '/')
    files.push([name, await sha256(path)])
  }
  return Object.fromEntries(files)
}

const revision = execFileSync('git', [...gitArgs, 'rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`], {
  cwd: root, encoding: 'utf8', windowsHide: true,
}).trim()
await mkdir(output, { recursive: true })
const evidence = await mkdtemp(join(output, 'matlas-release-'))
const scratch = await mkdtemp(join(output, 'matlas-release-work-'))
const checkout = join(scratch, 'source')
console.log(`Verifying ${revision} with Node ${process.version}. Run output: ${evidence}`)

try {
  await mkdir(checkout)
  const source = join(scratch, 'source.tar')
  run('git', [...gitArgs, 'archive', '--format=tar', `--output=${source}`, revision])
  run(tar, ['-xf', source, '-C', checkout])
  run(process.execPath, [npm, 'ci', '--include=dev', '--no-audit', '--no-fund'], checkout)
  run(process.execPath, [npm, 'test'], checkout)
  run(process.execPath, [join(root, 'scripts', 'check-release.mjs'), '--history', revision])

  const dist = join(checkout, 'dist')
  const name = 'matlas-static.tar.gz'
  const archive = join(scratch, name)
  const extracted = join(scratch, 'extracted')
  await mkdir(extracted)
  run(tar, ['-czf', archive, '-C', dist, '.'])
  run(tar, ['-xzf', archive, '-C', extracted])
  const builtFiles = await inventory(dist)
  assert.ok(builtFiles['index.html'], 'The static release needs index.html at its root.')
  assert.deepEqual(await inventory(extracted), builtFiles, 'The extracted artifact must match the tested build.')

  const artifact = { name, sha256: await sha256(archive), files: Object.keys(builtFiles).length }
  console.log(`Verified ${artifact.files} static files. SHA-256 ${artifact.sha256}`)
  run(process.execPath, [npm, 'audit', '--include=dev', '--audit-level=low'], checkout)
  await cp(archive, join(evidence, name))
  const report = {
    revision,
    node: process.version,
    npm: process.env.npm_config_user_agent?.split(' ')[0],
    platform: process.platform,
    architecture: process.arch,
    verifiedAt: new Date().toISOString(),
    checks: ['npm ci', 'npm test', 'check:history', 'archive round trip', 'npm audit'],
    artifact,
  }
  await writeFile(join(evidence, 'release.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(`Release evidence written to ${evidence}`)
} finally {
  try {
    await cp(join(checkout, '.artifacts'), join(evidence, 'verification'), { recursive: true })
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  } finally {
    await rm(scratch, { recursive: true, force: true, maxRetries: 3 })
  }
}
