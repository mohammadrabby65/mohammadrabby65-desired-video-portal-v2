import { useEffect, useRef, memo } from "react";
import {
  EXOCLICK_CONFIG,
  ensureExoClickProviderScript,
  triggerExoClickServe,
  useAdvertisementSettings,
} from "../../lib/exoclickConfig";

/**
 * ExoClick Zone 3 — DH In-Page Push (Zone ID: 6112680)
 *
 * Exact integration pattern:
 * <script async type="application/javascript" src="https://a.magsrv.com/ad-provider.js"></script>
 * <ins class="eas6a97888e42" data-zoneid="6112680"></ins>
 * <script>(AdProvider = window.AdProvider || []).push({"serve": {}});</script>
 *
 * Mounted once globally inside public `Layout.tsx` so it never duplicates across routes
 * or interferes with admin routes. Does not request browser push permissions.
 */
export const ExoClickInPagePush = memo(function ExoClickInPagePush() {
  const { settings, loaded } = useAdvertisementSettings();
  const containerRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  const isEnabled = loaded && settings.exoInPagePushEnabled;

  useEffect(() => {
    const container = containerRef.current;
    if (!isEnabled || !container) {
      initializedRef.current = false;
      if (container) {
        container.innerHTML = "";
      }
      return;
    }

    // Prevent duplicate <ins data-zoneid="6112680"> in the DOM
    const existingIns = document.querySelector(
      `ins.${EXOCLICK_CONFIG.inPagePush.insClassName}[data-zoneid="${EXOCLICK_CONFIG.inPagePush.zoneId}"]`
    );
    if (initializedRef.current || existingIns) {
      return;
    }

    initializedRef.current = true;
    container.innerHTML = "";

    ensureExoClickProviderScript();

    const ins = document.createElement("ins");
    ins.className = EXOCLICK_CONFIG.inPagePush.insClassName;
    ins.setAttribute("data-zoneid", EXOCLICK_CONFIG.inPagePush.zoneId);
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
      data-exoclick-zone={EXOCLICK_CONFIG.inPagePush.zoneId}
      aria-hidden="true"
      className="pointer-events-auto"
    />
  );
});
