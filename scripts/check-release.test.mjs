import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'

test('history scan reports a credential in a past commit message with its value redacted', async t => {
  const parent = await realpath(tmpdir())
  const fixture = await mkdtemp(join(parent, 'matlas-history-'))
  assert.equal(dirname(fixture), parent)
  t.after(() => rm(fixture, { recursive: true, force: true, maxRetries: 3 }))

  const scripts = join(fixture, 'scripts')
  await mkdir(scripts)
  const scanner = join(scripts, 'check-release.mjs')
  await copyFile(new URL('check-release.mjs', import.meta.url), scanner)

  const git = (...args) => execFileSync('git', ['-C', fixture, '-c', 'core.fsmonitor=false', ...args], {
    windowsHide: true, encoding: 'utf8',
  }).trim()
  git('init', '--quiet', '--template=')
  const commit = message => git('-c', 'user.name=Matlas fixture', '-c', 'user.email=fixture@example.invalid',
    '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=scripts', 'commit', '--allow-empty', '--quiet', '-m', message)
  const scan = () => spawnSync(process.execPath, [scanner, '--history'], { encoding: 'utf8', windowsHide: true })

  commit('Initial fixture')
  const clean = scan()
  assert.equal(clean.status, 0, clean.stderr)
  assert.match(clean.stdout, /0 blobs, 1 commit messages/)

  const token = 'ghp_' + 'X'.repeat(36)
  commit(`Synthetic test credential: ${token}`)
  const affected = git('rev-parse', 'HEAD')
  commit('Later commit with a clean message')
  const flagged = scan()
  assert.equal(flagged.status, 1)
  assert.equal(flagged.stderr.trim(), `GitHub token flagged in Git commit message at ${affected}`)
})
