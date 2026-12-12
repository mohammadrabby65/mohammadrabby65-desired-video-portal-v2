import { memo, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import {
  ADSTERRA_ENABLED,
  ADSTERRA_CONFIG,
  isAdExcludedPath,
  useAdvertisementSettings,
  useAgeVerificationGate,
} from "../../lib/adsterraConfig";

interface AdsterraNativeBannerProps {
  placement?: string;
  className?: string;
}

/**
 * AdsterraNativeBanner — Placement: NativeBanner_1 (ID: 30785664)
 * Injects the native invoke script alongside `<div id="container-6f198c1242ec9b64cc7ae9a88d475083">`
 * while preventing duplicate injection on the same page and honoring route/age-gate exclusions.
 */
export const AdsterraNativeBanner = memo(function AdsterraNativeBanner({
  placement = "default",
  className = "",
}: AdsterraNativeBannerProps) {
  const location = useLocation();
  const { settings, loaded } = useAdvertisementSettings();
  const isAgeGateActive = useAgeVerificationGate(location.pathname);
  const hostRef = useRef<HTMLDivElement>(null);

  const shouldRender =
    ADSTERRA_ENABLED &&
    loaded &&
    settings.nativeBannerEnabled &&
    !isAdExcludedPath(location.pathname) &&
    !isAgeGateActive;

  useEffect(() => {
    if (!shouldRender || !hostRef.current) return;

    const { src, containerId } = ADSTERRA_CONFIG.nativeBanner;
    const containerEl = document.getElementById(containerId);
    if (!containerEl) return;

    // Prevent duplicate script injection if already mounted on this page
    if (document.querySelector(`script[src="${src}"]`)) {
      return;
    }

    const script = document.createElement("script");
    script.async = true;
    script.setAttribute("data-cfasync", "false");
    script.src = src;
    script.onerror = () => {
      // Silently handle network failures or ad-blockers
    };

    hostRef.current.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [shouldRender, location.pathname]);

  if (!shouldRender) {
    return null;
  }

  return (
    <div
      ref={hostRef}
      data-adsterra-zone={ADSTERRA_CONFIG.nativeBanner.id}
      data-adsterra-name={ADSTERRA_CONFIG.nativeBanner.name}
      data-adsterra-placement={placement}
      className={`w-full ${className}`.trim()}
    >
      <div id={ADSTERRA_CONFIG.nativeBanner.containerId} />
    </div>
  );
});
