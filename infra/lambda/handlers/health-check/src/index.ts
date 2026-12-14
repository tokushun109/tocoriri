export const handler = async () => {
  const url = URL.parse(process.env.API_HEALTH_URL ?? '')
  if (!url || url.protocol !== 'https:' || url.pathname !== '/api/health_check' ||
    url.username || url.password || url.search || url.hash) {
    throw new Error('invalid health check configuration')
  }
  try {
    const response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    if (response.ok && (await response.json() as { success?: unknown }).success === true) {
      return { statusCode: 200, body: { message: 'api取得OK', result: { success: true } } }
    }
  } catch {
    // URL、応答本文、通信例外をログに含めない。
  }
  // 非同期呼び出しの失敗を Lambda Errors に記録する。
  throw new Error('API health check failed')
}
