import { collect } from './collect.mjs'

const [job, ...args] = process.argv.slice(2)
if (!job || job === 'atlas') {
  await collect(args, true)
} else {
  if (job === '--help') console.log('npm run download -- atlas [--limit N] [--verbose]')
  await import('./bulk-mathematicians.mjs')
}
