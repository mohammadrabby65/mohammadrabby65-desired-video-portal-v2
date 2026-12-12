import { memo } from "react";

export const SkeletonCard = memo(function SkeletonCard() {
  return (
    <div className="flex flex-col rounded-xl overflow-hidden bg-neutral-900 border border-border-main animate-pulse min-w-0">
      <div className="aspect-video bg-neutral-800/80 w-full relative overflow-hidden">
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.6s_infinite] bg-gradient-to-r from-transparent via-white/[0.05] to-transparent" />
        <div className="absolute bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 h-4 w-10 sm:w-12 rounded-md bg-neutral-900/80" />
      </div>
      <div className="flex flex-col gap-1.5 p-2 sm:p-2.5">
        <div className="h-3.5 sm:h-4 bg-neutral-800 rounded-md w-11/12" />
        <div className="h-3 sm:h-3.5 bg-neutral-800/70 rounded-md w-2/3" />
      </div>
    </div>
  );
});

export const HeroSpotlightSkeleton = memo(function HeroSpotlightSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl sm:rounded-2xl overflow-hidden bg-neutral-900 border border-border-main animate-pulse">
      <div className="lg:col-span-7 w-full h-[115px] sm:h-auto sm:aspect-video bg-neutral-800 relative" />
      <div className="lg:col-span-5 px-2.5 py-[6px] sm:p-5 lg:p-6 flex flex-col justify-between gap-1.5 sm:gap-4 border-t lg:border-t-0 lg:border-l border-border-main/80">
        <div className="flex flex-col gap-1.5 sm:gap-2">
          <div className="hidden sm:flex items-center gap-2">
            <div className="h-4 w-24 rounded bg-neutral-800" />
            <div className="h-4 w-12 rounded bg-neutral-800" />
          </div>
          <div className="h-4 sm:h-5 bg-neutral-800 rounded w-11/12" />
          <div className="h-3 bg-neutral-800 rounded w-1/2" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-[35px] sm:h-11 flex-1 sm:flex-none sm:w-32 rounded-lg sm:rounded-xl bg-neutral-800" />
          <div className="h-[35px] sm:h-11 w-28 rounded-lg sm:rounded-xl bg-neutral-800" />
        </div>
      </div>
    </div>
  );
});
