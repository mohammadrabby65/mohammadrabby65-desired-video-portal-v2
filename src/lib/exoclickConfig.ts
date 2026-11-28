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

  /** Zone 4: DH Popunder (Official Inline popMagic Vendor Script) */
  popunder: {
    name: "DH Popunder",
    zoneId: "6112690",
    idzone: 6112690,
    adsHost: "a.pemsrv.com",
    syndicationHost: "s.pemsrv.com",
    frequencyCount: 2,
    frequencyPeriodMinutes: 60,
  },

  /** Zone 5: DH Video Slider */
  videoSlider: {
    name: "DH Video Slider",
    zoneId: "6112694",
    insClassName: "eas6a97888e31",
  },
} as const;

export interface AdvertisementSettingsData {
  // Preserved Adsterra settings
  socialBarEnabled: boolean;
  popunderEnabled: boolean;
  nativeBannerEnabled: boolean;
  // ExoClick zone controls (Zones 1-3 default true; Zones 4-5 default false until explicitly enabled)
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
  exoPopunderEnabled: false,
  exoVideoSliderEnabled: false,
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
        : false,
    exoVideoSliderEnabled:
      typeof raw?.exoVideoSliderEnabled === "boolean"
        ? raw.exoVideoSliderEnabled
        : false,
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

/**
 * Ensures `https://a.magsrv.com/ad-provider.js` is injected into the document
 * at most once globally across the entire SPA session.
 */
export function ensureExoClickProviderScript(): void {
  if (typeof document === "undefined") return;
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
