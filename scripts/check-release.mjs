import { spawnSync } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { basename, extname, join, relative, resolve } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const assetTypes = new Set(['.css', '.geojson', '.html', '.ico', '.jpg', '.js', '.json', '.png', '.svg', '.ttf', '.txt', '.webp', '.woff', '.woff2'])
const sensitivePath = /(?:^|\/)(?:\.env(?:$|\.)|\.npmrc$|\.netrc$|_netrc$|credentials?(?:\.|$)|secrets?(?:\.|$)|id_(?:rsa|dsa|ecdsa|ed25519)(?:\.|$))|\.(?:key|pem|pfx|p12|jks|keystore)$/i
const signatures = [
  ['Private key', /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/],
  ['AWS access key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
  ['Service token', /\b(?:sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}|sk_live_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{15,}|AIza[A-Za-z0-9_-]{35})\b/],
  ['Credential assignment', /(?:^|[\s;"'])["']?(?:[A-Z0-9_]*_(?:KEY|TOKEN|PASSWORD|SECRET)|password|client_secret|api_key)["']?\s*(?:=|:)\s*["'][^"'\r\n]{12,}["']/m],
  ['Credential in service URL', /\b(?:https?|postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s:/@]+:[^\s/@]+@[^\s/]+/i],
]

export function checkContent(path, content) {
  const name = path.replaceAll('\\', '/')
  if (sensitivePath.test(name)) return 'Sensitive filename'
  return signatures.find(([, pattern]) => pattern.test(content))?.[0]
}

export async function scanAssets(directory, publicAssets = false) {
  const absolute = join(root, directory)
  for (const entry of await readdir(absolute, { recursive: true, withFileTypes: true })) {
    const path = join(entry.parentPath, entry.name)
    const name = relative(absolute, path).replaceAll('\\', '/')
    if (name.split('/').some(part => part.startsWith('.')) || entry.isSymbolicLink()) {
      throw new Error(`Hidden file or link blocked in ${directory}/${name}`)
    }
    if (entry.isDirectory()) continue
    const type = extname(entry.name)
    if (!entry.isFile() || !assetTypes.has(type) ||
      (publicAssets && ['.html', '.js', '.css', '.json'].includes(type)) ||
      (type === '.txt' && publicAssets && !basename(name).endsWith('-OFL.txt'))) {
      throw new Error(`Unexpected asset type in ${directory}/${name}`)
    }
    const match = checkContent(relative(root, path), await readFile(path, 'latin1'))
    if (match) throw new Error(`${match} blocked in ${directory}/${name}`)
  }
}

function git(args) {
  const command = spawnSync('git', ['-c', `safe.directory=${resolve(root).replaceAll('\\', '/')}`, ...args], {
    cwd: root, encoding: 'latin1', maxBuffer: 32 * 1024 * 1024, windowsHide: true,
  })
  if (command.status !== 0) throw new Error('Unable to read the local Git history.')
  return command.stdout
}

function scanHistory(revision) {
  const revisions = revision ? ['--end-of-options', revision] : []
  const messages = git(['log', '--all', '-z', '--format=%H%x00%B', ...revisions]).split('\0')
  let commits = 0
  for (let index = 0; index + 1 < messages.length; index += 2) {
    const id = messages[index]
    const message = messages[index + 1]
    const match = checkContent('', message)
    if (match) throw new Error(`${match} flagged in Git commit message at ${id}`)
    commits++
  }

  let blobs = 0
  for (const record of git(['rev-list', '--all', '--objects', ...revisions]).trim().split('\n')) {
    const split = record.indexOf(' ')
    if (split === -1) continue
    const id = record.slice(0, split)
    const path = record.slice(split + 1).replace(/\r$/, '')
    if (git(['cat-file', '-t', id]).trim() !== 'blob') continue
    const match = checkContent(path, git(['cat-file', 'blob', id]))
    if (match) throw new Error(`${match} flagged in Git history at ${path}`)
    blobs++
  }
  return { commits, blobs }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    if (process.argv.includes('--history')) {
      const revision = process.argv[process.argv.indexOf('--history') + 1]
      if (revision && !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(revision)) throw new Error('Expected a full Git commit ID.')
      const { commits, blobs } = scanHistory(revision)
      console.log(`Scanned local Git history (${blobs} blobs, ${commits} commit messages). No credential indicators found.`)
    } else {
      const directory = process.argv.includes('--public') ? 'public' : 'dist'
      await scanAssets(directory, directory === 'public')
      console.log(`Release asset check passed for ${directory}.`)
    }
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
