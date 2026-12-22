import type { Coordinate } from './schema'

/** Split a short longitude span at the antimeridian for GeoJSON rendering. */
export function connectionSegments(from: Coordinate, to: Coordinate): [Coordinate, Coordinate][] {
  const [longitude, latitude] = from
  const [destination, destinationLatitude] = to
  const span = destination - longitude
  if (Math.abs(span) <= 180) return [[from, to]]
  if (Math.abs(span) === 360) return [[from, [longitude, destinationLatitude]]]

  const seam = span > 0 ? -180 : 180
  const unwrapped = destination + 2 * seam
  const fraction = (seam - longitude) / (unwrapped - longitude)
  const seamLatitude = latitude + fraction * (destinationLatitude - latitude)
  const departure: Coordinate = [seam, seamLatitude]
  const arrival: Coordinate = [-seam, seamLatitude]

  if (fraction === 0) return [[arrival, to]]
  if (fraction === 1) return [[from, departure]]
  return [[from, departure], [arrival, to]]
}
