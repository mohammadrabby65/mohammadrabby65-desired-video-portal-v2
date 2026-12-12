import React, { useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useVideoBySlug } from "../hooks/useVideos";
import { SEO } from "../components/seo/SEO";
import { ChevronLeft, Download as DownloadIcon, AlertCircle } from "lucide-react";

export function Download() {
  const { slug } = useParams<{ slug: string }>();
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  const { data: video, isLoading, isError } = useVideoBySlug(slug);

  if (isLoading) {
    return (
      <div className="flex-1 min-w-0 p-4 container mx-auto flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (isError || !video) {
    return (
      <div className="flex-1 min-w-0 p-4 container mx-auto">
        <SEO title="Video Not Found - DesiredHub" description="The requested video could not be found." />
        <div className="max-w-2xl mx-auto mt-12 sm:mt-24 text-center">
          <AlertCircle className="w-16 h-16 text-neutral-500 mx-auto mb-6" />
          <h1 className="text-2xl sm:text-4xl font-bold text-neutral-50 mb-4">
            Video Not Found
          </h1>
          <p className="text-neutral-400 mb-8 text-sm sm:text-base">
            The video you're looking for doesn't exist or has been removed.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-pure-white px-6 py-3 rounded-full font-semibold transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const hasDownloadUrl = video.downloadUrl && video.downloadUrl.trim() !== "";

  return (
    <div className="flex-1 min-w-0 px-3 py-4 sm:p-6 lg:p-8 container mx-auto max-w-4xl">
      <SEO title={`Download ${video.title} - DesiredHub`} description={`Download the original video file for ${video.title}.`} />
      
      <div className="mb-4 sm:mb-6">
        <Link
          to={`/video/${video.slug}`}
          className="inline-flex items-center gap-2 min-h-[40px] px-2 -ml-2 rounded-lg text-neutral-400 hover:text-neutral-50 transition-colors text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ChevronLeft className="w-4 h-4 shrink-0" />
          <span>Back to Video</span>
        </Link>
      </div>

      <div className="bg-neutral-900 border border-neutral-700 rounded-2xl overflow-hidden shadow-2xl">
        <div className="relative bg-neutral-950">
          <div className="relative aspect-video sm:aspect-[21/9] bg-neutral-950 overflow-hidden">
            <img
              src={video.thumbnailUrl || "https://placehold.co/1200x600/19191F/71717A?text=No+Thumbnail"}
              alt={video.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-4 sm:p-8 sm:absolute sm:bottom-0 sm:left-0 sm:right-0 bg-neutral-900 sm:bg-neutral-950/90 sm:backdrop-blur-xs border-y sm:border-y-0 sm:border-t border-neutral-850">
            <h1 className="text-lg sm:text-3xl font-bold text-neutral-50 mb-2 line-clamp-2 break-words">
              {video.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm text-neutral-400">
              {video.duration && (
                <span className="bg-neutral-800 border border-neutral-700 text-neutral-50 px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums">
                  {video.duration}
                </span>
              )}
              {video.quality && (
                <span className="bg-primary/15 border border-primary/30 text-primary px-2.5 py-1 rounded-md text-xs font-semibold">
                  {video.quality}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-10 flex flex-col items-center justify-center text-center">
          {hasDownloadUrl ? (
            <>
              <h2 className="text-lg sm:text-2xl font-bold text-neutral-50 mb-2 sm:mb-3">
                Ready to Download
              </h2>
              <p className="text-neutral-400 max-w-md mx-auto mb-6 sm:mb-8 text-xs sm:text-base leading-relaxed">
                Click the button below to download the original video file. You will be redirected to the secure download page.
              </p>
              
              <a
                href={video.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 bg-primary hover:bg-primary-hover text-pure-white px-6 sm:px-8 py-3.5 rounded-full font-bold text-base sm:text-lg transition-all shadow-[0_0_20px_rgba(229,9,36,0.4)] hover:shadow-[0_0_30px_rgba(229,9,36,0.6)] sm:hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <DownloadIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                <span>Download Now</span>
              </a>
            </>
          ) : (
             <>
              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-neutral-800 border border-neutral-700 rounded-full flex items-center justify-center mb-4 sm:mb-6">
                <AlertCircle className="w-7 h-7 sm:w-8 sm:h-8 text-neutral-500" />
              </div>
              <h2 className="text-lg sm:text-2xl font-bold text-neutral-50 mb-2 sm:mb-3">
                Download Unavailable
              </h2>
              <p className="text-neutral-400 max-w-md mx-auto mb-6 sm:mb-8 text-xs sm:text-base leading-relaxed">
                We&apos;re sorry, but the download link for this video is currently unavailable or has been removed.
              </p>
              <Link
                to={`/video/${video.slug}`}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-50 px-6 py-3 rounded-full font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ChevronLeft className="w-5 h-5 shrink-0" />
                <span>Return to Video</span>
              </Link>
             </>
          )}
        </div>
      </div>
    </div>
  );
}
