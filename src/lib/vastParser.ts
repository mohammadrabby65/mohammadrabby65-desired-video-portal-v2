/// <reference types="vite/client" />

/**
 * VAST 2.0 / 3.0 / 4.0 / 4.2 In-Stream Video Ad Parser & Tracker for ExoClick Zone 2 (6112678)
 *
 * Fetches and parses the ExoClick VAST XML (`https://s.magsrv.com/v1/vast.php?idzone=6112678`),
 * normalizes `?id=` URLs to `?idzone=` (as required by ExoClick's `s.magsrv.com/v1/vast.php` endpoint),
 * follows Wrapper `<VASTAdTagURI>` redirects (up to 3 hops) with `credentials: "include"`
 * (falling back to `"omit"` if CORS requires it), extracts playable HTML5 `<MediaFile>` sources
 * (MP4/WebM), click-through URLs, skip offsets (default 5s), and tracking beacons (including
 * VAST 3.0/4.x `<Tracking event="progress" offset="...">` beacons used by ExoClick's `vregister.php`).
 */

import { EXOCLICK_CONFIG } from "./exoclickConfig";

export interface VastProgressTrackingEvent {
  url: string;
  offsetSeconds: number | null;
  offsetRatio: number | null;
  rawOffset: string;
}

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
  progress: VastProgressTrackingEvent[];
}

export interface VastLinearAd {
  mediaUrl: string;
  clickThroughUrl: string | null;
  displayUrl: string | null;
  skipDelaySeconds: number;
  durationSeconds: number;
  tracking: VastTrackingEvents;
}

const isDev = Boolean(import.meta.env?.DEV);

export function vastDebugLog(event: string, details?: Record<string, unknown>) {
  if (!isDev) return;
  if (details) {
    console.info(`[ExoClick VAST] ${event}`, details);
  } else {
    console.info(`[ExoClick VAST] ${event}`);
  }
}

/**
 * ExoClick's VAST endpoint (`https://s.magsrv.com/v1/vast.php`) requires `idzone=<zoneId>`
 * (passing only `?id=<zoneId>` returns HTTP 400 with an empty `<VAST version="3.0"/>`).
 * This helper normalizes any `s.magsrv.com/v1/vast.php?id=<zoneId>` URL to `?idzone=<zoneId>`.
 */
export function normalizeExoClickVastUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.hostname.endsWith("magsrv.com") &&
      parsed.pathname.includes("/vast.php")
    ) {
      const idParam = parsed.searchParams.get("id");
      const idzoneParam = parsed.searchParams.get("idzone");
      if (idParam && !idzoneParam) {
        parsed.searchParams.set("idzone", idParam);
        parsed.searchParams.delete("id");
      }
      return parsed.toString();
    }
  } catch {
    // Fallback to rawUrl if URL parsing fails
  }
  return rawUrl;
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
    progress: [],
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
    progress: [...target.progress, ...source.progress],
  };
}

/**
 * Parses HH:MM:SS(.mmm) or percentage into floating-point seconds.
 */
export function parseVastTimeOffsetPrecise(
  raw: string | null | undefined,
  durationSeconds = 0
): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.endsWith("%")) {
    const pct = parseFloat(trimmed.slice(0, -1));
    if (Number.isFinite(pct) && pct >= 0 && durationSeconds > 0) {
      return Math.max(0, (pct / 100) * durationSeconds);
    }
    return null;
  }

  const parts = trimmed.split(":");
  if (parts.length === 3) {
    const h = parseInt(parts[0], 10) || 0;
    const m = parseInt(parts[1], 10) || 0;
    const s = parseFloat(parts[2]) || 0;
    const total = h * 3600 + m * 60 + s;
    return Number.isFinite(total) && total >= 0 ? total : null;
  }

  const numeric = parseFloat(trimmed);
  if (Number.isFinite(numeric) && numeric >= 0) {
    return numeric;
  }
  return null;
}

/**
 * Parses HH:MM:SS(.mmm) or percentage into rounded integer seconds.
 */
export function parseVastTimeOffset(
  raw: string | null | undefined,
  durationSeconds = 0
): number | null {
  const precise = parseVastTimeOffsetPrecise(raw, durationSeconds);
  return precise !== null ? Math.round(precise) : null;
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
      case "progress": {
        const rawOffset = (node.getAttribute("offset") || "").trim();
        let offsetSeconds: number | null = null;
        let offsetRatio: number | null = null;

        if (rawOffset.endsWith("%")) {
          const pct = parseFloat(rawOffset.slice(0, -1));
          if (Number.isFinite(pct) && pct >= 0) {
            offsetRatio = Math.max(0, Math.min(1, pct / 100));
          }
        } else if (rawOffset) {
          offsetSeconds = parseVastTimeOffsetPrecise(rawOffset, 0);
        }

        // If offset attribute was omitted, inspect query param `progress=` (e.g. progress=25%25 or 00:00:10.000)
        if (offsetSeconds === null && offsetRatio === null) {
          try {
            const parsedUrl = new URL(url);
            const qpProgress = (parsedUrl.searchParams.get("progress") || "").trim();
            if (qpProgress.endsWith("%")) {
              const pct = parseFloat(qpProgress.slice(0, -1));
              if (Number.isFinite(pct) && pct >= 0) {
                offsetRatio = Math.max(0, Math.min(1, pct / 100));
              }
            } else if (qpProgress) {
              offsetSeconds = parseVastTimeOffsetPrecise(qpProgress, 0);
            }
          } catch {
            // Ignore URL parse error
          }
        }

        tracking.progress.push({
          url,
          offsetSeconds,
          offsetRatio,
          rawOffset,
        });
        break;
      }
      default:
        break;
    }
  }

  return tracking;
}

function sendSingleVastBeacon(url: string): void {
  try {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", url, true);
    xhr.withCredentials = true;
    xhr.onerror = () => {
      // Fallback for third-party non-ExoClick trackers that return wildcard CORS headers
      try {
        const retryXhr = new XMLHttpRequest();
        retryXhr.open("GET", url, true);
        retryXhr.withCredentials = false;
        retryXhr.onerror = () => {
          try {
            const img = new Image();
            img.referrerPolicy = "no-referrer-when-downgrade";
            img.src = url;
          } catch {
            // Ignore fallback error
          }
        };
        retryXhr.send();
      } catch {
        // Ignore retry error
      }
    };
    xhr.send();
  } catch {
    try {
      const img = new Image();
      img.referrerPolicy = "no-referrer-when-downgrade";
      img.src = url;
    } catch {
      // Ignore beacon errors
    }
  }
}

/**
 * Fires VAST tracking URLs using credentialed XMLHttpRequest (`withCredentials = true`),
 * matching ExoClick's official `AdLoader.trackImpression` implementation in `ad-provider.js`
 * so `s.magsrv.com/vregister.php` receives the syndication session cookies set by `vast.php`.
 */
export function fireVastBeacons(
  urls: string[],
  options?: { errorCode?: number }
): void {
  if (typeof window === "undefined" || !Array.isArray(urls)) return;
  const uniqueUrls = Array.from(new Set(urls));
  const errCodeStr = String(options?.errorCode ?? 405);

  for (const rawUrl of uniqueUrls) {
    if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) continue;
    const finalUrl = rawUrl
      .replace(/\[ERRORCODE\]/gi, errCodeStr)
      .replace(/%5BERRORCODE%5D/gi, errCodeStr);
    sendSingleVastBeacon(finalUrl);
  }
}

async function fetchVastXmlAttempt(
  url: string,
  credentialsMode: RequestCredentials,
  timeoutMs: number
): Promise<{ status: number; text: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      credentials: credentialsMode,
      headers: {
        Accept: "application/xml, text/xml, */*",
      },
    });
    const text = await res.text();
    return { status: res.status, text };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches VAST XML matching ExoClick's native `withCredentials = true` (`credentials: "include"`),
 * with automatic fallback to `credentials: "omit"` if a third-party wrapper server replies with
 * wildcard `Access-Control-Allow-Origin: *`.
 */
async function fetchVastXmlWithTimeout(
  url: string,
  timeoutMs: number,
  hopIndex: number
): Promise<string | null> {
  vastDebugLog("VAST request started", {
    hop: hopIndex,
    zoneId: EXOCLICK_CONFIG.inStreamVast.zoneId,
  });

  let result = await fetchVastXmlAttempt(url, "include", timeoutMs);
  if (!result) {
    result = await fetchVastXmlAttempt(url, "omit", timeoutMs);
  }

  if (!result) {
    vastDebugLog("HTTP response failed (network/CORS/timeout)", {
      hop: hopIndex,
    });
    return null;
  }

  vastDebugLog("HTTP response status", {
    hop: hopIndex,
    status: result.status,
    bytes: result.text.length,
  });

  if (result.status < 200 || result.status >= 300) {
    return null;
  }

  return result.text;
}

/**
 * Parses a VAST XML string and resolves wrappers (up to 3 redirects) into a playable linear ad.
 */
export async function resolveVastLinearAd(
  vastUrl: string = EXOCLICK_CONFIG.inStreamVast.vastUrl,
  maxWrapperDepth = 3
): Promise<VastLinearAd | null> {
  let currentUrl = normalizeExoClickVastUrl(vastUrl);
  let accumulatedTracking = createEmptyTracking();
  let inheritedSkipOffset: number | null = null;
  let inheritedClickThrough: string | null = null;

  for (let depth = 0; depth <= maxWrapperDepth; depth++) {
    const xmlText = await fetchVastXmlWithTimeout(
      currentUrl,
      EXOCLICK_CONFIG.inStreamVast.fetchTimeoutMs,
      depth
    );
    if (!xmlText || !xmlText.includes("<VAST")) {
      vastDebugLog("No-fill or non-VAST response fallback", { hop: depth });
      return null;
    }

    let xmlDoc: Document;
    try {
      const parser = new DOMParser();
      xmlDoc = parser.parseFromString(xmlText, "text/xml");
      if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
        vastDebugLog("VAST XML parse error fallback", { hop: depth });
        return null;
      }
    } catch {
      vastDebugLog("VAST DOMParser exception fallback", { hop: depth });
      return null;
    }

    const vastRoot = xmlDoc.getElementsByTagName("VAST")[0];
    const vastVersion = vastRoot?.getAttribute("version") || "unknown";

    const adElement = xmlDoc.getElementsByTagName("Ad")[0];
    if (!adElement) {
      // Empty VAST no-fill response (e.g., <VAST version="3.0"/>)
      vastDebugLog("VAST parsing result: empty <VAST/> no-fill fallback", {
        hop: depth,
        vastVersion,
      });
      return null;
    }

    const stepTracking = extractTrackingFromScope(adElement);
    accumulatedTracking = mergeTracking(accumulatedTracking, stepTracking);

    // Check if this is a Wrapper pointing to another VAST tag
    const wrapperElement = adElement.getElementsByTagName("Wrapper")[0];
    if (wrapperElement) {
      const wrapperClickThroughs = getElementsText(
        wrapperElement,
        "ClickThrough"
      );
      if (wrapperClickThroughs.length > 0) {
        inheritedClickThrough = wrapperClickThroughs[0];
      }

      const nextTagUris = getElementsText(wrapperElement, "VASTAdTagURI");
      if (nextTagUris.length > 0) {
        const nextUri = nextTagUris[0];
        // Check if Wrapper VASTAdTagURI carries skipOffset query parameter (e.g., skipOffset=00:00:05)
        try {
          const parsedNext = new URL(nextUri);
          const qpSkip =
            parsedNext.searchParams.get("skipOffset") ||
            parsedNext.searchParams.get("skipoffset");
          const parsedQpSkip = parseVastTimeOffset(qpSkip, 0);
          if (parsedQpSkip !== null && parsedQpSkip > 0) {
            inheritedSkipOffset = parsedQpSkip;
          }
        } catch {
          // Ignore URL parse error
        }
        vastDebugLog(
          "VAST parsing result: Wrapper resolved, following VASTAdTagURI",
          {
            hop: depth,
            vastVersion,
          }
        );
        currentUrl = nextUri;
        continue;
      }
      vastDebugLog("VAST Wrapper missing VASTAdTagURI fallback", {
        hop: depth,
      });
      return null;
    }

    // Parse InLine Linear Creative
    const linearElement = adElement.getElementsByTagName("Linear")[0];
    if (!linearElement) {
      vastDebugLog("VAST InLine missing Linear creative fallback", {
        hop: depth,
        vastVersion,
      });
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
    // Respect InLine skipoffset, Wrapper skipOffset, or ExoClick 5-second skip delay default
    const skipDelaySeconds =
      parsedSkipOffset !== null && parsedSkipOffset > 0
        ? parsedSkipOffset
        : inheritedSkipOffset !== null && inheritedSkipOffset > 0
          ? inheritedSkipOffset
          : EXOCLICK_CONFIG.inStreamVast.defaultSkipDelaySeconds;

    // Extract optional TitleCTA DisplayUrl from VAST Extensions (ExoClick VAST 4.2 extension)
    let displayUrl: string | null = null;
    const displayUrlNode = adElement.getElementsByTagName("DisplayUrl")[0];
    if (displayUrlNode && displayUrlNode.textContent) {
      const cleaned = displayUrlNode.textContent.trim();
      if (cleaned) displayUrl = cleaned;
    }

    // Select best HTML5 playable MediaFile (prefer video/mp4 or video/webm)
    const mediaFileNodes = Array.from(
      linearElement.getElementsByTagName("MediaFile")
    );
    if (mediaFileNodes.length === 0) {
      vastDebugLog("VAST Linear contains 0 MediaFile elements fallback", {
        hop: depth,
      });
      return null;
    }

    interface CandidateMedia {
      url: string;
      type: string;
      width: number;
      height: number;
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
          height: parseInt(node.getAttribute("height") || "0", 10) || 0,
          bitrate: parseInt(node.getAttribute("bitrate") || "0", 10) || 0,
        });
      }
    }

    if (candidates.length === 0) {
      vastDebugLog("No HTML5-compatible MP4/WebM MediaFile found fallback", {
        hop: depth,
        totalMediaFiles: mediaFileNodes.length,
      });
      return null;
    }

    // Prefer MP4 and reasonable HD width (<= 1280px)
    candidates.sort((a, b) => {
      const aMp4 = a.type.includes("mp4") ? 1 : 0;
      const bMp4 = b.type.includes("mp4") ? 1 : 0;
      if (aMp4 !== bMp4) return bMp4 - aMp4;
      return b.width - a.width;
    });

    const chosen = candidates[0];
    const linearClickThroughUrls = getElementsText(
      linearElement,
      "ClickThrough"
    );
    const adClickThroughUrls =
      linearClickThroughUrls.length > 0
        ? linearClickThroughUrls
        : getElementsText(adElement, "ClickThrough");
    const clickThroughUrl =
      adClickThroughUrls.length > 0
        ? adClickThroughUrls[0]
        : inheritedClickThrough;

    vastDebugLog("VAST parsing result & Media URL selection", {
      hop: depth,
      vastVersion,
      mediaType: chosen.type,
      dimensions: `${chosen.width}x${chosen.height}`,
      durationSeconds,
      skipDelaySeconds,
      hasClickThrough: Boolean(clickThroughUrl),
      impressionCount: accumulatedTracking.impressions.length,
      progressCount: accumulatedTracking.progress.length,
    });

    return {
      mediaUrl: chosen.url,
      clickThroughUrl,
      displayUrl,
      skipDelaySeconds,
      durationSeconds,
      tracking: accumulatedTracking,
    };
  }

  vastDebugLog("Max VAST wrapper redirect depth exceeded fallback", {
    maxWrapperDepth,
  });
  return null;
}
