import { readdir, readFile } from 'node:fs/promises'

export async function readCollection(directory) {
  const files = await readdir(directory).catch(error => {
    if (error.code !== 'ENOENT') throw error
    return []
  })
  const rows = []
  for (const file of files.filter(file => /^Q[1-9]\d*\.json$/.test(file)).sort()) {
    const { id, names, fetchedAt, biography, article, lifespan } =
      JSON.parse(await readFile(directory + '/' + file, 'utf8'))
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
      row.excerpt = text.length <= 640 ? text : text.slice(0, 640).replace(/\s+\S*$/u, '') + '\u2026'
      row.articleRevision = match[1]
      if (lifespan && Number.isInteger(lifespan.start) && Number.isInteger(lifespan.end) &&
          lifespan.start !== 0 && lifespan.end !== 0 && lifespan.start >= -3200 &&
          lifespan.end <= 2025 && lifespan.start <= lifespan.end &&
          Number.isSafeInteger(lifespan.revision) && lifespan.revision > 0) {
        row.lifespan = { start: lifespan.start, end: lifespan.end, revision: lifespan.revision }
      }
    }
    rows.push(row)
  }
  return rows
}
