import { useState } from 'react'
import { CheckCircle2, Send } from 'lucide-react'

const prompts = {
  data: 'Which school, intake and posting group? Include the correct value and a source if you have one.',
  bug: 'What did you try and what happened? Include your browser or device if relevant.',
  idea: 'What would make comparing schools easier for you?',
}

export default function Feedback({ close }) {
  const [category, setCategory] = useState('data')
  const [status, setStatus] = useState('')

  async function send(event) {
    event.preventDefault()
    if (status === 'sending') return
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (!data.message.trim()) return setStatus('Please enter a message.')
    setStatus('sending')
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (response.status === 201 && (await response.json()).received) return setStatus('sent')
      if (response.status === 429) return setStatus('Please wait a minute before sending again.')
      if (response.status === 400) return setStatus('Check your message and email address and try again.')
    } catch {
      // Leave the form mounted so the user can retry without retyping.
    }
    setStatus('Could not send feedback. Please try again in a minute.')
  }

  if (status === 'sent') {
    return (
      <div className="feedback" role="status">
        <CheckCircle2 />
        <h2>Thanks for your feedback!</h2>
        <p>Your message has been saved for the S1 Helper maintainer.</p>
        <button className="primary" onClick={close}>Done</button>
      </div>
    )
  }

  return (
    <form className="feedback" onSubmit={send}>
      <h2>Give feedback</h2>
      <p>Your message goes privately to the S1 Helper maintainer. Please leave out children’s names, scores and other personal details.</p>
      <label>Topic
        <select name="category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="data">Incorrect school data</option>
          <option value="bug">Report a bug</option>
          <option value="idea">Suggest a feature</option>
        </select>
      </label>
      <label>Message
        <textarea name="message" required maxLength={2000} rows={5} placeholder={prompts[category]} />
      </label>
      <label>Email for follow-up (optional)
        <input name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" />
      </label>
      <input name="website" type="hidden" defaultValue="" />
      {status && status !== 'sending' && <p className="feedback-error" role="alert">{status}</p>}
      <button className="primary" disabled={status === 'sending'}>
        <Send /> {status === 'sending' ? 'Sending…' : 'Send feedback'}
      </button>
    </form>
  )
}
