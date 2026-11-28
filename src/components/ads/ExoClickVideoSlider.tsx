import { useEffect, useRef, memo } from "react";
import { useLocation } from "react-router-dom";
import {
  EXOCLICK_CONFIG,
  ensureExoClickProviderScript,
  triggerExoClickServe,
  useAdvertisementSettings,
} from "../../lib/exoclickConfig";

/**
 * ExoClick Zone 5 — DH Video Slider (Zone ID: 6112694)
 *
 * Exact official integration pattern:
 * <script async type="application/javascript" src="https://a.magsrv.com/ad-provider.js"></script>
 * <ins class="eas6a97888e31" data-zoneid="6112694"></ins>
 * <script>(AdProvider = window.AdProvider || []).push({"serve": {}});</script>
 *
 * - Default state: OFF (`exoVideoSliderEnabled: false`) until explicitly enabled in Admin Promotions.
 * - Mounted once globally inside public `Layout.tsx` (never inside `VideoPlayer.tsx` or on `/admin` routes).
 * - Deduplicates `<script src="https://a.magsrv.com/ad-provider.js">` globally and prevents duplicate
 *   `<ins class="eas6a97888e31" data-zoneid="6112694">` initialization across React re-renders and SPA navigation.
 */
export const ExoClickVideoSlider = memo(function ExoClickVideoSlider() {
  const { settings, loaded } = useAdvertisementSettings();
  const location = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  const isAdminRoute = location.pathname.startsWith("/admin");
  const isEnabled =
    loaded && Boolean(settings.exoVideoSliderEnabled) && !isAdminRoute;

  useEffect(() => {
    const container = containerRef.current;
    if (!isEnabled || !container) {
      initializedRef.current = false;
      if (container) {
        container.innerHTML = "";
      }
      return;
    }

    // Prevent duplicate <ins class="eas6a97888e31" data-zoneid="6112694"> in the DOM
    const existingIns = document.querySelector(
      `ins.${EXOCLICK_CONFIG.videoSlider.insClassName}[data-zoneid="${EXOCLICK_CONFIG.videoSlider.zoneId}"]`
    );
    if (initializedRef.current || existingIns) {
      return;
    }

    initializedRef.current = true;
    container.innerHTML = "";

    ensureExoClickProviderScript();

    const ins = document.createElement("ins");
    ins.className = EXOCLICK_CONFIG.videoSlider.insClassName;
    ins.setAttribute("data-zoneid", EXOCLICK_CONFIG.videoSlider.zoneId);
    container.appendChild(ins);

    triggerExoClickServe();

    return () => {
      initializedRef.current = false;
      if (container) {
        container.innerHTML = "";
      }
    };
  }, [isEnabled]);

  if (!isEnabled) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      data-exoclick-zone={EXOCLICK_CONFIG.videoSlider.zoneId}
      aria-hidden="true"
      className="pointer-events-auto max-w-full overflow-hidden"
    />
  );
});
