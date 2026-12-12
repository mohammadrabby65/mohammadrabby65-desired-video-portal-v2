import { Link, useLocation } from "react-router-dom";
import { House, LayoutGrid, X, TrendingUp, Clock, ArrowRight } from "lucide-react";
import { usePublicCategories } from "../../hooks/useCategories";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation();

  const { data: rawCategories = [], isLoading } = usePublicCategories(isOpen);
  const categories = [...rawCategories].sort(
    (a, b) => (a.displayOrder || 0) - (b.displayOrder || 0),
  );

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/80 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed top-0 left-0 bottom-0 w-64 bg-neutral-950 border-r border-neutral-700 z-50 transform transition-transform duration-200 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } overflow-y-auto`}
      >
        <div className="p-4 flex items-center justify-between border-b border-neutral-850">
          <Link
            to="/"
            onClick={onClose}
            aria-label="DesiredHub Home"
            className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <img
              src="https://i.ibb.co.com/ZzT2wvV0/Header-Logo-White-Version.png"
              alt="DesiredHub"
              width={640}
              height={160}
              className="h-9 w-auto aspect-[4/1] object-contain object-left block dark:hidden"
              referrerPolicy="no-referrer"
            />
            <img
              src="https://i.ibb.co.com/SwNGJTLW/Header-Logo-black-Version.png"
              alt="DesiredHub"
              width={640}
              height={160}
              className="h-9 w-auto aspect-[4/1] object-contain object-left hidden dark:block"
              referrerPolicy="no-referrer"
            />
          </Link>
          <button
            onClick={onClose}
            className="h-9 w-9 flex items-center justify-center bg-neutral-800 hover:bg-neutral-700 active:scale-95 border border-neutral-700 rounded-full transition-all duration-150 cursor-pointer"
            aria-label="Close menu"
          >
            <X className="w-[18px] h-[18px] text-neutral-50" strokeWidth={1.9} />
          </button>
        </div>

        <nav className="p-4 flex flex-col gap-1.5">
          <Link
            to="/"
            onClick={onClose}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 active:scale-[0.98] ${
              location.pathname === "/"
                ? "bg-primary text-pure-white shadow-xs"
                : "text-neutral-400 hover:text-neutral-50 hover:bg-neutral-800"
            }`}
          >
            <House className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
            <span>Home</span>
          </Link>

          <div className="mt-6 mb-2 px-3 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-neutral-500">
            <div className="flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-neutral-500" strokeWidth={1.9} />
              <span>Categories</span>
            </div>
            <Link
              to="/categories"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-neutral-400 hover:text-neutral-50 transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.9} />
            </Link>
          </div>

          {isLoading ? (
            <div className="px-3 py-2 text-sm text-neutral-500">Loading...</div>
          ) : (
            categories.slice(0, 8).map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                onClick={onClose}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-semibold transition-all duration-150 active:scale-[0.98] ${
                  location.pathname === `/category/${cat.slug}`
                    ? "bg-primary text-pure-white shadow-xs"
                    : "text-neutral-400 hover:text-neutral-50 hover:bg-neutral-800"
                }`}
              >
                {cat.name}
              </Link>
            ))
          )}

          <div className="mt-6 mb-2 px-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 border-t border-neutral-850 pt-4">
            Other
          </div>

          <Link
            to="/category/trending"
            onClick={onClose}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-semibold transition-all duration-150 active:scale-[0.98] ${
              location.pathname === "/category/trending"
                ? "bg-primary text-pure-white shadow-xs"
                : "text-neutral-400 hover:text-neutral-50 hover:bg-neutral-800"
            }`}
          >
            <TrendingUp
              className={`w-[18px] h-[18px] shrink-0 ${
                location.pathname === "/category/trending" ? "text-pure-white" : "text-primary"
              }`}
              strokeWidth={1.9}
            />
            <span>Trending</span>
          </Link>

          <Link
            to="/category/latest"
            onClick={onClose}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-semibold transition-all duration-150 active:scale-[0.98] ${
              location.pathname === "/category/latest"
                ? "bg-primary text-pure-white shadow-xs"
                : "text-neutral-400 hover:text-neutral-50 hover:bg-neutral-800"
            }`}
          >
            <Clock
              className={`w-[18px] h-[18px] shrink-0 ${
                location.pathname === "/category/latest" ? "text-pure-white" : "text-neutral-400"
              }`}
              strokeWidth={1.9}
            />
            <span>New</span>
          </Link>
        </nav>
      </div>
    </>
  );
}
