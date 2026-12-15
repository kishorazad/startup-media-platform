import type { Metadata } from 'next'
import Link from 'next/link'
import configPromise from '@payload-config'
import { getPayload } from 'payload'

import type { Category } from '@/payload-types'

type Props = {
  searchParams: Promise<{ lang?: string }>
}

const descriptions: Record<string, { en: string; hi: string }> = {
  startups: {
    en: 'New companies, ambitious teams and ideas becoming real businesses.',
    hi: 'नई कंपनियाँ, महत्वाकांक्षी टीमें और कारोबार बनते नए विचार।',
  },
  funding: {
    en: 'Venture capital, investment rounds, acquisitions and investor insights.',
    hi: 'वेंचर कैपिटल, निवेश राउंड, अधिग्रहण और निवेशकों की राय।',
  },
  technology: {
    en: 'The products, platforms and breakthroughs changing how we live and work.',
    hi: 'जीवन और काम को बदलने वाले उत्पाद, प्लेटफॉर्म और तकनीकी खोज।',
  },
  business: {
    en: 'Markets, companies, strategy and the forces shaping Indian business.',
    hi: 'बाजार, कंपनियाँ, रणनीति और भारतीय कारोबार को आकार देने वाले बदलाव।',
  },
  leadership: {
    en: 'Decisions, people and management lessons from business leaders.',
    hi: 'कारोबारी नेतृत्व से जुड़े फैसले, लोग और प्रबंधन के सबक।',
  },
  'founder-stories': {
    en: 'First-hand journeys, turning points and lessons from founders.',
    hi: 'संस्थापकों की यात्राएँ, महत्वपूर्ण मोड़ और अनुभव।',
  },
  'artificial-intelligence': {
    en: 'AI research, products, applications and the people building them.',
    hi: 'एआई रिसर्च, उत्पाद, उपयोग और इन्हें बनाने वाले लोग।',
  },
  fintech: {
    en: 'Digital payments, lending, banking and financial innovation.',
    hi: 'डिजिटल भुगतान, लोन, बैंकिंग और वित्तीय नवाचार।',
  },
  saas: {
    en: 'Software products, cloud platforms and recurring-revenue businesses.',
    hi: 'सॉफ्टवेयर उत्पाद, क्लाउड प्लेटफॉर्म और सब्सक्रिप्शन आधारित कारोबार।',
  },
  healthtech: {
    en: 'Healthcare innovation, digital health and medical technology.',
    hi: 'हेल्थकेयर नवाचार, डिजिटल स्वास्थ्य और मेडिकल टेक्नोलॉजी।',
  },
  'climate-tech': {
    en: 'Clean energy, sustainability and solutions for a changing climate.',
    hi: 'स्वच्छ ऊर्जा, सस्टेनेबिलिटी और जलवायु से जुड़े समाधान।',
  },
  ecommerce: {
    en: 'Online retail, consumer brands, marketplaces and commerce trends.',
    hi: 'ऑनलाइन रिटेल, कंज्यूमर ब्रांड, मार्केटप्लेस और ई-कॉमर्स के रुझान।',
  },
  marketing: {
    en: 'Brand building, growth, advertising and changing consumer behaviour.',
    hi: 'ब्रांड निर्माण, ग्रोथ, विज्ञापन और बदलता उपभोक्ता व्यवहार।',
  },
  'policy-regulation': {
    en: 'Government policy, regulation and their impact on businesses.',
    hi: 'सरकारी नीतियाँ, नियम और कारोबार पर उनका प्रभाव।',
  },
  'social-impact': {
    en: 'Purpose-led organisations and ventures creating measurable change.',
    hi: 'सामाजिक बदलाव लाने वाले संगठन और उद्देश्य आधारित उद्यम।',
  },
  'women-in-business': {
    en: 'Women founders, executives and ideas expanding opportunity.',
    hi: 'महिला संस्थापक, नेतृत्व और अवसर बढ़ाने वाले विचार।',
  },
  'startup-ecosystem': {
    en: 'Incubators, accelerators, communities and the wider startup landscape.',
    hi: 'इनक्यूबेटर, एक्सेलेरेटर, समुदाय और स्टार्टअप इकोसिस्टम।',
  },
  founder: {
    en: 'People who start companies and the lessons behind their journeys.',
    hi: 'कंपनी शुरू करने वाले लोग और उनकी यात्राओं से मिले सबक।',
  },
}

const hindiTitles: Record<string, string> = {
  startups: 'स्टार्टअप',
  funding: 'फंडिंग',
  technology: 'टेक्नोलॉजी',
  business: 'बिज़नेस',
  leadership: 'लीडरशिप',
  'founder-stories': 'संस्थापकों की कहानियाँ',
  'artificial-intelligence': 'आर्टिफिशियल इंटेलिजेंस',
  fintech: 'फिनटेक',
  saas: 'सास',
  healthtech: 'हेल्थटेक',
  'climate-tech': 'क्लाइमेट टेक',
  ecommerce: 'ई-कॉमर्स',
  marketing: 'मार्केटिंग',
  'policy-regulation': 'नीति और नियमन',
  'social-impact': 'सामाजिक प्रभाव',
  'women-in-business': 'महिलाएँ और कारोबार',
  'startup-ecosystem': 'स्टार्टअप इकोसिस्टम',
  founder: 'संस्थापक',
}

function categoryDescription(slug: string, locale: 'en' | 'hi') {
  const item = descriptions[slug]
  if (item) return item[locale]
  return locale === 'hi'
    ? 'स्टार्टअप, बिज़नेस और तकनीक से जुड़ी ताज़ा रिपोर्ट और विचार।'
    : 'Reporting, ideas and insights from across startups, business and technology.'
}

export default async function CategoriesPage({ searchParams }: Props) {
  const { lang } = await searchParams
  const locale: 'en' | 'hi' = lang === 'hi' ? 'hi' : 'en'
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'categories',
    depth: 0,
    limit: 100,
    overrideAccess: false,
    sort: 'title',
  })
  const categories = result.docs as Category[]

  return (
    <main className="min-h-screen bg-white text-slate-950">
      <section className="border-b border-slate-200 bg-[#f5f7f5]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <p className="text-[11px] font-black uppercase tracking-[0.24em] text-emerald-800">
            Startup Media / Explore
          </p>
          <h1 className="mt-4 max-w-4xl text-4xl font-black tracking-[-0.055em] sm:text-5xl">
            {locale === 'hi' ? 'हर विषय की अपनी कहानी' : 'Explore every side of the story'}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
            {locale === 'hi'
              ? 'स्टार्टअप, फंडिंग, तकनीक और कारोबार की दुनिया को विषय के अनुसार खोजें।'
              : 'Discover reporting across startups, funding, technology and business, organised by topic.'}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-7 flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-800">
              {locale === 'hi' ? 'विषय सूची' : 'The newsroom'}
            </p>
            <h2 className="mt-2 text-2xl font-black">
              {locale === 'hi' ? 'सभी कैटेगरी' : 'All categories'}
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {categories.length} {locale === 'hi' ? 'विषय' : 'topics'}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => {
            const title = locale === 'hi'
              ? hindiTitles[category.slug] || category.title
              : category.title
            return (
              <Link
                key={category.id}
                href={`/categories/${category.slug}?lang=${locale}`}
                className="group flex min-h-48 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-emerald-700 hover:shadow-lg hover:shadow-emerald-950/5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black tracking-[0.18em] text-emerald-800">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-lg text-slate-700 transition group-hover:bg-emerald-700 group-hover:text-white">
                    ↗
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-extrabold tracking-tight text-slate-950 group-hover:text-emerald-800">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {categoryDescription(category.slug, locale)}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>
    </main>
  )
}

export const metadata: Metadata = {
  title: 'Explore Categories | Startup Media',
  description: 'Browse startup, funding, technology, business and leadership coverage.',
}
