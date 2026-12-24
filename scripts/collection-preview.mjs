import { readdir, readFile } from 'node:fs/promises'

function imageFile(record) {
  const { file, photo } = record
  if (typeof file !== 'string' || !/^https:\/\/commons\.wikimedia\.org\/wiki\/File:(?:[\w.!~*'()-]|%[\da-fA-F]{2})+$/.test(file) ||
      typeof photo?.base64 !== 'string' || !['image/jpeg', 'image/png'].includes(photo.mime)) return
  return file
}

export async function readCollectionImage(directory, id, revision) {
  if (!/^Q[1-9]\d*$/.test(id) || !/^[1-9]\d*$/.test(revision)) return
  const record = JSON.parse(await readFile(directory + '/' + id + '.json', 'utf8'))
  if (record.id !== id || !record.biography?.trim() || record.article !==
      'https://en.wikipedia.org/wiki/Special:PermanentLink/' + revision || !imageFile(record)) return
  const { base64, mime } = record.photo
  if (base64.length > 6666668) return
  const bytes = Buffer.from(base64, 'base64')
  if (bytes.length > 5000000 || bytes.toString('base64') !== base64) return
  const valid = mime === 'image/jpeg'
    ? bytes.subarray(0, 3).toString('hex') === 'ffd8ff' && bytes.subarray(-2).toString('hex') === 'ffd9'
    : bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && bytes.subarray(-12).toString('hex') === '0000000049454e44ae426082'
  if (valid) return { bytes, mime }
}

export async function readCollection(directory, { localImages = false } = {}) {
  const files = await readdir(directory).catch(error => {
    if (error.code !== 'ENOENT') throw error
    return []
  })
  const rows = []
  for (const file of files.filter(file => /^Q[1-9]\d*\.json$/.test(file)).sort()) {
    const record = JSON.parse(await readFile(directory + '/' + file, 'utf8'))
    rows.push(previewRow(record, file, localImages))
  }
  return rows
}

export function previewRow(record, file, localImages = false) {
  const { id, names, fetchedAt, biography, article, lifespan } = record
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
    if (localImages) row.imageFile = imageFile(record)
    if (lifespan && Number.isInteger(lifespan.start) && Number.isInteger(lifespan.end) &&
        lifespan.start !== 0 && lifespan.end !== 0 && lifespan.start >= -3200 &&
        lifespan.end <= 2025 && lifespan.start <= lifespan.end &&
        Number.isSafeInteger(lifespan.revision) && lifespan.revision > 0) {
      row.lifespan = { start: lifespan.start, end: lifespan.end, revision: lifespan.revision }
    }
  }
  return row
}
