"use client";

/**
 * The download row: Google Play and App Store pills with brand glyphs and a
 * two-line label. Size variant controls height (hero = 58, final CTA = 60).
 *
 * Both link to the live listings, in code in lib/siteConfig.ts. Google Play's
 * link also carries the landing's dictionary campaign as Play's install
 * referrer when there is one. The App Store link is an Apple campaign link,
 * labeled with that campaign or, without one, "website".
 *
 * The App Store link follows siteConfig.iosLive. If the listing is ever taken
 * down, false turns its slot back into a "Coming soon to the App Store" tile:
 * not a link, not a badge.
 *
 * `destination_configured: false` on store_button_click means a store link
 * isn't a real URL: a misconfiguration worth alerting on.
 */

import { useEffect, useState } from "react";
import { siteConfig } from "@/lib/siteConfig";
import { landingAttribution } from "@/lib/attribution";
import { appStoreCampaignUrl, playStoreUrl } from "@/lib/campaigns";
import { track } from "@/lib/analytics";
import { storeButtonsCopy as copy } from "@/lib/content/nav";
import styles from "./StoreButtons.module.css";

function AppleGlyph({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      style={{ display: "block", flex: "0 0 auto" }}
    >
      <path d="M16.7 12.7c0-2 1.6-3 1.7-3.1-1-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7-1.3 0-2.6.8-3.3 2-1.4 2.4-.4 6 1 8 .7 1 1.4 2 2.4 2 1 0 1.3-.6 2.5-.6 1.2 0 1.5.6 2.5.6 1 0 1.7-.9 2.3-1.9.7-1.1 1-2.2 1-2.3-.1 0-2-.8-2-3.1zM14.8 6.5c.5-.7.9-1.6.8-2.5-.8 0-1.8.5-2.4 1.2-.5.6-1 1.5-.8 2.4.9.1 1.8-.4 2.4-1.1z" />
    </svg>
  );
}

function GooglePlayGlyph({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      style={{ display: "block", flex: "0 0 auto" }}
    >
      <path
        d="M3.6 2.3a1.5 1.5 0 0 0-.5 1.1v17.2c0 .5.2.9.5 1.1l9.1-9.7L3.6 2.3z"
        fill="#34d399"
      />
      <path d="M16.9 8.5 13 12l3.9 3.5 3.8-2.2c.9-.5.9-1.8 0-2.3l-3.8-2.5z" fill="#fbbf24" />
      <path d="M3.6 2.3 12.7 12l4.2-3.5L6.3 1.9c-1-.5-2-.3-2.7.4z" fill="#60a5fa" />
      <path d="M3.6 21.7c.7.7 1.7.9 2.7.4l10.6-6.6L12.7 12 3.6 21.7z" fill="#fb7185" />
    </svg>
  );
}

/** The App Store link for a landing with no campaign, which the server renders. */
const APP_STORE_HREF = appStoreCampaignUrl(
  siteConfig.appStoreUrl,
  siteConfig.appStoreProviderToken,
);

type StoreButtonsProps = {
  size?: "md" | "lg";
  align?: "start" | "center";
  className?: string;
};

export function StoreButtons({
  size = "md",
  align = "start",
  className,
}: StoreButtonsProps) {
  const placement = size === "lg" ? "final_cta" : "hero";
  const iosReady = siteConfig.iosLive;
  // The server renders links with no campaign; after hydration a landing that
  // came with a dictionary campaign (the table tent's QR, a profile link)
  // adds it as Play's install referrer and Apple's campaign label
  // (lib/campaigns.ts playStoreUrl and appStoreCampaignUrl).
  const [playHref, setPlayHref] = useState<string>(siteConfig.googlePlayUrl);
  const [appStoreHref, setAppStoreHref] = useState<string>(APP_STORE_HREF);
  useEffect(() => {
    const landing = landingAttribution();
    setPlayHref(playStoreUrl(siteConfig.googlePlayUrl, landing));
    setAppStoreHref(
      appStoreCampaignUrl(
        siteConfig.appStoreUrl,
        siteConfig.appStoreProviderToken,
        landing,
      ),
    );
  }, []);
  const external = (href: string) => href.startsWith("http");
  const onStoreClick = (store: "app_store" | "google_play", href: string) => {
    track("store_button_click", {
      store,
      placement,
      destination_configured: external(href),
    });
  };
  const buttonClass = `${styles.button} ${size === "lg" ? styles.lg : ""}`;
  const appStoreLink = (
    <a
      href={appStoreHref}
      className={buttonClass}
      aria-label={copy.appStore.label}
      onClick={() => onStoreClick("app_store", appStoreHref)}
      {...(external(appStoreHref)
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
    >
      <AppleGlyph size={size === "lg" ? 25 : 24} />
      <span className={styles.label}>
        <span className={styles.labelTop}>{copy.appStore.top}</span>{" "}
        <span className={styles.labelMain}>{copy.appStore.main}</span>
      </span>
    </a>
  );
  return (
    <div className={`${styles.row} ${align === "center" ? styles.rowCenter : ""} ${className ?? ""}`}>
      <div className={`${styles.group} ${align === "center" ? styles.center : ""}`}>
        {/* A store that works comes first: without a live App Store listing
            its tile follows Google Play, so on a phone, where the two stack,
            the link is the one on top. */}
        {iosReady ? appStoreLink : null}
        <a
          href={playHref}
          className={buttonClass}
          aria-label={copy.googlePlay.label}
          onClick={() => onStoreClick("google_play", playHref)}
          {...(external(playHref)
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
        >
          <GooglePlayGlyph size={size === "lg" ? 23 : 22} />
          <span className={styles.label}>
            <span className={styles.labelTop}>{copy.googlePlay.top}</span>{" "}
            <span className={styles.labelMain}>{copy.googlePlay.main}</span>
          </span>
        </a>
        {iosReady ? null : (
          <div className={`${buttonClass} ${styles.soon}`}>
            <AppleGlyph size={size === "lg" ? 25 : 24} />
            <span className={styles.label}>
              <span className={styles.labelTop}>{copy.appStoreSoon.top}</span>{" "}
              <span className={styles.labelMain}>{copy.appStoreSoon.main}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
