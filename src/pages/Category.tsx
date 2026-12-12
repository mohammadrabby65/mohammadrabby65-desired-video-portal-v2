import { Fragment } from "react";
import { PromoWidget } from "../components/widgets/PromoWidget";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { useState, useMemo } from "react";
import { VideoCard } from "../components/ui/VideoCard";
import { SkeletonCard } from "../components/ui/SkeletonCard";
import { SEO } from "../components/seo/SEO";
import { ChevronDown, LayoutGrid } from "lucide-react";
import { usePaginationVideos, PaginationFilter, normalizeCategory } from "../hooks/useVideos";
import { usePublicCategories } from "../hooks/useCategories";
import { Pagination } from "../components/ui/Pagination";

type SortOption = "publishedAt" | "featured" | "views" | "duration" | "random";

const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: "Newest", value: "publishedAt" },
  { label: "Best", value: "featured" },
  { label: "Most Viewed", value: "views" },
  { label: "Longest", value: "duration" },
  { label: "Random", value: "random" },
];

export function Category() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const page = parseInt(searchParams.get("page") || "1", 10);

  const [sortBy, setSortBy] = useState<SortOption>("publishedAt");
  const [isSortOpen, setIsSortOpen] = useState(false);

  const initialCatData = useMemo(() => {
    if (
      typeof window !== "undefined" &&
      (window as any).__INITIAL_CATEGORY_DATA__ &&
      slug &&
      normalizeCategory((window as any).__INITIAL_CATEGORY_DATA__.slug) ===
        normalizeCategory(slug)
    ) {
      return (window as any).__INITIAL_CATEGORY_DATA__;
    }
    return null;
  }, [slug]);

  // Try to find the exact category name by slug from categories API
  const { data: categories = [], isPending: isCategoryPending } =
    usePublicCategories();
  const categoryData =
    categories.find(
      (cat) =>
        normalizeCategory(cat.slug) === normalizeCategory(slug) ||
        normalizeCategory(cat.name) === normalizeCategory(slug),
    ) || initialCatData || null;

  const categoryName =
    categoryData?.name ||
    initialCatData?.name ||
    (slug
      ? slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, " ")
      : "Category");

  const categoryDesc =
    categoryData?.description ||
    categoryData?.seoDescription ||
    initialCatData?.description ||
    `Watch the best ${categoryName} videos on DesiredHub.`;

  const filter: PaginationFilter = useMemo(
    () => ({
      category: slug,
      sortBy,
    }),
    [slug, sortBy],
  );

  const { data, isLoading, isError } = usePaginationVideos(filter, 20, page);

  const videos =
    data?.videos ||
    (page === 1 && (!sortBy || sortBy === "publishedAt") && initialCatData?.videos) ||
    [];
  const totalPages =
    data?.totalPages ||
    (page === 1 && (!sortBy || sortBy === "publishedAt") && initialCatData?.totalPages) ||
    1;

  const jsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${categoryName} Videos`,
      description: `Browse the best ${categoryName} videos.`,
      url: typeof window !== "undefined" ? window.location.href : "",
    }),
    [categoryName],
  );

  return (
    <div className="flex-1 pb-8 sm:pb-16 pt-4 sm:pt-8">
      <SEO
        title={`${categoryName} Videos - DesiredHub`}
        description={categoryDesc}
        jsonLd={jsonLd}
        breadcrumbs={[
          { name: "Home", item: "/" },
          { name: categoryName, item: `/category/${slug}` },
        ]}
      />
      <section className="container mx-auto px-3 sm:px-6 lg:px-8 mb-6 sm:mb-12">
        <nav aria-label="Breadcrumb" className="flex text-neutral-400 text-xs sm:text-[13px] font-medium mb-3 sm:mb-5 min-w-0">
          <ol className="flex items-center gap-2 min-w-0 w-full">
            <li className="shrink-0">
              <Link
                to="/"
                className="py-1 rounded hover:text-neutral-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Home
              </Link>
            </li>
            <li className="text-neutral-500 shrink-0" aria-hidden="true">/</li>
            <li className="text-neutral-50 truncate min-w-0 flex-1" aria-current="page">
              {categoryName}
            </li>
          </ol>
        </nav>
        <div className="mb-5 sm:mb-8 border-b border-neutral-850 pb-4 sm:pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6 mb-3 sm:mb-4">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-3xl lg:text-4xl font-bold text-neutral-50 capitalize tracking-tight break-words">
                {categoryName} Videos
              </h1>
            </div>

            <div className="relative z-10 shrink-0">
              <button
                type="button"
                onClick={() => setIsSortOpen(!isSortOpen)}
                aria-expanded={isSortOpen}
                aria-haspopup="listbox"
                className="flex items-center gap-2 min-h-[44px] px-4 sm:px-5 py-2.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 rounded-full text-xs sm:text-[13px] font-semibold text-neutral-50 w-full sm:w-auto justify-between group transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span>
                  Sort by: {SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label}
                </span>
                <ChevronDown className={`w-4 h-4 text-neutral-400 group-hover:text-neutral-50 transition-transform ${isSortOpen ? "rotate-180" : ""}`} />
              </button>
              {isSortOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setIsSortOpen(false)}
                  />
                  <div
                    role="listbox"
                    aria-label="Sort videos"
                    className="absolute right-0 mt-2 w-full sm:w-56 bg-neutral-900 border border-neutral-700 rounded-xl shadow-lg z-20 py-1 origin-top-right divide-y divide-neutral-850 overflow-hidden"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        role="option"
                        aria-selected={sortBy === option.value}
                        onClick={() => {
                          setSortBy(option.value);
                          setIsSortOpen(false);
                        }}
                        className={`w-full min-h-[44px] text-left px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                          sortBy === option.value
                            ? "bg-primary text-pure-white"
                            : "text-neutral-400 hover:bg-neutral-800 hover:text-neutral-50"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
          {categoryDesc && (
            <p className="text-neutral-400 text-xs sm:text-[15px] max-w-3xl leading-relaxed break-words">
              {categoryDesc}
            </p>
          )}
        </div>

        {isError && videos.length === 0 ? (
          <div className="text-center py-12 px-4 bg-neutral-900 border border-neutral-700 rounded-2xl">
            <p className="text-primary font-medium text-sm sm:text-base">
              Error loading videos. Please try again later.
            </p>
          </div>
        ) : !isLoading && !isCategoryPending && videos.length === 0 ? (
          <div className="text-center py-16 sm:py-20 px-4 bg-neutral-900 rounded-2xl border border-neutral-700">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-neutral-800 border border-neutral-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <LayoutGrid className="w-6 h-6 sm:w-7 sm:h-7 text-neutral-400" strokeWidth={1.9} />
            </div>
            <h2 className="text-lg sm:text-xl font-semibold text-neutral-50 mb-2">
              No videos found
            </h2>
            <p className="text-neutral-400 text-xs sm:text-sm max-w-md mx-auto">
              There are currently no videos in this category. Check back later!
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2.5 sm:gap-5 lg:gap-6 xl:gap-8">
              {isLoading && videos.length === 0
                ? Array.from({ length: 20 }).map((_, i) => (
                    <SkeletonCard key={i} />
                  ))
                : videos.map((video: any, index: number) => (
                    <Fragment key={video.id}>
                      <VideoCard video={video} priority={index < 4} />
                      {index === Math.min(4, videos.length - 1) && <PromoWidget />}
                    </Fragment>
                  ))}
            </div>

            <Pagination currentPage={page} totalPages={totalPages} />
          </>
        )}
      </section>
    </div>
  );
}
