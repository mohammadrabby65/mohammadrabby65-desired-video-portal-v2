import { useEffect, useRef, useState, memo } from "react";
import {
  EXOCLICK_CONFIG,
  ensureExoClickProviderScript,
  triggerExoClickServe,
  useAdvertisementSettings,
} from "../../lib/exoclickConfig";

interface ExoClickMobileBannerProps {
  /** Unique placement identifier to prevent duplicate rendering in the same slot */
  placement?: string;
  className?: string;
}

/**
 * ExoClick Zone 1 — DH Mobile Banner 300x250 (Zone ID: 6112668)
 *
 * Exact integration pattern:
 * <script async type="application/javascript" src="https://a.magsrv.com/ad-provider.js"></script>
 * <ins class="eas6a97888e10" data-zoneid="6112668"></ins>
 * <script>(AdProvider = window.AdProvider || []).push({"serve": {}});</script>
 *
 * Renders only on mobile viewports (< 768px) and when `exoMobileBannerEnabled` is enabled.
 */
export const ExoClickMobileBanner = memo(function ExoClickMobileBanner({
  placement = "default",
  className = "",
}: ExoClickMobileBannerProps) {
  const { settings, loaded } = useAdvertisementSettings();
  const containerRef = useRef<HTMLDivElement>(null);
  const servedRef = useRef(false);

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(max-width: 767px)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(max-width: 767px)");
    const handleChange = (e: MediaQueryListEvent) => {
      setIsMobileViewport(e.matches);
    };
    setIsMobileViewport(mql.matches);
    mql.addEventListener("change", handleChange);
    return () => mql.removeEventListener("change", handleChange);
  }, []);

  const isEnabled = loaded && settings.exoMobileBannerEnabled && isMobileViewport;

  useEffect(() => {
    const container = containerRef.current;
    if (!isEnabled || !container) {
      servedRef.current = false;
      if (container) {
        container.innerHTML = "";
      }
      return;
    }

    if (servedRef.current) return;
    servedRef.current = true;

    container.innerHTML = "";
    ensureExoClickProviderScript();

    const ins = document.createElement("ins");
    ins.className = EXOCLICK_CONFIG.mobileBanner.insClassName;
    ins.setAttribute("data-zoneid", EXOCLICK_CONFIG.mobileBanner.zoneId);
    container.appendChild(ins);

    triggerExoClickServe();

    return () => {
      servedRef.current = false;
      if (container) {
        container.innerHTML = "";
      }
    };
  }, [isEnabled, placement]);

  if (!isEnabled) {
    return null;
  }

  return (
    <div
      data-exoclick-zone={EXOCLICK_CONFIG.mobileBanner.zoneId}
      data-placement={placement}
      aria-label="Sponsored Mobile Advertisement"
      className={`md:hidden w-full flex flex-col items-center justify-center overflow-hidden my-3 ${className}`}
    >
      <div className="w-[300px] max-w-full min-h-[250px] rounded-xl bg-neutral-900/50 border border-white/[0.06] flex items-center justify-center overflow-hidden">
        <div
          ref={containerRef}
          className="w-[300px] h-[250px] flex items-center justify-center overflow-hidden"
        />
      </div>
    </div>
  );
});
