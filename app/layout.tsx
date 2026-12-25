import type { Metadata, Viewport } from "next";
import { siteConfig } from "@/lib/siteConfig";
import { socialDefaults } from "@/lib/pageMetadata";
import { Nav } from "@/components/layout/Nav";
import { Footer } from "@/components/layout/Footer";
import { AnalyticsLoader } from "@/components/analytics/AnalyticsLoader";
import { AnalyticsConsentBanner } from "@/components/analytics/AnalyticsConsentBanner";
import { LandingCapture } from "@/components/layout/LandingCapture";
import { WebMcpTools } from "@/components/agent/WebMcpTools";
import "./globals.css";

// Google Analytics 4 measurement ID. Override per-environment with NEXT_PUBLIC_GA_ID.
const GA_MEASUREMENT_ID = siteConfig.gaMeasurementId;
// Launch-safe kill switch plus a production-only guard.
const GA_ENABLED =
  process.env.NODE_ENV === "production" &&
  siteConfig.analyticsEnabled &&
  !!GA_MEASUREMENT_ID;

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  // No canonical, URL or social title here: every route sets its own (through
  // pageMetadata or generateMetadata), and a page-specific value at this level
  // is inherited by any route that forgets to — a 404 included.
  ...socialDefaults,
  // Safari on iPhone shows its own App Store banner from this tag: "View", or
  // "Open" when the app is installed. Every route inherits it. No app-argument:
  // the app has no links that match a page here.
  ...(siteConfig.iosLive ? { itunes: { appId: siteConfig.appStoreId } } : null),
  // Icons are file-convention routes Next.js picks up on its own:
  // app/icon.svg (modern browsers), app/favicon.ico (crawlers and older
  // clients that request the path directly) and app/apple-icon.png (iOS
  // home screen). app/manifest.ts adds the rest. All regenerate from the
  // one mark via scripts/generate-icons.mjs.
};

export const viewport: Viewport = {
  themeColor: "#0a0d10",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // suppressHydrationWarning: FilterBoot (components/ui/FilterBoot.tsx) writes
    // data-filter onto <html> during parse on /games and /blog, before React
    // hydrates. This silences attribute diffs on <html> itself only — the
    // rest of the tree is still checked.
    <html lang="en" suppressHydrationWarning>
      <head />
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {/* Early in the tab order so a keyboard user meets the choice before
            the nav; it's fixed to the bottom of the screen visually. */}
        <AnalyticsConsentBanner
          enabled={GA_ENABLED}
          measurementId={GA_MEASUREMENT_ID}
        />
        <Nav />
        <main id="main">{children}</main>
        <Footer />
        <LandingCapture />
        {/* Read-only agent tools for WebMCP browsers; renders nothing. */}
        <WebMcpTools />
        <AnalyticsLoader
          enabled={GA_ENABLED}
          measurementId={GA_MEASUREMENT_ID}
          clarityProjectId={siteConfig.clarityProjectId}
        />
      </body>
    </html>
  );
}
