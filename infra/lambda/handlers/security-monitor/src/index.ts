// APIから独立した定期確認。失敗はLambda Errors経由でCloudWatchへ伝える。
export const probe = async () => {
  const token = process.env.SECURITY_MONITOR_TOKEN
  const expected = process.env.SECURITY_EXPECTED_MODE
  const url = URL.parse(process.env.SECURITY_HEALTH_URL ?? '')
  if (!token || token.trim().length < 32 || !['audit', 'alerts'].includes(expected ?? '') ||
    !url || url.protocol !== 'https:' || url.pathname !== '/api/security/health' ||
    url.username || url.password || url.search || url.hash) {
    throw new Error('invalid monitor configuration')
  }
  try {
    const response = await fetch(url, {
      headers: { Authorization: 'Bearer ' + token },
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    if (response.ok && ((await response.json()) as { mode?: string }).mode === expected) return
  } catch {
    // URL や応答内容をログに残さない。
  }
  throw new Error('security monitor unavailable')
}
