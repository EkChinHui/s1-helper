import { put } from '@vercel/blob'
import { env } from 'node:process'
import { submitFeedback } from '../lib/feedback.js'
import { notifyFeedback } from '../lib/notify.js'

export default async function feedback(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).end()
  }
  if (req.headers.origin !== 'https://s1.ekchinhui.com') return res.status(403).end()
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return res.status(415).end()
  if (Number(req.headers['content-length']) > 16384) return res.status(413).end()
  let body
  try {
    body = req.body
  } catch {
    return res.status(400).end()
  }
  const status = await submitFeedback(body, req.headers['x-vercel-forwarded-for'],
    env.BLOB_READ_WRITE_TOKEN, put, new Date(), notifyFeedback)
  return res.status(status).json({ received: status === 201 })
}
