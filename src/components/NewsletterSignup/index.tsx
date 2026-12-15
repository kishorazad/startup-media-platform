'use client'

import React, { useState } from 'react'

type Props = { locale?: 'en' | 'hi' }

export function NewsletterSignup({ locale = 'en' }: Props) {
  const hindi = locale === 'hi'
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [consent, setConsent] = useState(false)
  const [website, setWebsite] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setBusy(true)
    setSuccess(false)

    try {
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, consentGiven: consent, website }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || (hindi ? 'अनुरोध भेजा नहीं जा सका।' : 'Your request could not be submitted.'))
      setSuccess(true)
      setMessage(result.message || (hindi ? 'पुष्टि ईमेल के लिए अपना इनबॉक्स देखें।' : 'Please check your inbox for a confirmation email.'))
      setEmail('')
      setName('')
      setConsent(false)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : (hindi ? 'कुछ गलत हुआ। फिर प्रयास करें।' : 'Something went wrong. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="border-t border-slate-200 bg-[#10251e] text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_1fr] lg:items-center lg:px-8 lg:py-16">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-emerald-300">
            {hindi ? 'स्टार्टअप मीडिया न्यूज़लेटर' : 'THE STARTUP MEDIA BRIEFING'}
          </p>
          <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            {hindi ? 'महत्वपूर्ण कहानियाँ, सीधे आपके इनबॉक्स में।' : 'The stories that matter, in your inbox.'}
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-7 text-emerald-50/75">
            {hindi
              ? 'स्टार्टअप, फंडिंग, तकनीक और कारोबार की चुनी हुई खबरें प्राप्त करें।'
              : 'Get a curated selection of startup, funding, technology and business stories.'}
          </p>
        </div>

        <form onSubmit={submit} className="rounded-2xl border border-white/15 bg-white/5 p-5 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-emerald-50">
              {hindi ? 'नाम (वैकल्पिक)' : 'Name (optional)'}
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-2 w-full rounded-lg border border-white/20 bg-white px-3 py-3 text-sm text-slate-950 outline-none focus:border-emerald-300"
                maxLength={100}
              />
            </label>
            <label className="block text-xs font-semibold text-emerald-50">
              {hindi ? 'ईमेल पता' : 'Email address'}
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 w-full rounded-lg border border-white/20 bg-white px-3 py-3 text-sm text-slate-950 outline-none focus:border-emerald-300"
                maxLength={254}
              />
            </label>
          </div>
          <label className="mt-4 flex items-start gap-2 text-xs leading-5 text-emerald-50/80">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              required
              className="mt-1"
            />
            <span>
              {hindi
                ? 'मैं Startup Media से न्यूज़लेटर ईमेल प्राप्त करने के लिए सहमत हूँ। मैं किसी भी समय सदस्यता समाप्त कर सकता/सकती हूँ।'
                : 'I agree to receive the Startup Media newsletter by email. I can unsubscribe at any time.'}
            </span>
          </label>
          <input
            aria-hidden="true"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            className="hidden"
            name="website"
          />
          <button
            type="submit"
            disabled={busy || !consent || !email}
            className="mt-4 w-full rounded-full bg-emerald-400 px-5 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {busy ? (hindi ? 'भेजा जा रहा है…' : 'Submitting…') : (hindi ? 'सदस्यता लें' : 'Subscribe')}
          </button>
          {message ? (
            <p role="status" className={`mt-3 text-sm ${success ? 'text-emerald-200' : 'text-rose-200'}`}>
              {message}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  )
}
