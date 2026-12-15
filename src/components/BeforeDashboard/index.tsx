import { Banner } from '@payloadcms/ui/elements/Banner'
import React from 'react'
import './index.scss'

const baseClass = 'before-dashboard'

const BeforeDashboard: React.FC = () => {
  return (
    <div className={baseClass}>
      <Banner className={`${baseClass}__banner`} type="success">
        <h4>Welcome to Startup Media Platform!</h4>
      </Banner>
      <p>
        Your editorial workspace is ready. Create your first administrator account, then add
        authors, categories, articles, pages, and media from the collections in the sidebar.
      </p>
      <ul className={`${baseClass}__instructions`}>
        <li>
          Publish English and Hindi versions of your articles using the locale selector in the
          editor.
        </li>
        <li>
          Configure your site identity, navigation, and footer before publishing your first
          stories.
        </li>
        <li>
          Commit and push code changes to the repository to trigger a Vercel deployment.
        </li>
      </ul>
      <p>
        For configuration help, see the{' '}
        <a href="https://payloadcms.com/docs" target="_blank" rel="noreferrer">
          Payload documentation
        </a>
        .
      </p>
    </div>
  )
}

export default BeforeDashboard
