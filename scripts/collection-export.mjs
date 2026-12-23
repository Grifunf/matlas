import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { optional, save } from './world-index.mjs'

export async function exportCollection(directory, output) {
  const files = (await readdir(directory)).filter(file => /^Q[1-9]\d*\.json$/.test(file)).sort()
  if (!files.length) throw new Error('No collected people. Run the collector first.')
  const rows = []
  for (const file of files) {
    const { id, names, fetchedAt, biography, article } = JSON.parse(await readFile(directory + '/' + file, 'utf8'))
    if (file !== id + '.json' || !Array.isArray(names) || !names.length ||
        names.some(name => typeof name !== 'string' || !name.trim() || name.length > 500 || /[<>\p{Cc}\uFFFD]/u.test(name)) ||
        typeof fetchedAt !== 'string' || !Number.isFinite(Date.parse(fetchedAt))) {
      throw new Error('Invalid collection record ' + file)
    }
    const row = { q: id, names, fetchedAt }
    if (biography !== undefined || article !== undefined) {
      const match = typeof article === 'string' && /^https:\/\/en\.wikipedia\.org\/wiki\/Special:PermanentLink\/([1-9]\d*)$/.exec(article)
      if (!match || typeof biography !== 'string' || !biography.trim() || /[\u0000\uFFFD]/u.test(biography)) {
        throw new Error('Invalid collected biography ' + file)
      }
      const text = biography.trim().split(/\n(?:\n|\s*={2,})/u)[0].trim()
      row.excerpt = text.length <= 640 ? text : text.slice(0, 640).replace(/\s+\S*$/u, '') + '…'
      row.articleRevision = match[1]
    }
    rows.push(row)
  }
  const previous = await optional(output, [])
  const ids = new Set(rows.map(row => row.q))
  if (previous.some(row => !ids.has(row.q))) {
    throw new Error('Collection cache is missing previously bundled people. Restore the cache before exporting.')
  }
  await save(output, rows)
  return { people: rows.length, excerpts: rows.filter(row => row.excerpt).length }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await exportCollection('.artifacts/collection/people', 'src/collection-index.json')))
}
