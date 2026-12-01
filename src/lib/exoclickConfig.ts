/// <reference types="vite/client" />

/**
 * ExoClick Advertising Network Configuration & Shared Provider Loader
 *
 * Separate from Adsterra (`src/lib/adsterraConfig.ts`).
 * Manages ExoClick Zone IDs, VAST endpoint, provider script deduplication,
 * and shared advertisement settings state from Firestore (`settings/advertisements`).
 */

import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "./firebase";

declare global {
  interface Window {
    AdProvider?: Array<Record<string, unknown>>;
  }
}

export const EXOCLICK_CONFIG = {
  /** Shared ExoClick JavaScript Ad Provider script */
  providerScriptSrc: "https://a.magsrv.com/ad-provider.js",

  /** Zone 1: DH Mobile Banner 300x250 */
  mobileBanner: {
    name: "DH Mobile Banner 300x250",
    zoneId: "6112668",
    insClassName: "eas6a97888e10",
    width: 300,
    height: 250,
  },

  /** Zone 2: DH In-Stream Video Ads (VAST) */
  inStreamVast: {
    name: "DH In-Stream Video Ads",
    zoneId: "6112678",
    vastUrl: "https://s.magsrv.com/v1/vast.php?idzone=6112678",
    rawVastUrl: "https://s.magsrv.com/v1/vast.php?id=6112678",
    defaultSkipDelaySeconds: 5,
    fetchTimeoutMs: 5000,
  },

  /** Zone 3: DH In-Page Push Notifications */
  inPagePush: {
    name: "DH In-Page Push",
    zoneId: "6112680",
    insClassName: "eas6a97888e42",
  },

  /** Zone 4: DH Mobile Popunder (Official Inline popMagic Vendor Script — Zone 6112690) */
  popunder: {
    name: "DH Mobile Popunder",
    zoneId: "6112690",
    idzone: 6112690,
    adsHost: "a.pemsrv.com",
    syndicationHost: "s.pemsrv.com",
    frequencyCount: 2,
    frequencyPeriodMinutes: 60,
    mobileOnly: true,
    maxMobileViewportWidthPx: 767,
    allowedRoutePrefixes: ["/video/", "/category/", "/categories", "/tag/"],
    excludedExactRoutes: [
      "/",
      "/login",
      "/admin",
      "/admin/login",
      "/dmca",
      "/2257",
      "/privacy-policy",
    ],
    excludedRoutePrefixes: ["/admin", "/login", "/auth", "/page/"],
  },

  /** Zone 5: DH Video Slider */
  videoSlider: {
    name: "DH Video Slider",
    zoneId: "6112694",
    insClassName: "eas6a97888e31",
  },
} as const;

/**
 * Evaluates whether the current client device is a supported mobile phone.
 * Excludes desktop viewports (>= 768px) and tablet user-agents (iPad, Android tablets, etc.).
 */
export function isSupportedMobileDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }

  const ua = navigator.userAgent || "";
  // Explicitly exclude tablets (iPad, PlayBook, Silk, generic Tablet, or Android without 'Mobile')
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) {
    return false;
  }

  const maxMobileWidth = EXOCLICK_CONFIG.popunder.maxMobileViewportWidthPx;
  return window.matchMedia(`(max-width: ${maxMobileWidth}px)`).matches;
}

/**
 * Evaluates whether the current route is eligible for the ExoClick Mobile Popunder (Zone 6112690).
 *
 * Enabled only on public video and category/tag listing pages.
 * Strictly excluded on:
 * - Homepage ("/") and pagination aliases ("/page/*")
 * - Admin dashboard and admin routes ("/admin", "/admin/*")
 * - Login and authentication pages ("/admin/login", "/login", "/auth/*")
 * - Legal/compliance and utility routes
 */
export function isExoClickPopunderEligiblePath(pathname: string): boolean {
  if (!pathname || typeof pathname !== "string") {
    return false;
  }

  const normalized =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1).toLowerCase()
      : pathname.toLowerCase();

  // Strict exact-route exclusions (including Homepage "/")
  if (
    (EXOCLICK_CONFIG.popunder.excludedExactRoutes as readonly string[]).includes(
      normalized
    )
  ) {
    return false;
  }

  // Strict prefix exclusions (admin, login, auth, homepage pagination)
  for (const prefix of EXOCLICK_CONFIG.popunder.excludedRoutePrefixes) {
    const cleanPrefix = prefix.endsWith("/") ? prefix.slice(0, -1) : prefix;
    if (
      normalized === cleanPrefix ||
      normalized.startsWith(`${cleanPrefix}/`)
    ) {
      return false;
    }
  }

  // Eligible public video and category pages
  if (normalized.startsWith("/video/") && normalized.length > "/video/".length) {
    return true;
  }
  if (
    normalized.startsWith("/category/") &&
    normalized.length > "/category/".length
  ) {
    return true;
  }
  if (normalized === "/categories") {
    return true;
  }
  if (normalized.startsWith("/tag/") && normalized.length > "/tag/".length) {
    return true;
  }

  return false;
}

/**
 * Checks whether an age-verification screen or modal gate is currently active and uncompleted.
 */
export function isAgeVerificationGateActive(pathname?: string): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  if (pathname && pathname.toLowerCase().startsWith("/age-verification")) {
    return true;
  }

  const win = window as any;
  if (
    win.__AGE_VERIFICATION_ACTIVE__ === true ||
    win.__AGE_VERIFICATION_PENDING__ === true ||
    win.__AGE_GATE_OPEN__ === true
  ) {
    return true;
  }

  const activeGateEl = document.querySelector(
    '[data-age-verification="active"], [data-age-gate="open"], #age-verification-modal, .age-verification-modal'
  );
  return Boolean(activeGateEl);
}

export interface AdvertisementSettingsData {
  // Preserved Adsterra settings
  socialBarEnabled: boolean;
  popunderEnabled: boolean;
  nativeBannerEnabled: boolean;
  // ExoClick zone controls (Zones 1-5 default true; each independently manageable)
  exoMobileBannerEnabled: boolean;
  exoInStreamVastEnabled: boolean;
  exoInPagePushEnabled: boolean;
  exoPopunderEnabled: boolean;
  exoVideoSliderEnabled: boolean;
}

export const DEFAULT_ADVERTISEMENT_SETTINGS: AdvertisementSettingsData = {
  socialBarEnabled: false,
  popunderEnabled: false,
  nativeBannerEnabled: false,
  exoMobileBannerEnabled: true,
  exoInStreamVastEnabled: true,
  exoInPagePushEnabled: true,
  exoPopunderEnabled: true,
  exoVideoSliderEnabled: true,
};

let cachedSettings: AdvertisementSettingsData | null = null;
let inflightPromise: Promise<AdvertisementSettingsData> | null = null;
const subscribers = new Set<(settings: AdvertisementSettingsData) => void>();

export function normalizeAdvertisementSettings(
  raw?: Record<string, any> | null
): AdvertisementSettingsData {
  return {
    socialBarEnabled: Boolean(raw?.socialBarEnabled),
    popunderEnabled: Boolean(raw?.popunderEnabled),
    nativeBannerEnabled: Boolean(raw?.nativeBannerEnabled),
    exoMobileBannerEnabled:
      typeof raw?.exoMobileBannerEnabled === "boolean"
        ? raw.exoMobileBannerEnabled
        : true,
    exoInStreamVastEnabled:
      typeof raw?.exoInStreamVastEnabled === "boolean"
        ? raw.exoInStreamVastEnabled
        : true,
    exoInPagePushEnabled:
      typeof raw?.exoInPagePushEnabled === "boolean"
        ? raw.exoInPagePushEnabled
        : true,
    exoPopunderEnabled:
      typeof raw?.exoPopunderEnabled === "boolean"
        ? raw.exoPopunderEnabled
        : true,
    exoVideoSliderEnabled:
      typeof raw?.exoVideoSliderEnabled === "boolean"
        ? raw.exoVideoSliderEnabled
        : true,
  };
}

export function updateCachedAdvertisementSettings(
  next: AdvertisementSettingsData
) {
  cachedSettings = next;
  subscribers.forEach((cb) => cb(next));
}

export async function fetchAdvertisementSettings(
  forceRefresh = false
): Promise<AdvertisementSettingsData> {
  if (cachedSettings && !forceRefresh) {
    return cachedSettings;
  }
  if (inflightPromise && !forceRefresh) {
    return inflightPromise;
  }

  inflightPromise = (async () => {
    try {
      const docRef = doc(db, "settings", "advertisements");
      const snap = await getDoc(docRef);
      const normalized = snap.exists()
        ? normalizeAdvertisementSettings(snap.data())
        : { ...DEFAULT_ADVERTISEMENT_SETTINGS };
      cachedSettings = normalized;
      subscribers.forEach((cb) => cb(normalized));
      return normalized;
    } catch {
      const fallback = cachedSettings || { ...DEFAULT_ADVERTISEMENT_SETTINGS };
      cachedSettings = fallback;
      return fallback;
    } finally {
      inflightPromise = null;
    }
  })();

  return inflightPromise;
}

export function useAdvertisementSettings() {
  const [settings, setSettings] = useState<AdvertisementSettingsData>(
    () => cachedSettings || DEFAULT_ADVERTISEMENT_SETTINGS
  );
  const [loaded, setLoaded] = useState<boolean>(() => cachedSettings !== null);

  useEffect(() => {
    let mounted = true;
    const handleUpdate = (next: AdvertisementSettingsData) => {
      if (mounted) {
        setSettings(next);
        setLoaded(true);
      }
    };
    subscribers.add(handleUpdate);

    fetchAdvertisementSettings().then((resolved) => {
      if (mounted) {
        setSettings(resolved);
        setLoaded(true);
      }
    });

    return () => {
      mounted = false;
      subscribers.delete(handleUpdate);
    };
  }, []);

  return { settings, loaded };
}

const inPagePushImageByOptimumUrl = new Map<string, string>();
const inPagePushImageByTitle = new Map<string, string>();
let latestInPagePushCreativeImage: string | null = null;
let xhrNormalizerInstalled = false;

const VIDEO_ASSET_URL_REGEX = /\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i;

export function isVideoAssetUrl(url?: string | null): boolean {
  if (!url || typeof url !== "string") return false;
  return VIDEO_ASSET_URL_REGEX.test(url.trim());
}

/**
 * Resolves the original static/animated image URL (`data.image`) supplied by ExoClick's
 * `/v1/api.php` creative payload for Zone 6112680 when `data.optimum_image` is an `.mp4`
 * or fails to decode inside an `<img>` element.
 */
export function resolveInPagePushFallbackImage(
  currentSrc?: string | null,
  titleText?: string | null
): string | null {
  const trimmedSrc = typeof currentSrc === "string" ? currentSrc.trim() : "";
  if (trimmedSrc && inPagePushImageByOptimumUrl.has(trimmedSrc)) {
    const mapped = inPagePushImageByOptimumUrl.get(trimmedSrc) || null;
    if (mapped && mapped !== trimmedSrc) {
      return mapped;
    }
  }

  const trimmedTitle = typeof titleText === "string" ? titleText.trim() : "";
  if (trimmedTitle && inPagePushImageByTitle.has(trimmedTitle)) {
    const mapped = inPagePushImageByTitle.get(trimmedTitle) || null;
    if (mapped && mapped !== trimmedSrc) {
      return mapped;
    }
  }

  if (
    latestInPagePushCreativeImage &&
    latestInPagePushCreativeImage !== trimmedSrc
  ) {
    return latestInPagePushCreativeImage;
  }

  return null;
}

/**
 * Installs a lightweight XHR response normalizer for ExoClick's `s.magsrv.com/v1/api.php`.
 *
 * Root Cause Context:
 * For animated GIF In-Page Push creatives (such as "Join InstaCams", cid 7674830),
 * ExoClick's `/v1/api.php` returns both:
 *   - `data.image`: original `.gif` image URL (HTTP 200, `image/gif`)
 *   - `data.optimum_image`: transcoded `.mp4` video URL (HTTP 200, `video/mp4`)
 * However, ExoClick's official `in-page-push-notification.js` checks `MsgSupport.supported("webp")`
 * without checking if `optimum_image` is an `.mp4` video, and assigns `optimum_image` directly
 * to `<img class="msg-ipp-image" src="...mp4" alt="Image">`, which fails to decode in `<img>`.
 *
 * This normalizer records the creative's official `data.image` URL and normalizes
 * `data.optimum_image` to `data.image` ONLY for In-Page Push zones where `optimum_image`
 * is a video file and `image` is a valid image URL. All click URLs, impression beacons,
 * delays, capping, and other zones remain 100% untouched.
 */
export function installExoClickInPagePushMediaNormalizer(): void {
  if (typeof window === "undefined" || xhrNormalizerInstalled) return;
  if (typeof XMLHttpRequest === "undefined") return;
  xhrNormalizerInstalled = true;

  try {
    const proto = XMLHttpRequest.prototype;
    const nativeOpen = proto.open;
    const nativeSend = proto.send;
    const responseTextDescriptor = Object.getOwnPropertyDescriptor(
      proto,
      "responseText"
    );
    const nativeResponseTextGetter = responseTextDescriptor?.get;

    if (!nativeOpen || !nativeSend || !nativeResponseTextGetter) {
      return;
    }

    proto.open = function (
      method: string,
      url: string | URL,
      ...rest: any[]
    ): void {
      try {
        const urlStr = String(url || "");
        if (/magsrv\.com\/v1\/api\.php/i.test(urlStr)) {
          (this as any).__dhIsExoClickApi = true;
        }
      } catch {
        // Ignore inspection errors
      }
      return (nativeOpen as any).call(this, method, url, ...rest);
    };

    proto.send = function (body?: Document | XMLHttpRequestBodyInit | null): void {
      if ((this as any).__dhIsExoClickApi && !(this as any).__dhBoundExoApi) {
        (this as any).__dhBoundExoApi = true;
        try {
          let cachedNormalizedText: string | null = null;
          Object.defineProperty(this, "responseText", {
            configurable: true,
            get: () => {
              const rawText: string = nativeResponseTextGetter.call(this);
              if (this.readyState !== 4 || this.status !== 200 || !rawText) {
                return rawText;
              }
              if (cachedNormalizedText !== null) {
                return cachedNormalizedText;
              }
              try {
                const parsed = JSON.parse(rawText);
                let modified = false;
                if (parsed && Array.isArray(parsed.zones)) {
                  for (const zone of parsed.zones) {
                    const isInPagePush =
                      zone &&
                      (zone.type === "in_page_push_notification" ||
                        String(zone.idzone) ===
                          EXOCLICK_CONFIG.inPagePush.zoneId);
                    if (!isInPagePush || !zone.data) continue;

                    const rawImage =
                      typeof zone.data.image === "string"
                        ? zone.data.image.trim()
                        : "";
                    const rawOptimum =
                      typeof zone.data.optimum_image === "string"
                        ? zone.data.optimum_image.trim()
                        : "";
                    const rawTitle =
                      typeof zone.data.title === "string"
                        ? zone.data.title.trim()
                        : "";

                    if (rawImage && !isVideoAssetUrl(rawImage)) {
                      latestInPagePushCreativeImage = rawImage;
                      if (rawOptimum) {
                        inPagePushImageByOptimumUrl.set(rawOptimum, rawImage);
                      }
                      if (rawTitle) {
                        inPagePushImageByTitle.set(rawTitle, rawImage);
                      }

                      if (rawOptimum && isVideoAssetUrl(rawOptimum)) {
                        zone.data.optimum_image = rawImage;
                        modified = true;
                      }
                    }
                  }
                }
                cachedNormalizedText = modified
                  ? JSON.stringify(parsed)
                  : rawText;
                return cachedNormalizedText;
              } catch {
                cachedNormalizedText = rawText;
                return rawText;
              }
            },
          });
        } catch {
          // Fallback to native responseText if defineProperty is restricted
        }
      }
      return nativeSend.call(this, body);
    };
  } catch {
    // Ignore errors in non-standard environments
  }
}

if (typeof window !== "undefined") {
  installExoClickInPagePushMediaNormalizer();
}

/**
 * Ensures `https://a.magsrv.com/ad-provider.js` is injected into the document
 * at most once globally across the entire SPA session.
 */
export function ensureExoClickProviderScript(): void {
  if (typeof document === "undefined") return;
  installExoClickInPagePushMediaNormalizer();
  const src = EXOCLICK_CONFIG.providerScriptSrc;
  if (document.querySelector(`script[src="${src}"]`)) {
    return;
  }

  const script = document.createElement("script");
  script.async = true;
  script.type = "application/javascript";
  script.src = src;
  script.onerror = () => {
    // Silently handle network/adblocker error without breaking app execution
  };
  document.head.appendChild(script);
}

/**
 * Pushes a serve command to ExoClick's global `window.AdProvider` queue.
 */
export function triggerExoClickServe(): void {
  if (typeof window === "undefined") return;
  try {
    ensureExoClickProviderScript();
    window.AdProvider = window.AdProvider || [];
    window.AdProvider.push({ serve: {} });
  } catch {
    // Ignore errors if blocked by client browser extensions
  }
}
