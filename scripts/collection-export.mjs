import { readCollection } from './collection-preview.mjs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { optional, save } from './world-index.mjs'

export async function exportCollection(directory, output) {
  const rows = await readCollection(directory)
  if (!rows.length) throw new Error('No collected people. Run the collector first.')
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
