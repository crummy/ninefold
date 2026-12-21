// Cloudflare counts invocations in Pages Metrics. No per-player storage or logging.
export function onRequestPost() {
  return new Response(null, {status: 204, headers: {'Cache-Control': 'no-store'}})
}
