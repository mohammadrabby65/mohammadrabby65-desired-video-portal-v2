import { useState, useEffect } from "react";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  Menu,
  Dices,
  ShieldAlert,
  Mail,
  Send,
  ChevronRight,
  House,
  Flame,
  LayoutGrid,
  Search as SearchIcon,
} from "lucide-react";
import { LiveSearch } from "./LiveSearch";
import { Sidebar } from "./Sidebar";
import { ScriptManager } from "./ScriptManager";

export function Layout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isNavigatingRandom, setIsNavigatingRandom] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setIsMobileSearchOpen(false);
  }, [location.pathname, location.search]);

  const handleRandomVideo = async () => {
    if (isNavigatingRandom) return;
    setIsNavigatingRandom(true);
    try {
      const res = await fetch("/api/videos/random-slug");
      if (res.ok) {
        const data = await res.json();
        if (data.slug) {
          navigate(`/video/${data.slug}`);
        }
      }
    } catch (err) {
      console.error("Failed to fetch random video", err);
    } finally {
      setIsNavigatingRandom(false);
    }
  };

  const handleMobileSearchNav = () => {
    setIsMobileSearchOpen((prev) => !prev);
  };

  const isHomeActive = location.pathname === "/" && !isMobileSearchOpen;
  const isTrendingActive = location.pathname === "/category/trending";
  const isCategoriesActive =
    location.pathname === "/categories" ||
    (location.pathname.startsWith("/category/") && !isTrendingActive);
  const isSearchActive = isMobileSearchOpen || location.pathname === "/search";

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50 flex flex-col w-full overflow-x-hidden relative selection:bg-primary/30 selection:text-pure-white pb-[calc(78px+env(safe-area-inset-bottom))] md:pb-0">
      <ScriptManager />
      <header className="sticky top-0 z-50 bg-neutral-950/95 dark:bg-[#101014]/92 backdrop-blur-xl border-b border-border-main">
        <div className="container mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4 relative">
          {/* Left Zone: Hamburger Button & Existing Brand Logo */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="h-10 w-10 inline-flex items-center justify-center rounded-full bg-neutral-800 hover:bg-neutral-700 active:scale-95 border border-border-main text-neutral-50 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0 cursor-pointer"
              aria-label="Open categories menu"
            >
              <Menu className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-neutral-50 shrink-0" strokeWidth={1.9} />
            </button>
            <Link
              to="/"
              aria-label="DesiredHub Home"
              className="inline-flex items-center shrink-0 rounded-lg py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <img
                src="https://i.ibb.co.com/ZzT2wvV0/Header-Logo-White-Version.png"
                alt="DesiredHub"
                width={640}
                height={160}
                className="h-8 min-[360px]:h-9 min-[390px]:h-9 md:h-9 w-auto aspect-[4/1] object-contain object-left block dark:hidden shrink-0"
                referrerPolicy="no-referrer"
              />
              <img
                src="https://i.ibb.co.com/SwNGJTLW/Header-Logo-black-Version.png"
                alt="DesiredHub"
                width={640}
                height={160}
                className="h-8 min-[360px]:h-9 min-[390px]:h-9 md:h-9 w-auto aspect-[4/1] object-contain object-left hidden dark:block shrink-0"
                referrerPolicy="no-referrer"
              />
            </Link>
          </div>

          {/* Right Zone: Search (Mobile & Desktop) & Desktop Random Action */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <LiveSearch
              isMobileOpen={isMobileSearchOpen}
              onMobileToggle={setIsMobileSearchOpen}
            />
            <button
              type="button"
              onClick={handleRandomVideo}
              disabled={isNavigatingRandom}
              title="Watch a Random Video"
              aria-label="Watch a Random Video"
              className="hidden md:inline-flex h-10 w-10 lg:w-auto lg:px-3.5 items-center justify-center gap-2 rounded-full bg-neutral-800 hover:bg-neutral-700 active:scale-95 border border-border-main text-neutral-50 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0 cursor-pointer"
            >
              <Dices
                className={`w-[18px] h-[18px] sm:w-5 sm:h-5 text-primary shrink-0 ${
                  isNavigatingRandom ? "animate-spin" : ""
                }`}
                strokeWidth={1.9}
              />
              <span className="hidden lg:inline text-xs font-semibold whitespace-nowrap">
                Random
              </span>
            </button>
          </div>
        </div>
      </header>

      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <main className="flex-1 flex flex-col min-w-0 w-full overflow-x-hidden">
        <Outlet />
      </main>

      {/* Dedicated DMCA / Abuse / Report Support Card */}
      <section aria-label="DMCA and Content Reporting" className="container mx-auto px-3 sm:px-6 lg:px-8 my-5 sm:my-10">
        <div className="max-w-5xl mx-auto bg-neutral-900 border border-white/[0.08] rounded-xl sm:rounded-2xl p-4 sm:p-6 transition-colors">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5">
            <div className="space-y-1 max-w-xl">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.9} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-neutral-50 tracking-tight">
                    DMCA / Abuse / Report
                  </h3>
                  <a
                    href="mailto:dmca@desiredhub.xyz?subject=DMCA%20Copyright%20Infringement%20Notice"
                    className="inline-flex items-center gap-1.5 text-amber-400 font-mono text-xs font-medium hover:underline"
                  >
                    <Mail className="w-3.5 h-3.5 text-amber-500 shrink-0" strokeWidth={1.9} />
                    <span>dmca@desiredhub.xyz</span>
                  </a>
                </div>
              </div>

              <p className="text-neutral-400 text-xs sm:text-sm leading-relaxed pt-1">
                Report copyright infringement, abusive content, or request removal of content from DesiredHub.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2 shrink-0">
              <a
                href="mailto:dmca@desiredhub.xyz?subject=DMCA%20Copyright%20Infringement%20Notice"
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-neutral-950 font-bold text-xs sm:text-sm transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={1.9} />
                <span>Report DMCA</span>
              </a>

              <Link
                to="/dmca"
                className="min-h-[44px] inline-flex items-center justify-center gap-1 px-3 sm:px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:scale-[0.98] text-neutral-50 font-semibold text-xs sm:text-sm transition-all duration-150 border border-white/10 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span>View Policy</span>
                <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" strokeWidth={1.9} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[0.08] bg-neutral-950 py-6 sm:py-7 mt-auto">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-center sm:text-left">
          <p className="text-neutral-500 text-xs sm:text-sm">
            &copy; {new Date().getFullYear()} DesiredHub. All rights reserved.
          </p>
          <nav aria-label="Legal and Compliance" className="flex flex-wrap justify-center items-center gap-2.5 sm:gap-4 text-xs sm:text-sm text-neutral-400">
            <Link to="/2257" className="py-1 px-1 rounded hover:text-neutral-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              18 U.S.C. § 2257
            </Link>
            <span aria-hidden="true" className="text-neutral-600">·</span>
            <Link to="/dmca" className="py-1 px-1 rounded hover:text-neutral-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              DMCA / Report
            </Link>
            <span aria-hidden="true" className="text-neutral-600">·</span>
            <Link to="/privacy-policy" className="py-1 px-1 rounded hover:text-neutral-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              Privacy Policy
            </Link>
          </nav>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Quick-Nav Bar (<= 767px) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-neutral-950/95 dark:bg-[#101014]/95 backdrop-blur-xl border-t border-border-main pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-[60px] items-center px-1.5 gap-1">
          <Link
            to="/"
            onClick={() => setIsMobileSearchOpen(false)}
            aria-current={isHomeActive ? "page" : undefined}
            className={`min-h-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isHomeActive
                ? "bg-primary/12 text-primary"
                : "text-neutral-400 hover:text-neutral-50"
            }`}
          >
            <House className="w-[18px] h-[18px] shrink-0" strokeWidth={isHomeActive ? 2.2 : 1.85} />
            <span className="text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap">
              Home
            </span>
          </Link>

          <Link
            to="/category/trending"
            onClick={() => setIsMobileSearchOpen(false)}
            aria-current={isTrendingActive ? "page" : undefined}
            className={`min-h-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isTrendingActive
                ? "bg-primary/12 text-primary"
                : "text-neutral-400 hover:text-neutral-50"
            }`}
          >
            <Flame className="w-[18px] h-[18px] shrink-0" strokeWidth={isTrendingActive ? 2.2 : 1.85} />
            <span className="text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap">
              Trending
            </span>
          </Link>

          <Link
            to="/categories"
            onClick={() => setIsMobileSearchOpen(false)}
            aria-current={isCategoriesActive ? "page" : undefined}
            className={`min-h-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isCategoriesActive
                ? "bg-primary/12 text-primary"
                : "text-neutral-400 hover:text-neutral-50"
            }`}
          >
            <LayoutGrid className="w-[18px] h-[18px] shrink-0" strokeWidth={isCategoriesActive ? 2.2 : 1.85} />
            <span className="text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap">
              Categories
            </span>
          </Link>

          <button
            type="button"
            onClick={handleMobileSearchNav}
            aria-expanded={isMobileSearchOpen}
            className={`min-h-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isSearchActive
                ? "bg-primary/12 text-primary"
                : "text-neutral-400 hover:text-neutral-50"
            }`}
          >
            <SearchIcon className="w-[18px] h-[18px] shrink-0" strokeWidth={isSearchActive ? 2.2 : 1.85} />
            <span className="text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap">
              Search
            </span>
          </button>

          <button
            type="button"
            onClick={handleRandomVideo}
            disabled={isNavigatingRandom}
            className="min-h-[44px] py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-neutral-400 hover:text-neutral-50 disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Dices
              className={`w-[18px] h-[18px] shrink-0 ${isNavigatingRandom ? "animate-spin text-primary" : ""}`}
              strokeWidth={1.85}
            />
            <span className="text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap">
              Random
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
