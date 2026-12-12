import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  usePaginationVideos,
  useTrendingVideos,
  useLatestVideos,
  PaginationFilter,
} from "../hooks/useVideos";
import { VideoCard } from "../components/ui/VideoCard";
import { SkeletonCard } from "../components/ui/SkeletonCard";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Flame,
  Sparkles,
  ArrowRight,
  RotateCcw,
  LayoutGrid,
  Rows2,
} from "lucide-react";
import { usePublicCategories } from "../hooks/useCategories";
import { NavLink, useSearchParams, Link } from "react-router-dom";
import { SEO } from "../components/seo/SEO";
import { Pagination } from "../components/ui/Pagination";
import { AdsterraBanner300x250 } from "../components/ads/AdsterraBanner300x250";
import { FeaturedSpotlightCard } from "../components/home/FeaturedSpotlightCard";
import { safeLocalStorage } from "../lib/storage";
import { VideoPost } from "../types";

type SortOption = {
  label: string;
  heading: string;
  value: PaginationFilter["sortBy"];
};

type MobileViewMode = "grid" | "theater";

const MOBILE_VIEW_STORAGE_KEY = "desiredhub_mobile_view_mode";

const SORT_OPTIONS: SortOption[] = [
  { label: "Newest", heading: "Newest Videos", value: "publishedAt" },
  { label: "Best", heading: "Best Videos", value: "featured" },
  { label: "Most Viewed", heading: "Most Viewed Videos", value: "views" },
  { label: "Longest", heading: "Longest Videos", value: "duration" },
  { label: "Random", heading: "Random Videos", value: "random" },
];

export function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const [sortBy, setSortBy] = useState<PaginationFilter["sortBy"]>("publishedAt");
  const [mobileView, setMobileView] = useState<MobileViewMode>(() => {
    const saved = safeLocalStorage.getItem(MOBILE_VIEW_STORAGE_KEY);
    return saved === "theater" ? "theater" : "grid";
  });
  const [isSeoExpanded, setIsSeoExpanded] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const categoryRailRef = useRef<HTMLDivElement>(null);

  const {
    data,
    isLoading,
    isError,
    refetch,
  } = usePaginationVideos({ sortBy }, 20, page);

  const videos = data?.videos || [];
  const totalPages = data?.totalPages || 1;
  const totalCount = data?.total;

  // Fetch active categories for the horizontal discovery rail
  const { data: rawCategories = [], isLoading: isCategoriesLoading } =
    usePublicCategories(true);

  const categories = useMemo(() => {
    return [...rawCategories]
      .filter(
        (cat) =>
          cat &&
          cat.isActive !== false &&
          cat.slug !== "trending" &&
          cat.slug !== "latest"
      )
      .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
      .slice(0, 18);
  }, [rawCategories]);

  // Featured card strictly shows the newest published video; Trending renders separately below
  const { data: latestVideos = [], isLoading: isLatestLoading } =
    useLatestVideos(1);
  const { data: trendingData, isLoading: isTrendingLoading } =
    useTrendingVideos(4);

  const trendingPosts = useMemo(() => {
    return (trendingData?.videos || []).filter((post) => post.trending === true);
  }, [trendingData?.videos]);

  const featuredVideo = useMemo<VideoPost | null>(() => {
    if (page !== 1) return null;
    const newest = latestVideos[0];
    if (!newest?.id || !newest.slug) return null;
    return newest;
  }, [page, latestVideos]);

  const primaryHeroId = featuredVideo?.id;
  const gridVideos = useMemo(() => {
    if (page === 1 && primaryHeroId && videos.length > 1) {
      return videos.filter((v) => v.id !== primaryHeroId);
    }
    return videos;
  }, [page, primaryHeroId, videos]);

  const activeSortOption =
    SORT_OPTIONS.find((opt) => opt.value === sortBy) || SORT_OPTIONS[0];

  const handleSortChange = (nextSort: PaginationFilter["sortBy"]) => {
    setSortBy(nextSort);
    if (page !== 1) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("page");
      setSearchParams(nextParams);
    }
  };

  const handleMobileViewChange = (mode: MobileViewMode) => {
    setMobileView(mode);
    safeLocalStorage.setItem(MOBILE_VIEW_STORAGE_KEY, mode);
  };

  const handleResetFilters = () => {
    setSortBy("publishedAt");
    if (searchParams.has("page")) {
      setSearchParams({});
    }
  };

  const updateRailScrollCues = useCallback(() => {
    const el = categoryRailRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 6);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 6);
  }, []);

  useEffect(() => {
    updateRailScrollCues();
    const el = categoryRailRef.current;
    if (!el || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateRailScrollCues);
      return () => window.removeEventListener("resize", updateRailScrollCues);
    }
    const ro = new ResizeObserver(updateRailScrollCues);
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateRailScrollCues, categories.length]);

  const scrollCategoryRail = (direction: "left" | "right") => {
    if (!categoryRailRef.current) return;
    const offset = direction === "left" ? -280 : 280;
    categoryRailRef.current.scrollBy({ left: offset, behavior: "smooth" });
  };

  return (
    <div className="flex-1 pb-8 sm:pb-14 pt-2 sm:pt-5 bg-neutral-950">
      <SEO
        title="DesiredHub - Free Desi Porn & Hot Indian Sex Videos Online"
        description="Watch free desi porn and hot Indian sex videos online at DesiredHub. Enjoy horny bhabhis, gorgeous desi girls, and raw adult entertainment in high quality."
        exactTitle={true}
        breadcrumbs={[{ name: "Home", item: "/" }]}
      />

      {/* Dynamic Horizontal Category & Discovery Pill Rail */}
      <nav aria-label="Categories" className="container mx-auto px-3 sm:px-6 lg:px-8 mb-2.5 sm:mb-6">
        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollCategoryRail("left")}
            aria-label="Scroll categories left"
            className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 hover:bg-neutral-800 border border-white/10 text-neutral-300 hover:text-pure-white shrink-0 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={2} />
          </button>

          <div className="relative flex-1 min-w-0">
            <div
              ref={categoryRailRef}
              onScroll={updateRailScrollCues}
              className="flex overflow-x-auto scroll-smooth snap-x gap-1.5 sm:gap-2 py-0.5 pr-8 md:pr-1 scrollbar-hide text-xs sm:text-[13px] items-center w-full"
            >
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `snap-start whitespace-nowrap h-9 px-3.5 inline-flex items-center justify-center rounded-full font-semibold leading-none transition-colors duration-150 shrink-0 border active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? "bg-primary hover:bg-primary-hover text-pure-white border-primary shadow-sm"
                      : "bg-neutral-800/90 hover:bg-neutral-700 text-neutral-200 hover:text-pure-white border-white/10"
                  }`
                }
              >
                All Videos
              </NavLink>

              <NavLink
                to="/category/trending"
                className={({ isActive }) =>
                  `snap-start whitespace-nowrap h-9 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-full font-semibold leading-none transition-colors duration-150 shrink-0 border active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? "bg-primary hover:bg-primary-hover text-pure-white border-primary"
                      : "bg-neutral-800/90 hover:bg-neutral-700 text-neutral-200 hover:text-pure-white border-white/10"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Flame
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? "text-pure-white" : "text-neutral-400"
                      }`}
                      strokeWidth={2}
                    />
                    <span>Trending</span>
                  </>
                )}
              </NavLink>

              <NavLink
                to="/category/latest"
                className={({ isActive }) =>
                  `snap-start whitespace-nowrap h-9 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-full font-medium leading-none transition-colors duration-150 shrink-0 border active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? "bg-primary hover:bg-primary-hover text-pure-white border-primary font-semibold"
                      : "bg-neutral-800/90 hover:bg-neutral-700 text-neutral-200 hover:text-pure-white border-white/10"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Sparkles
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? "text-pure-white" : "text-neutral-400"
                      }`}
                      strokeWidth={1.9}
                    />
                    <span>Newest</span>
                  </>
                )}
              </NavLink>

              {isCategoriesLoading && categories.length === 0
                ? Array.from({ length: 7 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-9 w-20 sm:w-24 rounded-full bg-neutral-800 border border-white/10 animate-pulse shrink-0"
                    />
                  ))
                : categories.map((cat) => (
                    <NavLink
                      key={cat.id}
                      to={`/category/${cat.slug}`}
                      className={({ isActive }) =>
                        `snap-start whitespace-nowrap h-9 px-3.5 inline-flex items-center justify-center rounded-full font-medium leading-none transition-colors duration-150 shrink-0 border active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          isActive
                            ? "bg-primary hover:bg-primary-hover text-pure-white border-primary font-semibold"
                            : "bg-neutral-800/90 hover:bg-neutral-700 text-neutral-200 hover:text-pure-white border-white/10"
                        }`
                      }
                    >
                      {cat.name}
                    </NavLink>
                  ))}

              <Link
                to="/categories"
                className="snap-start whitespace-nowrap h-9 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-full font-semibold leading-none text-neutral-100 bg-neutral-800/90 hover:bg-neutral-700 border border-white/10 transition-colors duration-150 shrink-0 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-neutral-400 shrink-0" strokeWidth={1.9} />
                <span>All Categories</span>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" strokeWidth={1.9} />
              </Link>
            </div>

            {/* Subtle Edge Fade Scroll Cues */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-neutral-950 via-neutral-950/75 to-transparent transition-opacity duration-200 ${
                canScrollLeft ? "opacity-100" : "opacity-0"
              }`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-neutral-950 from-35% via-neutral-950/85 to-transparent flex items-center justify-end pr-0.5 transition-opacity duration-200 ${
                canScrollRight ? "opacity-100" : "opacity-0"
              }`}
            >
              <ChevronRight className="w-3.5 h-3.5 text-neutral-300 md:hidden" strokeWidth={2.2} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => scrollCategoryRail("right")}
            aria-label="Scroll categories right"
            className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 hover:bg-neutral-800 border border-white/10 text-neutral-300 hover:text-pure-white shrink-0 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="container mx-auto px-3 sm:px-6 lg:px-8">
        {isError ? (
          <div className="text-center py-16 sm:py-20 px-4 bg-neutral-900 rounded-2xl border border-white/10 max-w-xl mx-auto my-6">
            <p className="text-primary font-semibold text-base sm:text-lg mb-2">
              Unable to load videos right now
            </p>
            <p className="text-neutral-400 text-xs sm:text-sm mb-6">
              Please check your connection and try refreshing the catalog.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover active:scale-[0.98] text-pure-white font-semibold text-sm inline-flex items-center gap-2 transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.9} />
              <span>Try Again</span>
            </button>
          </div>
        ) : !isLoading && videos.length === 0 ? (
          <div className="text-center py-20 sm:py-24 px-4 bg-neutral-900 rounded-2xl border border-white/10 max-w-xl mx-auto my-6">
            <h2 className="text-xl sm:text-2xl font-bold text-neutral-50 mb-2">
              No videos found
            </h2>
            <p className="text-neutral-400 text-xs sm:text-sm mb-6">
              No videos matched the selected sort or page view.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:scale-[0.98] text-neutral-50 font-semibold text-sm inline-flex items-center gap-2 transition-all border border-white/10 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.9} />
              <span>Reset to Newest</span>
            </button>
          </div>
        ) : (
          <>
            {/* Single Featured Card: Always Displays the Newest Published Video (Page 1 Only) */}
            {page === 1 && (isLatestLoading || featuredVideo) && (
              <section aria-label="Featured Video" className="mb-3.5 sm:mb-9">
                <FeaturedSpotlightCard
                  video={featuredVideo}
                  isLoading={isLatestLoading}
                />
              </section>
            )}

            {/* Distinct Ranked "Trending Now" Section (Page 1 Only) */}
            {page === 1 && (isTrendingLoading || trendingPosts.length > 0) && (
              <section aria-label="Trending Videos" className="mb-6 sm:mb-10">
                <div className="flex items-center justify-between gap-2 mb-2 sm:mb-4">
                  <h2 className="text-base sm:text-xl font-bold text-neutral-50 flex items-center gap-2 tracking-tight min-w-0">
                    <Flame className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-primary fill-primary/20 shrink-0" strokeWidth={2} />
                    <span className="truncate">Trending Now</span>
                  </h2>
                  <Link
                    to="/category/trending"
                    className="text-xs sm:text-sm font-semibold text-neutral-400 hover:text-neutral-50 inline-flex items-center gap-1.5 transition-colors py-1.5 px-1 rounded-md shrink-0 whitespace-nowrap group/link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span>Explore All</span>
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-neutral-400 group-hover/link:text-primary group-hover/link:translate-x-0.5 transition-all" strokeWidth={1.9} />
                  </Link>
                </div>

                {/* Mobile Horizontal Snap Strip / Desktop 4-Column Ranked Showcase */}
                <div className="flex md:grid overflow-x-auto md:overflow-visible snap-x snap-mandatory md:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 -mx-3 px-3 md:mx-0 md:px-0 pb-1.5 md:pb-0 scrollbar-hide">
                  {isTrendingLoading
                    ? Array.from({ length: 4 }).map((_, i) => (
                        <div
                          key={`trending-skel-${i}`}
                          className="w-[72vw] sm:w-[44vw] md:w-auto shrink-0 snap-start"
                        >
                          <SkeletonCard />
                        </div>
                      ))
                    : trendingPosts.map((video, idx) => (
                        <div
                          key={`trending-${video.id}`}
                          className="w-[72vw] sm:w-[44vw] md:w-auto shrink-0 snap-start"
                        >
                          <VideoCard
                            video={video}
                            enablePreview={true}
                            rank={idx + 1}
                          />
                        </div>
                      ))}
                </div>
              </section>
            )}

            {/* Adsterra 300x250 Banner (Below Trending Now, Mobile Only) */}
            <AdsterraBanner300x250
              placement="home-mobile-mid"
              className="md:hidden my-5"
            />

            {/* Main Video Catalog Grid + Filter Toolbar + Mobile View Switcher */}
            <section aria-label="Video Catalog" className="mb-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4 sm:mb-6 border-b border-white/[0.08] pb-3 sm:pb-4">
                <div className="flex items-center justify-between gap-3 min-w-0">
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <h2 className="text-base sm:text-xl font-bold text-neutral-50 tracking-tight truncate">
                      {page === 1 ? activeSortOption.heading : `Page ${page} Videos`}
                    </h2>
                    {!isLoading && totalCount !== undefined && totalCount > 0 && (
                      <span className="text-xs font-medium text-neutral-500 tabular-nums">
                        ({totalCount.toLocaleString()})
                      </span>
                    )}
                  </div>

                  {/* Mobile 2-Column Grid vs. Theater 1-Column Switcher */}
                  <div
                    role="group"
                    aria-label="Mobile layout view"
                    className="flex md:hidden items-center bg-neutral-900 p-0.5 rounded-xl border border-white/10 shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => handleMobileViewChange("grid")}
                      aria-label="Compact 2-column grid view"
                      aria-pressed={mobileView === "grid"}
                      className={`h-9 w-9 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        mobileView === "grid"
                          ? "bg-primary text-pure-white shadow-xs"
                          : "text-neutral-400 hover:text-neutral-100"
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMobileViewChange("theater")}
                      aria-label="Theater single-column feed view"
                      aria-pressed={mobileView === "theater"}
                      className={`h-9 w-9 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        mobileView === "theater"
                          ? "bg-primary text-pure-white shadow-xs"
                          : "text-neutral-400 hover:text-neutral-100"
                      }`}
                    >
                      <Rows2 className="w-4 h-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>

                {/* Responsive Pill-Segmented Sort Bar */}
                <div
                  role="tablist"
                  aria-label="Sort videos"
                  className="flex items-center overflow-x-auto scrollbar-hide bg-neutral-900 p-1 rounded-xl border border-white/10 w-full md:w-auto gap-1"
                >
                  {SORT_OPTIONS.map((option) => {
                    const isSelected = sortBy === option.value;
                    return (
                      <button
                        key={option.value || "none"}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => handleSortChange(option.value)}
                        className={`whitespace-nowrap shrink-0 min-h-[36px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          isSelected
                            ? "bg-primary hover:bg-primary-hover text-pure-white shadow-xs"
                            : "text-neutral-400 hover:text-neutral-50 hover:bg-neutral-800"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className={
                  mobileView === "theater"
                    ? "grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-4 lg:gap-5"
                    : "grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4 lg:gap-5"
                }
              >
                {isLoading
                  ? Array.from({ length: 20 }).map((_, i) => <SkeletonCard key={i} />)
                  : gridVideos.map((video, index) => (
                      <VideoCard
                        key={video.id}
                        video={video}
                        priority={index < 4}
                        enablePreview={true}
                        variant={mobileView === "theater" ? "theater" : "default"}
                        hideUploadDate={true}
                      />
                    ))}
              </div>
            </section>

            <Pagination currentPage={page} totalPages={totalPages} />
          </>
        )}
      </div>

      {/* Compact Collapsible SEO Text Section */}
      {!isLoading && (
        <section aria-label="About DesiredHub" className="container mx-auto px-3 sm:px-6 lg:px-8 mt-8 sm:mt-12 mb-2">
          <div className="bg-neutral-900 border border-white/[0.08] rounded-xl sm:rounded-2xl p-4 sm:p-6">
            <h1 className="text-sm sm:text-lg font-bold text-neutral-50 mb-1.5 tracking-tight">
              Premium Desi Porn &amp; Hot Indian Videos
            </h1>
            <p
              className={`text-neutral-400 text-xs sm:text-sm leading-relaxed max-w-4xl ${
                isSeoExpanded ? "" : "line-clamp-2 sm:line-clamp-none"
              }`}
            >
              DesiredHub features a curated collection of desi sex videos, adult entertainment, and trending clips.
              Watch high-quality Indian and Bangla videos with smooth playback, crisp thumbnails, and fast mobile browsing.
            </p>
            <button
              type="button"
              onClick={() => setIsSeoExpanded((prev) => !prev)}
              aria-expanded={isSeoExpanded}
              className="sm:hidden mt-2 min-h-[36px] py-1 px-1 -ml-1 rounded inline-flex items-center gap-1 text-xs font-semibold text-neutral-300 hover:text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span>{isSeoExpanded ? "Show less" : "Read more"}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${isSeoExpanded ? "rotate-180" : ""}`}
                strokeWidth={2}
              />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

export default Home;
