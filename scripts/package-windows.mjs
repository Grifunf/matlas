import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFile, cp, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkContent, scanAssets } from './check-release.mjs'

assert.ok(process.platform === 'win32' && process.arch === 'x64', 'Use Windows x64 Node.js to build this package.')
const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, '.artifacts')
const archive = join(output, 'Matlas-windows-x64.zip')
const nodeDirectory = dirname(process.execPath)
const nodeLicense = join(nodeDirectory, 'LICENSE')
await stat(join(root, 'dist', 'index.html'))
await scanAssets('dist')
const releaseReadme = join(root, 'README.md')
assert.equal(checkContent('README.md', await readFile(releaseReadme, 'utf8')), undefined, 'Credential indicator in the package README.')
await stat(nodeLicense)
await mkdir(output, { recursive: true })
const staged = await mkdtemp(join(output, 'matlas-package-'))
try {
  const bundle = join(staged, 'Matlas')
  await mkdir(join(bundle, 'runtime'), { recursive: true })
  await mkdir(join(bundle, 'scripts'))
  await cp(join(root, 'dist'), join(bundle, 'dist'), { recursive: true })
  await copyFile(join(root, 'scripts', 'serve.mjs'), join(bundle, 'scripts', 'serve.mjs'))
  await copyFile(join(root, 'scripts', 'collection-preview.mjs'), join(bundle, 'scripts', 'collection-preview.mjs'))
  await copyFile(releaseReadme, join(bundle, 'README.md'))
  await copyFile(process.execPath, join(bundle, 'runtime', 'node.exe'))
  await copyFile(nodeLicense, join(bundle, 'runtime', 'Node-LICENSE.txt'))
  await writeFile(join(bundle, 'Start-Matlas.cmd'), [
    '@echo off', 'setlocal', 'set "ATLAS_HOST=127.0.0.1"', 'set "ATLAS_PORT=4173"',
    '"%~dp0runtime\\node.exe" "%~dp0scripts\\serve.mjs"', 'if errorlevel 1 pause', '',
  ].join('\r\n'))
  const result = spawnSync('tar.exe', ['-a', '-cf', archive, '-C', staged, 'Matlas'], { stdio: 'inherit', windowsHide: true })
  if (result.error) throw result.error
  assert.equal(result.status, 0, 'Windows tar.exe could not create the ZIP.')
  console.log(archive)
} finally {
  await rm(staged, { recursive: true, force: true })
}

