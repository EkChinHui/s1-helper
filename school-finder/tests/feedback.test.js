import test from 'node:test'
import assert from 'node:assert/strict'
import { submitFeedback } from '../lib/feedback.js'
import { notifyFeedback } from '../lib/notify.js'
import handler from '../api/feedback.js'

const body = { category: 'bug', message: '  A test message  ' }
const ip = '192.0.2.12'
const submit = (data, put, date) => submitFeedback(data, ip, 'test', put, date)

test('only private submissions, no extra fields or raw IP', async () => {
  for (const category of ['data', 'bug', 'idea']) {
    let saved
    const status = await submit({ ...body, category, extra: 'ignore' }, (...args) => { saved = args })
    assert.equal(status, 201)
    const [path, json, options] = saved
    assert.equal(options.access, 'private')
    assert.equal(options.allowOverwrite, false)
    assert.equal((path + json).includes(ip), false)
    const record = JSON.parse(json)
    assert.equal(record.message, 'A test message')
    assert.equal(record.email, null)
    assert.equal(record.extra, undefined)
  }
})

test('invalid submissions never reach storage', async () => {
  for (const patch of [{ message: ' ' }, { message: 'a'.repeat(2001) }, { category: 'misc' },
    { message: 42 }, { email: 'invalid' }, { website: 'spam' }]) {
    assert.equal(await submit({ ...body, ...patch }, assert.fail), 400)
  }
})

test('rate limit and storage outage do not report success', async () => {
  const paths = new Set()
  const save = (path) => {
    if (paths.has(path)) throw Error('Blob already exists')
    paths.add(path)
  }
  assert.equal(await submit(body, save, new Date(0)), 201)
  assert.equal(await submit(body, save, new Date(500)), 429)
  assert.equal(await submit(body, save, new Date(60000)), 201)
  assert.equal(await submit(body, () => { throw Error('offline') }), 503)
  assert.equal(await submitFeedback(body, ip, undefined, assert.fail), 503)
})

test('reject reads, cross-origin and non-JSON writes', async () => {
  const res = { setHeader() {}, status(code) { return { end: () => code } } }
  const req = { method: 'POST', headers: {} }
  assert.equal(await handler({ method: 'GET' }, res), 405)
  assert.equal(await handler(req, res), 403)
  req.headers.origin = 'https://s1.ekchinhui.com'
  assert.equal(await handler(req, res), 415)
})

test('only alert after a successful private write and keep free text out of alerts', async (t) => {
  const alerts = []
  const notify = (event) => { alerts.push(event) }
  const send = (input, put) => submitFeedback(input, ip, 'test', put, new Date(0), notify)
  assert.equal(await send({}, assert.fail), 400)
  assert.equal(await send(body, () => { throw Error('already exists') }), 429)
  assert.equal(await send(body, () => { throw Error('offline') }), 503)
  assert.equal(alerts.length, 0)
  let path
  assert.equal(await send({ ...body, email: 'reader@example.com' }, key => {
    assert.equal(alerts.length, 0)
    path = key
  }), 201)
  assert.deepEqual(alerts, [{ category: 'bug', submittedAt: new Date(0).toISOString(), path }])

  const log = t.mock.method(console, 'error', () => {})
  const fail = async () => { throw Error('private details') }
  assert.equal(await submitFeedback(body, ip, 'test', () => {}, new Date(0), fail), 201)
  assert.deepEqual(log.mock.calls[0].arguments, ['Feedback alert failed after storage'])
})

test('Resend SDK sends one fixed recipient and reuses the record key on retry', async (t) => {
  const config = { RESEND_API_KEY: 'test', FEEDBACK_TO: 'owner@example.com' }
  const event = { path: 'feedback/test.json', category: 'idea', submittedAt: new Date(0).toISOString() }
  const info = t.mock.method(console, 'info', () => {})
  const errors = t.mock.method(console, 'error', () => {})
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push({ url, init })
    if (requests.length === 3) {
      return Response.json({ name: 'validation_error', message: 'private', statusCode: 422 }, { status: 422 })
    }
    return Response.json({ id: 'mock-email-id' })
  })
  await notifyFeedback(event, {})
  await notifyFeedback(event, { FEEDBACK_TO: config.FEEDBACK_TO })
  assert.equal(requests.length, 0)
  for (let i = 0; i < 3; i++) await notifyFeedback(event, config)
  assert.equal(requests.length, 3)
  for (const { url, init } of requests) {
    assert.equal(url, 'https://api.resend.com/emails')
    assert.equal(new Headers(init.headers).get('Idempotency-Key'), event.path)
    const payload = JSON.parse(init.body)
    assert.deepEqual(payload.to, [config.FEEDBACK_TO])
    assert.equal(payload.from, 'S1 Helper <feedback@mail.ekchinhui.com>')
    assert.equal(payload.template.id, 's1-helper-feedback')
    assert.deepEqual(Object.keys(payload.template.variables).sort(), ['CATEGORY', 'RECORD_PATH', 'SUBMITTED_AT'])
    assert.equal(payload.template.variables.RECORD_PATH, event.path)
    assert.match(payload.template.variables.SUBMITTED_AT, /SGT$/)
  }
  assert.equal(info.mock.calls.length, 2)
  assert.equal(info.mock.calls[0].arguments[1], 'mock-email-id')
  assert.equal(errors.mock.calls.length, 1)
  assert.equal(JSON.stringify(errors.mock.calls[0].arguments).includes('private'), false)
})
