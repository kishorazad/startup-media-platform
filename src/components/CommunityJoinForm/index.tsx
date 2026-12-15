'use client'

import Link from 'next/link'
import { useState } from 'react'

export function CommunityJoinForm() {
  const [mode, setMode] = useState<'register' | 'login'>('register')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (mode === 'register') {
        const registration = await fetch('/api/community/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password }),
        })
        const data = await registration.json()
        if (!registration.ok) throw new Error(data.error || 'Could not create your account.')
      }

      const login = await fetch('/api/users/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const loginData = await login.json()
      if (!login.ok) throw new Error(loginData.errors?.[0]?.message || loginData.message || 'Sign in failed.')
      window.location.href = '/community'
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete sign-in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f7f9f7] px-4 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
        <Link href="/community" className="text-xs font-bold text-emerald-800">← Back to community</Link>
        <p className="mt-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-800">STARTUP MEDIA / COMMUNITY</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">{mode === 'register' ? 'Join the community' : 'Welcome back'}</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">Create a reader account to share startup ideas, follow topics, like projects and comment on discussions.</p>
        <div className="mt-6 flex rounded-full bg-slate-100 p-1">
          <button type="button" onClick={() => { setMode('register'); setError('') }} className={'flex-1 rounded-full px-3 py-2 text-xs font-bold ' + (mode === 'register' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500')}>Create account</button>
          <button type="button" onClick={() => { setMode('login'); setError('') }} className={'flex-1 rounded-full px-3 py-2 text-xs font-bold ' + (mode === 'login' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500')}>Sign in</button>
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          {mode === 'register' ? (
            <div>
              <label htmlFor="community-name" className="mb-1 block text-xs font-bold text-slate-600">Display name</label>
              <input id="community-name" required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-700" />
            </div>
          ) : null}
          <div>
            <label htmlFor="community-email" className="mb-1 block text-xs font-bold text-slate-600">Email</label>
            <input id="community-email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-700" />
          </div>
          <div>
            <label htmlFor="community-password" className="mb-1 block text-xs font-bold text-slate-600">Password {mode === 'register' ? '(12 characters minimum)' : ''}</label>
            <input id="community-password" type="password" required minLength={mode === 'register' ? 12 : 1} maxLength={128} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-700" />
          </div>
          {error ? <p className="text-xs text-red-600" role="alert">{error}</p> : null}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-emerald-800 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50">
            {busy ? 'Please wait…' : mode === 'register' ? 'Create community account' : 'Sign in'}
          </button>
        </form>
        <p className="mt-5 text-[11px] leading-5 text-slate-400">Community accounts have reader permissions only. They cannot access the editorial dashboard or change newsroom content.</p>
      </section>
    </main>
  )
}
