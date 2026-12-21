import test from 'node:test'
import assert from 'node:assert/strict'
import { submitFeedback } from '../lib/feedback.js'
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
