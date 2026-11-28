import { useEffect, useRef, memo } from "react";
import { useLocation } from "react-router-dom";
import {
  EXOCLICK_CONFIG,
  ensureExoClickProviderScript,
  installExoClickInPagePushMediaNormalizer,
  isVideoAssetUrl,
  resolveInPagePushFallbackImage,
  triggerExoClickServe,
  useAdvertisementSettings,
} from "../../lib/exoclickConfig";

function removeBodyInPagePushWidget(zoneId: string) {
  if (typeof document === "undefined") return;
  const bodyWidget = document.getElementById(`msg-ipp-${zoneId}`);
  if (bodyWidget) {
    bodyWidget.remove();
  }
}

/**
 * Inspects and hardens the rendered `#msg-ipp-6112680` DOM widget created by
 * ExoClick's official `in-page-push-notification.js` renderer:
 * 1. Suppresses literal `alt="Image"` text so browsers never display "Image" inside the thumbnail slot.
 * 2. Applies responsive thumbnail sizing (`96x96`, `object-fit: cover`).
 * 3. Replaces `.mp4`/video `src` attributes on `<img class="msg-ipp-image">` with the creative's
 *    original `data.image` URL from ExoClick's `/v1/api.php` payload.
 * 4. Handles image decode/network errors gracefully by trying the creative's fallback `data.image`
 *    once and hiding the broken image area (`display: none`) if the image genuinely fails.
 */
function guardInPagePushWidgetImages(zoneId: string) {
  if (typeof document === "undefined") return;
  const widget = document.getElementById(`msg-ipp-${zoneId}`);
  if (!widget) return;

  const titleEl = widget.querySelector(".msg-ipp-title, .exo-ipp-title");
  const titleText = titleEl?.textContent?.trim() || "";

  const thumbnailImgs = widget.querySelectorAll<HTMLImageElement>(
    "img.msg-ipp-image, img.exo-ipp-image"
  );

  thumbnailImgs.forEach((img) => {
    // 1. Remove visible "Image" alt text so broken-image alt text never renders visibly
    if (img.getAttribute("alt")) {
      img.setAttribute("alt", "");
    }

    // 2. Ensure proper thumbnail dimensions & responsive object-fit
    img.style.width = "96px";
    img.style.height = "96px";
    img.style.objectFit = "cover";
    img.style.flexShrink = "0";

    const currentSrc = img.getAttribute("src")?.trim() || "";

    // 3. If src is missing or points to an .mp4/.webm video file, swap to the creative's original image URL
    if (!currentSrc || isVideoAssetUrl(currentSrc)) {
      const fallbackUrl = resolveInPagePushFallbackImage(currentSrc, titleText);
      if (fallbackUrl && !isVideoAssetUrl(fallbackUrl)) {
        img.dataset.dhFallbackTried = "true";
        img.style.display = "block";
        img.setAttribute("src", fallbackUrl);
      } else {
        img.style.display = "none";
        return;
      }
    }

    const handleFailure = () => {
      const failedSrc = img.getAttribute("src")?.trim() || "";
      if (img.dataset.dhFallbackTried !== "true") {
        img.dataset.dhFallbackTried = "true";
        const fallbackUrl = resolveInPagePushFallbackImage(failedSrc, titleText);
        if (
          fallbackUrl &&
          fallbackUrl !== failedSrc &&
          !isVideoAssetUrl(fallbackUrl)
        ) {
          img.style.display = "block";
          img.setAttribute("src", fallbackUrl);
          return;
        }
      }
      // Hide broken image area cleanly without inventing an advertiser image
      img.style.display = "none";
    };

    if (img.dataset.dhIppBound !== "true") {
      img.dataset.dhIppBound = "true";
      img.addEventListener("load", () => {
        if (img.naturalWidth > 0) {
          img.style.display = "block";
        }
      });
      img.addEventListener("error", handleFailure);
    }

    // 4. If the image already finished loading in a broken state before listener attachment
    if (img.complete && img.naturalWidth === 0) {
      handleFailure();
    }
  });
}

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
  const location = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  const isAdminRoute = location.pathname.startsWith("/admin");
  const isEnabled =
    loaded && Boolean(settings.exoInPagePushEnabled) && !isAdminRoute;

  useEffect(() => {
    const container = containerRef.current;
    const zoneId = EXOCLICK_CONFIG.inPagePush.zoneId;
    if (!isEnabled || !container) {
      initializedRef.current = false;
      if (container) {
        container.innerHTML = "";
      }
      removeBodyInPagePushWidget(zoneId);
      return;
    }

    installExoClickInPagePushMediaNormalizer();

    const observer = new MutationObserver(() => {
      guardInPagePushWidgetImages(zoneId);
    });

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["src", "alt"],
      });
    }

    // Also guard any already-mounted widget
    guardInPagePushWidgetImages(zoneId);

    // Prevent duplicate <ins data-zoneid="6112680"> in the DOM
    const existingIns = document.querySelector(
      `ins.${EXOCLICK_CONFIG.inPagePush.insClassName}[data-zoneid="${zoneId}"]`
    );
    if (!initializedRef.current && !existingIns) {
      initializedRef.current = true;
      container.innerHTML = "";

      ensureExoClickProviderScript();

      const ins = document.createElement("ins");
      ins.className = EXOCLICK_CONFIG.inPagePush.insClassName;
      ins.setAttribute("data-zoneid", zoneId);
      container.appendChild(ins);

      triggerExoClickServe();
    }

    return () => {
      observer.disconnect();
      initializedRef.current = false;
      if (container) {
        container.innerHTML = "";
      }
      removeBodyInPagePushWidget(zoneId);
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
