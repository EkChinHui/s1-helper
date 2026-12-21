import { env } from 'node:process'
import { Resend } from 'resend'

const categories = { data: 'School data', bug: 'Bug report', idea: 'Suggestion' }

export async function notifyFeedback({ category, submittedAt, path }, config = env) {
  if (!config.RESEND_API_KEY || !config.FEEDBACK_TO) return

  const resend = new Resend(config.RESEND_API_KEY)
  const { data, error } = await resend.emails.send({
    from: 'S1 Helper <feedback@mail.ekchinhui.com>',
    to: [config.FEEDBACK_TO],
    subject: 'S1 Helper feedback — ' + categories[category],
    template: {
      id: config.RESEND_TEMPLATE_ID || 's1-helper-feedback',
      variables: {
        CATEGORY: categories[category],
        SUBMITTED_AT: new Date(submittedAt).toLocaleString('en-SG', {
          timeZone: 'Asia/Singapore', dateStyle: 'medium', timeStyle: 'short',
        }) + ' SGT',
        RECORD_PATH: path,
      },
    },
  }, { idempotencyKey: path, signal: AbortSignal.timeout(4000) })

  if (error) {
    console.error('Resend feedback alert failed', error.statusCode, error.name)
    return
  }
  console.info('Resend feedback alert accepted', data.id)
}
