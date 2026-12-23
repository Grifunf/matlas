import { createServer } from 'vite'

// Each open review records why a person is still in the editorial queue.
const reviews = new Map([
  ['germain', 'Confirm creator, provenance and publication date for the undated Commons portrait.'],
  ['ramanujan', 'Review the existing image for the public beta release territories (BETA-07).'],
])

const vite = await createServer({
  server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { entities } = await vite.ssrLoadModule('/src/catalog.ts')
  const { portraits } = await vite.ssrLoadModule('/src/portraits.ts')
  const counts = { bundled: 0, 'bundled-review-open': 0, 'candidate-review-open': 0, 'research-needed': 0 }
  const people = entities.filter(record => record.kind === 'person')
    .sort((a, b) => a.id.localeCompare(b.id, 'en'))
    .map(({ id, name }) => {
      const portrait = portraits[id]
      const note = reviews.get(id)
      const status = portrait ? (note ? 'bundled-review-open' : 'bundled')
        : (note ? 'candidate-review-open' : 'research-needed')
      counts[status]++
      return { id, name, status, ...(portrait && { asset: portrait.src }), ...(note && { note }) }
    })
  console.log(JSON.stringify({ total: people.length, counts, people }, null, 2))
} finally {
  await vite.close()
}
