import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useVideoBySlug, useAdjacentVideos } from "../hooks/useVideos";
import { useVote } from "../hooks/useVote";
import { VideoPlayer } from "../components/video/VideoPlayer";
import { AdsterraBanner320x50 } from "../components/ads/AdsterraBanner320x50";
import { AdsterraBanner300x250 } from "../components/ads/AdsterraBanner300x250";
import {
  ADSTERRA_ENABLED,
  ADSTERRA_CONFIG,
  useAdvertisementSettings,
} from "../lib/adsterraConfig";
import { VideoGallery } from "../components/video/VideoGallery";
import { RelatedVideos } from "../components/video/RelatedVideos";
import { SEO } from "../components/seo/SEO";
import { formatTimeAgo } from "../lib/utils";
import {
  ThumbsUp,
  ThumbsDown,
  Share2,
  Flag,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Clock,
  Calendar,
  Images,
} from "lucide-react";

const formatIsoDuration = (duration: string) => {
  if (!duration) return undefined;
  const parts = duration.split(":").map(Number);
  if (parts.length === 3) {
    return `PT${parts[0]}H${parts[1]}M${parts[2]}S`;
  } else if (parts.length === 2) {
    return `PT${parts[0]}M${parts[1]}S`;
  } else if (parts.length === 1) {
    return `PT${parts[0]}S`;
  }
  return undefined;
};

export function Video() {
  const { slug } = useParams<{ slug: string }>();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  const { data: video, isLoading, isError } = useVideoBySlug(slug);
  const { data: adjacent } = useAdjacentVideos(video?.publishedAt, video?.slug);
  const [isTagsExpanded, setIsTagsExpanded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [reportedNotice, setReportedNotice] = useState(false);
  const { settings: adSettings } = useAdvertisementSettings();

  // Default to empty object if video is undefined for useVote hook safety
  const { likePercentage, localVote, handleVote } = useVote(video || ({} as any));

  useEffect(() => {
    setCopiedLink(false);
    setReportedNotice(false);
  }, [slug]);

  const handleCopyLink = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: video?.title || "DesiredHub",
          url: window.location.href,
        });
        return;
      } catch {
        // Fall through to copy link if native share was cancelled or unsupported
      }
    }
    handleCopyLink();
  };

  const handleReport = () => {
    setReportedNotice(true);
    setTimeout(() => setReportedNotice(false), 3500);
  };

  if (isLoading) {
    return (
      <div className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 pt-3 sm:pt-6 pb-16 max-w-[1920px] mx-auto w-full">
        <div className="h-4 w-48 bg-neutral-900 rounded-md mb-3 sm:mb-5 animate-pulse" />
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-10 min-w-0 w-full">
          <div className="flex-1 max-w-[1400px] min-w-0">
            <div className="w-full aspect-video bg-neutral-900 border border-neutral-700 rounded-xl sm:rounded-2xl mb-4 animate-pulse" />
            <div className="h-6 sm:h-8 bg-neutral-900 rounded-lg w-3/4 mb-3 animate-pulse" />
            <div className="flex gap-2 mb-4">
              <div className="h-7 w-24 bg-neutral-900 rounded-lg animate-pulse" />
              <div className="h-7 w-20 bg-neutral-900 rounded-lg animate-pulse" />
              <div className="h-7 w-24 bg-neutral-900 rounded-lg animate-pulse" />
            </div>
            <div className="h-11 bg-neutral-900 rounded-xl w-full mb-5 animate-pulse" />
            <div className="h-28 bg-neutral-900 border border-neutral-700 rounded-2xl w-full animate-pulse" />
          </div>
          <div className="w-full lg:w-[400px] xl:w-[450px]">
            <div className="h-6 bg-neutral-900 rounded-md w-40 mb-4 animate-pulse" />
            <div className="grid grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5 sm:gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2 animate-pulse">
                  <div className="w-full aspect-video bg-neutral-900 border border-neutral-700 rounded-xl" />
                  <div className="h-3.5 bg-neutral-900 rounded w-11/12" />
                  <div className="h-3 bg-neutral-900/70 rounded w-2/3" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !video) {
    return (
      <div className="flex-1 p-4 container mx-auto flex items-center justify-center min-h-[50vh]">
        <div className="text-center space-y-3 bg-neutral-900 border border-neutral-700 rounded-2xl p-8 max-w-md w-full">
          <h2 className="text-xl sm:text-2xl font-bold text-neutral-50">
            Video not found
          </h2>
          <p className="text-neutral-400 text-xs sm:text-sm">
            The video you are looking for does not exist or has been removed.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center justify-center h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-pure-white text-xs sm:text-sm font-semibold transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const categoryName = video.categories?.[0] || (video as any).category;
  const categorySlug = categoryName
    ? categoryName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "")
    : null;

  const breadcrumbs = [
    { name: "Home", item: "/" },
    ...(categoryName && categorySlug
      ? [{ name: categoryName, item: `/category/${categorySlug}` }]
      : []),
    { name: video.title, item: `/video/${video.slug}` },
  ];

  let metaDesc = video.metaDescription || "";
  if (!metaDesc) {
    const text = (video.description || "").replace(/\s+/g, " ").trim();
    if (text.length > 155) {
      let cutoff = text.substring(0, 153).lastIndexOf(" ");
      if (cutoff === -1) cutoff = 152;
      metaDesc = text.substring(0, cutoff).trim() + "...";
    } else {
      metaDesc = text;
    }
  }

  return (
    <>
      <SEO
        title={`${video.title} - DesiredHub`}
        description={metaDesc}
        image={video.thumbnailUrl}
        exactTitle={true}
        breadcrumbs={breadcrumbs}
        video={{
          name: video.title,
          description: metaDesc,
          thumbnailUrl: video.thumbnailUrl,
          uploadDate: video.publishedAt?.toDate
            ? video.publishedAt.toDate().toISOString()
            : new Date().toISOString(),
          ...(video.duration && {
            duration: formatIsoDuration(video.duration),
          }),
          contentUrl: video.videoUrl,
        }}
      />
      <div className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-5 pb-8 sm:pb-16 max-w-[1920px] mx-auto w-full overflow-x-hidden bg-neutral-950">
        {/* Refined Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center text-xs sm:text-[13px] font-medium mb-3 sm:mb-5 min-w-0 w-full overflow-hidden"
        >
          <ol className="flex items-center gap-1.5 sm:gap-2 min-w-0 w-full">
            <li className="shrink-0">
              <Link
                to="/"
                className="py-1 rounded text-neutral-500 hover:text-neutral-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Home
              </Link>
            </li>
            {categoryName && categorySlug && (
              <>
                <li className="shrink-0 text-neutral-500 flex items-center" aria-hidden="true">
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" strokeWidth={1.9} />
                </li>
                <li className="shrink-0 min-w-0 max-w-[115px] sm:max-w-[200px]">
                  <Link
                    to={`/category/${categorySlug}`}
                    className="text-neutral-400 hover:text-neutral-50 transition-colors truncate block"
                  >
                    {categoryName}
                  </Link>
                </li>
              </>
            )}
            <li className="shrink-0 text-neutral-500 flex items-center" aria-hidden="true">
              <ChevronRight className="w-3.5 h-3.5 text-neutral-500" strokeWidth={1.9} />
            </li>
            <li
              className="text-neutral-50 font-semibold truncate min-w-0 flex-1"
              aria-current="page"
              title={video.title}
            >
              {video.title}
            </li>
          </ol>
        </nav>

        <div className="flex flex-col lg:flex-row gap-7 lg:gap-10 min-w-0 w-full">
          {/* Main Video Section */}
          <div className="flex-1 max-w-[1400px] min-w-0">
            {/* Adsterra 320x50 Banner (Directly Above Video Player when enabled) */}
            {ADSTERRA_ENABLED && <AdsterraBanner320x50 key={video.id} />}

            {/* Video Player Container */}
            <div className="relative w-full aspect-video bg-neutral-950 rounded-xl sm:rounded-2xl">
              <VideoPlayer
                videoId={video.id}
                videoUrl={video.videoUrl}
                thumbnailUrl={video.thumbnailUrl}
                previewStoryboardUrl={video.previewStoryboardUrl}
                previewStoryboardData={video.previewStoryboardData}
              />
            </div>

            {/* Video Title, Metadata Chips & Action Toolbar */}
            <div className="mt-3.5 sm:mt-5 flex flex-col min-w-0 w-full">
              <h1 className="text-[17px] sm:text-2xl lg:text-[26px] font-bold text-neutral-50 leading-[1.34] sm:leading-[1.3] break-words tracking-tight">
                {video.title}
              </h1>

              {/* Compact Graphite Metadata Chips Row */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs sm:text-[13px] text-neutral-400 font-medium mt-2.5 sm:mt-3.5 pb-3.5 sm:pb-4 border-b border-neutral-850 tabular-nums">
                {video.views !== undefined && (
                  <span className="inline-flex items-center gap-1.5 bg-neutral-900 border border-neutral-700 px-2.5 py-1 rounded-lg text-neutral-400">
                    <Eye className="w-3.5 h-3.5 text-primary shrink-0" strokeWidth={1.9} />
                    <span className="text-neutral-50 font-semibold">
                      {video.views.toLocaleString()}
                    </span>
                    <span>views</span>
                  </span>
                )}
                {video.duration && (
                  <span className="inline-flex items-center gap-1.5 bg-neutral-900 border border-neutral-700 px-2.5 py-1 rounded-lg text-neutral-400">
                    <Clock className="w-3.5 h-3.5 text-neutral-400 shrink-0" strokeWidth={1.9} />
                    <span className="text-neutral-50 font-medium">{video.duration}</span>
                  </span>
                )}
                {video.publishedAt && (
                  <span className="inline-flex items-center gap-1.5 bg-neutral-900 border border-neutral-700 px-2.5 py-1 rounded-lg text-neutral-400">
                    <Calendar className="w-3.5 h-3.5 text-neutral-400 shrink-0" strokeWidth={1.9} />
                    <span>{formatTimeAgo(video.publishedAt)}</span>
                  </span>
                )}
                {video.quality && (
                  <span className="inline-flex items-center bg-neutral-800 text-neutral-50 border border-neutral-700 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold tracking-wider uppercase">
                    {video.quality}
                  </span>
                )}
              </div>

              {/* Polished Video Action Toolbar */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 py-3.5 sm:py-4 border-b border-neutral-850">
                {/* Like / Vote Percentage / Dislike Segmented Pill */}
                <div className="inline-flex items-center h-10 sm:h-11 bg-neutral-900 border border-neutral-700 rounded-full overflow-hidden shrink-0">
                  <button
                    type="button"
                    onClick={() => handleVote("like")}
                    aria-label="Like video"
                    aria-pressed={localVote === "like"}
                    className={`h-full inline-flex items-center gap-1.5 px-3.5 sm:px-4 text-xs sm:text-[13px] font-semibold transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                      localVote === "like"
                        ? "bg-primary text-pure-white"
                        : "text-neutral-50 hover:bg-neutral-800"
                    }`}
                  >
                    <ThumbsUp
                      className={`w-4 h-4 shrink-0 ${localVote === "like" ? "fill-current" : ""}`}
                      strokeWidth={1.9}
                    />
                    <span>Like</span>
                  </button>

                  <div className="flex items-center justify-center px-2.5 sm:px-3.5 font-bold text-xs sm:text-[13px] text-neutral-50 border-x border-neutral-700 h-5 tabular-nums">
                    {likePercentage !== null ? (
                      `${likePercentage}%`
                    ) : (
                      <span className="font-medium text-neutral-500 text-[11px] sm:text-xs">
                        No votes
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleVote("dislike")}
                    aria-label="Dislike video"
                    aria-pressed={localVote === "dislike"}
                    className={`h-full inline-flex items-center gap-1.5 px-3 sm:px-4 text-xs sm:text-[13px] font-semibold transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                      localVote === "dislike"
                        ? "bg-primary text-pure-white"
                        : "text-neutral-50 hover:bg-neutral-800"
                    }`}
                  >
                    <ThumbsDown
                      className={`w-4 h-4 shrink-0 ${localVote === "dislike" ? "fill-current" : ""}`}
                      strokeWidth={1.9}
                    />
                    <span className="hidden sm:inline">Dislike</span>
                  </button>
                </div>

                {/* Copy Link Button */}
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`h-10 sm:h-11 inline-flex items-center gap-1.5 px-3.5 sm:px-4 rounded-full text-xs sm:text-[13px] font-semibold border transition-all active:scale-95 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    copiedLink
                      ? "bg-neutral-800 border-primary/60 text-neutral-50"
                      : "bg-neutral-900 hover:bg-neutral-800 border-neutral-700 hover:border-neutral-600 text-neutral-50"
                  }`}
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4 text-primary shrink-0" strokeWidth={1.9} />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-neutral-400 shrink-0" strokeWidth={1.9} />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                {/* Share Button */}
                <button
                  type="button"
                  onClick={handleShare}
                  className="h-10 sm:h-11 inline-flex items-center gap-1.5 px-3.5 sm:px-4 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-neutral-600 rounded-full text-xs sm:text-[13px] font-semibold text-neutral-50 transition-all active:scale-95 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Share2 className="w-4 h-4 text-neutral-400 shrink-0" strokeWidth={1.9} />
                  <span>Share</span>
                </button>

                {/* Download Button (Signature Red Primary Action) */}
                {video.downloadUrl && video.downloadUrl.trim() !== "" ? (
                  <Link
                    to={`/download/${video.slug}`}
                    className="h-10 sm:h-11 inline-flex items-center gap-1.5 px-4 sm:px-5 bg-primary hover:bg-primary-hover border border-primary rounded-full text-xs sm:text-[13px] font-semibold text-pure-white transition-all active:scale-95 shadow-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <Download className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                    <span>Download</span>
                  </Link>
                ) : ADSTERRA_ENABLED && adSettings.smartlinkEnabled ? (
                  <a
                    href={ADSTERRA_CONFIG.smartlink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-adsterra-smartlink={ADSTERRA_CONFIG.smartlink.id}
                    className="h-10 sm:h-11 inline-flex items-center gap-1.5 px-4 sm:px-5 bg-primary hover:bg-primary-hover border border-primary rounded-full text-xs sm:text-[13px] font-semibold text-pure-white transition-all active:scale-95 shadow-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <Download className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                    <span>Download</span>
                  </a>
                ) : null}

                {/* Report Button */}
                <button
                  type="button"
                  onClick={handleReport}
                  className={`h-10 sm:h-11 inline-flex items-center gap-1.5 px-3.5 sm:px-4 rounded-full text-xs sm:text-[13px] font-semibold border transition-all active:scale-95 cursor-pointer ml-auto shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    reportedNotice
                      ? "bg-primary/15 border-primary/40 text-primary"
                      : "bg-neutral-900 hover:bg-neutral-800 border-neutral-700 hover:border-primary/40 text-neutral-400 hover:text-primary"
                  }`}
                  title="Report Video"
                >
                  <Flag className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                  <span>{reportedNotice ? "Reported" : "Report"}</span>
                </button>
              </div>

              {/* Video Gallery Section (If exists) */}
              {video.gallery && video.gallery.length > 0 && (
                <section aria-label="Video Gallery" className="mt-4 sm:mt-5 mb-2">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <h2 className="text-xs sm:text-sm font-bold text-neutral-50 uppercase tracking-wider inline-flex items-center gap-2">
                      <Images className="w-4 h-4 text-primary shrink-0" strokeWidth={1.9} />
                      <span>Video Gallery</span>
                    </h2>
                    <span className="text-[11px] sm:text-xs font-medium text-neutral-400 tabular-nums">
                      {video.gallery.length} {video.gallery.length === 1 ? "photo" : "photos"}
                    </span>
                  </div>
                  <VideoGallery images={video.gallery} />
                </section>
              )}

              {/* Collapsible Description, Categories & Tags Card */}
              <div className="bg-neutral-900 border border-neutral-700 rounded-2xl p-4 sm:p-6 flex flex-col gap-4 mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  {(Array.from(new Set(video.badges || [])) as string[]).map((badge) => (
                    <span
                      key={badge}
                      className="bg-primary text-pure-white px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wider shadow-xs uppercase"
                    >
                      {badge}
                    </span>
                  ))}
                  {Array.from(
                    new Set(
                      video.categories
                        ? video.categories
                        : (video as any).category
                          ? [(video as any).category]
                          : []
                    )
                  ).map((cat: any) => (
                    <Link
                      key={cat}
                      to={`/category/${cat
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/(^-|-$)+/g, "")}`}
                      className="max-w-full rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 hover:border-neutral-600 text-neutral-50 px-3 py-1 rounded-full text-xs sm:text-[13px] font-semibold transition-colors inline-flex max-w-full break-words">
                        {cat}
                      </span>
                    </Link>
                  ))}
                  {video.tags && (
                    <>
                      {Array.from(
                        new Set(isTagsExpanded ? video.tags : video.tags.slice(0, 8))
                      ).map((tag: any) => (
                        <Link
                          to={`/tag/${tag
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/(^-|-$)+/g, "")}`}
                          key={tag}
                          className="text-neutral-400 hover:text-neutral-50 bg-neutral-950/60 border border-neutral-850 hover:border-neutral-700 px-2.5 py-1 rounded-full text-xs font-medium transition-colors inline-flex max-w-full break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          #{tag}
                        </Link>
                      ))}
                      {!isTagsExpanded && video.tags.length > 8 && (
                        <button
                          type="button"
                          onClick={() => setIsTagsExpanded(true)}
                          className="text-neutral-50 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors inline-flex cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          +{video.tags.length - 8} More
                        </button>
                      )}
                    </>
                  )}
                </div>

                {video.description && (
                  <div className="relative">
                    <p
                      className={`text-neutral-400 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words ${
                        !isTagsExpanded ? "line-clamp-3" : ""
                      }`}
                    >
                      {video.description}
                    </p>
                    {!isTagsExpanded && video.description.length > 150 && (
                      <button
                        type="button"
                        onClick={() => setIsTagsExpanded(true)}
                        className="text-neutral-50 font-semibold text-xs sm:text-sm mt-1.5 hover:text-primary transition-colors cursor-pointer"
                      >
                        Show more
                      </button>
                    )}
                    {isTagsExpanded && video.description.length > 150 && (
                      <button
                        type="button"
                        onClick={() => setIsTagsExpanded(false)}
                        className="text-neutral-50 font-semibold text-xs sm:text-sm mt-2 hover:text-primary transition-colors cursor-pointer"
                      >
                        Show less
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Adsterra 300x250 Banner (Below Video Details, Mobile Only) */}
              <AdsterraBanner300x250
                placement={`video-mobile-below-${video.id}`}
                className="md:hidden mt-4"
              />

              {/* Prev / Next Navigation Cards */}
              {adjacent && (adjacent.prev || adjacent.next) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mt-6 sm:mt-8">
                  {adjacent.next ? (
                    <Link
                      to={`/video/${adjacent.next.slug}`}
                      className="flex items-center gap-3.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-neutral-600 p-3.5 sm:p-4 rounded-2xl group transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <div className="w-9 h-9 bg-neutral-800 group-hover:bg-neutral-700 border border-neutral-700 rounded-full flex items-center justify-center shrink-0 transition-colors">
                        <ChevronLeft
                          className="w-4 h-4 text-neutral-400 group-hover:text-neutral-50"
                          strokeWidth={1.9}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] sm:text-[11px] font-bold text-neutral-500 mb-0.5 tracking-wider uppercase">
                          Previous Video
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-neutral-50 group-hover:text-primary transition-colors truncate">
                          {adjacent.next.title}
                        </div>
                      </div>
                    </Link>
                  ) : (
                    <div className="hidden sm:block" />
                  )}
                  {adjacent.prev ? (
                    <Link
                      to={`/video/${adjacent.prev.slug}`}
                      className="flex items-center justify-end text-right gap-3.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-neutral-600 p-3.5 sm:p-4 rounded-2xl group transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] sm:text-[11px] font-bold text-neutral-500 mb-0.5 tracking-wider uppercase">
                          Next Video
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-neutral-50 group-hover:text-primary transition-colors truncate">
                          {adjacent.prev.title}
                        </div>
                      </div>
                      <div className="w-9 h-9 bg-neutral-800 group-hover:bg-neutral-700 border border-neutral-700 rounded-full flex items-center justify-center shrink-0 transition-colors">
                        <ChevronRight
                          className="w-4 h-4 text-neutral-400 group-hover:text-neutral-50"
                          strokeWidth={1.9}
                        />
                      </div>
                    </Link>
                  ) : (
                    <div className="hidden sm:block" />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar / Related Videos */}
          <div className="w-full lg:w-[400px] xl:w-[450px] mt-2 lg:mt-0">
            <RelatedVideos
              videoId={video.id}
              categories={
                video.categories
                  ? video.categories
                  : (video as any).category
                    ? [(video as any).category]
                    : []
              }
              tags={video.tags}
            />
          </div>
        </div>
      </div>
    </>
  );
}
