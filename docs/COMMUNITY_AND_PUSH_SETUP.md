# Startup Media community, news feeds and notifications

## Community

The public website routes are:

- `/community` — idea feed, likes, comments, shares, views and topic preferences.
- `/community/join` — reader registration and sign-in.
- `/api/community/ideas` — public read; authenticated post.
- `/api/community/ideas/:id/like` — authenticated like/unlike.
- `/api/community/ideas/:id/comments` — public read; authenticated comment.
- `/api/community/preferences` — authenticated topic preferences.
- `/api/community/push/register` — authenticated device-token registration.

A community account has the `reader` role. It cannot publish newsroom stories or use the editorial admin panel. Reader accounts are stored in Payload's users collection; community ideas, likes, comments, topic follows and view counters are stored in dedicated Neon tables. View tracking stores a salted hash rather than an IP address or the raw browser visitor token.

## Firebase web push setup

The push sender is already wired to newly published posts and the community stores device tokens. Notifications remain inactive until the Firebase project is configured.

1. Create or select a Firebase project and register a **Web App** in Firebase Console.
2. Copy the Web App configuration values into the Vercel project's Production and Preview environment variables:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
3. In Firebase Console → Project Settings → Cloud Messaging, generate a Web Push certificate key pair. Add the public VAPID key as `NEXT_PUBLIC_FIREBASE_VAPID_KEY`.
4. Create a Firebase service account with permission to send Firebase Cloud Messaging messages. Store the downloaded service-account JSON as the Vercel **Sensitive** environment variable `FIREBASE_SERVICE_ACCOUNT_JSON`. It must contain `project_id`, `client_email` and `private_key`. Never commit this JSON or expose it with a `NEXT_PUBLIC_` prefix.
5. Ensure `NEXT_PUBLIC_SERVER_URL` is the exact HTTPS production domain. Redeploy after changing environment variables.
6. Sign in to `/community`, choose topics, and click **Enable notifications** in a supported browser. The permission prompt is initiated only by the user's click.

The service worker is `/firebase-messaging-sw.js`. It handles background messages and opens the story link on notification click. New published stories are sent only to subscriptions whose saved topics intersect the article's categories (or to subscriptions set to `all`).

## Native Android FCM integration

This repository contains the web/Payload application and shared APIs; it does **not** contain an Android Gradle project, AndroidManifest, `google-services.json`, Expo app or Capacitor wrapper. The following steps belong in the separate Android app repository.

1. Add Firebase to the Android app with the Firebase Assistant or Android setup wizard, place that app's `google-services.json` in the Android app module, and add the Firebase Messaging SDK using the current Firebase BoM.
2. Request `android.permission.POST_NOTIFICATIONS` at runtime on Android 13 (API 33) and later. The Firebase SDK manifest declaration alone does not grant the runtime permission.
3. Add a `FirebaseMessagingService` and register it in the Android manifest with the `com.google.firebase.MESSAGING_EVENT` intent filter.
4. When Firebase issues a token (and after a user signs in), POST the token to `/api/community/push/register` with:
   - JSON body: `{"token":"<FCM_DEVICE_TOKEN>","platform":"android"}`
   - Header: `Authorization: JWT <PAYLOAD_LOGIN_TOKEN>`
   - `Content-Type: application/json`
5. The Payload login endpoint returns a JWT token; store it using the Android app's secure session storage and refresh/re-login when it expires. The token is only sent in the Authorization header over HTTPS.
6. When opening a notification, read the FCM data field `url` and navigate to that story in the app. The FCM notification click action is `STARTUP_MEDIA_OPEN_STORY`; declare that action on the app's main activity if using the click action.
7. When a token is refreshed, register the new token. If the user signs out, remove the device token from the subscription table (a delete/unsubscribe endpoint still needs to be added before production sign-out cleanup).

The app also needs the usual notification channel for Android 8+ and a runtime permission prompt for Android 13+.

## News publisher feeds and licences

The existing News Sources collection supports:

- RSS / Atom URLs where the publisher's licence allows it.
- GNews search API via server-side `GNEWS_API_KEY`.
- NewsAPI via server-side `NEWSAPI_API_KEY`.
- YouTube channel feeds.

The ingestion pipeline stores metadata, a short cleaned excerpt, source name, publication date, image reference (only use it where image terms permit), and canonical source URL in the staff-only News Inbox. It is designed for editorial review and original reporting; it does not copy full article bodies to Startup Media.

**Times of India:** the publisher's current RSS terms permit personal, non-commercial use only. They direct syndication users to Times Content. The ingestion endpoint blocks free Times of India RSS hostnames for this commercial site. Use a signed Times Content licence and its approved feed/API before adding a licensed TOI source.

**Google News:** Google News RSS endpoints are not a supported commercial syndication licence. Do not use them to republish Google News feed content on a commercial site. For commercial discovery, use a licensed plan from GNews or NewsAPI, publisher-authorized RSS/API feeds, or a direct publisher contract. Display a headline/short permitted excerpt with attribution and link readers to the publisher's canonical article. Google News search links can be provided as a discovery link, but this is not the same as publishing to Google News.

Always confirm the current terms for each publisher and API before importing, displaying, caching or monetising its material. Publisher image rights may differ from text/headline rights.
