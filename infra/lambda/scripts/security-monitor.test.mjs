import assert from 'node:assert/strict'
import { test } from 'node:test'
import { probe } from '../handlers/security-monitor/src/index.ts'

import { handler } from '../handlers/health-check/src/index.ts'

test('expected mode, disabled API, outage and recovery', async (t) => {
  process.env.SECURITY_MONITOR_TOKEN = 'x'.repeat(32)
  process.env.SECURITY_EXPECTED_MODE = 'audit'
  process.env.SECURITY_HEALTH_URL = 'https://example.invalid/api/security/health'
  let status = 200
  const calls = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(String(url), process.env.SECURITY_HEALTH_URL)
    assert.equal(options.headers.Authorization, 'Bearer ' + process.env.SECURITY_MONITOR_TOKEN)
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
  assert.equal(calls.mock.callCount(), 5)
})

for (const environment of ['development', 'production']) {
  test(environment + ' API health reports failures without sending notifications', async t => {
    const endpoint = 'https://' + environment + '.invalid/api/health_check'
    process.env.API_HEALTH_URL = endpoint
    let result = () => Response.json({ success: true, extra: 'private' })
    const calls = t.mock.method(globalThis, 'fetch', async () => result())
    const healthy = async () => assert.deepEqual((await handler()).body.result, { success: true })
    await healthy()
    const failures = [
      () => Response.json({ success: true }, { status: 503 }),
      () => Response.json({ success: false }),
      () => Response.json({ success: 'true' }),
      () => Response.json({}),
      () => new Response('private'),
      () => { throw new DOMException('private', 'TimeoutError') },
    ]
    for (result of failures) await assert.rejects(handler, { message: 'API health check failed' })
    result = () => Response.json({ success: true })
    await healthy()
    assert.equal(calls.mock.callCount(), failures.length + 2)
    for (const { arguments: [url, options] } of calls.mock.calls) {
      assert.equal(String(url), endpoint)
      assert.equal(options.redirect, 'error')
      assert.ok(options.signal instanceof AbortSignal)
    }
  })
}

test('invalid configuration never makes a request or leaks the URL', async t => {
  const calls = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  process.env.SECURITY_MONITOR_TOKEN = 'x'.repeat(32)
  process.env.SECURITY_EXPECTED_MODE = 'alerts'
  for (const value of ['', 'private', 'https://private@example.invalid', 'http://example.invalid']) {
    process.env.API_HEALTH_URL = value + '/api/health_check'
    process.env.SECURITY_HEALTH_URL = value + '/api/security/health'
    await assert.rejects(handler, { message: 'invalid health check configuration' })
    await assert.rejects(probe, { message: 'invalid monitor configuration' })
  }
  assert.equal(calls.mock.callCount(), 0)
})
