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

const MANAGED_SCRIPT_ATTR = "data-adsterra-managed";

function isProtectedSystemNode(node: Element): boolean {
  const id = node.id || "";
  if (id === "root" || id.startsWith("fire_app_check_")) return true;
  if (node.hasAttribute("data-vite-dev-id")) return true;
  if (node.classList?.contains("grecaptcha-badge")) return true;

  const tag = node.tagName.toLowerCase();
  if (tag === "iframe") {
    const src = node.getAttribute("src") || "";
    const title = (node.getAttribute("title") || "").toLowerCase();
    if (
      src.includes("google.com/recaptcha") ||
      src.includes("gstatic.com/recaptcha") ||
      title.includes("recaptcha")
    ) {
      return true;
    }
  }

  if (
    typeof node.querySelector === "function" &&
    node.querySelector(
      '.grecaptcha-badge, iframe[src*="google.com/recaptcha"], iframe[src*="gstatic.com/recaptcha"], iframe[title*="reCAPTCHA"]'
    )
  ) {
    return true;
  }

  return false;
}

function isAdsterraInjectedNode(node: Element): boolean {
  const tag = node.tagName.toLowerCase();
  if (isProtectedSystemNode(node)) return false;

  if (tag === "script") {
    const src = node.getAttribute("src") || "";
    return (
      node.hasAttribute(MANAGED_SCRIPT_ATTR) ||
      src === SOCIAL_BAR_SRC ||
      src === POPUNDER_SRC ||
      src.includes("predestineheadypleasure.com")
    );
  }

  // Only examine floating/overlay elements appended directly to document.body outside #root
  if (node.parentElement === document.body) {
    if (
      tag === "div" ||
      tag === "iframe" ||
      tag === "a" ||
      tag === "ins" ||
      tag === "section" ||
      tag === "aside" ||
      tag === "span"
    ) {
      return true;
    }
  }

  // Also catch any nested Adsterra Social Bar iframes/links outside #root
  if (
    !document.getElementById("root")?.contains(node) &&
    (tag === "iframe" || tag === "a")
  ) {
    const ref =
      node.getAttribute("src") ||
      node.getAttribute("href") ||
      "";
    if (ref.includes("predestineheadypleasure.com")) {
      return true;
    }
  }

  return false;
}

function cleanupInjectedBodyAds() {
  if (typeof document === "undefined") return;

  // Remove managed Social Bar & Popunder script tags so eligible routes can re-inject cleanly later
  document
    .querySelectorAll(
      `script[${MANAGED_SCRIPT_ATTR}="true"], script[src="${SOCIAL_BAR_SRC}"], script[src="${POPUNDER_SRC}"]`
    )
    .forEach((el) => {
      el.parentNode?.removeChild(el);
    });

  // Remove floating Social Bar containers, iframes, and Popunder overlay anchors appended to document.body
  Array.from(document.body.children).forEach((child) => {
    if (isAdsterraInjectedNode(child)) {
      child.parentNode?.removeChild(child);
    }
  });

  // Defensive pass for any ad-network iframes or fixed high-z-index wrappers outside #root
  document
    .querySelectorAll(
      'iframe[src*="predestineheadypleasure.com"], a[href*="predestineheadypleasure.com"]'
    )
    .forEach((el) => {
      const root = document.getElementById("root");
      if (!root || !root.contains(el)) {
        el.parentNode?.removeChild(el);
      }
    });
}

function injectScriptOnce(src: string) {
  if (typeof document === "undefined") return;
  if (document.querySelector(`script[src="${src}"]`)) return;

  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  script.setAttribute(MANAGED_SCRIPT_ATTR, "true");
  script.onerror = () => {
    // Silently handle load failure so website continues normally
  };
  document.body.appendChild(script);
}

export function ScriptManager() {
  const location = useLocation();
  const { settings, loaded } = useAdvertisementSettings();
  const isAgeGateActive = useAgeVerificationGate(location.pathname);

  const isExcluded =
    !ADSTERRA_ENABLED ||
    isAgeGateActive ||
    isPopunderOrSocialBarExcludedPath(location.pathname);

  useEffect(() => {
    if (isExcluded) {
      cleanupInjectedBodyAds();

      // Guard against async Adsterra timers re-appending Social Bar / Popunder nodes after SPA navigation
      if (typeof document !== "undefined" && document.body) {
        const observer = new MutationObserver((mutations) => {
          for (const mutation of mutations) {
            mutation.addedNodes.forEach((added) => {
              if (added instanceof Element && isAdsterraInjectedNode(added)) {
                added.parentNode?.removeChild(added);
              }
            });
          }
        });
        observer.observe(document.body, { childList: true });
        return () => observer.disconnect();
      }
      return;
    }

    if (!loaded) return;

    if (settings.socialBarEnabled) {
      injectScriptOnce(SOCIAL_BAR_SRC);
    }
    if (settings.popunderEnabled) {
      injectScriptOnce(POPUNDER_SRC);
    }
  }, [
    isExcluded,
    loaded,
    location.pathname,
    settings.socialBarEnabled,
    settings.popunderEnabled,
  ]);

  return null;
}
