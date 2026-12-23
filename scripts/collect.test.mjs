import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { collectPerson, run } from './collect.mjs'
import { optional } from './world-index.mjs'
import { exportCollection } from './collection-export.mjs'

test('clean, checkpoint, reject interrupted refresh and resume from committed files', async t => {
  const root = await mkdtemp(join(tmpdir(), 'matlas-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const people = root + '/people'
  await mkdir(people)
  const item = { id: 'Q42', title: ' Ada ', aliases: ['Ada'], provenance: { revision: 1, wikipediaTitle: 'Ada' },
    statements: { instanceOf: [{ type: 'value', value: { id: 'Q5' } }], macTutor: [{ type: 'value', value: 'Ada' }] } }
  await writeFile(root + '/archive-0.json', JSON.stringify({ candidates: [item] }))
  const page = { ns: 0, pageprops: { wikibase_item: 'Q42' }, extract: ' A  B\n\nC ', lastrevid: 2,
    pageimage: 'Ada.jpg', thumbnail: { source: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a.jpg' } }
  let image = 'ffd8ff00ffd9'
  const fetcher = async url => typeof url === 'string' ? Response.json({ query: { pages: [page] } }) :
    new Response(Buffer.from(image, 'hex'), { headers: { 'content-type': 'image/jpeg' } })
  const record = await collectPerson(item, people, fetcher)
  assert.deepEqual(record.names, ['Ada'])
  assert.equal(record.biography, 'A B\nC')
  assert.ok(record.photo)
  image = 'ffd8ff'
  await assert.rejects(collectPerson(item, people, fetcher), /incomplete/)
  page.thumbnail.source = 'https://example.org/bad'
  await assert.rejects(collectPerson(item, people, fetcher), /host/)
  assert.deepEqual(await optional(people + '/Q42.json'), record)
  await writeFile(people + '/Q42.json.partial', '{')
  const logs = []
  t.mock.method(console, 'log', line => logs.push(JSON.parse(line)))
  await run(root, { status: true, seed: root })
  assert.equal(logs[0].pending, 0)
  assert.equal(logs[0].photos, 1)
  const output = root + '/collection-index.json'
  assert.deepEqual(await exportCollection(people, output), { people: 1, excerpts: 1 })
  const rows = await optional(output)
  assert.deepEqual(rows[0], { q: 'Q42', names: ['Ada'], fetchedAt: record.fetchedAt,
    excerpt: 'A B\nC', articleRevision: '2' })
  await writeFile(people + '/Q43.json', '{')
  await assert.rejects(exportCollection(people, output), SyntaxError)
  assert.deepEqual(await optional(output), rows)
  await rm(people + '/Q43.json')
  await writeFile(people + '/Q44.json', JSON.stringify({
    id: 'Q44', names: ['Another mathematician'], fetchedAt: record.fetchedAt,
  }))
  await rm(people + '/Q42.json')
  await assert.rejects(exportCollection(people, output), /missing previously bundled people/)
  assert.deepEqual(await optional(output), rows)
})
