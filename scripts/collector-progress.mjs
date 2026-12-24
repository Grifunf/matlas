import { createServer } from 'vite'
import { previewRow } from './collection-preview.mjs'

export async function atlasClassifier() {
  const vite = await createServer({
    configFile: false, server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  try {
    const { reviewedEntities } = await vite.ssrLoadModule('/src/catalog.ts')
    const { sourcedPerson } = await vite.ssrLoadModule('/src/source-people.ts')
    const reviewed = new Set(reviewedEntities.filter(entry => entry.kind === 'person').map(entry => entry.wikidataId))
    return record => {
      const row = previewRow(record, record.id + '.json')
      if (reviewed.has(row.q)) return 'reviewed'
      return sourcedPerson(row) ? 'automatic' : 'review'
    }
  } finally {
    await vite.close()
  }
}

export function progress(verbose, output = process.stdout) {
  const interactive = verbose && output.isTTY && process.env.TERM !== 'dumb'
  const color = (text, code) => process.env.NO_COLOR === undefined ? '\x1b[' + code + 'm' + text + '\x1b[0m' : text
  let writing = false
  function finish() {
    if (writing) output.write('\n')
    writing = false
  }
  function person(record, status, ready, total) {
    if (!verbose) return
    const label = { automatic: 'READY', reviewed: 'MATCHED', review: 'REVIEW' }[status]
    const prefix = 'Atlas ' + ready + '/' + total + '  |  ' + label + '  ' + record.id
    const line = prefix + '  ' + record.names[0] + (record.photo ? '  + image' : '')
    if (!interactive) {
      output.write(line + '\n')
      return
    }
    const width = Math.max(1, (output.columns || 80) - 1)
    const text = line.length > width ? line.slice(0, width - 1) + '…' : line
    output.write('\r\x1b[2K' + color(text, status === 'review' ? 33 : 36))
    writing = true
  }
  function report(totals) {
    finish()
    if (!interactive) return console.log(JSON.stringify(totals))
    const { atlasReady, saved, automatic, reviewed, needsReview, pending, failures } = totals
    output.write(color('Atlas ready ' + atlasReady + '/' + saved, '1;32') + '  |  ' + automatic + ' automatic  ·  ' +
      reviewed + ' matched  ·  ' + needsReview + ' review  |  ' + pending + ' queued  ·  ' + failures + ' failed\n')
  }
  return { person, report, finish }
}
