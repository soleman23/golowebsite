export function safeEnv() {
  return {
    PATH: process.env.PATH, HOME: process.env.HOME,
    NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1',
    DATABASE_URL: 'postgresql://browser:browser@127.0.0.1:1/browser?pgbouncer=true',
    DIRECT_URL: 'postgresql://browser:browser@127.0.0.1:1/browser',
    NEXT_PUBLIC_SITE_URL: 'http://127.0.0.1:3100',
    NEXT_PUBLIC_ANALYTICS_ENABLED: 'true', NEXT_PUBLIC_GA_ID: 'G-BROWSERTEST',
    // Clarity stays off because siteConfig hardcodes an empty project id.
    // NEXT_PUBLIC_CLARITY_ID is not read, so setting it here would prove nothing.
    NEXT_PUBLIC_APP_LIVE: 'false', NEXT_PUBLIC_TERMS_PUBLISHED: 'true',
    NEXT_PUBLIC_ACCEPTABLE_USE_PUBLISHED: 'false',
  };
}
