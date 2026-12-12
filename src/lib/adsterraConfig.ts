/// <reference types="vite/client" />

/**
 * Centralized Adsterra Advertisement Configuration & Feature Toggle (desiredhub.xyz)
 *
 * Adsterra is enabled by default via `ADSTERRA_DEFAULT_ENABLED = true` so all verified
 * desiredhub.xyz placements work out-of-the-box without requiring `VITE_ADSTERRA_ENABLED`.
 * Explicitly setting `VITE_ADSTERRA_ENABLED=false` (or "0") still pauses all Adsterra ads.
 */

import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "./firebase";

const ADSTERRA_DEFAULT_ENABLED = true;

function resolveAdsterraEnabled(): boolean {
  const envValue = import.meta.env.VITE_ADSTERRA_ENABLED;
  if (typeof envValue === "string") {
    const normalized = envValue.trim().toLowerCase();
    if (normalized === "true" || normalized === "1") return true;
    if (normalized === "false" || normalized === "0") return false;
  }
  return ADSTERRA_DEFAULT_ENABLED;
}

export const ADSTERRA_ENABLED: boolean = resolveAdsterraEnabled();

export const ADSTERRA_CONFIG = {
  /** Popunder_1 (ID: 30316609) */
  popunder: {
    name: "Popunder_1",
    id: "30316609",
    src: "https://predestineheadypleasure.com/46/fb/02/46fb02b7663603a5ec0e75ce574d43f4.js",
  },
  /** SocialBar_1 (ID: 30316637) */
  socialBar: {
    name: "SocialBar_1",
    id: "30316637",
    src: "https://predestineheadypleasure.com/a8/c5/ae/a8c5ae6b95183bffe51c005c71b9acfd.js",
  },
  /** NativeBanner_1 (ID: 30785664) */
  nativeBanner: {
    name: "NativeBanner_1",
    id: "30785664",
    key: "6f198c1242ec9b64cc7ae9a88d475083",
    containerId: "container-6f198c1242ec9b64cc7ae9a88d475083",
    src: "https://predestineheadypleasure.com/6f198c1242ec9b64cc7ae9a88d475083/invoke.js",
  },
  /** 320x50_1 (ID: 31244280) */
  banner320x50: {
    name: "320x50_1",
    id: "31244280",
    key: "50852686dec83b5570037d76992663e4",
    width: 320,
    height: 50,
    src: "https://predestineheadypleasure.com/50852686dec83b5570037d76992663e4/invoke.js",
  },
  /** 300x250_1 (ID: 30673196) */
  banner300x250: {
    name: "300x250_1",
    id: "30673196",
    key: "6b2ec9be5bbd699983d1904e1c8dc370",
    width: 300,
    height: 250,
    src: "https://predestineheadypleasure.com/6b2ec9be5bbd699983d1904e1c8dc370/invoke.js",
  },
  /** smart-link-3352536 (ID: 30373289) */
  smartlink: {
    name: "smart-link-3352536",
    id: "30373289",
    url: "https://predestineheadypleasure.com/wbunjk6rq?key=53693a97cb2d7fe1805610bc89cca2ab",
  },
  // Backwards-compatible convenience aliases
  socialBarSrc:
    "https://predestineheadypleasure.com/a8/c5/ae/a8c5ae6b95183bffe51c005c71b9acfd.js",
  popunderSrc:
    "https://predestineheadypleasure.com/46/fb/02/46fb02b7663603a5ec0e75ce574d43f4.js",
  smartlinkUrl:
    "https://predestineheadypleasure.com/wbunjk6rq?key=53693a97cb2d7fe1805610bc89cca2ab",
} as const;

const GLOBAL_EXCLUDED_EXACT_ROUTES = [
  "/login",
  "/admin",
  "/admin/login",
  "/dmca",
  "/2257",
  "/privacy-policy",
] as const;

const GLOBAL_EXCLUDED_PREFIXES = [
  "/admin",
  "/login",
  "/auth",
  "/age-verification",
] as const;

/**
 * Returns true if ads are globally prohibited on this pathname
 * (admin, login/auth, legal pages, or age-verification routes).
 */
export function isAdExcludedPath(pathname: string): boolean {
  if (!pathname || typeof pathname !== "string") {
    return true;
  }

  const normalized =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1).toLowerCase()
      : pathname.toLowerCase();

  if ((GLOBAL_EXCLUDED_EXACT_ROUTES as readonly string[]).includes(normalized)) {
    return true;
  }

  for (const prefix of GLOBAL_EXCLUDED_PREFIXES) {
    if (normalized === prefix || normalized.startsWith(`${prefix}/`)) {
      return true;
    }
  }

  return false;
}

/**
 * Popunder and Social Bar are additionally excluded on Homepage ("/" and "/page/*")
 * to preserve the homepage Popunder/Social Bar exclusion rules.
 */
export function isPopunderOrSocialBarExcludedPath(pathname: string): boolean {
  if (isAdExcludedPath(pathname)) {
    return true;
  }

  const normalized =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1).toLowerCase()
      : pathname.toLowerCase();

  if (normalized === "/" || normalized === "" || normalized.startsWith("/page/")) {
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

/**
 * Hook that tracks whether any age-verification modal/gate is active on the page.
 */
export function useAgeVerificationGate(pathname: string): boolean {
  const [isActive, setIsActive] = useState<boolean>(() =>
    isAgeVerificationGateActive(pathname)
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    const checkGate = () => {
      setIsActive(isAgeVerificationGateActive(pathname));
    };
    checkGate();

    window.addEventListener("age-verification-complete", checkGate);
    window.addEventListener("storage", checkGate);

    const observer = new MutationObserver(() => {
      checkGate();
    });
    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        attributes: true,
        attributeFilter: ["data-age-verification", "data-age-gate", "class"],
      });
    }

    return () => {
      window.removeEventListener("age-verification-complete", checkGate);
      window.removeEventListener("storage", checkGate);
      observer.disconnect();
    };
  }, [pathname]);

  return isActive;
}

export interface AdvertisementSettingsData {
  socialBarEnabled: boolean;
  popunderEnabled: boolean;
  nativeBannerEnabled: boolean;
  banner320x50Enabled: boolean;
  banner300x250Enabled: boolean;
  smartlinkEnabled: boolean;
}

export const DEFAULT_ADVERTISEMENT_SETTINGS: AdvertisementSettingsData = {
  socialBarEnabled: true,
  popunderEnabled: true,
  nativeBannerEnabled: true,
  banner320x50Enabled: true,
  banner300x250Enabled: true,
  smartlinkEnabled: true,
};

let cachedSettings: AdvertisementSettingsData | null = null;
let inflightPromise: Promise<AdvertisementSettingsData> | null = null;
const subscribers = new Set<(settings: AdvertisementSettingsData) => void>();

export function normalizeAdvertisementSettings(
  raw?: Record<string, any> | null
): AdvertisementSettingsData {
  return {
    socialBarEnabled:
      typeof raw?.socialBarEnabled === "boolean" ? raw.socialBarEnabled : true,
    popunderEnabled:
      typeof raw?.popunderEnabled === "boolean" ? raw.popunderEnabled : true,
    nativeBannerEnabled:
      typeof raw?.nativeBannerEnabled === "boolean"
        ? raw.nativeBannerEnabled
        : true,
    banner320x50Enabled:
      typeof raw?.banner320x50Enabled === "boolean"
        ? raw.banner320x50Enabled
        : true,
    banner300x250Enabled:
      typeof raw?.banner300x250Enabled === "boolean"
        ? raw.banner300x250Enabled
        : true,
    smartlinkEnabled:
      typeof raw?.smartlinkEnabled === "boolean" ? raw.smartlinkEnabled : true,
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
