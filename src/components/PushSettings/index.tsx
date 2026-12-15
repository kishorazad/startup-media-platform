'use client'

import { useState } from 'react'

type FirebaseCompat = {
  apps: unknown[]
  initializeApp: (config: Record<string, string>) => unknown
  messaging: () => {
    getToken: (options: { vapidKey: string; serviceWorkerRegistration: ServiceWorkerRegistration }) => Promise<string>
  }
}
declare global {
  interface Window { firebase?: FirebaseCompat }
}

function loadScript(src: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(id) as HTMLScriptElement | null
    if (existing?.dataset.loaded === 'true') return resolve()
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Could not load Firebase messaging.')), { once: true })
      return
    }
    const script = document.createElement('script')
    script.id = id
    script.src = src
    script.async = true
    script.onload = () => { script.dataset.loaded = 'true'; resolve() }
    script.onerror = () => reject(new Error('Could not load Firebase messaging.'))
    document.head.appendChild(script)
  })
}

export function PushSettings({ locale = 'en' }: { locale?: 'en' | 'hi' }) {
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [enabled, setEnabled] = useState(false)

  const enable = async () => {
    if (busy) return
    setBusy(true)
    setStatus('')
    try {
      if (!('Notification' in window) || !('serviceWorker' in navigator)) {
        throw new Error('This browser does not support web notifications.')
      }
      const configResponse = await fetch('/api/push/config', { cache: 'no-store' })
      const config = await configResponse.json()
      if (!config.configured || !config.firebaseConfig || !config.vapidKey) {
        throw new Error('Firebase web push is not configured yet.')
      }

      const permission = await Notification.requestPermission()
      if (permission !== 'granted') throw new Error('Notification permission was not granted.')

      await loadScript('https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js', 'startup-firebase-app')
      await loadScript('https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js', 'startup-firebase-messaging')
      const firebase = window.firebase
      if (!firebase) throw new Error('Firebase messaging could not start.')
      if (!firebase.apps.length) firebase.initializeApp(config.firebaseConfig)

      const serviceWorker = await navigator.serviceWorker.register('/firebase-messaging-sw.js')
      const token = await firebase.messaging().getToken({
        vapidKey: config.vapidKey,
        serviceWorkerRegistration: serviceWorker,
      })
      if (!token) throw new Error('Firebase did not return a device token.')

      const response = await fetch('/api/community/push/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, platform: 'web' }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'Could not enable notifications.')
      setEnabled(true)
      setStatus(locale === 'hi' ? 'इस ब्राउज़र पर नोटिफिकेशन चालू हैं।' : 'Notifications are enabled on this browser.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not enable notifications.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-800">GOOGLE / FIREBASE</p>
      <h2 className="mt-2 text-base font-black text-slate-950">{locale === 'hi' ? 'ब्रेकिंग न्यूज़ नोटिफिकेशन' : 'Breaking news notifications'}</h2>
      <p className="mt-2 text-xs leading-6 text-slate-500">{locale === 'hi' ? 'आपके चुने हुए विषयों की नई खबरों के लिए ब्राउज़र नोटिफिकेशन पाएं।' : 'Get browser notifications when new stories are published in the topics you follow.'}</p>
      <button type="button" onClick={enable} disabled={busy || enabled} className="mt-4 w-full rounded-xl bg-slate-950 px-4 py-3 text-xs font-bold text-white disabled:opacity-50">
        {enabled ? (locale === 'hi' ? 'नोटिफिकेशन चालू हैं' : 'Notifications enabled') : busy ? 'Connecting…' : (locale === 'hi' ? 'नोटिफिकेशन चालू करें' : 'Enable notifications')}
      </button>
      {status ? <p className="mt-3 text-[11px] text-slate-500" role="status">{status}</p> : null}
    </section>
  )
}
