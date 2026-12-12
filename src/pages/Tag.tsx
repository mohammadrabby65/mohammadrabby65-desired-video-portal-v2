import { Fragment } from "react";
import { PromoWidget } from "../components/widgets/PromoWidget";
import { useParams, useSearchParams } from "react-router-dom";
import { useMemo } from "react";
import { SEO } from "../components/seo/SEO";
import { VideoCard } from "../components/ui/VideoCard";
import { SkeletonCard } from "../components/ui/SkeletonCard";
import { usePaginationVideos, PaginationFilter } from "../hooks/useVideos";
import { Pagination } from "../components/ui/Pagination";
import { Tag as TagIcon } from "lucide-react";

export function Tag() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const page = parseInt(searchParams.get("page") || "1", 10);

  // Tag slug to normal string (e.g., action-movies -> action movies)
  const tagTitle = slug ? slug.replace(/-/g, " ") : "Tag";

  const filter: PaginationFilter = useMemo(
    () => ({
      tag: tagTitle,
    }),
    [tagTitle],
  );

  const { data, isLoading, isError } = usePaginationVideos(filter, 20, page);

  const videos = data?.videos || [];
  const totalPages = data?.totalPages || 1;

  const jsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `Videos tagged with ${tagTitle}`,
      description: `Browse the best videos tagged with ${tagTitle}.`,
      url: typeof window !== "undefined" ? window.location.href : "",
    }),
    [tagTitle],
  );

  const formattedTagName = tagTitle
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return (
    <div className="flex-1 pb-8 sm:pb-16 pt-4 sm:pt-8">
      <SEO
        title={`${formattedTagName} Videos - DesiredHub`}
        description={`Explore free desi porn and hot Indian sex videos tagged with ${tagTitle} on DesiredHub. Enjoy high quality streaming adult entertainment.`}
        exactTitle={true}
        jsonLd={jsonLd}
        breadcrumbs={[
          { name: "Home", item: "/" },
          { name: `#${tagTitle}`, item: `/tag/${slug}` },
        ]}
      />

      <div className="container mx-auto px-3 sm:px-6 lg:px-8 mb-6 sm:mb-12">
        <div className="mb-5 sm:mb-8 border-b border-neutral-850 pb-3 sm:pb-4 min-w-0">
          <h1 className="text-xl sm:text-3xl lg:text-4xl font-bold text-neutral-50 mb-1 sm:mb-2 tracking-tight break-words">
            #{tagTitle}
          </h1>
        </div>

        {isError ? (
          <div className="text-center py-12 px-4 bg-neutral-900 border border-neutral-700 rounded-2xl">
            <p className="text-primary font-medium text-sm sm:text-base">
              Error loading videos. Please try again later.
            </p>
          </div>
        ) : !isLoading && videos.length === 0 ? (
          <div className="text-center py-16 sm:py-20 px-4 bg-neutral-900 rounded-2xl border border-neutral-700">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-neutral-800 border border-neutral-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <TagIcon className="w-6 h-6 sm:w-7 sm:h-7 text-neutral-400" strokeWidth={1.9} />
            </div>
            <h2 className="text-lg sm:text-xl font-semibold text-neutral-50 mb-2">
              No videos found
            </h2>
            <p className="text-neutral-400 text-xs sm:text-sm max-w-md mx-auto">
              There are currently no videos with the tag &ldquo;{tagTitle}&rdquo;.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2.5 sm:gap-5 lg:gap-6 xl:gap-8">
              {isLoading
                ? Array.from({ length: 20 }).map((_, i) => (
                    <SkeletonCard key={i} />
                  ))
                : videos.map((video, index) => (
                    <Fragment key={video.id}>
                      <VideoCard video={video} />
                      {index === Math.min(4, videos.length - 1) && <PromoWidget />}
                    </Fragment>
                  ))}
            </div>

            <Pagination currentPage={page} totalPages={totalPages} />
          </>
        )}
      </div>
    </div>
  );
}
