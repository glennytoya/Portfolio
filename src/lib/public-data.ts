/**
 * Fallback for public page queries.
 * During `next build` an unreachable database renders an empty page so the deploy still succeeds.
 * At runtime it rethrows, so Next.js keeps serving the last good page instead of caching an empty one.
 */
export function onPublicQueryError(err: unknown): never[] {
  console.error('Public data query failed:', err)
  if (process.env.NEXT_PHASE === 'phase-production-build') return []
  throw err
}
