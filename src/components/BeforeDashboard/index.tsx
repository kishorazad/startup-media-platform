import Link from 'next/link'
import React from 'react'
import './index.scss'

const quickLinks = [
  {
    eyebrow: '01 / Publish',
    title: 'Write a story',
    description: 'Create an article, add the cover image and prepare English and Hindi editions.',
    href: '/admin/collections/posts/create',
    action: 'Create article',
  },
  {
    eyebrow: '02 / Organise',
    title: 'Manage categories',
    description: 'Organise reporting across Startups, Funding, Technology, Business and more.',
    href: '/admin/collections/categories',
    action: 'Open categories',
  },
  {
    eyebrow: '03 / Visuals',
    title: 'Media library',
    description: 'Upload and manage article covers, author portraits, logos and editorial images.',
    href: '/admin/collections/media',
    action: 'Browse media',
  },
  {
    eyebrow: '04 / Watch',
    title: 'Video studio',
    description: 'Manage interviews, explainers, event videos and partner-channel drafts.',
    href: '/admin/collections/videos',
    action: 'Open video studio',
  },
  {
    eyebrow: '05 / Sources',
    title: 'News inbox',
    description: 'Review incoming story leads, verify sources and assign original coverage.',
    href: '/admin/collections/news-inbox',
    action: 'Review story leads',
  },
  {
    eyebrow: '06 / Partners',
    title: 'News sources and channels',
    description: 'Configure approved RSS feeds, news API searches and YouTube channels.',
    href: '/admin/collections/news-sources',
    action: 'Manage sources',
  },
  {
    eyebrow: '08 / Community',
    title: 'Founder idea review',
    description: 'Approve, reject or hide startup ideas before they appear publicly.',
    href: '/community/manage',
    action: 'Review community ideas',
  },
  {
    eyebrow: '09 / Audience',
    title: 'Reader interests and views',
    description: 'Review registered readers, followed topics, article views and idea engagement.',
    href: '/community/manage?tab=audience',
    action: 'Open audience insights',
  },
  {
    eyebrow: '10 / Website',
    title: 'Pages and navigation',
    description: 'Manage website pages, header links and footer navigation.',
    href: '/admin/collections/pages',
    action: 'Manage pages',
  },
]

const BeforeDashboard: React.FC = () => {
  return (
    <section className="sm-editorial-dashboard">
      <div className="sm-editorial-dashboard__hero">
        <div>
          <span className="sm-editorial-dashboard__eyebrow">STARTUP MEDIA / NEWSROOM</span>
          <h1>Your newsroom, one workspace.</h1>
          <p>
            Create, review and publish the stories shaping startups, business and technology.
            Your English and Hindi editions are managed from this dashboard.
          </p>
        </div>
        <Link className="sm-editorial-dashboard__primary" href="/admin/collections/posts/create">
          + New story
        </Link>
      </div>

      <div className="sm-editorial-dashboard__section-heading">
        <div>
          <span>EDITORIAL TOOLS</span>
          <h2>Quick actions</h2>
        </div>
        <Link href="/" target="_blank" rel="noreferrer">
          View public website ↗
        </Link>
      </div>

      <div className="sm-editorial-dashboard__grid">
        {quickLinks.map((item) => (
          <Link className="sm-editorial-dashboard__card" href={item.href} key={item.title}>
            <span className="sm-editorial-dashboard__card-eyebrow">{item.eyebrow}</span>
            <span className="sm-editorial-dashboard__card-title">{item.title}</span>
            <span className="sm-editorial-dashboard__card-description">{item.description}</span>
            <span className="sm-editorial-dashboard__card-action">{item.action} →</span>
          </Link>
        ))}
      </div>

      <div className="sm-editorial-dashboard__workflow">
        <div>
          <span className="sm-editorial-dashboard__workflow-kicker">THE EDITORIAL FLOW</span>
          <h2>From draft to publication</h2>
        </div>
        <ol>
          <li><strong>Write</strong><span>Create the English or Hindi story.</span></li>
          <li><strong>Collaborate</strong><span>Add the assigned author and co-author.</span></li>
          <li><strong>Review</strong><span>An editor checks the copy, images and SEO details.</span></li>
          <li><strong>Publish</strong><span>Publish the approved story to the public newsroom.</span></li>
        </ol>
      </div>
    </section>
  )
}

export default BeforeDashboard
