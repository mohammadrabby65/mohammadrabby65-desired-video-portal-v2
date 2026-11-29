import React, { memo, Fragment } from "react";
import { PromoWidget } from "../widgets/PromoWidget";
import { useRelatedVideos } from "../../hooks/useVideos";
import { VideoCard } from "../ui/VideoCard";
import { SkeletonCard } from "../ui/SkeletonCard";
import { Play } from "lucide-react";

interface RelatedVideosProps {
  videoId: string;
  categories: string[];
  tags: string[];
}

export const RelatedVideos = memo(function RelatedVideos({
  videoId,
  categories,
  tags,
}: RelatedVideosProps) {
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } =
    useRelatedVideos(videoId, categories, tags);

  const displayVideos = data?.pages.flatMap((page) => page.videos) || [];
  const title = "Related Videos";

  return (
    <section aria-label="Related Videos" className="w-full">
      <div className="flex items-center justify-between gap-2 mb-3.5 sm:mb-5 pb-2.5 sm:pb-3 border-b border-neutral-850">
        <h2 className="text-base sm:text-xl font-bold text-neutral-50 flex items-center gap-2 tracking-tight">
          <Play className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-primary fill-primary shrink-0" strokeWidth={1.9} />
          <span>{title}</span>
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-2 gap-2.5 sm:gap-4 min-w-0 w-full">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
          : displayVideos.map((video, index) => (
              <Fragment key={video.id}>
                <VideoCard video={video} enablePreview={true} />
                {index === 4 && <PromoWidget />}
              </Fragment>
            ))}

        {isFetchingNextPage &&
          Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={`skel-${i}`} />
          ))}
      </div>

      {hasNextPage && (
        <div className="mt-6 sm:mt-8 text-center">
          <button
            type="button"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="h-10 sm:h-11 px-8 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-neutral-600 text-neutral-50 text-xs sm:text-sm font-semibold tracking-wide rounded-full transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isFetchingNextPage ? (
              <span className="flex items-center justify-center gap-2">
                Loading...
              </span>
            ) : (
              "See More Videos"
            )}
          </button>
        </div>
      )}
    </section>
  );
});
