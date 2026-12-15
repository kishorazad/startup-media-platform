import Link from 'next/link'

type Props = {
  searchParams: Promise<{ status?: string }>
}

export default async function NewsletterConfirmedPage({ searchParams }: Props) {
  const { status } = await searchParams
  const success = status === 'success'

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-5 py-20 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-800">
        {success ? '✓' : '!'}
      </span>
      <p className="mt-6 text-xs font-black uppercase tracking-[0.2em] text-emerald-800">
        STARTUP MEDIA / NEWSLETTER
      </p>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
        {success ? 'Your subscription is confirmed.' : 'We could not confirm this link.'}
      </h1>
      <p className="mt-4 text-sm leading-7 text-slate-600">
        {success
          ? 'Thank you for joining the Startup Media newsletter. You can expect editorial updates in your inbox.'
          : 'The link may have expired or already been used. Please return to the homepage and subscribe again.'}
      </p>
      <Link href="/" className="mt-7 rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800">
        Back to homepage
      </Link>
    </main>
  )
}
