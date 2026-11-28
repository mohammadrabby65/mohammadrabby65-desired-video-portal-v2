/**
 * VAST 2.0 / 3.0 / 4.0 In-Stream Video Ad Parser & Tracker for ExoClick Zone 2 (6112678)
 *
 * Fetches and parses the ExoClick VAST XML (`https://s.magsrv.com/v1/vast.php?id=6112678`),
 * follows Wrapper `<VASTAdTagURI>` redirects (up to 3 hops), extracts playable HTML5
 * `<MediaFile>` sources (MP4/WebM), click-through URLs, skip offsets (default 5s), and
 * tracking beacons (impressions, start, quartiles, complete, skip, click, error).
 */

import { EXOCLICK_CONFIG } from "./exoclickConfig";

export interface VastTrackingEvents {
  impressions: string[];
  errors: string[];
  start: string[];
  firstQuartile: string[];
  midpoint: string[];
  thirdQuartile: string[];
  complete: string[];
  skip: string[];
  clickTracking: string[];
}

export interface VastLinearAd {
  mediaUrl: string;
  clickThroughUrl: string | null;
  skipDelaySeconds: number;
  durationSeconds: number;
  tracking: VastTrackingEvents;
}

function createEmptyTracking(): VastTrackingEvents {
  return {
    impressions: [],
    errors: [],
    start: [],
    firstQuartile: [],
    midpoint: [],
    thirdQuartile: [],
    complete: [],
    skip: [],
    clickTracking: [],
  };
}

function mergeTracking(
  target: VastTrackingEvents,
  source: VastTrackingEvents
): VastTrackingEvents {
  return {
    impressions: [...target.impressions, ...source.impressions],
    errors: [...target.errors, ...source.errors],
    start: [...target.start, ...source.start],
    firstQuartile: [...target.firstQuartile, ...source.firstQuartile],
    midpoint: [...target.midpoint, ...source.midpoint],
    thirdQuartile: [...target.thirdQuartile, ...source.thirdQuartile],
    complete: [...target.complete, ...source.complete],
    skip: [...target.skip, ...source.skip],
    clickTracking: [...target.clickTracking, ...source.clickTracking],
  };
}

/**
 * Parses HH:MM:SS(.mmm) or percentage into seconds.
 */
export function parseVastTimeOffset(
  raw: string | null | undefined,
  durationSeconds = 0
): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.endsWith("%")) {
    const pct = parseFloat(trimmed.slice(0, -1));
    if (Number.isFinite(pct) && pct >= 0 && durationSeconds > 0) {
      return Math.max(0, Math.round((pct / 100) * durationSeconds));
    }
    return null;
  }

  const parts = trimmed.split(":");
  if (parts.length === 3) {
    const h = parseInt(parts[0], 10) || 0;
    const m = parseInt(parts[1], 10) || 0;
    const s = parseFloat(parts[2]) || 0;
    const total = h * 3600 + m * 60 + s;
    return Number.isFinite(total) && total >= 0 ? Math.round(total) : null;
  }

  const numeric = parseFloat(trimmed);
  if (Number.isFinite(numeric) && numeric >= 0) {
    return Math.round(numeric);
  }
  return null;
}

function getElementsText(parent: Element | Document, tagName: string): string[] {
  const nodes = Array.from(parent.getElementsByTagName(tagName));
  return nodes
    .map((n) => (n.textContent || "").trim())
    .filter((val) => val.length > 0 && /^https?:\/\//i.test(val));
}

function extractTrackingFromScope(scope: Element | Document): VastTrackingEvents {
  const tracking = createEmptyTracking();
  tracking.impressions.push(...getElementsText(scope, "Impression"));
  tracking.errors.push(...getElementsText(scope, "Error"));
  tracking.clickTracking.push(...getElementsText(scope, "ClickTracking"));

  const trackingNodes = Array.from(scope.getElementsByTagName("Tracking"));
  for (const node of trackingNodes) {
    const eventName = (node.getAttribute("event") || "").trim();
    const url = (node.textContent || "").trim();
    if (!url || !/^https?:\/\//i.test(url)) continue;

    switch (eventName) {
      case "start":
      case "creativeView":
        tracking.start.push(url);
        break;
      case "firstQuartile":
        tracking.firstQuartile.push(url);
        break;
      case "midpoint":
        tracking.midpoint.push(url);
        break;
      case "thirdQuartile":
        tracking.thirdQuartile.push(url);
        break;
      case "complete":
        tracking.complete.push(url);
        break;
      case "skip":
        tracking.skip.push(url);
        break;
      default:
        break;
    }
  }

  return tracking;
}

/**
 * Fires VAST tracking URLs quietly in the background without blocking UI or throwing errors.
 */
export function fireVastBeacons(urls: string[]): void {
  if (typeof window === "undefined" || !Array.isArray(urls)) return;
  const uniqueUrls = Array.from(new Set(urls));
  for (const url of uniqueUrls) {
    if (!url || !/^https?:\/\//i.test(url)) continue;
    try {
      const img = new Image();
      img.referrerPolicy = "no-referrer-when-downgrade";
      img.src = url;
    } catch {
      // Ignore beacon errors
    }
  }
}

async function fetchVastXmlWithTimeout(
  url: string,
  timeoutMs: number
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      credentials: "omit",
      headers: {
        Accept: "application/xml, text/xml, */*",
      },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Parses a VAST XML string and resolves wrappers if needed.
 */
export async function resolveVastLinearAd(
  vastUrl: string = EXOCLICK_CONFIG.inStreamVast.vastUrl,
  maxWrapperDepth = 3
): Promise<VastLinearAd | null> {
  let currentUrl = vastUrl;
  let accumulatedTracking = createEmptyTracking();

  for (let depth = 0; depth <= maxWrapperDepth; depth++) {
    const xmlText = await fetchVastXmlWithTimeout(
      currentUrl,
      EXOCLICK_CONFIG.inStreamVast.fetchTimeoutMs
    );
    if (!xmlText || !xmlText.includes("<VAST")) {
      return null;
    }

    let xmlDoc: Document;
    try {
      const parser = new DOMParser();
      xmlDoc = parser.parseFromString(xmlText, "text/xml");
      if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
        return null;
      }
    } catch {
      return null;
    }

    const adElement = xmlDoc.getElementsByTagName("Ad")[0];
    if (!adElement) {
      // Empty VAST no-fill response
      return null;
    }

    const stepTracking = extractTrackingFromScope(adElement);
    accumulatedTracking = mergeTracking(accumulatedTracking, stepTracking);

    // Check if this is a Wrapper pointing to another VAST tag
    const wrapperElement = adElement.getElementsByTagName("Wrapper")[0];
    if (wrapperElement) {
      const nextTagUris = getElementsText(wrapperElement, "VASTAdTagURI");
      if (nextTagUris.length > 0) {
        currentUrl = nextTagUris[0];
        continue;
      }
      return null;
    }

    // Parse InLine Linear Creative
    const linearElement = adElement.getElementsByTagName("Linear")[0];
    if (!linearElement) {
      return null;
    }

    const durationText =
      linearElement.getElementsByTagName("Duration")[0]?.textContent || "";
    const durationSeconds = parseVastTimeOffset(durationText, 0) || 15;

    const skipOffsetAttr = linearElement.getAttribute("skipoffset");
    const parsedSkipOffset = parseVastTimeOffset(
      skipOffsetAttr,
      durationSeconds
    );
    // Respect ExoClick 5-second skip delay default
    const skipDelaySeconds =
      parsedSkipOffset !== null && parsedSkipOffset > 0
        ? parsedSkipOffset
        : EXOCLICK_CONFIG.inStreamVast.defaultSkipDelaySeconds;

    // Select best HTML5 playable MediaFile (prefer video/mp4 or video/webm)
    const mediaFileNodes = Array.from(
      linearElement.getElementsByTagName("MediaFile")
    );
    if (mediaFileNodes.length === 0) {
      return null;
    }

    interface CandidateMedia {
      url: string;
      type: string;
      width: number;
      bitrate: number;
    }

    const candidates: CandidateMedia[] = [];
    for (const node of mediaFileNodes) {
      const url = (node.textContent || "").trim();
      if (!url || !/^https?:\/\//i.test(url)) continue;
      const mime = (node.getAttribute("type") || "").toLowerCase();
      const apiFramework = (
        node.getAttribute("apiFramework") || ""
      ).toLowerCase();

      // Skip VPAID / Flash-only media files that cannot play in HTML5 <video>
      if (
        apiFramework === "vpaid" ||
        mime.includes("javascript") ||
        mime.includes("x-flv") ||
        mime.includes("shockwave-flash")
      ) {
        continue;
      }

      const isMp4 = mime.includes("mp4") || /\.mp4(\?|$)/i.test(url);
      const isWebm = mime.includes("webm") || /\.webm(\?|$)/i.test(url);
      if (isMp4 || isWebm || mime.startsWith("video/")) {
        candidates.push({
          url,
          type: isMp4 ? "video/mp4" : mime,
          width: parseInt(node.getAttribute("width") || "0", 10) || 0,
          bitrate: parseInt(node.getAttribute("bitrate") || "0", 10) || 0,
        });
      }
    }

    if (candidates.length === 0) {
      return null;
    }

    // Prefer MP4 and reasonable HD width (<= 1280px)
    candidates.sort((a, b) => {
      const aMp4 = a.type.includes("mp4") ? 1 : 0;
      const bMp4 = b.type.includes("mp4") ? 1 : 0;
      if (aMp4 !== bMp4) return bMp4 - aMp4;
      return b.width - a.width;
    });

    const chosenMediaUrl = candidates[0].url;
    const clickThroughUrls = getElementsText(linearElement, "ClickThrough");
    const clickThroughUrl =
      clickThroughUrls.length > 0 ? clickThroughUrls[0] : null;

    return {
      mediaUrl: chosenMediaUrl,
      clickThroughUrl,
      skipDelaySeconds,
      durationSeconds,
      tracking: accumulatedTracking,
    };
  }

  return null;
}
