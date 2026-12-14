import assert from 'node:assert/strict'
import { test } from 'node:test'
import { probe, notify } from '../handlers/security-monitor/src/index.ts'

test('expected mode, disabled API, outage and recovery', async (t) => {
  process.env.SECURITY_MONITOR_TOKEN = 'x'.repeat(32)
  process.env.SECURITY_EXPECTED_MODE = 'audit'
  process.env.SECURITY_HEALTH_URL = 'https://example.invalid/api/security/health'
  let status = 200
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    assert.equal(options.redirect, 'error')
    return Response.json({ mode: 'audit' }, { status })
  })
  await probe()
  process.env.SECURITY_EXPECTED_MODE = 'alerts'
  await assert.rejects(probe)
  process.env.SECURITY_EXPECTED_MODE = 'audit'
  for (status of [404, 503]) await assert.rejects(probe)
  status = 200
  await probe()
})

test('LINE failure is visible independently of Slack', async (t) => {
  process.env.LINE_HEALTH_CHECK_TOKEN = 'mock'
  process.env.LINE_HEALTH_CHECK_USER_ID = 'mock'
  const messages = []
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    messages.push(JSON.parse(options.body).messages[0].text)
    return new Response('', { status: messages.length === 3 ? 500 : 200 })
  })
  const event = value => ({ alarmData: { alarmName: 'test-missing', state: { value } } })
  await notify(event('ALARM'))
  await notify(event('OK'))
  await assert.rejects(() => notify(event('ALARM')))
  assert.match(messages[0], /異常/)
  assert.match(messages[1], /正常/)
})
