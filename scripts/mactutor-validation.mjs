export const base = 'https://mathshistory.st-andrews.ac.uk/Biographies/'

function year(value) {
  return value.endsWith(' BC') ? -Number.parseInt(value, 10) : Number(value)
}

export function validatePage(page, letter, knownDates, previousCount = 0) {
  if (page?.url !== base + 'letter-' + letter + '/' || typeof page.fetchedAt !== 'string' ||
      !Number.isFinite(Date.parse(page.fetchedAt)) || !Array.isArray(page.rows) || !page.rows.length) {
    throw new Error('Invalid MacTutor index for ' + letter)
  }
  if (page.rows.length < previousCount * 0.9) {
    throw new Error('Review index ' + letter + ' for a drop of more than 10% in rows')
  }
  const seen = new Set()
  for (const [index, row] of page.rows.entries()) {
    const location = letter + ' row ' + (index + 1)
    if (typeof row?.id !== 'string' || !/^[A-Za-z0-9_()-]+$/.test(row.id) ||
        typeof row.name !== 'string' || !row.name.trim() || /[<>\p{Cc}\uFFFD]/u.test(row.name) ||
        typeof row.dates !== 'string') throw new Error('Invalid fields at ' + location)
    const key = JSON.stringify([row.id, row.name])
    if (seen.has(key)) throw new Error('Duplicate index entry at ' + location)
    seen.add(key)
    if (!row.dates) continue
    const match = /^([1-9]\d{0,3}(?: BC)?) - ([1-9]\d{0,3}(?: BC)?)?$/.exec(row.dates)
    if (!match || (match[2] && year(match[1]) > year(match[2]))) {
      throw new Error('Invalid lifespan at ' + location)
    }
    if (knownDates.has(row.id) && knownDates.get(row.id) !== row.dates) {
      throw new Error('Conflicting dates for ' + row.id)
    }
    knownDates.set(row.id, row.dates)
  }
}
