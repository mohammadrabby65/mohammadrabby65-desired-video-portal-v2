import { memo } from "react";

export const SkeletonCard = memo(function SkeletonCard() {
  return (
    <div className="flex flex-col gap-1.5 sm:gap-2.5 animate-pulse min-w-0">
      <div className="aspect-video rounded-xl bg-neutral-900 border border-neutral-700 w-full relative overflow-hidden">
        <div className="absolute bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 h-4 w-10 sm:w-12 rounded-md bg-neutral-800" />
      </div>
      <div className="flex flex-col gap-1 sm:gap-1.5 px-0.5">
        <div className="h-3.5 sm:h-4 bg-neutral-900 rounded-md w-11/12" />
        <div className="h-3 sm:h-3.5 bg-neutral-900/70 rounded-md w-2/3" />
      </div>
    </div>
  );
});

export const HeroSpotlightSkeleton = memo(function HeroSpotlightSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-neutral-900 border border-neutral-700 animate-pulse">
      <div className="lg:col-span-7 w-full h-[176px] sm:h-[220px] lg:h-auto lg:aspect-video bg-neutral-800 relative" />
      <div className="lg:col-span-5 p-3.5 sm:p-5 lg:p-8 flex flex-col justify-between gap-2.5 sm:gap-4 border-t lg:border-t-0 lg:border-l border-neutral-850">
        <div className="space-y-1.5 sm:space-y-3 lg:space-y-3.5">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="h-4 sm:h-5 w-24 sm:w-28 rounded-md bg-neutral-800" />
            <div className="h-4 sm:h-5 w-10 sm:w-12 rounded-md bg-neutral-800" />
          </div>
          <div className="h-4 sm:h-7 bg-neutral-800 rounded-md sm:rounded-lg w-full" />
          <div className="h-4 sm:h-7 bg-neutral-800 rounded-md sm:rounded-lg w-3/4" />
          <div className="h-3.5 sm:h-4 bg-neutral-800 rounded w-1/2" />
        </div>
        <div className="pt-1 lg:pt-2">
          <div className="h-9 sm:h-11 w-28 sm:w-40 rounded-xl bg-neutral-800" />
        </div>
      </div>
    </div>
  );
});
