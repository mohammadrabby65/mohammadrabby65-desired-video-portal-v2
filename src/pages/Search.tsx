import { Fragment } from "react";
import { PromoWidget } from "../components/widgets/PromoWidget";
import { useSearchParams, useNavigate } from "react-router-dom";
import React, { useMemo, useState, useEffect, useRef } from "react";
import {
  Search as SearchIcon,
  X,
  History,
  TrendingUp,
  ArrowLeft,
} from "lucide-react";
import { usePaginationVideos, PaginationFilter } from "../hooks/useVideos";
import { usePublicCategories } from "../hooks/useCategories";
import {
  useSearchSuggestions,
  VideoSuggestion,
  CategorySuggestion,
  KeywordSuggestion,
} from "../hooks/useSearchSuggestions";
import { SearchSuggestionsList } from "../components/ui/SearchSuggestionsList";
import { VideoCard } from "../components/ui/VideoCard";
import { SkeletonCard } from "../components/ui/SkeletonCard";
import { SEO } from "../components/seo/SEO";
import { Pagination } from "../components/ui/Pagination";
import { safeLocalStorage } from "../lib/storage";

export function Search() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryTextUrl = searchParams.get("q") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);

  const [queryText, setQueryText] = useState(queryTextUrl);
  const [debouncedQuery, setDebouncedQuery] = useState(queryTextUrl);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isFocused, setIsFocused] = useState(!queryTextUrl);

  const inputRef = useRef<HTMLInputElement>(null);

  // Sync state with URL when using browser back/forward
  useEffect(() => {
    setQueryText(queryTextUrl);
    if (!queryTextUrl) {
      setIsFocused(true);
    } else {
      setIsFocused(false);
    }
  }, [queryTextUrl]);

  // Focus input on mount if no query
  useEffect(() => {
    if (!queryTextUrl) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, []);

  // Load recent searches
  useEffect(() => {
    try {
      const stored = safeLocalStorage.getItem("recentSearches");
      if (stored) setRecentSearches(JSON.parse(stored));
    } catch (e) {
      // ignore
    }
  }, []);

  const saveRecentSearch = (term: string) => {
    if (!term.trim()) return;
    try {
      const updated = [
        term.trim(),
        ...recentSearches.filter(
          (t) => t.toLowerCase() !== term.trim().toLowerCase(),
        ),
      ].slice(0, 8);
      setRecentSearches(updated);
      safeLocalStorage.setItem("recentSearches", JSON.stringify(updated));
    } catch (e) {
      // ignore
    }
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    safeLocalStorage.removeItem("recentSearches");
  };

  const removeRecentSearch = (e: React.MouseEvent, termToRemove: string) => {
    e.stopPropagation();
    try {
      const updated = recentSearches.filter((t) => t !== termToRemove);
      setRecentSearches(updated);
      safeLocalStorage.setItem("recentSearches", JSON.stringify(updated));
    } catch (e) {
      // ignore
    }
  };

  // Debounce query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(queryText.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [queryText]);

  const showSuggestionsOverlay = isFocused || !queryTextUrl;

  const { data: popularCategories = [] } = usePublicCategories(
    showSuggestionsOverlay,
  );

  const { suggestions, isFetching: isFetchingSuggestions } =
    useSearchSuggestions(debouncedQuery, showSuggestionsOverlay);

  const filter: PaginationFilter = useMemo(
    () => ({
      searchQuery: queryTextUrl,
    }),
    [queryTextUrl],
  );

  const {
    data,
    isLoading: isLoadingResults,
    isError,
  } = usePaginationVideos(filter, 20, page);

  const videos = data?.videos || [];
  const totalPages = data?.totalPages || 1;

  const handleSelect = (term: string) => {
    saveRecentSearch(term);
    setQueryText(term);
    setIsFocused(false);
    navigate(`/search?q=${encodeURIComponent(term)}`);
    inputRef.current?.blur();
  };

  const handleSelectVideo = (suggestion: VideoSuggestion) => {
    saveRecentSearch(suggestion.title);
    setIsFocused(false);
    inputRef.current?.blur();
    navigate(`/video/${encodeURIComponent(suggestion.slug)}`);
  };

  const handleSelectCategory = (suggestion: CategorySuggestion) => {
    saveRecentSearch(suggestion.name);
    setIsFocused(false);
    inputRef.current?.blur();
    navigate(`/category/${encodeURIComponent(suggestion.slug)}`);
  };

  const handleSelectKeyword = (suggestion: KeywordSuggestion) => {
    handleSelect(suggestion.keyword);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (queryText.trim()) {
      handleSelect(queryText.trim());
    }
  };

  const handleClear = () => {
    setQueryText("");
    inputRef.current?.focus();
    if (queryTextUrl) {
      navigate("/search");
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <div className="flex-1 flex flex-col w-full ">
      <SEO
        title={
          queryTextUrl
            ? `Search results for "${queryTextUrl}" - DesiredHub`
            : "Search - DesiredHub"
        }
        description={
          queryTextUrl
            ? `Browse search results for "${queryTextUrl}" on DesiredHub.`
            : "Search for premium videos on DesiredHub."
        }
        robots="noindex,follow"
      />

      {/* In-Page Search Toolbar (Renders cleanly below Layout's sticky header) */}
      <div className="bg-neutral-950/95 dark:bg-[#101014]/95 border-b border-border-main/80 py-3 px-3 sm:px-6 lg:px-8">
        <div className="container mx-auto max-w-4xl flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="w-10 h-10 inline-flex items-center justify-center text-neutral-400 hover:text-neutral-50 hover:bg-neutral-800 rounded-full transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <form
            onSubmit={handleSubmit}
            role="search"
            aria-label="Search videos"
            className="flex-1 min-w-0 flex items-center gap-1.5 bg-neutral-900 dark:bg-[#19191F] border border-border-main focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 focus-within:shadow-[0_0_20px_rgba(229,9,36,0.16)] rounded-2xl sm:rounded-full p-1 pl-3 sm:pl-4 transition-all duration-200"
          >
            <SearchIcon className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-neutral-400 shrink-0 pointer-events-none" strokeWidth={1.9} />

            <input
              ref={inputRef}
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              onFocus={() => setIsFocused(true)}
              placeholder="Search videos, tags, categories..."
              aria-label="Search videos"
              className="flex-1 min-w-0 h-9 sm:h-10 bg-transparent border-none focus:ring-0 text-neutral-50 placeholder:text-neutral-400/75 px-1.5 sm:px-2 text-sm sm:text-base outline-none font-medium [&::-webkit-search-cancel-button]:hidden"
              autoComplete="off"
            />

            {queryText && (
              <button
                type="button"
                onClick={handleClear}
                className="w-8 h-8 sm:w-9 sm:h-9 inline-flex items-center justify-center text-neutral-400 hover:text-neutral-50 hover:bg-neutral-800 rounded-full shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" strokeWidth={2.1} />
              </button>
            )}

            <button
              type="submit"
              className="h-9 sm:h-10 px-3 sm:px-5 rounded-xl sm:rounded-full bg-primary hover:bg-primary-hover active:scale-95 text-pure-white text-xs sm:text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      <div className="flex-1 container mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-8">
        {showSuggestionsOverlay ? (
          /* Suggestions / Recent / Popular Section */
          <div className="max-w-3xl mx-auto space-y-6">
            {queryText.trim() ? (
              <div className="bg-neutral-900 dark:bg-[#19191F] rounded-2xl border border-border-main overflow-hidden shadow-lg">
                <SearchSuggestionsList
                  suggestions={suggestions}
                  isFetching={isFetchingSuggestions}
                  queryText={queryText.trim()}
                  onSelectVideo={handleSelectVideo}
                  onSelectCategory={handleSelectCategory}
                  onSelectKeyword={handleSelectKeyword}
                />
              </div>
            ) : (
              <div className="space-y-6">
                {/* Recent Searches */}
                {recentSearches.length > 0 && (
                  <section aria-label="Recent searches">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h3 className="text-xs sm:text-sm font-semibold text-neutral-400 inline-flex items-center gap-1.5 tracking-tight">
                        <History className="w-4 h-4 text-neutral-400 shrink-0" strokeWidth={1.9} />
                        <span>Recent Searches</span>
                      </h3>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="min-h-[32px] px-2 rounded-lg text-xs font-medium text-neutral-400 hover:text-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        Clear all
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recentSearches.map((term, i) => (
                        <div
                          key={`recent-${i}-${term}`}
                          className="inline-flex items-center max-w-full rounded-full bg-neutral-800 dark:bg-[#22222A] hover:bg-neutral-700/80 border border-border-main/90 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => handleSelect(term)}
                            title={term}
                            className="min-h-[36px] pl-3.5 pr-1.5 py-1.5 text-xs sm:text-sm font-medium text-neutral-100 hover:text-pure-white truncate max-w-[190px] sm:max-w-[260px] cursor-pointer rounded-l-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            {term}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => removeRecentSearch(e, term)}
                            className="min-w-[30px] min-h-[36px] pr-2.5 pl-0.5 inline-flex items-center justify-center text-neutral-400 hover:text-neutral-50 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-r-full"
                            aria-label={`Remove ${term} from recent searches`}
                          >
                            <X className="w-3.5 h-3.5" strokeWidth={2.1} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Popular Tags */}
                {popularCategories.length > 0 && (
                  <section
                    aria-label="Popular tags"
                    className={recentSearches.length > 0 ? "border-t border-border-main/60 pt-5" : ""}
                  >
                    <h3 className="text-xs sm:text-sm font-semibold text-neutral-400 inline-flex items-center gap-1.5 tracking-tight mb-3">
                      <TrendingUp className="w-4 h-4 text-primary shrink-0" strokeWidth={2} />
                      <span>Popular Tags</span>
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {popularCategories.slice(0, 15).map((cat) => (
                        <button
                          key={`pop-${cat.id}`}
                          type="button"
                          onClick={() =>
                            handleSelectCategory({
                              type: "category",
                              key: `pop-${cat.id}`,
                              name: cat.name,
                              slug: cat.slug,
                            })
                          }
                          className="min-h-[36px] inline-flex items-center px-3.5 py-1.5 bg-neutral-900 dark:bg-[#19191F] hover:bg-neutral-800 dark:hover:bg-[#22222A] border border-border-main hover:border-primary/60 active:scale-95 rounded-full text-xs sm:text-sm font-medium text-neutral-100 hover:text-pure-white transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Search Results Section */
          <div className="min-w-0">
            <div className="mb-4 sm:mb-6 border-b border-border-main/70 pb-3 sm:pb-4">
              <h1 className="text-lg sm:text-2xl font-bold text-neutral-50 tracking-tight break-words">
                Results for &ldquo;{queryTextUrl}&rdquo;
              </h1>
            </div>

            {isError ? (
              <div className="text-center py-12 bg-neutral-900 dark:bg-[#19191F] border border-border-main rounded-2xl px-4">
                <p className="text-primary font-medium text-sm sm:text-base">
                  Error loading search results. Please try again later.
                </p>
              </div>
            ) : !isLoadingResults && videos.length === 0 ? (
              <div className="text-center py-16 sm:py-20 px-4 bg-neutral-900 dark:bg-[#19191F] rounded-2xl sm:rounded-3xl border border-border-main shadow-sm max-w-2xl mx-auto">
                <div className="w-14 h-14 sm:w-16 sm:h-16 bg-neutral-800 dark:bg-[#22222A] border border-border-main rounded-full flex items-center justify-center mx-auto mb-4">
                  <SearchIcon className="w-6 h-6 sm:w-7 sm:h-7 text-neutral-400" strokeWidth={1.9} />
                </div>
                <h2 className="text-lg sm:text-xl font-semibold text-neutral-50 mb-2">
                  No videos found
                </h2>
                <p className="text-neutral-400 text-xs sm:text-sm max-w-md mx-auto">
                  Try another keyword or browse our popular categories.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4 lg:gap-5">
                  {isLoadingResults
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
                {totalPages > 1 && (
                  <div className="mt-8 sm:mt-10">
                    <Pagination currentPage={page} totalPages={totalPages} />
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
