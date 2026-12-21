import { createHmac } from 'node:crypto'

export async function submitFeedback(body, ip, token, put, now = new Date(), notify) {
  if (!body || body.website || !['data', 'bug', 'idea'].includes(body.category)) return 400
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  const email = body.email ?? ''
  if (!message || message.length > 2000 || typeof email !== 'string' || email.length > 254 ||
    (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return 400
  if (!token || !ip) return 503

  // One write per network address per minute across instances. Never store the raw address.
  const minute = now.toISOString().slice(0, 16)
  const id = createHmac('sha256', token).update('feedback:' + minute + ':' + ip).digest('hex')
  const path = 'feedback/' + minute.slice(0, 10) + '/' + minute.slice(11).replace(':', '') + '-' + id + '.json'
  const data = { submittedAt: now.toISOString(), category: body.category, message, email: email || null }
  try {
    await put(path, JSON.stringify(data, null, 2), {
      token, access: 'private', contentType: 'application/json',
      addRandomSuffix: false, allowOverwrite: false,
    })
  } catch (error) {
    if (/already exists|overwrite/i.test(error.message)) return 429
    return 503
  }

  // Private storage is authoritative. A failed alert must not invite a duplicate submission.
  try {
    await notify?.({ category: data.category, submittedAt: data.submittedAt, path })
  } catch {
    console.error('Feedback alert failed after storage')
  }
  return 201
}
