import { useEffect, useRef, useState, memo } from "react";
import { useLocation } from "react-router-dom";
import {
  EXOCLICK_CONFIG,
  isAgeVerificationGateActive,
  isExoClickPopunderEligiblePath,
  isSupportedMobileDevice,
  useAdvertisementSettings,
} from "../../lib/exoclickConfig";
import { EXOCLICK_POPUNDER_6112690_SCRIPT } from "../../lib/exoclickPopunderScript";

declare global {
  interface Window {
    __EXOCLICK_POPUNDER_6112690_INITIALIZED__?: boolean;
  }
}

const POPUNDER_SCRIPT_SELECTOR =
  'script[data-exoclick-popunder-zone="6112690"]';
const POPUNDER_SUPPRESS_CLASS = "msg-native-widget-item";

/**
 * ExoClick Zone 4 — DH Mobile Popunder (Zone ID: 6112690)
 *
 * Targeting & Lifecycle Rules:
 * - Mobile devices only (`isSupportedMobileDevice()`: mobile viewport <= 767px, excluding desktop & tablets).
 * - Eligible public pages only: `/video/:slug`, `/category/:slug`, `/categories`, `/tag/:slug`.
 * - Strictly disabled on: Homepage (`/`), `/admin` and admin routes, `/admin/login`, `/login`,
 *   authentication screens, legal pages, and while any age-verification screen is active.
 * - Injects the exact official ExoClick inline `<script type="application/javascript">`
 *   (`popMagic.init(adConfig)` for Zone 6112690) at most once per page load when conditions are met.
 * - Toggles `msg-native-widget-item` on `document.documentElement` when navigating away from eligible
 *   routes in the SPA so `popMagic` never triggers on the Homepage or other excluded routes.
 */
export const ExoClickPopunder = memo(function ExoClickPopunder() {
  const { settings, loaded } = useAdvertisementSettings();
  const location = useLocation();
  const injectedRef = useRef(false);

  const [isMobileDevice, setIsMobileDevice] = useState<boolean>(() =>
    isSupportedMobileDevice()
  );
  const [isAgeGateActive, setIsAgeGateActive] = useState<boolean>(() =>
    isAgeVerificationGateActive(location.pathname)
  );

  // Track mobile viewport / device status
  useEffect(() => {
    if (typeof window === "undefined") return;
    const maxW = EXOCLICK_CONFIG.popunder.maxMobileViewportWidthPx;
    const mql = window.matchMedia(`(max-width: ${maxW}px)`);
    const updateMobileStatus = () => {
      setIsMobileDevice(isSupportedMobileDevice());
    };
    updateMobileStatus();
    mql.addEventListener("change", updateMobileStatus);
    return () => mql.removeEventListener("change", updateMobileStatus);
  }, []);

  // Track age-verification state across route changes and DOM / custom events
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    const checkAgeGate = () => {
      setIsAgeGateActive(isAgeVerificationGateActive(location.pathname));
    };
    checkAgeGate();

    window.addEventListener("age-verification-complete", checkAgeGate);
    window.addEventListener("storage", checkAgeGate);

    const observer = new MutationObserver(() => {
      checkAgeGate();
    });
    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        attributes: true,
        attributeFilter: ["data-age-verification", "data-age-gate", "class"],
      });
    }

    return () => {
      window.removeEventListener("age-verification-complete", checkAgeGate);
      window.removeEventListener("storage", checkAgeGate);
      observer.disconnect();
    };
  }, [location.pathname]);

  const isEligibleRoute = isExoClickPopunderEligiblePath(location.pathname);

  const isEnabled =
    loaded &&
    Boolean(settings.exoPopunderEnabled) &&
    isMobileDevice &&
    isEligibleRoute &&
    !isAgeGateActive;

  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined") {
      return;
    }

    const rootEl = document.documentElement;

    if (!isEnabled) {
      // If popMagic was initialized earlier in the SPA session on an eligible mobile page
      // and the visitor navigated to an excluded page (e.g., Homepage "/" or desktop resize),
      // suppress popMagic click/touch triggers on this route using its native exclusion class.
      if (
        injectedRef.current ||
        window.__EXOCLICK_POPUNDER_6112690_INITIALIZED__
      ) {
        rootEl.classList.add(POPUNDER_SUPPRESS_CLASS);
      }
      return;
    }

    // Eligible mobile route: allow popMagic to operate normally
    rootEl.classList.remove(POPUNDER_SUPPRESS_CLASS);

    // Prevent duplicate initialization across React re-renders or SPA route navigation
    if (
      injectedRef.current ||
      window.__EXOCLICK_POPUNDER_6112690_INITIALIZED__ ||
      document.querySelector(POPUNDER_SCRIPT_SELECTOR) ||
      document.getElementById("popmagicldr")
    ) {
      injectedRef.current = true;
      window.__EXOCLICK_POPUNDER_6112690_INITIALIZED__ = true;
      return;
    }

    // Non-blocking injection so initial page render, thumbnails, and video playback are not delayed
    const timerId = window.setTimeout(() => {
      if (
        injectedRef.current ||
        window.__EXOCLICK_POPUNDER_6112690_INITIALIZED__ ||
        document.querySelector(POPUNDER_SCRIPT_SELECTOR) ||
        document.getElementById("popmagicldr")
      ) {
        return;
      }

      injectedRef.current = true;
      window.__EXOCLICK_POPUNDER_6112690_INITIALIZED__ = true;

      const script = document.createElement("script");
      script.type = "application/javascript";
      script.setAttribute(
        "data-exoclick-popunder-zone",
        EXOCLICK_CONFIG.popunder.zoneId
      );
      script.text = EXOCLICK_POPUNDER_6112690_SCRIPT;
      document.body.appendChild(script);
    }, 0);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [isEnabled]);

  return null;
});
