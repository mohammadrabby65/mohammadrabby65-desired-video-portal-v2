import { Link, useLocation } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
}

export function Pagination({ currentPage, totalPages }: PaginationProps) {
  const location = useLocation();

  if (totalPages <= 1) return null;

  const createPageUrl = (page: number) => {
    const searchParams = new URLSearchParams(location.search);
    if (page <= 1) {
      searchParams.delete("page");
    } else {
      searchParams.set("page", page.toString());
    }
    const qs = searchParams.toString();
    return qs ? `${location.pathname}?${qs}` : location.pathname;
  };

  const getPageNumbers = () => {
    const pages: (number | "...")[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(
          1,
          "...",
          totalPages - 3,
          totalPages - 2,
          totalPages - 1,
          totalPages,
        );
      } else {
        pages.push(
          1,
          "...",
          currentPage - 1,
          currentPage,
          currentPage + 1,
          "...",
          totalPages,
        );
      }
    }
    return pages;
  };

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 sm:mt-12 flex flex-col items-center gap-3 px-2 max-w-full tabular-nums"
    >
      <div className="flex flex-wrap sm:flex-nowrap justify-center items-center gap-2 w-full sm:w-auto">
        <Link
          to={currentPage > 1 ? createPageUrl(currentPage - 1) : "#"}
          aria-disabled={currentPage <= 1}
          tabIndex={currentPage <= 1 ? -1 : undefined}
          className={`order-2 sm:order-1 min-h-[44px] px-4 inline-flex items-center justify-center gap-1 rounded-full text-xs sm:text-sm font-semibold transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            currentPage > 1
              ? "bg-neutral-800 border-white/10 text-neutral-50 hover:bg-neutral-700"
              : "bg-neutral-900 border-white/[0.06] text-neutral-500 cursor-not-allowed pointer-events-none"
          }`}
        >
          <ChevronLeft className="w-4 h-4 shrink-0" strokeWidth={2} />
          <span>Prev</span>
        </Link>

        <div className="order-1 sm:order-2 w-full sm:w-auto flex flex-wrap justify-center items-center gap-1 sm:gap-1.5">
          {getPageNumbers().map((page, idx) =>
            typeof page === "number" ? (
              <Link
                key={idx}
                to={createPageUrl(page)}
                aria-label={`Page ${page}`}
                aria-current={currentPage === page ? "page" : undefined}
                className={`min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] px-2.5 flex items-center justify-center rounded-full text-xs sm:text-sm font-bold transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  currentPage === page
                    ? "bg-primary hover:bg-primary-hover border-primary text-pure-white shadow-sm"
                    : "bg-neutral-800/90 border-white/10 text-neutral-400 hover:bg-neutral-700 hover:text-neutral-50"
                }`}
              >
                {page}
              </Link>
            ) : (
              <span
                key={idx}
                aria-hidden="true"
                className="w-5 sm:w-7 flex justify-center text-xs sm:text-sm text-neutral-500 select-none"
              >
                ...
              </span>
            ),
          )}
        </div>

        <Link
          to={currentPage < totalPages ? createPageUrl(currentPage + 1) : "#"}
          aria-disabled={currentPage >= totalPages}
          tabIndex={currentPage >= totalPages ? -1 : undefined}
          className={`order-3 min-h-[44px] px-4 inline-flex items-center justify-center gap-1 rounded-full text-xs sm:text-sm font-semibold transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            currentPage < totalPages
              ? "bg-neutral-800 border-white/10 text-neutral-50 hover:bg-neutral-700"
              : "bg-neutral-900 border-white/[0.06] text-neutral-500 cursor-not-allowed pointer-events-none"
          }`}
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4 shrink-0" strokeWidth={2} />
        </Link>
      </div>

      <p className="text-xs font-medium text-neutral-400">
        Page <span className="text-neutral-100 font-semibold">{currentPage}</span> of{" "}
        <span className="text-neutral-100 font-semibold">{totalPages}</span>
      </p>
    </nav>
  );
}
