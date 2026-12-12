import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { Search as SearchIcon, X, TrendingUp, History } from "lucide-react";
import { safeLocalStorage } from "../../lib/storage";
import {
  useSearchSuggestions,
  VideoSuggestion,
  CategorySuggestion,
  KeywordSuggestion,
} from "../../hooks/useSearchSuggestions";
import { usePublicCategories } from "../../hooks/useCategories";
import { SearchSuggestionsList } from "../ui/SearchSuggestionsList";

interface LiveSearchProps {
  isMobileOpen?: boolean;
  onMobileToggle?: (open: boolean) => void;
}

const FALLBACK_POPULAR_TAGS = [
  "Bangla",
  "Desi",
  "Bhabhi",
  "Trending",
  "MMS",
  "Indian",
];

export function LiveSearch({ isMobileOpen = false, onMobileToggle }: LiveSearchProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const urlQuery = location.pathname === "/search" ? searchParams.get("q") || "" : "";

  const [query, setQuery] = useState(urlQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(urlQuery);
  const [isDesktopFocused, setIsDesktopFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const mobileInputRef = useRef<HTMLInputElement>(null);
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const desktopContainerRef = useRef<HTMLDivElement>(null);
  const mobileContainerRef = useRef<HTMLDivElement>(null);

  const loadRecentSearches = () => {
    try {
      const existingRaw = safeLocalStorage.getItem("recentSearches");
      const parsed = existingRaw ? JSON.parse(existingRaw) : [];
      if (Array.isArray(parsed)) {
        setRecentSearches(
          parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 5)
        );
      }
    } catch {
      setRecentSearches([]);
    }
  };

  useEffect(() => {
    if (location.pathname === "/search") {
      setQuery(searchParams.get("q") || "");
    }
    setIsDesktopFocused(false);
  }, [location.pathname, searchParams]);

  useEffect(() => {
    if (isDesktopFocused || isMobileOpen) {
      loadRecentSearches();
    }
  }, [isDesktopFocused, isMobileOpen]);

  useEffect(() => {
    if (isMobileOpen) {
      const timer = setTimeout(() => {
        mobileInputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [isMobileOpen]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        desktopContainerRef.current &&
        !desktopContainerRef.current.contains(e.target as Node)
      ) {
        setIsDesktopFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isSearchInteractive = isDesktopFocused || isMobileOpen;
  const isDropdownActive = isSearchInteractive && query.trim().length > 0;

  const { suggestions, isFetching } = useSearchSuggestions(
    debouncedQuery,
    isDropdownActive,
  );
  const { data: publicCategories = [] } = usePublicCategories(isSearchInteractive);

  const popularTagChips = useMemo(() => {
    const dynamicNames = [...publicCategories]
      .filter((c) => c.isActive !== false && c.name)
      .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
      .map((c) => c.name.trim())
      .slice(0, 8);

    const seen = new Set<string>(recentSearches.map((r) => r.toLowerCase()));
    const combined: string[] = [];
    for (const term of [...dynamicNames, ...FALLBACK_POPULAR_TAGS]) {
      const key = term.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(term);
      }
      if (combined.length >= 8) break;
    }
    return combined;
  }, [publicCategories, recentSearches]);

  const saveToRecentSearches = (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    try {
      const existingRaw = safeLocalStorage.getItem("recentSearches");
      const existing: string[] = existingRaw ? JSON.parse(existingRaw) : [];
      const updated = [
        trimmed,
        ...existing.filter((item) => item.toLowerCase() !== trimmed.toLowerCase()),
      ].slice(0, 8);
      safeLocalStorage.setItem("recentSearches", JSON.stringify(updated));
      setRecentSearches(updated.slice(0, 5));
    } catch {
      // Ignore storage errors
    }
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    safeLocalStorage.removeItem("recentSearches");
  };

  const removeRecentSearch = (termToRemove: string) => {
    try {
      const existingRaw = safeLocalStorage.getItem("recentSearches");
      const existing: string[] = existingRaw ? JSON.parse(existingRaw) : recentSearches;
      const updated = existing.filter(
        (item) => item.toLowerCase() !== termToRemove.toLowerCase(),
      );
      safeLocalStorage.setItem("recentSearches", JSON.stringify(updated));
      setRecentSearches(updated.slice(0, 5));
    } catch {
      setRecentSearches((prev) =>
        prev.filter((item) => item.toLowerCase() !== termToRemove.toLowerCase()),
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setIsDesktopFocused(false);
    onMobileToggle?.(false);
    if (trimmed) {
      saveToRecentSearches(trimmed);
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/search");
    }
  };

  const handleClear = (isMobile: boolean) => {
    setQuery("");
    setDebouncedQuery("");
    if (isMobile) {
      mobileInputRef.current?.focus();
    } else {
      desktopInputRef.current?.focus();
    }
  };

  const handleSelectQuickTag = (term: string) => {
    saveToRecentSearches(term);
    setQuery(term);
    setIsDesktopFocused(false);
    onMobileToggle?.(false);
    desktopInputRef.current?.blur();
    mobileInputRef.current?.blur();
    navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  const handleSelectVideo = (suggestion: VideoSuggestion) => {
    saveToRecentSearches(suggestion.title);
    setIsDesktopFocused(false);
    onMobileToggle?.(false);
    desktopInputRef.current?.blur();
    mobileInputRef.current?.blur();
    navigate(`/video/${encodeURIComponent(suggestion.slug)}`);
  };

  const handleSelectCategory = (suggestion: CategorySuggestion) => {
    saveToRecentSearches(suggestion.name);
    setIsDesktopFocused(false);
    onMobileToggle?.(false);
    desktopInputRef.current?.blur();
    mobileInputRef.current?.blur();
    navigate(`/category/${encodeURIComponent(suggestion.slug)}`);
  };

  const handleSelectKeyword = (suggestion: KeywordSuggestion) => {
    saveToRecentSearches(suggestion.keyword);
    setQuery(suggestion.keyword);
    setIsDesktopFocused(false);
    onMobileToggle?.(false);
    desktopInputRef.current?.blur();
    mobileInputRef.current?.blur();
    navigate(`/search?q=${encodeURIComponent(suggestion.keyword)}`);
  };

  const renderQuickSuggestions = (compact = false) => (
    <div className={compact ? "pt-1 space-y-3.5" : "p-4 space-y-4"}>
      {recentSearches.length > 0 && (
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-400 tracking-tight">
              <History className="w-3.5 h-3.5 text-neutral-400 shrink-0" strokeWidth={1.9} />
              <span>Recent Searches</span>
            </div>
            <button
              type="button"
              onClick={clearRecentSearches}
              className="text-[11px] font-medium text-neutral-400 hover:text-primary px-1.5 py-0.5 rounded transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recentSearches.map((term) => (
              <div
                key={`recent-${term}`}
                className="inline-flex items-center max-w-full rounded-full bg-neutral-800 dark:bg-[#22222A] hover:bg-neutral-700/80 border border-border-main/90 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => handleSelectQuickTag(term)}
                  title={term}
                  className="min-h-[32px] pl-3 pr-1.5 py-1 text-xs font-medium text-neutral-100 hover:text-pure-white truncate max-w-[165px] sm:max-w-[205px] cursor-pointer rounded-l-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {term}
                </button>
                <button
                  type="button"
                  onClick={() => removeRecentSearch(term)}
                  aria-label={`Remove ${term} from recent searches`}
                  className="min-w-[26px] min-h-[32px] pr-2 pl-0.5 inline-flex items-center justify-center text-neutral-400 hover:text-neutral-50 transition-colors cursor-pointer rounded-r-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <X className="w-3 h-3 shrink-0" strokeWidth={2.1} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={recentSearches.length > 0 ? "border-t border-border-main/55 pt-3" : ""}>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-400 tracking-tight mb-2">
          <TrendingUp className="w-3.5 h-3.5 text-primary shrink-0" strokeWidth={2} />
          <span>Popular Tags</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {popularTagChips.map((term) => (
            <button
              key={`pop-${term}`}
              type="button"
              onClick={() => handleSelectQuickTag(term)}
              className="min-h-[32px] px-3 py-1 rounded-full bg-neutral-900 dark:bg-[#19191F] hover:bg-neutral-800 dark:hover:bg-[#22222A] hover:border-primary/60 active:scale-95 border border-border-main text-xs font-medium text-neutral-200 hover:text-pure-white transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {term}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Inline Search Bar + Autocomplete & Quick Discovery Dropdown */}
      <div
        ref={desktopContainerRef}
        className="hidden md:block relative w-72 lg:w-[340px] xl:w-[420px]"
      >
        <form
          onSubmit={handleSubmit}
          role="search"
          aria-label="Search videos"
          className="flex items-center w-full h-10 rounded-full bg-neutral-900 dark:bg-[#19191F] border border-border-main hover:border-neutral-600 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 focus-within:shadow-[0_0_20px_rgba(229,9,36,0.16)] p-1 pl-3.5 gap-1.5 transition-all duration-200"
        >
          <SearchIcon className="w-4 h-4 text-neutral-400 shrink-0 pointer-events-none" strokeWidth={1.9} />
          <input
            ref={desktopInputRef}
            type="search"
            value={query}
            onFocus={() => setIsDesktopFocused(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsDesktopFocused(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setIsDesktopFocused(false);
                desktopInputRef.current?.blur();
              }
            }}
            placeholder="Search videos, categories, tags..."
            aria-label="Search videos"
            autoComplete="off"
            className="flex-1 min-w-0 h-full bg-transparent text-sm text-neutral-50 placeholder:text-neutral-400/75 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => handleClear(false)}
              aria-label="Clear search query"
              className="w-7 h-7 inline-flex items-center justify-center text-neutral-400 hover:text-neutral-50 hover:bg-neutral-800 rounded-full transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2.1} />
            </button>
          )}
          <button
            type="submit"
            className="h-8 px-3.5 rounded-full bg-primary hover:bg-primary-hover active:scale-95 text-pure-white text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Search
          </button>
        </form>

        {isDesktopFocused && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-neutral-900 dark:bg-[#19191F] border border-border-main rounded-2xl shadow-[0_24px_56px_rgba(0,0,0,0.72)] overflow-hidden z-50 max-h-[75vh] overflow-y-auto">
            {query.trim().length > 0 ? (
              <SearchSuggestionsList
                suggestions={suggestions}
                isFetching={isFetching}
                queryText={query.trim()}
                onSelectVideo={handleSelectVideo}
                onSelectCategory={handleSelectCategory}
                onSelectKeyword={handleSelectKeyword}
                compact
              />
            ) : (
              renderQuickSuggestions(false)
            )}
          </div>
        )}
      </div>

      {/* Mobile Search Trigger Button */}
      <button
        type="button"
        onClick={() =>
          onMobileToggle ? onMobileToggle(!isMobileOpen) : navigate("/search")
        }
        className={`md:hidden h-10 w-10 inline-flex items-center justify-center rounded-full border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0 cursor-pointer active:scale-95 ${
          isMobileOpen
            ? "bg-primary border-primary text-pure-white shadow-md shadow-primary/25"
            : "bg-neutral-800/90 hover:bg-neutral-700 border-white/10 text-neutral-50"
        }`}
        aria-label={isMobileOpen ? "Close search" : "Open search"}
        aria-expanded={isMobileOpen}
      >
        {isMobileOpen ? (
          <X className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
        ) : (
          <SearchIcon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
        )}
      </button>

      {/* Mobile Expandable Search Panel (Open, Compact, Zero Nested Clutter) */}
      {isMobileOpen && (
        <div
          ref={mobileContainerRef}
          className="md:hidden absolute top-full left-0 right-0 bg-neutral-950 dark:bg-[#101014] border-b border-border-main px-3 sm:px-4 pt-3 pb-3.5 z-50 shadow-[0_24px_48px_rgba(0,0,0,0.78)]"
        >
          <form
            onSubmit={handleSubmit}
            role="search"
            aria-label="Mobile search videos"
            className="flex items-center gap-1.5 rounded-2xl bg-neutral-900 dark:bg-[#19191F] border border-border-main focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 focus-within:shadow-[0_0_20px_rgba(229,9,36,0.16)] p-1 pl-3 transition-all duration-200"
          >
            <SearchIcon className="w-4 h-4 text-neutral-400 shrink-0 pointer-events-none" strokeWidth={1.9} />
            <input
              ref={mobileInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") onMobileToggle?.(false);
              }}
              placeholder="Search videos, tags, categories..."
              aria-label="Search videos"
              autoComplete="off"
              className="flex-1 min-w-0 h-9 bg-transparent text-sm text-neutral-50 placeholder:text-neutral-400/75 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleClear(true)}
                aria-label="Clear search query"
                className="w-8 h-8 inline-flex items-center justify-center text-neutral-400 hover:text-neutral-50 hover:bg-neutral-800 rounded-full shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            )}
            <button
              type="submit"
              className="h-9 px-3.5 bg-primary hover:bg-primary-hover active:scale-95 text-pure-white text-xs font-semibold rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Search
            </button>
          </form>

          <div className="mt-2.5 max-h-[52vh] overflow-y-auto overscroll-contain">
            {query.trim().length > 0 ? (
              <div className="bg-neutral-900 dark:bg-[#19191F] border border-border-main rounded-xl overflow-hidden">
                <SearchSuggestionsList
                  suggestions={suggestions}
                  isFetching={isFetching}
                  queryText={query.trim()}
                  onSelectVideo={handleSelectVideo}
                  onSelectCategory={handleSelectCategory}
                  onSelectKeyword={handleSelectKeyword}
                  compact
                />
              </div>
            ) : (
              renderQuickSuggestions(true)
            )}
          </div>
        </div>
      )}
    </>
  );
}
