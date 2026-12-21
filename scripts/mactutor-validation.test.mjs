import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { base, validatePage } from './mactutor-validation.mjs'

function page(dates) {
  return {
    url: base + 'letter-a/', fetchedAt: new Date().toISOString(),
    rows: [{ id: 'Example', name: 'Example', dates }],
  }
}

test('preserves partial lifespans and checks historical order and aliases', () => {
  for (const dates of ['', '1942 - ', '300 BC - 250 BC', '1 BC - 30']) {
    validatePage(page(dates), 'a', new Map())
  }
  for (const dates of ['2000 - 1900', '20 BC - 100 BC', 'unknown', '0 - 50']) {
    assert.throws(() => validatePage(page(dates), 'a', new Map()), /lifespan/)
  }
  const known = new Map()
  validatePage(page('1800 - 1850'), 'a', known)
  assert.throws(() => validatePage(page('1800 - 1851'), 'a', known), /Conflicting/)
})

test('rejects missing, misplaced, duplicate and truncated records', () => {
  const index = page('')
  assert.throws(() => validatePage(index, 'b', new Map()), /Invalid/)
  assert.throws(() => validatePage(index, 'a', new Map(), 20), /drop/)
  index.rows.push(index.rows[0])
  assert.throws(() => validatePage(index, 'a', new Map()), /Duplicate/)
  index.rows[0].id = '../bad'
  assert.throws(() => validatePage(index, 'a', new Map()), /fields/)
  index.rows = []
  assert.throws(() => validatePage(index, 'a', new Map()), /Invalid/)
})

test('failed offline job preserves the previous combined file', async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'matlas-index-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  const directory = join(cwd, '.artifacts', 'mactutor')
  await mkdir(directory, { recursive: true })
  const output = join(directory, 'biographies.json')
  const previous = JSON.stringify({ sources: [], biographies: [] })
  await writeFile(output, previous)
  await writeFile(join(directory, 'a.json'), JSON.stringify(page('bad')))
  const result = spawnSync(process.execPath, [resolve('scripts/bulk-mathematicians.mjs'), 'mathematicians', '--offline'], { cwd })
  assert.equal(result.status, 1)
  assert.match(result.stderr.toString(), /Invalid lifespan/)
  assert.equal(await readFile(output, 'utf8'), previous)
})

test('world discovery refuses a stalled cursor before checkpointing', async () => {
  const { advance } = await import('./world-index.mjs')
  const root = await mkdtemp(join(tmpdir(), 'matlas-world-'))
  try {
    await assert.rejects(advance(1, async () => Response.json({
      query: { search: [{ title: 'Q42' }] }, continue: { sroffset: 0 },
    }), root), /Bad continuation/)
    await assert.rejects(readFile(join(root, 'archive.json')), { code: 'ENOENT' })
  } finally { await rm(root, { recursive: true, force: true }) }
})
