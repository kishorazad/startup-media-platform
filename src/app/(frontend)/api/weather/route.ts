import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const revalidate = 1800

type NormalizedWeather = {
  city: string
  country: string
  temperature: number
  feelsLike: number
  description: string
  icon: string
  humidity: number
  windSpeed: number
  daily: Array<{ date: string; min: number; max: number; icon: string; description: string }>
  provider: 'OpenWeather' | 'Open-Meteo'
  providerUrl: string
}

type OpenWeatherCurrent = {
  name: string
  sys?: { country?: string }
  main: { temp: number; feels_like: number; humidity: number }
  wind?: { speed?: number }
  weather: Array<{ id: number; description: string; icon: string }>
}
type OpenWeatherForecast = {
  city: { name: string; country: string }
  list: Array<{
    dt_txt: string
    main: { temp_min: number; temp_max: number }
    weather: Array<{ id: number; description: string; icon: string }>
  }>
}
type GeoResult = { name: string; country: string; latitude: number; longitude: number }
type OpenMeteoResponse = {
  current: {
    temperature_2m: number
    apparent_temperature: number
    relative_humidity_2m: number
    wind_speed_10m: number
    weather_code: number
  }
  daily: {
    time: string[]
    temperature_2m_min: number[]
    temperature_2m_max: number[]
    weather_code: number[]
  }
}

function openWeatherIcon(code: number): string {
  if (code === 800) return '01d'
  if (code === 801) return '02d'
  if (code === 802) return '03d'
  if (code === 803 || code === 804) return '04d'
  if (code >= 200 && code < 300) return '11d'
  if (code >= 300 && code < 400) return '09d'
  if (code >= 500 && code < 600) return '10d'
  if (code >= 600 && code < 700) return '13d'
  return '50d'
}

function openMeteoCondition(code: number): { icon: string; description: string } {
  if (code === 0) return { icon: '01d', description: 'Clear sky' }
  if (code === 1) return { icon: '02d', description: 'Mainly clear' }
  if (code === 2) return { icon: '03d', description: 'Partly cloudy' }
  if (code === 3) return { icon: '04d', description: 'Overcast' }
  if (code === 45 || code === 48) return { icon: '50d', description: 'Fog' }
  if ([51, 53, 55, 56, 57].includes(code)) return { icon: '09d', description: 'Drizzle' }
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { icon: '10d', description: 'Rain' }
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { icon: '13d', description: 'Snow' }
  if ([95, 96, 99].includes(code)) return { icon: '11d', description: 'Thunderstorm' }
  return { icon: '04d', description: 'Variable conditions' }
}

async function fetchOpenWeather(city: string, apiKey: string): Promise<NormalizedWeather> {
  const query = '?q=' + encodeURIComponent(city) + '&units=metric&appid=' + encodeURIComponent(apiKey)
  const [currentResponse, forecastResponse] = await Promise.all([
    fetch('https://api.openweathermap.org/data/2.5/weather' + query, {
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(8000),
    }),
    fetch('https://api.openweathermap.org/data/2.5/forecast' + query, {
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(8000),
    }),
  ])
  if (!currentResponse.ok || !forecastResponse.ok) {
    throw new Error(currentResponse.status === 404 || forecastResponse.status === 404
      ? 'City not found.'
      : 'Weather provider is temporarily unavailable.')
  }
  const current = await currentResponse.json() as OpenWeatherCurrent
  const forecast = await forecastResponse.json() as OpenWeatherForecast
  const grouped = new Map<string, { min: number; max: number; icon: string; description: string; noonDistance: number }>()
  for (const item of forecast.list || []) {
    const date = item.dt_txt.slice(0, 10)
    const hour = Number(item.dt_txt.slice(11, 13))
    const distance = Math.abs(hour - 12)
    const previous = grouped.get(date)
    const condition = item.weather?.[0]
    grouped.set(date, {
      min: previous ? Math.min(previous.min, item.main.temp_min) : item.main.temp_min,
      max: previous ? Math.max(previous.max, item.main.temp_max) : item.main.temp_max,
      icon: !previous || distance < previous.noonDistance ? openWeatherIcon(condition?.id || 800) : previous.icon,
      description: !previous || distance < previous.noonDistance ? condition?.description || '' : previous.description,
      noonDistance: !previous || distance < previous.noonDistance ? distance : previous.noonDistance,
    })
  }
  const condition = current.weather?.[0]
  return {
    city: forecast.city?.name || current.name,
    country: forecast.city?.country || current.sys?.country || '',
    temperature: current.main.temp,
    feelsLike: current.main.feels_like,
    description: condition?.description || 'Current conditions',
    icon: condition ? openWeatherIcon(condition.id) : '01d',
    humidity: current.main.humidity,
    windSpeed: (current.wind?.speed || 0) * 3.6,
    daily: [...grouped.entries()].slice(0, 5).map(([date, item]) => ({
      date, min: item.min, max: item.max, icon: item.icon, description: item.description,
    })),
    provider: 'OpenWeather',
    providerUrl: 'https://openweathermap.org',
  }
}

async function fetchOpenMeteo(city: string): Promise<NormalizedWeather> {
  const geocodeURL = new URL('https://geocoding-api.open-meteo.com/v1/search')
  geocodeURL.searchParams.set('name', city)
  geocodeURL.searchParams.set('count', '1')
  geocodeURL.searchParams.set('language', 'en')
  geocodeURL.searchParams.set('format', 'json')
  const geoResponse = await fetch(geocodeURL, {
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(8000),
  })
  if (!geoResponse.ok) throw new Error('Location search is temporarily unavailable.')
  const geoBody = await geoResponse.json() as { results?: GeoResult[] }
  const location = geoBody.results?.[0]
  if (!location) throw new Error('City not found.')

  const forecastURL = new URL('https://api.open-meteo.com/v1/forecast')
  forecastURL.searchParams.set('latitude', String(location.latitude))
  forecastURL.searchParams.set('longitude', String(location.longitude))
  forecastURL.searchParams.set('current', 'temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code')
  forecastURL.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min')
  forecastURL.searchParams.set('timezone', 'auto')
  forecastURL.searchParams.set('forecast_days', '5')
  const response = await fetch(forecastURL, {
    next: { revalidate: 1800 },
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw new Error('Weather forecast is temporarily unavailable.')
  const body = await response.json() as OpenMeteoResponse
  const currentCondition = openMeteoCondition(body.current.weather_code)
  const daily = body.daily.time.map((date, index) => {
    const condition = openMeteoCondition(body.daily.weather_code[index] ?? 0)
    return {
      date,
      min: body.daily.temperature_2m_min[index] ?? 0,
      max: body.daily.temperature_2m_max[index] ?? 0,
      icon: condition.icon,
      description: condition.description,
    }
  })
  return {
    city: location.name,
    country: location.country,
    temperature: body.current.temperature_2m,
    feelsLike: body.current.apparent_temperature,
    description: currentCondition.description,
    icon: currentCondition.icon,
    humidity: body.current.relative_humidity_2m,
    windSpeed: body.current.wind_speed_10m,
    daily,
    provider: 'Open-Meteo',
    providerUrl: 'https://open-meteo.com',
  }
}

export async function GET(request: Request) {
  const rawCity = new URL(request.url).searchParams.get('city') || 'New Delhi'
  const city = rawCity.trim().replace(/[<>\\u0000-\\u001f]/g, '').slice(0, 60)
  if (!city) return NextResponse.json({ error: 'Enter a city name.' }, { status: 400 })

  try {
    const data = process.env.OPENWEATHER_API_KEY
      ? await fetchOpenWeather(city, process.env.OPENWEATHER_API_KEY)
      : await fetchOpenMeteo(city)

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Weather provider is temporarily unavailable.'
    const status = message === 'City not found.' ? 404 : 502
    return NextResponse.json({ error: message }, { status })
  }
}
