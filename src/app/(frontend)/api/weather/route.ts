import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const revalidate = 1800

type OpenWeatherCurrent = {
  name: string
  sys?: { country?: string }
  main: { temp: number; feels_like: number; humidity: number }
  wind?: { speed?: number }
  weather: Array<{ description: string; icon: string }>
}
type OpenWeatherForecast = {
  city: { name: string; country: string }
  list: Array<{
    dt_txt: string
    main: { temp_min: number; temp_max: number }
    weather: Array<{ description: string; icon: string }>
  }>
}

export async function GET(request: Request) {
  const apiKey = process.env.OPENWEATHER_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Weather service is not configured.' }, { status: 503 })

  const rawCity = new URL(request.url).searchParams.get('city') || 'New Delhi'
  const city = rawCity.trim().replace(/[<>]/g, '').slice(0, 60)
  if (!city) return NextResponse.json({ error: 'Enter a city name.' }, { status: 400 })

  const query = '?q=' + encodeURIComponent(city) + '&units=metric&appid=' + encodeURIComponent(apiKey)
  try {
    const [currentResponse, forecastResponse] = await Promise.all([
      fetch('https://api.openweathermap.org/data/2.5/weather' + query, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(8000) }),
      fetch('https://api.openweathermap.org/data/2.5/forecast' + query, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(8000) }),
    ])
    if (!currentResponse.ok || !forecastResponse.ok) {
      const status = currentResponse.status === 404 || forecastResponse.status === 404 ? 404 : 502
      return NextResponse.json({ error: 'Weather provider could not find this city.' }, { status })
    }
    const current = await currentResponse.json() as OpenWeatherCurrent
    const forecast = await forecastResponse.json() as OpenWeatherForecast
    const grouped = new Map<string, { min: number; max: number; icon: string; description: string; noonDistance: number }>()
    for (const item of forecast.list || []) {
      const date = item.dt_txt.slice(0, 10)
      const hour = Number(item.dt_txt.slice(11, 13))
      const distance = Math.abs(hour - 12)
      const previous = grouped.get(date)
      grouped.set(date, {
        min: previous ? Math.min(previous.min, item.main.temp_min) : item.main.temp_min,
        max: previous ? Math.max(previous.max, item.main.temp_max) : item.main.temp_max,
        icon: !previous || distance < previous.noonDistance ? item.weather?.[0]?.icon || '01d' : previous.icon,
        description: !previous || distance < previous.noonDistance ? item.weather?.[0]?.description || '' : previous.description,
        noonDistance: !previous || distance < previous.noonDistance ? distance : previous.noonDistance,
      })
    }
    const daily = [...grouped.entries()].slice(0, 5).map(([date, item]) => ({
      date, min: item.min, max: item.max, icon: item.icon, description: item.description,
    }))
    return NextResponse.json({
      city: forecast.city?.name || current.name,
      country: forecast.city?.country || current.sys?.country || '',
      temperature: current.main.temp,
      feelsLike: current.main.feels_like,
      description: current.weather?.[0]?.description || 'Current conditions',
      icon: current.weather?.[0]?.icon || '01d',
      humidity: current.main.humidity,
      windSpeed: (current.wind?.speed || 0) * 3.6,
      daily,
    }, { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' } })
  } catch (error) {
    console.error('Weather request failed:', error)
    return NextResponse.json({ error: 'Weather provider is temporarily unavailable.' }, { status: 502 })
  }
}
