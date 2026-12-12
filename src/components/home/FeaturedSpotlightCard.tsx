import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Play,
  Eye,
  Clock,
  Dices,
  ThumbsUp,
  Flame,
} from "lucide-react";
import { VideoPost } from "../../types";
import { formatTimeAgo } from "../../lib/utils";
import { HeroSpotlightSkeleton } from "../ui/SkeletonCard";

interface FeaturedSpotlightCardProps {
  video: VideoPost | null;
  isLoading?: boolean;
}

export function FeaturedSpotlightCard({
  video,
  isLoading = false,
}: FeaturedSpotlightCardProps) {
  const navigate = useNavigate();
  const [isNavigatingSurprise, setIsNavigatingSurprise] = useState(false);
  const [hasImgFailed, setHasImgFailed] = useState(false);

  const handleSurpriseMe = async () => {
    if (isNavigatingSurprise) return;
    setIsNavigatingSurprise(true);
    try {
      const res = await fetch("/api/videos/random-slug");
      if (res.ok) {
        const data = await res.json();
        if (data.slug) {
          navigate(`/video/${data.slug}`);
          return;
        }
      }
    } catch {
      // Ignore network error
    } finally {
      setIsNavigatingSurprise(false);
    }
  };

  if (isLoading && !video) {
    return <HeroSpotlightSkeleton />;
  }

  if (!video) {
    return null;
  }

  const likes = video.likeCount || 0;
  const dislikes = video.dislikeCount || 0;
  const totalVotes = likes + dislikes;
  const ratingPercent =
    totalVotes > 0 ? Math.round((likes / totalVotes) * 100) : null;

  const categories = Array.from(
    new Set(
      [
        ...(Array.isArray(video.categories) ? video.categories : []),
        (video as any).categoryName,
        (video as any).category,
      ].filter(Boolean)
    )
  ).slice(0, 3);

  const tags = Array.isArray(video.tags)
    ? video.tags.slice(0, Math.max(0, 3 - categories.length))
    : [];
  const publishedLabel = formatTimeAgo(video.publishedAt);

  return (
    <div className="relative rounded-2xl overflow-hidden bg-neutral-900 border border-white/10 shadow-2xl isolate">
      {/* Ambient Blurred Thumbnail Glow Backdrop */}
      {!hasImgFailed && video.thumbnailUrl && (
        <img
          src={video.thumbnailUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover scale-125 blur-3xl opacity-25 pointer-events-none select-none"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#19191F]/90 via-[#19191F]/88 to-[#101014]/96 pointer-events-none"
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center">
        {/* Static 16:9 Thumbnail Media Panel */}
        <div className="lg:col-span-7 relative w-full aspect-video bg-neutral-950 overflow-hidden group/media">
          <Link
            to={`/video/${video.slug}`}
            aria-label={`Watch ${video.title}`}
            className="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {!hasImgFailed && video.thumbnailUrl ? (
              <img
                src={video.thumbnailUrl}
                alt={video.title}
                onError={() => setHasImgFailed(true)}
                className="w-full h-full object-cover object-center group-hover/media:scale-[1.02] transition-transform duration-500 ease-out"
                loading="eager"
                referrerPolicy="no-referrer"
                {...({ fetchPriority: "high" } as any)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-neutral-900 text-neutral-500">
                <Play className="w-10 h-10 text-neutral-500 fill-neutral-500" strokeWidth={1.9} />
              </div>
            )}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent"
            />

            {/* Subtle Centered Play Button preserving thumbnail focal clarity */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/55 backdrop-blur-sm group-hover/media:bg-primary/95 text-pure-white border border-white/30 flex items-center justify-center shadow-lg group-hover/media:scale-105 transition-all duration-200">
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current translate-x-0.5" strokeWidth={1.9} />
              </div>
            </div>
          </Link>

          {/* Top-Left Featured Indicator */}
          <div className="absolute top-2 left-2 sm:top-3.5 sm:left-3.5 z-20 pointer-events-none inline-flex items-center gap-1 bg-primary/95 backdrop-blur-md px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-pure-white shadow-md">
            <Flame className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-current shrink-0" strokeWidth={2} />
            <span>Featured</span>
          </div>

          {/* Top-Right Quality Badge (Tablet / Desktop) */}
          {video.quality && (
            <div className="hidden sm:block absolute top-3.5 right-3.5 z-20 pointer-events-none bg-black/75 backdrop-blur-md border border-white/15 px-2 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider text-neutral-50">
              {video.quality}
            </div>
          )}

          {/* Bottom-Right Duration Badge */}
          {video.duration && (
            <div className="absolute bottom-2 right-2 sm:bottom-3.5 sm:right-3.5 z-20 pointer-events-none bg-black/80 backdrop-blur-md border border-white/15 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md sm:rounded-lg text-[10px] sm:text-[11px] font-semibold text-neutral-50 tabular-nums inline-flex items-center gap-1">
              <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-neutral-300 shrink-0" strokeWidth={1.9} />
              <span>{video.duration}</span>
            </div>
          )}
        </div>

        {/* Metadata & Primary Action Panel */}
        <div className="lg:col-span-5 p-2.5 sm:p-5 lg:p-6 flex flex-col justify-between gap-2 sm:gap-4 border-t lg:border-t-0 lg:border-l border-white/[0.08]">
          <div className="flex flex-col gap-1 sm:gap-2.5">
            {/* Desktop / Tablet Kicker */}
            <div className="hidden sm:flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-neutral-400 tabular-nums">
              <span className="text-neutral-300 font-semibold">
                Latest Release
              </span>
              {ratingPercent !== null && (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                  <ThumbsUp className="w-3 h-3 shrink-0" strokeWidth={2.1} />
                  <span>{ratingPercent}% liked</span>
                </span>
              )}
            </div>

            {/* Description Preview (Desktop / Tablet) */}
            {video.description && (
              <p className="hidden sm:line-clamp-2 text-xs sm:text-[13px] text-neutral-400 leading-relaxed">
                {video.description}
              </p>
            )}

            {/* Views, Duration & Published Metadata */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-neutral-400 font-medium tabular-nums">
              {video.views !== undefined && (
                <span className="inline-flex items-center gap-1 text-neutral-300">
                  <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-neutral-400 shrink-0" strokeWidth={1.9} />
                  <span>{video.views.toLocaleString()} views</span>
                </span>
              )}
              {video.duration && (
                <>
                  <span className="text-neutral-600" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-neutral-300">
                    <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-neutral-400 shrink-0" strokeWidth={1.9} />
                    <span>{video.duration}</span>
                  </span>
                </>
              )}
              {publishedLabel && (
                <>
                  <span className="text-neutral-600" aria-hidden="true">·</span>
                  <span>{publishedLabel}</span>
                </>
              )}
            </div>

            {/* Quick Category / Tag Links (Tablet & Desktop) */}
            {(categories.length > 0 || tags.length > 0) && (
              <div className="hidden sm:flex flex-wrap items-center gap-1.5 pt-0.5">
                {categories.map((cat) => {
                  const catStr = String(cat);
                  const catSlug = catStr
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/(^-|-$)+/g, "");
                  return (
                    <Link
                      key={`cat-${catSlug}`}
                      to={`/category/${catSlug}`}
                      className="px-2.5 py-1 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 border border-white/10 text-[11px] font-medium text-neutral-200 capitalize transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {catStr.replace(/-/g, " ")}
                    </Link>
                  );
                })}
                {tags.map((tag) => {
                  const tagSlug = String(tag)
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/(^-|-$)+/g, "");
                  return (
                    <Link
                      key={`tag-${tagSlug}`}
                      to={`/tag/${tagSlug}`}
                      className="px-2.5 py-1 rounded-lg bg-neutral-800/50 hover:bg-neutral-700 border border-white/[0.07] text-[11px] font-medium text-neutral-400 hover:text-neutral-100 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      #{tag}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Primary / Secondary Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 pt-0.5">
            <Link
              to={`/video/${video.slug}`}
              className="flex-1 sm:flex-none min-h-[44px] px-4 sm:px-5 rounded-xl bg-primary hover:bg-primary-hover active:scale-[0.98] text-pure-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-primary/20 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Play className="w-4 h-4 fill-current shrink-0" strokeWidth={1.9} />
              <span>Watch Now</span>
            </Link>

            <button
              type="button"
              onClick={handleSurpriseMe}
              disabled={isNavigatingSurprise}
              className="min-h-[44px] px-3 sm:px-4 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 active:scale-[0.98] border border-white/10 text-neutral-300 hover:text-neutral-50 font-medium sm:font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Dices
                className={`w-4 h-4 shrink-0 ${
                  isNavigatingSurprise ? "animate-spin text-primary" : "text-neutral-300"
                }`}
                strokeWidth={1.9}
              />
              <span>Surprise Me</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
