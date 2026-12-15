'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'

type DailyWeather = { date: string; min: number; max: number; icon: string; description: string }
type WeatherData = {
  city: string
  country: string
  temperature: number
  feelsLike: number
  description: string
  icon: string
  humidity: number
  windSpeed: number
  daily: DailyWeather[]
}
const weatherGlyph = (icon: string) => {
  if (icon.startsWith('01')) return '☀️'
  if (icon.startsWith('02')) return '🌤️'
  if (icon.startsWith('03') || icon.startsWith('04')) return '☁️'
  if (icon.startsWith('09') || icon.startsWith('10')) return '🌧️'
  if (icon.startsWith('11')) return '⛈️'
  if (icon.startsWith('13')) return '❄️'
  return '🌫️'
}

export function WeatherPanel() {
  const [city, setCity] = useState('New Delhi')
  const [data, setData] = useState<WeatherData | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [requested, setRequested] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  const loadWeather = useCallback(async (requestedCity: string) => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/weather?city=' + encodeURIComponent(requestedCity))
      const body = await response.json() as WeatherData & { error?: string }
      if (!response.ok) throw new Error(body.error || 'Weather is temporarily unavailable.')
      setData(body)
      setRequested(true)
    } catch (err) {
      setData(null)
      setRequested(true)
      setError(err instanceof Error ? err.message : 'Weather is temporarily unavailable.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const element = panelRef.current
    if (!element || requested) return
    if (!('IntersectionObserver' in window)) {
      void loadWeather(city)
      return
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        void loadWeather(city)
        observer.disconnect()
      }
    }, { rootMargin: '160px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [city, loadWeather, requested])

  return (
    <section ref={panelRef} className="min-h-20 rounded-2xl border border-slate-200 bg-white p-4" aria-label="Weather forecast">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-800">Weather / India</p>
          <p className="mt-1 text-xs font-semibold text-slate-500">{data ? data.city + ', ' + data.country : 'Local weather and forecast'}</p>
        </div>
        <form className="flex min-w-0 items-center gap-1.5" onSubmit={(event) => { event.preventDefault(); void loadWeather(city) }}>
          <label className="sr-only" htmlFor="weather-city">City</label>
          <input id="weather-city" value={city} onChange={(event) => setCity(event.target.value)} maxLength={60}
            className="w-24 rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-700 sm:w-32" />
          <button type="submit" disabled={loading || !city.trim()} className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white disabled:opacity-50">Go</button>
        </form>
      </div>

      {loading ? <p className="mt-3 text-xs text-slate-500">Loading forecast…</p> : null}
      {error ? <p className="mt-3 text-xs text-slate-500">Weather forecast is temporarily unavailable.</p> : null}

      {data ? (
        <div className="mt-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl" aria-hidden="true">{weatherGlyph(data.icon)}</span>
            <div className="flex items-end gap-2">
              <strong className="text-3xl font-black tracking-tight text-slate-950">{Math.round(data.temperature)}°</strong>
              <span className="pb-1 text-xs text-slate-500">Feels {Math.round(data.feelsLike)}°</span>
            </div>
            <p className="ml-auto max-w-24 text-right text-xs capitalize text-slate-600">{data.description}</p>
          </div>
          <div className="mt-2 flex gap-4 text-[10px] text-slate-500">
            <span>Humidity {data.humidity}%</span><span>Wind {Math.round(data.windSpeed)} km/h</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
            {data.daily.slice(0, 3).map((day) => (
              <div key={day.date} className="min-w-0 text-center">
                <p className="text-[10px] font-semibold text-slate-500">{new Date(day.date + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'short' })}</p>
                <p className="mt-1 text-lg" aria-hidden="true">{weatherGlyph(day.icon)}</p>
                <p className="text-xs font-bold text-slate-800">{Math.round(day.max)}° <span className="font-normal text-slate-400">{Math.round(day.min)}°</span></p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      <p className="mt-3 flex items-center gap-2 text-[10px] text-slate-400">
        <Image src="https://openweathermap.org/themes/openweathermap/assets/img/mobile_app/android-app-top-banner.png" alt="" width={18} height={18} sizes="18px" className="h-[18px] w-[18px] object-contain" />
        Weather data provided by <a href="https://openweathermap.org" target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">OpenWeather</a>
      </p>
    </section>
  )
}
