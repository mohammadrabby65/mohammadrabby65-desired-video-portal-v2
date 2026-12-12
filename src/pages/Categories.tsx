import { usePublicCategories } from "../hooks/useCategories";
import { Link } from "react-router-dom";
import { Category } from "../types";
import { SEO } from "../components/seo/SEO";

import { Helmet } from "react-helmet-async";

// Define an interface extending Category to include total videos count
interface CategoryWithCount extends Category {
  totalVideos?: number;
}

export function Categories() {
  const { data: rawCategories = [], isLoading, error } = usePublicCategories();
  const categories = [...rawCategories].sort(
    (a, b) => (a.displayOrder || 0) - (b.displayOrder || 0),
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "All Categories",
    description: "Browse all video categories.",
    url: typeof window !== "undefined" ? window.location.href : "",
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: typeof window !== "undefined" ? window.location.origin : "",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Categories",
          item: typeof window !== "undefined" ? window.location.href : "",
        },
      ],
    },
  };

  return (
    <div className="flex-1 pb-8 sm:pb-16 pt-4 sm:pt-8">
      <SEO
        title="All Categories"
        description="Browse all video categories on DesiredHub. Find your favorite desi porn, horny bhabhis, Indian sex videos, and adult content streamed in high quality."
      />
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <div className="container mx-auto px-3 sm:px-6 lg:px-8">
        <h1 className="text-xl sm:text-3xl lg:text-4xl font-bold text-neutral-50 mb-5 sm:mb-8 tracking-tight">
          Categories
        </h1>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[4/3] rounded-2xl bg-neutral-900 border border-neutral-700 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="text-primary font-medium text-sm sm:text-base">Error: {error.message}</div>
        ) : categories?.length === 0 ? (
          <div className="text-center py-16 sm:py-20 bg-neutral-900 rounded-2xl border border-neutral-700">
            <h2 className="text-lg sm:text-xl font-semibold text-neutral-50 mb-2">
              No categories found
            </h2>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4">
            {categories?.map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className="group relative aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden bg-neutral-900 border border-neutral-700 hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-all shadow-sm hover:shadow-md block"
              >
                {cat.thumbnailUrl ? (
                  <img
                    src={cat.thumbnailUrl}
                    alt={cat.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="absolute inset-0 w-full h-full bg-neutral-800 flex items-center justify-center">
                    <span className="text-neutral-500 text-xs sm:text-sm font-medium">
                      No Image
                    </span>
                  </div>
                )}

                {/* Bottom Label Pill */}
                <div className="absolute inset-x-0 bottom-0 p-2 sm:p-3.5">
                  <div className="inline-block max-w-full bg-neutral-950/90 backdrop-blur-xs border border-neutral-700 px-2.5 sm:px-3 py-1 rounded-lg">
                    <h3 className="text-neutral-50 font-bold text-xs sm:text-base truncate group-hover:text-primary transition-colors">
                      {cat.name}
                    </h3>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
