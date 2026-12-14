// APIから独立した定期確認。失敗はLambda Errors経由でCloudWatchへ伝える。
export const probe = async () => {
  const token = process.env.SECURITY_MONITOR_TOKEN
  const expected = process.env.SECURITY_EXPECTED_MODE
  const url = new URL(process.env.SECURITY_HEALTH_URL ?? 'about:blank')
  if (!token || token.trim().length < 32 || !['audit', 'alerts'].includes(expected ?? '') ||
    url.protocol !== 'https:' || url.pathname !== '/api/security/health' ||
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

type Alarm = { alarmData: { alarmName: string, state: { value: string } } }

export const notify = async ({ alarmData }: Alarm) => {
  const token = process.env.LINE_HEALTH_CHECK_TOKEN
  const to = process.env.LINE_HEALTH_CHECK_USER_ID
  const state = alarmData.state.value
  if (!token || !to || !['ALARM', 'OK'].includes(state)) throw new Error('invalid notification configuration')
  const label = alarmData.alarmName.endsWith('-missing') ? '監視の定期実行' : '監査・通知の稼働確認'
  const text = 'とこりり ' + label + (state === 'OK' ? 'が正常になりました。' : 'に異常があります。監視状況を確認してください。')
  try {
    const response = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, messages: [{ type: 'text', text }] }),
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    if (response.ok) return
  } catch {
    // 例外本文は送信先の情報を含む可能性がある。
  }
  throw new Error('security notification failed')
}
