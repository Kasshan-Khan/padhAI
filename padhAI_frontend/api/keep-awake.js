// Vercel runs this once a day (see "crons" in vercel.json). It asks the backend to read from
// the database, because MongoDB Atlas pauses a free cluster that nobody uses for a while.
const answer = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET() {
  const backend = (process.env.VITE_API_URL || '').replace(/\/$/, '');
  if (!backend) return answer(500, { ok: false, error: 'VITE_API_URL is not set in Vercel' });
  try {
    // A sleeping Render server needs up to a minute to wake
    const { ok, status } = await fetch(`${backend}/api/health/db`, { signal: AbortSignal.timeout(55_000) });
    return answer(ok ? 200 : 502, { ok, backend: status });
  } catch {
    return answer(504, { ok: false, error: 'The backend did not answer in time' });
  }
}
