import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  ADSTERRA_ENABLED,
  ADSTERRA_CONFIG,
  isPopunderOrSocialBarExcludedPath,
  useAdvertisementSettings,
  useAgeVerificationGate,
} from "../../lib/adsterraConfig";

const SOCIAL_BAR_SRC = ADSTERRA_CONFIG.socialBar.src;
const POPUNDER_SRC = ADSTERRA_CONFIG.popunder.src;

function injectScriptOnce(src: string) {
  if (typeof document === "undefined") return;
  if (document.querySelector(`script[src="${src}"]`)) return;

  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  script.onerror = () => {
    // Silently handle load failure so website continues normally
  };
  document.body.appendChild(script);
}

export function ScriptManager() {
  const location = useLocation();
  const { settings, loaded } = useAdvertisementSettings();
  const isAgeGateActive = useAgeVerificationGate(location.pathname);

  useEffect(() => {
    if (!ADSTERRA_ENABLED || !loaded) return;
    if (isAgeGateActive) return;
    if (isPopunderOrSocialBarExcludedPath(location.pathname)) return;

    if (settings.socialBarEnabled) {
      injectScriptOnce(SOCIAL_BAR_SRC);
    }
    if (settings.popunderEnabled) {
      injectScriptOnce(POPUNDER_SRC);
    }
  }, [
    loaded,
    isAgeGateActive,
    location.pathname,
    settings.socialBarEnabled,
    settings.popunderEnabled,
  ]);

  return null;
}
