import React, { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  PictureInPicture,
  AlertCircle,
  RotateCcw,
  ExternalLink,
  SkipForward,
} from "lucide-react";
import { useTimelinePreview } from "./useTimelinePreview";
import { TimelinePreview } from "./TimelinePreview";
import {
  EXOCLICK_CONFIG,
  fetchAdvertisementSettings,
} from "../../lib/exoclickConfig";
import {
  VastLinearAd,
  resolveVastLinearAd,
  fireVastBeacons,
  vastDebugLog,
} from "../../lib/vastParser";

interface VideoPlayerProps {
  videoId?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  previewStoryboardUrl?: string;
  previewStoryboardData?: {
    interval: number;
    rows: number;
    cols: number;
    width: number;
    height: number;
  };
  previewVttUrl?: string;
}

export function VideoPlayer({
  videoUrl,
  thumbnailUrl,
  videoId,
  previewStoryboardUrl,
  previewStoryboardData,
  previewVttUrl,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const adVideoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const accumulatedPlayTime = useRef(0);
  const lastTimeRef = useRef(0);
  const viewReported = useRef(false);
  const triedProxyRef = useRef(false);
  const [retryKey, setRetryKey] = useState(0);

  // ExoClick Zone 2 (6112678) VAST Pre-Roll State
  const vastAttemptedRef = useRef(false);
  const vastProgressFiredRef = useRef<Set<number>>(new Set());
  const vastQuartilesFiredRef = useRef<{
    impression: boolean;
    start: boolean;
    firstQuartile: boolean;
    midpoint: boolean;
    thirdQuartile: boolean;
    complete: boolean;
  }>({
    impression: false,
    start: false,
    firstQuartile: false,
    midpoint: false,
    thirdQuartile: false,
    complete: false,
  });
  const [activeVastAd, setActiveVastAd] = useState<VastLinearAd | null>(null);
  const [isVastFetching, setIsVastFetching] = useState(false);
  const [isVastPlaying, setIsVastPlaying] = useState(false);
  const [vastCurrentTime, setVastCurrentTime] = useState(0);
  const [vastDuration, setVastDuration] = useState(0);
  const [isVastMuted, setIsVastMuted] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSettings, setShowSettings] = useState(false);

  const [showPoster, setShowPoster] = useState(true);
  const [playError, setPlayError] = useState(false);

  useEffect(() => {
    accumulatedPlayTime.current = 0;
    lastTimeRef.current = 0;
    viewReported.current = false;
    triedProxyRef.current = false;
    vastAttemptedRef.current = false;
    vastProgressFiredRef.current.clear();
    setActiveVastAd(null);
    setIsVastFetching(false);
    setIsVastPlaying(false);
    setVastCurrentTime(0);
    setVastDuration(0);
    setIsPlaying(false);
    setCurrentTime(0);
    setShowPoster(true);
    setPlayError(false);
    if (videoRef.current) {
      try {
        videoRef.current.pause();
      } catch {
        // Ignore pause errors
      }
    }
  }, [videoId, videoUrl, retryKey]);

  const [isDragging, setIsDragging] = useState(false);
  const [dragPos, setDragPos] = useState(0); // 0 to 1
  const [hoverPos, setHoverPos] = useState(0); // 0 to 1
  const [isHovering, setIsHovering] = useState(false);
  const [previewEnabled, setPreviewEnabled] = useState(false);

  const [hlsLevels, setHlsLevels] = useState<any[]>([]);
  const [currentLevel, setCurrentLevel] = useState<number>(-1); // -1 is Auto

  const activePreviewPos = isDragging ? dragPos : hoverPos;
  const isPreviewActive = (isDragging || isHovering) && duration > 0;
  const activePreviewTime = activePreviewPos * duration;

  const timelinePreview = useTimelinePreview({
    videoUrl,
    duration,
    activeTime: activePreviewTime,
    isActive: isPreviewActive,
    enabled: previewEnabled && !showPoster && duration > 0,
    previewStoryboardUrl,
    previewStoryboardData,
    previewVttUrl,
  });

  // Setup HLS or Native player
  useEffect(() => {
    if (!videoUrl || !videoRef.current) return;

    const video = videoRef.current;
    setError("");
    setLoading(true);
    setPreviewEnabled(false);

    const isM3U8 = videoUrl.includes(".m3u8");

    const handleLoadedMetadata = () => {
      setLoading(false);
      setError("");
      if (Number.isFinite(video.duration) && video.duration > 0) {
        setDuration(video.duration);
      }
      const savedTime = localStorage.getItem(`vid_time_${videoUrl}`);
      if (savedTime) {
        const parsed = parseFloat(savedTime);
        if (Number.isFinite(parsed) && parsed >= 0) {
          video.currentTime = parsed;
        }
      }
    };

    const handleCanPlay = () => {
      setLoading(false);
      setError("");
      if (Number.isFinite(video.duration) && video.duration > 0) {
        setDuration(video.duration);
      }
    };

    const handleError = () => {
      setLoading(false);
      setError("Unable to stream video from host source");
    };

    if (isM3U8 && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hlsRef.current = hls;

      hls.loadSource(videoUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (event, data) => {
        setHlsLevels(data.levels);
        setLoading(false);
        setError("");
        // Load saved time
        const savedTime = localStorage.getItem(`vid_time_${videoUrl}`);
        if (savedTime) {
          const parsed = parseFloat(savedTime);
          if (Number.isFinite(parsed) && parsed >= 0) {
            video.currentTime = parsed;
          }
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (event, data) => {
        setCurrentLevel(data.level);
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              hls.destroy();
              setError("A fatal playback error occurred");
              setLoading(false);
              break;
          }
        }
      });
    } else {
      // Native HLS (Safari) or standard MP4
      video.addEventListener("loadedmetadata", handleLoadedMetadata);
      video.addEventListener("canplay", handleCanPlay);
      video.addEventListener("error", handleError);

      video.src = videoUrl;
      video.load();
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("error", handleError);
    };
  }, [videoUrl, retryKey]);

  // Save progress periodically
  useEffect(() => {
    const interval = setInterval(() => {
      if (videoRef.current && currentTime > 0) {
        localStorage.setItem(`vid_time_${videoUrl}`, currentTime.toString());
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [currentTime, videoUrl]);

  const startMainVideoPlayback = async () => {
    if (!videoRef.current) return;
    try {
      setPreviewEnabled(true);
      if (!videoRef.current.src && !videoUrl.includes(".m3u8")) {
        videoRef.current.src = videoUrl;
        videoRef.current.load();
      }
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        await playPromise;
      }
      setShowPoster(false);
      setIsPlaying(true);
    } catch {
      setPlayError(true);
    }
  };

  const evaluateVastProgressBeacons = (
    ad: VastLinearAd,
    currentSeconds: number,
    durationSeconds: number,
    isCompleted = false
  ) => {
    if (!vastQuartilesFiredRef.current.impression && currentSeconds > 0) {
      vastQuartilesFiredRef.current.impression = true;
      fireVastBeacons(ad.tracking.impressions);
    }
    if (!vastQuartilesFiredRef.current.start && currentSeconds > 0) {
      vastQuartilesFiredRef.current.start = true;
      fireVastBeacons(ad.tracking.start);
    }

    if (durationSeconds > 0) {
      const ratio = isCompleted ? 1 : currentSeconds / durationSeconds;
      if (ratio >= 0.25 && !vastQuartilesFiredRef.current.firstQuartile) {
        vastQuartilesFiredRef.current.firstQuartile = true;
        fireVastBeacons(ad.tracking.firstQuartile);
      }
      if (ratio >= 0.5 && !vastQuartilesFiredRef.current.midpoint) {
        vastQuartilesFiredRef.current.midpoint = true;
        fireVastBeacons(ad.tracking.midpoint);
      }
      if (ratio >= 0.75 && !vastQuartilesFiredRef.current.thirdQuartile) {
        vastQuartilesFiredRef.current.thirdQuartile = true;
        fireVastBeacons(ad.tracking.thirdQuartile);
      }
    }

    if (Array.isArray(ad.tracking.progress)) {
      ad.tracking.progress.forEach((prog, idx) => {
        if (vastProgressFiredRef.current.has(idx)) return;
        let shouldFire = false;
        if (prog.offsetSeconds !== null) {
          if (
            currentSeconds >= prog.offsetSeconds ||
            (isCompleted &&
              durationSeconds > 0 &&
              prog.offsetSeconds <= durationSeconds + 1)
          ) {
            shouldFire = true;
          }
        } else if (prog.offsetRatio !== null && durationSeconds > 0) {
          const ratio = isCompleted ? 1 : currentSeconds / durationSeconds;
          if (ratio >= prog.offsetRatio) {
            shouldFire = true;
          }
        }
        if (shouldFire) {
          vastProgressFiredRef.current.add(idx);
          fireVastBeacons([prog.url]);
        }
      });
    }
  };

  const finishVastPreRollAndPlayMain = (wasSkipped = false) => {
    if (activeVastAd) {
      if (wasSkipped) {
        fireVastBeacons(activeVastAd.tracking.skip);
      } else {
        const dur =
          adVideoRef.current &&
          Number.isFinite(adVideoRef.current.duration) &&
          adVideoRef.current.duration > 0
            ? adVideoRef.current.duration
            : activeVastAd.durationSeconds || 15;
        evaluateVastProgressBeacons(activeVastAd, dur, dur, true);
        if (!vastQuartilesFiredRef.current.complete) {
          vastQuartilesFiredRef.current.complete = true;
          fireVastBeacons(activeVastAd.tracking.complete);
        }
      }
    }
    if (adVideoRef.current) {
      try {
        adVideoRef.current.pause();
        adVideoRef.current.removeAttribute("src");
        adVideoRef.current.load();
      } catch {
        // Ignore cleanup errors
      }
    }
    setActiveVastAd(null);
    setIsVastPlaying(false);
    setVastCurrentTime(0);
    setVastDuration(0);
    void startMainVideoPlayback();
  };

  const handlePosterPlayClick = async () => {
    if (!videoRef.current || isVastFetching) return;
    setPlayError(false);
    setError("");
    setPreviewEnabled(true);

    // Trigger ExoClick Zone 2 (6112678) VAST Pre-Roll once per video load when enabled
    if (!vastAttemptedRef.current) {
      vastAttemptedRef.current = true;
      setIsVastFetching(true);
      try {
        const adSettings = await fetchAdvertisementSettings();
        if (adSettings.exoInStreamVastEnabled) {
          const vastAd = await resolveVastLinearAd(
            EXOCLICK_CONFIG.inStreamVast.vastUrl
          );
          if (vastAd && vastAd.mediaUrl) {
            vastProgressFiredRef.current.clear();
            vastQuartilesFiredRef.current = {
              impression: false,
              start: false,
              firstQuartile: false,
              midpoint: false,
              thirdQuartile: false,
              complete: false,
            };
            setVastCurrentTime(0);
            setVastDuration(vastAd.durationSeconds || 15);
            setIsVastMuted(isMuted);
            setIsVastPlaying(false);
            setActiveVastAd(vastAd);
            setShowPoster(false);
            setIsVastFetching(false);
            return;
          } else {
            vastDebugLog("No-fill fallback: starting main video immediately");
          }
        }
      } catch {
        vastDebugLog(
          "Ad playback error during VAST fetch: falling back to main video"
        );
      }
      setIsVastFetching(false);
    }

    await startMainVideoPlayback();
  };

  // Start VAST ad playback when activeVastAd mounts, with 12s watchdog fallback
  useEffect(() => {
    if (!activeVastAd || !adVideoRef.current) return;
    const adEl = adVideoRef.current;
    let started = false;

    const watchdog = setTimeout(() => {
      if (!started) {
        vastDebugLog(
          "Ad playback error: 12s watchdog timeout, falling back to main video"
        );
        fireVastBeacons(activeVastAd.tracking.errors, { errorCode: 402 });
        finishVastPreRollAndPlayMain(false);
      }
    }, 12000);

    const handleAdPlaying = () => {
      started = true;
      setIsVastPlaying(true);
      clearTimeout(watchdog);
      vastDebugLog("Ad playback started", {
        durationSeconds: activeVastAd.durationSeconds,
        skipDelaySeconds: activeVastAd.skipDelaySeconds,
        muted: adEl.muted,
      });
      if (!vastQuartilesFiredRef.current.impression) {
        vastQuartilesFiredRef.current.impression = true;
        fireVastBeacons(activeVastAd.tracking.impressions);
      }
      if (!vastQuartilesFiredRef.current.start) {
        vastQuartilesFiredRef.current.start = true;
        fireVastBeacons(activeVastAd.tracking.start);
      }
    };

    const handleAdPause = () => {
      if (adEl.ended) {
        setIsVastPlaying(false);
      }
    };

    adEl.addEventListener("playing", handleAdPlaying);
    adEl.addEventListener("pause", handleAdPause);
    adEl.muted = isVastMuted;

    let rafId: number | null = null;
    const syncProgress = () => {
      if (adVideoRef.current) {
        const cur = adVideoRef.current.currentTime;
        const dur =
          Number.isFinite(adVideoRef.current.duration) &&
          adVideoRef.current.duration > 0
            ? adVideoRef.current.duration
            : activeVastAd.durationSeconds || 15;
        if (Number.isFinite(cur) && cur >= 0) {
          setVastCurrentTime(cur);
          if (cur > 0 && !adVideoRef.current.paused) {
            if (!started) {
              started = true;
              clearTimeout(watchdog);
            }
            setIsVastPlaying(true);
            evaluateVastProgressBeacons(activeVastAd, cur, dur, false);
          }
        }
        if (Number.isFinite(dur) && dur > 0) {
          setVastDuration(dur);
        }
      }
      rafId = requestAnimationFrame(syncProgress);
    };
    rafId = requestAnimationFrame(syncProgress);

    const playAttempt = adEl.play();
    if (playAttempt !== undefined) {
      playAttempt.catch(() => {
        // Retry muted if browser blocked unmuted playback
        adEl.muted = true;
        setIsVastMuted(true);
        adEl.play().catch(() => {
          clearTimeout(watchdog);
          vastDebugLog(
            "Ad playback error: autoplay blocked even when muted, falling back to main video"
          );
          fireVastBeacons(activeVastAd.tracking.errors, { errorCode: 405 });
          finishVastPreRollAndPlayMain(false);
        });
      });
    }

    return () => {
      clearTimeout(watchdog);
      if (rafId !== null) cancelAnimationFrame(rafId);
      adEl.removeEventListener("playing", handleAdPlaying);
      adEl.removeEventListener("pause", handleAdPause);
    };
  }, [activeVastAd]);

  const handleVastTimeUpdate = () => {
    if (!adVideoRef.current || !activeVastAd) return;
    const current = adVideoRef.current.currentTime;
    const dur =
      Number.isFinite(adVideoRef.current.duration) &&
      adVideoRef.current.duration > 0
        ? adVideoRef.current.duration
        : activeVastAd.durationSeconds || 15;

    setVastCurrentTime(current);
    setVastDuration(dur);
    evaluateVastProgressBeacons(activeVastAd, current, dur, false);
  };

  const togglePlay = async () => {
    if (activeVastAd || isVastFetching) return;
    if (!vastAttemptedRef.current && !isPlaying) {
      await handlePosterPlayClick();
      return;
    }
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        try {
          setPreviewEnabled(true);
          const playPromise = videoRef.current.play();
          if (playPromise !== undefined) {
            await playPromise;
          }
          setShowPoster(false);
          setIsPlaying(true);
        } catch (err) {
          setPlayError(true);
        }
      }
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      setCurrentTime(current);
      if (Number.isFinite(videoRef.current.duration) && videoRef.current.duration > 0) {
        setDuration(videoRef.current.duration);
      }

      if (videoId && !viewReported.current && !videoRef.current.paused) {
        const diff = current - lastTimeRef.current;
        if (diff > 0 && diff < 1.0) {
          accumulatedPlayTime.current += diff;
        }
        if (accumulatedPlayTime.current >= 4) {
          viewReported.current = true;

          const storageKey = `viewed_${videoId}`;
          const lastViewedStr = localStorage.getItem(storageKey);
          const now = Date.now();
          let shouldReport = true;
          if (lastViewedStr) {
            const lastViewed = parseInt(lastViewedStr, 10);
            if (!isNaN(lastViewed) && now - lastViewed < 24 * 60 * 60 * 1000) {
              shouldReport = false;
            }
          }

          if (shouldReport) {
            fetch(`/api/video/${videoId}/view`, { method: "POST" })
              .then((res) => {
                if (res.ok) {
                  localStorage.setItem(storageKey, now.toString());
                } else {
                  viewReported.current = false;
                }
              })
              .catch((err) => {
                console.error("View reporting failed", err);
                viewReported.current = false;
              });
          }
        }
      }
      lastTimeRef.current = current;
    }
  };

  // Dragging & Hover logic on timeline
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (progressRef.current && videoRef.current) {
      setPreviewEnabled(true);
      setShowControls(true);
      if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is not supported for synthetic events
      }
      setIsDragging(true);
      const rect = progressRef.current.getBoundingClientRect();
      const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      setDragPos(pos);
      setHoverPos(pos);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (progressRef.current) {
      setPreviewEnabled(true);
      setShowControls(true);
      const rect = progressRef.current.getBoundingClientRect();
      const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      if (isDragging) {
        setDragPos(pos);
        setHoverPos(pos);
      } else {
        setHoverPos(pos);
        setIsHovering(true);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging && progressRef.current && videoRef.current) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      setIsDragging(false);
      if (e.pointerType === "touch") {
        setIsHovering(false);
      }
      const rect = progressRef.current.getBoundingClientRect();
      const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const targetTime = pos * duration;
      if (Number.isFinite(targetTime) && targetTime >= 0) {
        videoRef.current.currentTime = targetTime;
        setCurrentTime(targetTime);
      }
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      setIsDragging(false);
    }
    setIsHovering(false);
  };

  const handlePointerLeave = () => {
    if (!isDragging) {
      setIsHovering(false);
    }
  };

  const formatTime = (time: number) => {
    if (!Number.isFinite(time) || isNaN(time) || time < 0) return "0:00";
    const totalSeconds = Math.floor(time);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
      return `${hours}:${minutes < 10 ? "0" : ""}${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
    }
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      setIsMuted(val === 0);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      const newMuted = !isMuted;
      videoRef.current.muted = newMuted;
      setIsMuted(newMuted);
      if (newMuted) setVolume(0);
      else setVolume(1);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => {
        console.error("Error attempting to enable fullscreen:", err);
      });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const togglePiP = async () => {
    if (videoRef.current) {
      try {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else {
          await videoRef.current.requestPictureInPicture();
        }
      } catch (err) {
        console.error("PiP error:", err);
      }
    }
  };

  const changeQuality = (level: number) => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = level;
      setCurrentLevel(level);
      setShowSettings(false);
    }
  };

  const changeSpeed = (rate: number) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
      setPlaybackRate(rate);
      setShowSettings(false);
    }
  };

  const controlsTimeout = useRef<NodeJS.Timeout | null>(null);

  const handleMouseMove = () => {
    setPreviewEnabled(true);
    setShowControls(true);
    if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    if (isPlaying && !isDragging && !isHovering) {
      controlsTimeout.current = setTimeout(() => setShowControls(false), 3000);
    }
  };

  const handleMouseLeave = () => {
    if (isPlaying && !isDragging) {
      setIsHovering(false);
      setShowControls(false);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const handleRetry = () => {
    setError("");
    setLoading(true);
    setPlayError(false);
    triedProxyRef.current = false;
    setRetryKey((prev) => prev + 1);
  };

  const playbackProgressPercent =
    duration > 0
      ? Math.max(0, Math.min(100, (isDragging ? dragPos * 100 : (currentTime / duration) * 100)))
      : 0;

  const hoverGhostPercent =
    isPreviewActive ? Math.max(0, Math.min(100, activePreviewPos * 100)) : 0;

  return (
    <div
      ref={containerRef}
      className="video-player-container relative w-full aspect-video bg-black rounded-xl sm:rounded-2xl overflow-hidden shadow-2xl border border-neutral-700 group"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onContextMenu={(e) => e.preventDefault()}
    >
      {error && (
        <div className="absolute inset-0 z-40 bg-neutral-950/95 flex flex-col items-center justify-center p-6 text-center backdrop-blur-md">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center mb-3 text-primary">
            <AlertCircle className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={1.9} />
          </div>
          <h3 className="text-neutral-50 font-semibold text-sm sm:text-base mb-1">
            Playback Notice
          </h3>
          <p className="text-neutral-400 text-xs sm:text-sm max-w-md mb-4 sm:mb-5">
            {error}
          </p>
          <button
            onClick={handleRetry}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-pure-white rounded-full text-xs sm:text-sm font-semibold transition-all shadow-lg shadow-primary/20 active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={1.9} />
            <span>Retry Playback</span>
          </button>
        </div>
      )}
      {loading && !playError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950/85 z-10 backdrop-blur-xs transition-opacity duration-300" aria-label="Loading video">
          <div className="relative flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 mb-4 sm:mb-5">
            {/* Expanding Pulse Rings */}
            <div className="absolute inset-0 rounded-full border border-primary/60 animate-desired-ring-1"></div>
            <div className="absolute inset-0 rounded-full border border-primary/40 animate-desired-ring-2"></div>
            <div className="absolute inset-0 rounded-full border border-primary/20 animate-desired-ring-3"></div>
            
            {/* Rotating Progress Ring */}
            <div className="absolute -inset-2 rounded-full border border-transparent border-t-primary/80 border-l-primary/30 animate-desired-spin"></div>
            
            {/* Center Play Emblem */}
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 bg-primary rounded-full flex items-center justify-center shadow-[0_0_24px_rgba(229,9,36,0.55)] animate-desired-glow">
              <Play className="w-5 h-5 sm:w-6 sm:h-6 text-pure-white fill-pure-white translate-x-0.5" strokeWidth={1.9} />
            </div>
          </div>
          
          <div className="flex flex-col items-center gap-1">
            <span className="text-neutral-50/90 text-[10px] sm:text-xs font-bold tracking-[0.18em] uppercase">
              Loading Video
            </span>
            <div className="flex gap-1 text-primary text-sm leading-none">
              <span className="animate-desired-dot-1">•</span>
              <span className="animate-desired-dot-2">•</span>
              <span className="animate-desired-dot-3">•</span>
            </div>
          </div>
        </div>
      )}

      <video
        ref={videoRef}
        className="w-full h-full"
        onTimeUpdate={handleTimeUpdate}
        onPlay={() => {
          setIsPlaying(true);
          setPreviewEnabled(true);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setShowPoster(true);
        }}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
        onClick={togglePlay}
        controlsList="nodownload"
        disablePictureInPicture={false}
      />

      {showPoster && (
        <div
          className="absolute inset-0 z-30 cursor-pointer group/poster overflow-hidden bg-neutral-950"
          onClick={handlePosterPlayClick}
        >
          {thumbnailUrl && (
            <img
              src={thumbnailUrl}
              alt="Video poster"
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover/poster:scale-[1.02]"
              referrerPolicy="no-referrer"
            />
          )}

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="w-15 h-15 sm:w-20 sm:h-20 bg-primary group-hover/poster:bg-primary-hover text-pure-white rounded-full flex items-center justify-center shadow-[0_8px_28px_rgba(229,9,36,0.5)] border border-pure-white/25 transition-all duration-200 group-hover/poster:scale-105 group-active/poster:scale-95">
              {isVastFetching ? (
                <div className="w-7 h-7 sm:w-9 sm:h-9 border-3 border-pure-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Play className="w-7 h-7 sm:w-9 sm:h-9 translate-x-0.5" fill="currentColor" strokeWidth={1.9} />
              )}
            </div>
            {playError && (
              <div className="mt-4 sm:mt-5 px-4 sm:px-5 py-2 bg-neutral-950/90 backdrop-blur-md text-neutral-50 text-xs sm:text-sm rounded-full font-semibold border border-primary/50 tracking-wide shadow-lg">
                Tap to Play Again
              </div>
            )}
          </div>
        </div>
      )}

      {/* ExoClick Zone 2 (6112678) In-Stream VAST Pre-Roll Overlay */}
      {activeVastAd && (
        <div
          data-exoclick-vast-zone={EXOCLICK_CONFIG.inStreamVast.zoneId}
          className="absolute inset-0 z-35 bg-black flex flex-col justify-between overflow-hidden"
        >
          {activeVastAd.clickThroughUrl &&
          /^https?:\/\//i.test(activeVastAd.clickThroughUrl) ? (
            <a
              href={isVastPlaying ? activeVastAd.clickThroughUrl : undefined}
              target="_blank"
              rel="noopener noreferrer"
              data-vast-video-clickthrough="true"
              aria-label={
                activeVastAd.displayUrl
                  ? `Visit Advertiser (${activeVastAd.displayUrl})`
                  : "Visit Advertiser"
              }
              onClick={(e) => {
                if (!isVastPlaying || !activeVastAd.clickThroughUrl) {
                  e.preventDefault();
                  return;
                }
                fireVastBeacons(activeVastAd.tracking.clickTracking);
              }}
              className={`w-full h-full block bg-black ${
                isVastPlaying ? "cursor-pointer" : "cursor-default"
              }`}
            >
              <video
                ref={adVideoRef}
                src={activeVastAd.mediaUrl}
                playsInline
                muted={isVastMuted}
                onTimeUpdate={handleVastTimeUpdate}
                onEnded={() => finishVastPreRollAndPlayMain(false)}
                onError={() => {
                  vastDebugLog("Ad playback error: HTML5 <video> media error, falling back to main video");
                  fireVastBeacons(activeVastAd.tracking.errors);
                  finishVastPreRollAndPlayMain(false);
                }}
                className="w-full h-full object-contain bg-black pointer-events-auto"
              />
            </a>
          ) : (
            <video
              ref={adVideoRef}
              src={activeVastAd.mediaUrl}
              playsInline
              muted={isVastMuted}
              onTimeUpdate={handleVastTimeUpdate}
              onEnded={() => finishVastPreRollAndPlayMain(false)}
              onError={() => {
                vastDebugLog("Ad playback error: HTML5 <video> media error, falling back to main video");
                fireVastBeacons(activeVastAd.tracking.errors);
                finishVastPreRollAndPlayMain(false);
              }}
              className="w-full h-full object-contain bg-black"
            />
          )}

          {/* Top Bar: Ad Badge, Remaining Countdown, Mute Toggle & Learn More CTA */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-40 pointer-events-none"
          >
            <div className="flex items-center gap-2 bg-black/75 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-lg text-xs font-semibold text-white pointer-events-auto">
              <span className="bg-amber-500 text-neutral-950 font-bold px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wider">
                Ad
              </span>
              <span className="tabular-nums text-neutral-200">
                {Math.max(0, Math.ceil((vastDuration || 15) - vastCurrentTime))}s
              </span>
            </div>

            <div className="flex items-center gap-2 pointer-events-auto">
              {activeVastAd.clickThroughUrl &&
                /^https?:\/\//i.test(activeVastAd.clickThroughUrl) && (
                  <a
                    href={
                      isVastPlaying ? activeVastAd.clickThroughUrl : undefined
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    data-vast-cta-clickthrough="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isVastPlaying || !activeVastAd.clickThroughUrl) {
                        e.preventDefault();
                        return;
                      }
                      fireVastBeacons(activeVastAd.tracking.clickTracking);
                    }}
                    className="inline-flex items-center gap-1.5 bg-black/75 hover:bg-black/90 backdrop-blur-md border border-white/20 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                  >
                    <span>Visit Advertiser</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const nextMute = !isVastMuted;
                  setIsVastMuted(nextMute);
                  if (adVideoRef.current) {
                    adVideoRef.current.muted = nextMute;
                  }
                }}
                aria-label={isVastMuted ? "Unmute ad" : "Mute ad"}
                className="p-2 bg-black/75 hover:bg-black/90 backdrop-blur-md border border-white/20 text-white rounded-lg transition-colors"
              >
                {isVastMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Bottom Bar: 5-Second Skip Delay Countdown / Skip Ad Button & Progress Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-0 inset-x-0 z-40 flex flex-col pointer-events-none"
          >
            <div className="flex justify-end px-3 pb-3">
              {vastCurrentTime >= activeVastAd.skipDelaySeconds ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    finishVastPreRollAndPlayMain(true);
                  }}
                  className="pointer-events-auto inline-flex items-center gap-2 bg-black/85 hover:bg-primary text-white border border-white/30 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold tracking-wide shadow-xl transition-colors cursor-pointer"
                >
                  <span>Skip Ad</span>
                  <SkipForward className="w-4 h-4" />
                </button>
              ) : (
                <div className="pointer-events-auto bg-black/80 backdrop-blur-md border border-white/20 text-neutral-200 px-3.5 py-2 rounded-lg text-xs font-semibold tabular-nums">
                  Skip Ad in{" "}
                  {Math.max(
                    1,
                    Math.ceil(activeVastAd.skipDelaySeconds - vastCurrentTime)
                  )}
                  s
                </div>
              )}
            </div>

            <div className="w-full h-1 bg-white/20 pointer-events-auto">
              <div
                className="h-full bg-amber-400 transition-[width] duration-150"
                style={{
                  width: `${
                    vastDuration > 0
                      ? Math.min(100, (vastCurrentTime / vastDuration) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Controls Overlay */}
      {!showPoster && !activeVastAd && (
        <div
          className={`absolute inset-0 z-20 flex flex-col justify-end bg-gradient-to-t from-black/90 via-transparent to-transparent transition-opacity duration-200 ${
            showControls || isDragging || isHovering ? "opacity-100" : "opacity-0 cursor-none"
          }`}
        >
          <div className="p-4 sm:p-6 flex flex-col gap-3 w-full">
            {/* Progress / Timeline Seek Bar */}
            <div
              ref={progressRef}
              role="slider"
              aria-label="Seek timeline"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration || 0)}
              aria-valuenow={Math.round(currentTime || 0)}
              aria-valuetext={formatTime(currentTime)}
              className={`w-full bg-neutral-600/40 rounded-full cursor-pointer group/progress relative overflow-visible touch-none transition-all duration-150 ${
                isDragging || isHovering ? "h-2.5" : "h-1.5 sm:h-2 hover:h-2.5"
              }`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerLeave}
              onPointerCancel={handlePointerCancel}
            >
              {/* Invisible expanded touch/pointer hit area for smooth mobile & desktop scrubbing */}
              <div className="absolute inset-x-0 -top-3.5 -bottom-3.5 z-10" />

              {/* Floating YouTube-Style Timeline Thumbnail & Timestamp Preview */}
              <TimelinePreview
                visible={isPreviewActive}
                positionRatio={activePreviewPos}
                formattedTime={formatTime(activePreviewTime)}
                spriteStyle={timelinePreview.spriteStyle}
                cachedFrameUrl={timelinePreview.cachedFrameUrl}
                isFrameReady={timelinePreview.isFrameReady}
                isSeekingFrame={timelinePreview.isSeekingFrame}
                videoFailed={timelinePreview.videoFailed}
                useSpriteMode={timelinePreview.useSpriteMode}
                bindVideoContainerRef={timelinePreview.bindVideoContainerRef}
                previewWidth={timelinePreview.previewWidth}
                previewHeight={timelinePreview.previewHeight}
              />

              {/* Base Track Background */}
              <div className="absolute inset-0 bg-white/20 rounded-full" />

              {/* YouTube-Style Ghost Hover Fill */}
              {isPreviewActive && (
                <div
                  className="absolute top-0 left-0 h-full bg-white/35 rounded-full pointer-events-none transition-[width] duration-75"
                  style={{ width: `${hoverGhostPercent}%` }}
                />
              )}

              {/* Active Playback / Scrub Fill */}
              <div
                className="absolute top-0 left-0 h-full bg-primary rounded-full group-hover/progress:bg-primary-hover pointer-events-none"
                style={{
                  width: `${playbackProgressPercent}%`,
                }}
              >
                {/* Seek Handle Thumb */}
                <div
                  className={`absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-4 h-4 bg-pure-white rounded-full shadow-[0_0_10px_rgba(0,0,0,0.6)] transition-transform duration-150 ${
                    isDragging || isHovering
                      ? "opacity-100 scale-100"
                      : "opacity-0 scale-50 group-hover/progress:opacity-100 group-hover/progress:scale-100"
                  }`}
                />
              </div>
            </div>

            <div className="flex items-center justify-between mt-1 gap-2 flex-wrap">
              <div className="flex items-center gap-3 sm:gap-5 flex-wrap sm:flex-nowrap">
                <button
                  onClick={togglePlay}
                  aria-label={isPlaying ? "Pause" : "Play"}
                  className="text-neutral-50 hover:text-primary focus:outline-none active:scale-90 transition-transform"
                >
                  {isPlaying ? (
                    <Pause
                      className="w-5 h-5 sm:w-6 sm:h-6"
                      fill="currentColor"
                      strokeWidth={1.9}
                    />
                  ) : (
                    <Play
                      className="w-5 h-5 sm:w-6 sm:h-6"
                      fill="currentColor"
                      strokeWidth={1.9}
                    />
                  )}
                </button>

                <div className="flex items-center gap-2.5 group/volume">
                  <button
                    onClick={toggleMute}
                    aria-label={isMuted || volume === 0 ? "Unmute" : "Mute"}
                    className="text-neutral-50 hover:text-primary focus:outline-none active:scale-90 transition-transform"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-[18px] h-[18px] sm:w-5 sm:h-5" strokeWidth={1.9} />
                    ) : (
                      <Volume2 className="w-[18px] h-[18px] sm:w-5 sm:h-5" strokeWidth={1.9} />
                    )}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="w-0 group-hover/volume:w-20 sm:group-hover/volume:w-24 opacity-0 group-hover/volume:opacity-100 accent-primary h-1.5 cursor-pointer rounded-full bg-white/20 transition-all"
                  />
                </div>

                <div className="text-neutral-50/95 text-xs sm:text-[13px] font-semibold tabular-nums whitespace-nowrap tracking-wide">
                  {formatTime(currentTime)}
                  <span className="text-neutral-400 mx-1">/</span>
                  <span className="text-neutral-300">{formatTime(duration)}</span>
                </div>
              </div>

              <div className="flex items-center gap-3.5 sm:gap-5 relative">
                <button
                  onClick={togglePiP}
                  aria-label="Picture in Picture"
                  className="text-neutral-50 hover:text-primary focus:outline-none active:scale-90 transition-transform"
                >
                  <PictureInPicture className="w-[18px] h-[18px] sm:w-5 sm:h-5" strokeWidth={1.9} />
                </button>

                <button
                  onClick={() => setShowSettings(!showSettings)}
                  aria-label="Playback settings"
                  className={`text-neutral-50 hover:text-primary focus:outline-none active:scale-90 transition-transform ${showSettings ? "rotate-90 text-primary" : ""}`}
                >
                  <Settings className="w-[18px] h-[18px] sm:w-5 sm:h-5" strokeWidth={1.9} />
                </button>

                <button
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                  className="text-neutral-50 hover:text-primary focus:outline-none active:scale-90 transition-transform"
                >
                  {isFullscreen ? (
                    <Minimize className="w-[18px] h-[18px] sm:w-5 sm:h-5" strokeWidth={1.9} />
                  ) : (
                    <Maximize className="w-[18px] h-[18px] sm:w-5 sm:h-5" strokeWidth={1.9} />
                  )}
                </button>

                {/* Settings Menu */}
                {showSettings && (
                  <div className="absolute bottom-full right-0 mb-5 bg-neutral-900/95 backdrop-blur-xl border border-neutral-700 rounded-2xl shadow-2xl p-3 min-w-[200px] text-sm z-20 origin-bottom-right">
                    <div className="mb-3">
                      <div className="text-neutral-400 text-[10px] font-bold px-3 mb-2 uppercase tracking-widest">
                        Playback Speed
                      </div>
                      {[0.5, 1, 1.5, 2].map((rate) => (
                        <button
                          key={rate}
                          onClick={() => changeSpeed(rate)}
                          className={`w-full text-left px-4 py-2 rounded-xl font-medium transition-colors ${playbackRate === rate ? "bg-primary text-pure-white" : "text-neutral-50 hover:bg-neutral-800"}`}
                        >
                          {rate === 1 ? "Normal" : `${rate}x`}
                        </button>
                      ))}
                    </div>

                    {hlsLevels.length > 0 && (
                      <div className="pt-3 border-t border-neutral-850">
                        <div className="text-neutral-400 text-[10px] font-bold px-3 mb-2 uppercase tracking-widest">
                          Video Quality
                        </div>
                        <button
                          onClick={() => changeQuality(-1)}
                          className={`w-full text-left px-4 py-2 rounded-xl font-medium transition-colors ${currentLevel === -1 ? "bg-primary text-pure-white" : "text-neutral-50 hover:bg-neutral-800"}`}
                        >
                          Auto
                        </button>
                        {hlsLevels.map((level, index) => (
                          <button
                            key={index}
                            onClick={() => changeQuality(index)}
                            className={`w-full text-left px-4 py-2 rounded-xl font-medium transition-colors ${currentLevel === index ? "bg-primary text-pure-white" : "text-neutral-50 hover:bg-neutral-800"}`}
                          >
                            {level.height}p
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
