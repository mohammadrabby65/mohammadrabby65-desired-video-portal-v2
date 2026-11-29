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
    <div className="grid grid-cols-1 lg:grid-cols-12 rounded-[14px] sm:rounded-2xl overflow-hidden bg-neutral-900 border border-neutral-700 animate-pulse">
      <div className="lg:col-span-7 w-full h-[115px] sm:h-[180px] lg:h-auto lg:aspect-video bg-neutral-800 relative" />
      <div className="lg:col-span-5 min-h-[86px] sm:min-h-0 px-2.5 py-[3px] sm:p-4 lg:p-6 flex flex-col justify-between gap-[1px] sm:gap-3 border-t lg:border-t-0 lg:border-l border-neutral-850">
        <div className="flex flex-col gap-[1px] sm:gap-2">
          <div className="flex items-center gap-1.5">
            <div className="h-[17px] sm:h-5 w-22 sm:w-24 rounded bg-neutral-800" />
            <div className="h-[17px] sm:h-5 w-9 sm:w-10 rounded bg-neutral-800" />
          </div>
          <div className="h-[13px] sm:h-5 bg-neutral-800 rounded w-full" />
          <div className="h-[13px] sm:h-5 bg-neutral-800 rounded w-3/4" />
          <div className="h-[10px] sm:h-3.5 bg-neutral-800 rounded w-1/2" />
        </div>
        <div className="flex items-center">
          <div className="h-8 sm:h-9 w-24 sm:w-32 rounded-lg sm:rounded-xl bg-neutral-800" />
        </div>
      </div>
    </div>
  );
});
