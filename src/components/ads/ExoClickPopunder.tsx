import { useEffect, useRef, memo } from "react";
import { useLocation } from "react-router-dom";
import {
  EXOCLICK_CONFIG,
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

/**
 * ExoClick Zone 4 — DH Popunder (Zone ID: 6112690)
 *
 * - Default state: OFF (`exoPopunderEnabled: false`) until explicitly enabled in Admin Promotions.
 * - Never loads on `/admin` routes.
 * - Injects the complete official ExoClick inline `<script type="application/javascript">`
 *   (`popMagic.init(adConfig)`) at most once per page load when enabled.
 * - Does not attach custom React click listeners; preserves official ExoClick trigger & capping (2 / 60m).
 */
export const ExoClickPopunder = memo(function ExoClickPopunder() {
  const { settings, loaded } = useAdvertisementSettings();
  const location = useLocation();
  const injectedRef = useRef(false);

  const isAdminRoute = location.pathname.startsWith("/admin");
  const isEnabled =
    loaded && Boolean(settings.exoPopunderEnabled) && !isAdminRoute;

  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined") {
      return;
    }

    if (!isEnabled) {
      return;
    }

    // Prevent duplicate initialization across React re-renders or SPA route navigation
    if (
      injectedRef.current ||
      window.__EXOCLICK_POPUNDER_6112690_INITIALIZED__ ||
      document.querySelector(POPUNDER_SCRIPT_SELECTOR)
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
  }, [isEnabled]);

  return null;
});
