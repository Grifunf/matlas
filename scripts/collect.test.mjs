import assert from 'node:assert/strict'
import { test } from 'node:test'
import { copyFile, mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { get } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { collectPerson, referencedLifespan, run } from './collect.mjs'
import { optional, save } from './world-index.mjs'
import { exportCollection } from './collection-export.mjs'
import { readCollection } from './collection-preview.mjs'
import { progress } from './collector-progress.mjs'

test('Atlas readiness counts reviewed matches, eligible profiles and incomplete records once', async t => {
  const root = await mkdtemp(join(tmpdir(), 'matlas-progress-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const people = join(root, 'people')
  await mkdir(people)
  const base = { names: ['Test person'], fetchedAt: '2026-01-01T12:00:00Z' }
  const eligible = { ...base, id: 'Q999999999', biography: 'A biography.',
    article: 'https://en.wikipedia.org/wiki/Special:PermanentLink/123',
    lifespan: { start: 1900, end: 1970, revision: 321 } }
  await save(join(people, 'Q859.json'), { ...base, id: 'Q859' })
  await save(join(people, 'Q999999999.json'), eligible)
  await save(join(people, 'Q999999998.json'), { ...eligible, id: 'Q999999998', lifespan: undefined })
  const log = t.mock.method(console, 'log', () => {})
  await run(root, { status: true, seed: root }, () => assert.fail('Unexpected network request'))
  const totals = JSON.parse(log.mock.calls[0].arguments[0])
  assert.equal(totals.atlasReady, 2)
  assert.equal(totals.automatic, 1)
  assert.equal(totals.reviewed, 1)
  assert.equal(totals.needsReview, 1)
})

test('verbose terminal refreshes in place and redirected lines stay plain', () => {
  for (const isTTY of [true, false]) {
    let text = ''
    const display = progress(true, { isTTY, columns: 60, write: chunk => { text += chunk } })
    display.person({ id: 'Q42', names: ['Ada'] }, 'automatic', 1, 2)
    display.person({ id: 'Q43', names: ['Grace'] }, 'review', 1, 3)
    display.finish()
    assert.match(text, /Atlas 1\/2  \|  READY/)
    assert.match(text, /Atlas 1\/3  \|  REVIEW/)
    if (isTTY && process.env.TERM !== 'dumb') {
      assert.equal(text.split('\x1b[2K').length, 3)
      assert.equal(text.split('\n').length, 2)
    } else {
      assert.doesNotMatch(text, /[\r\x1b]/)
      assert.equal(text.split('\n').length, 3)
    }
  }
})

test('publication lifespan requires referenced, compatible year claims', () => {
  const claim = time => ({ type: 'value', rank: 'normal', value: {
    time, precision: 9, before: 0, after: 0,
    calendarmodel: 'http://www.wikidata.org/entity/Q1985786',
  }, references: [{ snaks: { P248: [{}] } }] })
  const birth = claim('-0002-00-00T00:00:00Z')
  const death = claim('+0030-00-00T00:00:00Z')
  const item = { provenance: { revision: 1 }, statements: { birthDate: [birth], deathDate: [death] } }
  assert.deepEqual(referencedLifespan(item), { start: -2, end: 30, revision: 1 })
  item.statements.birthDate.push(claim('-0003-00-00T00:00:00Z'))
  assert.equal(referencedLifespan(item), undefined)
  item.statements.birthDate.pop()
  death.references = []
  assert.equal(referencedLifespan(item), undefined)
})

test('bounded collection stops after the requested attempt without discovery', async t => {
  const root = await mkdtemp(join(tmpdir(), 'matlas-bounded-'))
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 3 }))
  const candidates = ['Q123', 'Q456'].map(id => ({
    id, title: id, aliases: [], provenance: { revision: 1 },
    statements: {
      instanceOf: [{ type: 'value', value: { id: 'Q5' } }],
      occupation: [{ type: 'value', value: { id: 'Q170790' } }],
    },
  }))
  await save(join(root, 'occupation-0.json'), { candidates })
  const log = t.mock.method(console, 'log', () => {})
  await run(root, { seed: root, limit: 1 }, () => assert.fail('Unexpected discovery request'))
  assert.ok(await optional(join(root, 'people', 'Q123.json')))
  assert.equal(await optional(join(root, 'people', 'Q456.json')), undefined)
  assert.equal(JSON.parse(log.mock.calls.at(-1).arguments[0]).attempted, 1)
})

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

test('local app serves new committed previews without exposing the raw cache', async t => {
  const root = await mkdtemp(join(tmpdir(), 'matlas-live-'))
  const people = join(root, '.artifacts', 'collection', 'people')
  await mkdir(people, { recursive: true })
  await mkdir(join(root, 'scripts'))
  await mkdir(join(root, 'dist'))
  for (const script of ['serve.mjs', 'collection-preview.mjs']) {
    await copyFile(new URL(script, import.meta.url), join(root, 'scripts', script))
  }
  await writeFile(join(root, 'dist', 'index.html'), 'test')
  await writeFile(join(root, 'dist', 'collection-preview.json'), '[]')
  const child = spawn(process.execPath, [join(root, 'scripts', 'serve.mjs')], {
    env: { ...process.env, ATLAS_PORT: '0', ATLAS_HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const exited = once(child, 'exit')
  t.after(async () => {
    child.kill()
    await exited
    await rm(root, { recursive: true, force: true, maxRetries: 3 })
  })
  const [message] = await Promise.race([
    once(child.stdout, 'data'),
    exited.then(() => { throw new Error('Test server exited during startup') }),
  ])
  const url = message.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]
  const record = {
    id: 'Q42', names: ['Ada'], fetchedAt: '2026-01-01T12:00:00Z',
    article: 'https://en.wikipedia.org/wiki/Special:PermanentLink/123',
    biography: 'A new biography.', photo: { base64: 'RAW-IMAGE' },
  }
  await writeFile(join(people, 'Q42.json.partial'), '{')
  await save(join(people, 'Q42.json'), record)
  const response = await fetch(url + '/collection-preview.json')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), [{
    q: 'Q42', names: ['Ada'], fetchedAt: record.fetchedAt,
    excerpt: 'A new biography.', articleRevision: '123',
  }])
  assert.equal((await fetch(url + '/.artifacts/collection/people/Q42.json')).status, 404)
  const imagePath = '/collection-images/Q42/123'
  assert.equal((await fetch(url + imagePath)).status, 404)
  const bytes = Buffer.from('ffd8ff00ffd9', 'hex')
  const file = 'https://commons.wikimedia.org/wiki/File:Ada.jpg'
  const pictured = { ...record, file, photo: { mime: 'image/jpeg', base64: bytes.toString('base64') } }
  await save(join(people, 'Q42.json'), pictured)
  assert.equal((await readCollection(people))[0].imageFile, undefined)
  const [local] = await readCollection(people, { localImages: true })
  assert.equal(local.imageFile, file)
  assert.equal(local.photo, undefined)
  const picture = await fetch(url + imagePath)
  assert.equal(picture.headers.get('content-type'), 'image/jpeg')
  assert.equal(picture.headers.get('cache-control'), 'no-store')
  assert.deepEqual(Buffer.from(await picture.arrayBuffer()), bytes)
  assert.equal((await fetch(url + '/collection-images/Q42/122')).status, 404)
  const remotePicture = await new Promise((resolve, reject) => {
    get(url + imagePath, { headers: { Host: 'atlas.test' } }, resolve).on('error', reject)
  })
  assert.equal(remotePicture.statusCode, 404)
  remotePicture.resume()
  await save(join(people, 'Q42.json'), { ...pictured, photo: { ...pictured.photo, base64: 'bad' } })
  assert.equal((await fetch(url + imagePath)).status, 404)
  await save(join(people, 'Q42.json'), { ...pictured, file: 'https://example.org/File:Ada.jpg' })
  assert.equal((await fetch(url + imagePath)).status, 404)
  const nonLocalHost = await new Promise((resolve, reject) => {
    get(url + '/collection-preview.json', { headers: { Host: 'atlas.test' } }, resolve).on('error', reject)
  })
  const chunks = []
  for await (const chunk of nonLocalHost) chunks.push(chunk)
  assert.deepEqual(JSON.parse(Buffer.concat(chunks).toString('utf8')), [])
})
