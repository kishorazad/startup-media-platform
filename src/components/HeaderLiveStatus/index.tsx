'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

type WeatherSummary = {
  city: string
  country: string
  temperature: number
  icon: string
  description: string
  providerUrl: string
}

function glyph(icon: string) {
  if (icon.startsWith('01')) return '☀️'
  if (icon.startsWith('02')) return '🌤️'
  if (icon.startsWith('03') || icon.startsWith('04')) return '☁️'
  if (icon.startsWith('09') || icon.startsWith('10')) return '🌧️'
  if (icon.startsWith('11')) return '⛈️'
  if (icon.startsWith('13')) return '❄️'
  return '🌫️'
}

export function HeaderLiveStatus() {
  const [city, setCity] = useState('New Delhi')
  const [weather, setWeather] = useState<WeatherSummary | null>(null)
  const [clock, setClock] = useState('')
  const [chooserOpen, setChooserOpen] = useState(false)
  const [cityInput, setCityInput] = useState('New Delhi')
  const [loading, setLoading] = useState(false)
  const [timeZone, setTimeZone] = useState('')
  const chooserRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const stored = window.localStorage.getItem('startup-media-weather-city')
    if (stored && stored.trim()) {
      setCity(stored)
      setCityInput(stored)
    }
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata'
    setTimeZone(zone)
    const updateClock = () => {
      setClock(new Intl.DateTimeFormat('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(new Date()))
    }
    updateClock()
    const timer = window.setInterval(updateClock, 30_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetch('/api/weather?city=' + encodeURIComponent(city))
      .then(async (response) => {
        const body = await response.json() as WeatherSummary & { error?: string }
        if (!response.ok) throw new Error(body.error || 'Weather unavailable')
        if (!cancelled) setWeather(body)
      })
      .catch(() => {
        if (!cancelled) setWeather(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [city])

  useEffect(() => {
    if (!chooserOpen) return
    const close = (event: MouseEvent) => {
      if (chooserRef.current && !chooserRef.current.contains(event.target as Node)) setChooserOpen(false)
    }
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [chooserOpen])

  const saveCity = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextCity = cityInput.trim().replace(/[<>]/g, '').slice(0, 60)
    if (!nextCity) return
    window.localStorage.setItem('startup-media-weather-city', nextCity)
    setCity(nextCity)
    setChooserOpen(false)
  }

  return (
    <div ref={chooserRef} className="relative flex min-w-0 items-center gap-2 sm:gap-3">
      <button type="button" onClick={() => setChooserOpen((open) => !open)}
        className="flex min-w-0 items-center gap-1.5 rounded-full px-1.5 py-1 text-[10px] font-semibold text-slate-600 transition hover:bg-white hover:text-emerald-800 sm:gap-2 sm:text-[11px]"
        aria-expanded={chooserOpen} aria-label="Choose your city and view local weather">
        <span className="text-sm" aria-hidden="true">{weather ? glyph(weather.icon) : '📍'}</span>
        <span className="max-w-[94px] truncate sm:max-w-[120px]">{weather?.city || city}</span>
        <span className="font-black tabular-nums text-slate-900">{weather ? Math.round(weather.temperature) + '°' : loading ? '…' : ''}</span>
      </button>
      <span className="hidden h-4 w-px bg-slate-300 sm:block" aria-hidden="true"/>
      <div className="min-w-[62px] text-right">
        <p className="text-[10px] font-black tabular-nums text-slate-900 sm:text-[11px]">{clock || '--:--'}</p>
        <p className="max-w-20 truncate text-[8px] font-bold uppercase tracking-wider text-slate-400 sm:max-w-28">{timeZone.split('/').pop()?.replace(/_/g, ' ') || 'Local time'}</p>
      </div>
      {chooserOpen ? (
        <div className="absolute right-0 top-full z-50 mt-3 w-[min(88vw,290px)] rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-2xl">
          <p className="text-xs font-black text-slate-900">Local weather and time</p>
          <p className="mt-1 text-[11px] leading-5 text-slate-500">Choose the city shown in the header. The clock uses your device's local time zone.</p>
          <form onSubmit={saveCity} className="mt-3 flex gap-2">
            <label className="sr-only" htmlFor="header-weather-city">City</label>
            <input id="header-weather-city" value={cityInput} onChange={(event) => setCityInput(event.target.value)} maxLength={60}
              className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-700" />
            <button type="submit" className="rounded-lg bg-emerald-800 px-3 py-2 text-xs font-bold text-white">Save</button>
          </form>
          {weather ? <p className="mt-3 text-[11px] text-slate-500">{weather.description} · {Math.round(weather.temperature)}°C</p> : null}
          <a href={weather?.providerUrl || 'https://open-meteo.com'} target="_blank" rel="noreferrer" className="mt-3 inline-block text-[10px] font-semibold text-emerald-800 underline">Weather data</a>
        </div>
      ) : null}
    </div>
  )
}
