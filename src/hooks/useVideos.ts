import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  startAfter,
  QueryConstraint,
  DocumentSnapshot,
  getCountFromServer,
  doc,
  getDoc,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { VideoPost } from "../types";

export function normalizeCategory(value: any): string {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

export function useFeaturedVideos(limitCount = 5) {
  return useQuery({
    queryKey: ["videos", "featured", limitCount],
    queryFn: async () => {
      const res = await fetch(`/api/videos?sortBy=featured&limitCount=${limitCount}`);
      if (!res.ok) throw new Error("Failed to fetch featured videos");
      const data = await res.json();
      return (data.videos || []) as VideoPost[];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 60 * 24, // 24 hours
  });
}

export function useTrendingVideos(limitCount = 4) {
  return useQuery({
    queryKey: ["videos", "trending", limitCount],
    queryFn: async () => {
      const res = await fetch(`/api/videos?trending=true&limitCount=${limitCount}`);
      if (!res.ok) throw new Error("Failed to fetch trending videos");
      return res.json() as Promise<PaginatedResponse>;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 60 * 24,
  });
}

export type VideoFilter = {
  category?: string;
  trending?: boolean;
  sortBy?: "publishedAt" | "views" | "duration" | "featured" | "random";
};

export function useInfiniteVideos(filter: VideoFilter, limitCount = 10) {
  return useInfiniteQuery({
    queryKey: ["videos", filter],
    queryFn: async ({
      pageParam = null,
    }: {
      pageParam: DocumentSnapshot | null;
    }) => {
      const constraints: QueryConstraint[] = [];

      if (filter.category && filter.category !== "All") {
        if (filter.category === "Trending") {
          constraints.push(where("trending", "==", true));
          constraints.push(orderBy("publishedAt", "desc"));
        } else if (filter.category === "Latest") {
          constraints.push(orderBy("publishedAt", "desc"));
        } else if (filter.category === "Popular") {
          constraints.push(orderBy("views", "desc"));
        } else {
          constraints.push(
            where("categories", "array-contains", filter.category),
          );
          // For category filtering, order by publishedAt desc unless we have a specific sortBy
          if (filter.sortBy && filter.sortBy !== "random") {
            constraints.push(orderBy(filter.sortBy, "desc"));
          } else {
            constraints.push(orderBy("publishedAt", "desc"));
          }
        }
      } else {
        if (filter.trending) {
          constraints.push(where("trending", "==", true));
        }
        if (filter.sortBy && filter.sortBy !== "random") {
          constraints.push(orderBy(filter.sortBy, "desc"));
        } else if (!filter.sortBy) {
          constraints.push(orderBy("publishedAt", "desc"));
        }
      }

      constraints.push(limit(limitCount));

      if (pageParam) {
        constraints.push(startAfter(pageParam));
      }

      const q = query(collection(db, "posts"), ...constraints, limit(1000));
      const snapshot = await getDocs(q);

      let videos = snapshot.docs.map(
        (doc) => ({ id: doc.id, ...doc.data() }) as VideoPost,
      );
      const lastDoc = snapshot.docs[snapshot.docs.length - 1] || null;

      // Client-side shuffle for "random" sort
      if (filter.sortBy === "random") {
        videos = videos.sort(() => Math.random() - 0.5);
      }

      return { videos, lastDoc };
    },
    getNextPageParam: (lastPage) => lastPage.lastDoc,
    initialPageParam: null as DocumentSnapshot | null,
    staleTime: 1000 * 60 * 60 * 24, // 5 minutes
    gcTime: 1000 * 60 * 60 * 24, // 30 minutes
  });
}

export function useVideoBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ["video", slug],
    queryFn: async () => {
      if (!slug) throw new Error("No slug provided");
      const res = await fetch(`/api/video/${slug}`);
      if (!res.ok) throw new Error("Video not found");
      return res.json();
    },
    initialData: () => {
      if (
        typeof window !== "undefined" &&
        (window as any).__INITIAL_VIDEO_DATA__
      ) {
        const data = (window as any).__INITIAL_VIDEO_DATA__;
        if (data.slug === slug) {
          return data;
        }
      }
      return undefined;
    },
    enabled: !!slug,
    staleTime: 1000 * 60 * 60 * 24, // 5 minutes
    gcTime: 1000 * 60 * 60 * 24, // 30 minutes
  });
}

let cachedLatestVideosForRelated: VideoPost[] | null = null;
let cachedLatestVideosForRelatedTime = 0;

export function useRelatedVideos(
  videoId: string | undefined,
  categories: string[] | undefined,
  tags: string[] | undefined,
  limitCount = 4,
) {
  const queryClient = useQueryClient();
  return useInfiniteQuery({
    queryKey: ["videos", "related", videoId],
    queryFn: async ({ pageParam = null }) => {
      if (!videoId || !categories || categories.length === 0) {
        return { videos: [], nextCursor: null };
      }

      const params = new URLSearchParams({
        videoId,
        categories: categories.join(","),
        tags: tags?.join(",") || "",
        limitCount: String(limitCount),
      });

      if (pageParam) {
        params.append("lastId", pageParam as string);
      }

      const res = await fetch(`/api/videos/related?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Failed to fetch related videos");
      }
      return res.json();
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage: any) => lastPage.nextCursor,
    initialData: () => {
      if (!videoId) return undefined;
      const cached = queryClient.getQueriesData({ queryKey: ["videos"] });
      let allVideos: VideoPost[] = [];
      cached.forEach(([_, data]: any) => {
        if (!data) return;
        if (data.pages)
          data.pages.forEach(
            (page: any) => page.videos && allVideos.push(...page.videos),
          );
        else if (Array.isArray(data)) allVideos.push(...data);
        else if (data.posts) allVideos.push(...data.posts);
      });

      const uniqueVideos = Array.from(new Map(allVideos.map((v) => [v.id, v])).values());
      const currentVideo = uniqueVideos.find((v) => v.id === videoId);
      const titleKeywords = currentVideo?.title
        ? currentVideo.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3)
        : [];

      let scoredVideos = uniqueVideos
        .filter((v) => v.id !== videoId)
        .map((v) => {
          let score = 0;
          if (categories && categories.length > 0) {
            const postCats = [...(v.categories || []), (v as any).category].filter(Boolean).map(normalizeCategory);
            const targetCats = categories.map(normalizeCategory);
            if (postCats.some((c) => targetCats.includes(c))) score += 5;
          }
          if (v.tags && tags && tags.length > 0) {
            v.tags.forEach((t) => {
              if (tags.includes(t)) score += 3;
            });
          }
          if (v.title && titleKeywords.length > 0) {
            const vTitle = v.title.toLowerCase();
            titleKeywords.forEach((kw) => {
              if (vTitle.includes(kw)) score += 2;
            });
          }
          const publishedAtMs = (v as any)._publishedAtMs || (v.publishedAt?.seconds ? v.publishedAt.seconds * 1000 : 0);
          const ageDays = (Date.now() - publishedAtMs) / (1000 * 60 * 60 * 24);
          if (ageDays >= 0 && ageDays < 30) score += 1;
          
          return { video: v, score };
        });

      scoredVideos.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        const aPub = (a.video as any)._publishedAtMs || (a.video.publishedAt?.seconds || 0) * 1000;
        const bPub = (b.video as any)._publishedAtMs || (b.video.publishedAt?.seconds || 0) * 1000;
        return bPub - aPub;
      });

      const related = scoredVideos.map((s) => s.video);

      if (related.length > 0) {
        const paginatedDocs = related.slice(0, limitCount);
        let nextCursor: string | null = null;
        if (related.length > limitCount) {
          nextCursor = paginatedDocs[paginatedDocs.length - 1]?.id || null;
        }
        return {
          pages: [{ videos: paginatedDocs, nextCursor }],
          pageParams: [1],
        };
      }
      return undefined;
    },
    enabled: !!videoId,
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
    gcTime: 1000 * 60 * 60 * 24, // 24 hours
  });
}

export function useLatestVideos(limitCount = 10) {
  return useQuery({
    queryKey: ["videos", "latest", limitCount],
    queryFn: async () => {
      const res = await fetch(`/api/videos?sortBy=publishedAt&limitCount=${limitCount}`);
      if (!res.ok) throw new Error("Failed to fetch latest videos");
      const data = await res.json();
      return (data.videos || []) as VideoPost[];
    },
    staleTime: 0,
    refetchOnMount: true,
    gcTime: 1000 * 60 * 60 * 24, // 24 hours
  });
}

export function useAdjacentVideos(
  publishedAt: any,
  currentSlug: string | undefined,
) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["videos", "adjacent", currentSlug],
    queryFn: async () => {
      if (!currentSlug) return { prev: null, next: null };

      const params = new URLSearchParams({
        currentSlug,
        seconds: String(publishedAt?.seconds || ""),
        nanoseconds: String(publishedAt?.nanoseconds || ""),
      });

      const res = await fetch(`/api/videos/adjacent?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Failed to fetch adjacent videos");
      }
      return res.json();
    },
    initialData: () => {
      if (!currentSlug) return undefined;
      const cached = queryClient.getQueriesData({ queryKey: ["videos"] });
      let allVideos: VideoPost[] = [];
      cached.forEach(([_, data]: any) => {
        if (!data) return;
        if (data.pages)
          data.pages.forEach(
            (page: any) => page.videos && allVideos.push(...page.videos),
          );
        else if (Array.isArray(data)) allVideos.push(...data);
        else if (data.posts) allVideos.push(...data.posts);
      });

      if (allVideos.length === 0) return undefined;
      const uniqueVideos = Array.from(
        new Map(allVideos.map((v) => [v.id, v])).values(),
      );
      uniqueVideos.sort(
        (a, b) => (b.publishedAt?.seconds || 0) - (a.publishedAt?.seconds || 0),
      );

      const idx = uniqueVideos.findIndex((v) => v.slug === currentSlug);
      if (idx > 0 && idx < uniqueVideos.length - 1) {
        return { prev: uniqueVideos[idx - 1], next: uniqueVideos[idx + 1] };
      }
      return undefined;
    },
    enabled: !!currentSlug,
    staleTime: 1000 * 60 * 60 * 24, // 5 minutes
    gcTime: 1000 * 60 * 60 * 24, // 30 minutes
  });
}

export type PaginationFilter = {
  category?: string;
  tag?: string;
  searchQuery?: string;
  trending?: boolean;
  sortBy?: "publishedAt" | "views" | "duration" | "featured" | "random";
};

export function buildQueryConstraints(filter: PaginationFilter) {
  const constraints: QueryConstraint[] = [];

  if (filter.searchQuery) {
    const q = filter.searchQuery.trim().toLowerCase();
    const searchWord = q.split(" ")[0];
    if (searchWord) {
      constraints.push(where("searchTerms", "array-contains", searchWord));
    }
  } else if (filter.category && filter.category !== "All") {
    constraints.push(where("categories", "array-contains", filter.category));
    if (filter.sortBy && filter.sortBy !== "random") {
      constraints.push(orderBy(filter.sortBy, "desc"));
    } else {
      constraints.push(orderBy("publishedAt", "desc"));
    }
  } else if (filter.tag) {
    constraints.push(where("tags", "array-contains", filter.tag));
    if (filter.sortBy && filter.sortBy !== "random") {
      constraints.push(orderBy(filter.sortBy, "desc"));
    } else {
      constraints.push(orderBy("publishedAt", "desc"));
    }
  } else {
    if (filter.sortBy && filter.sortBy !== "random") {
      constraints.push(orderBy(filter.sortBy, "desc"));
    } else if (!filter.sortBy) {
      constraints.push(orderBy("publishedAt", "desc"));
    }
  }

  return constraints;
}

export interface PaginatedResponse {
  videos: VideoPost[];
  total: number;
  page: number;
  totalPages: number;
}

let globalRandomSeed = Math.random().toString(36).substring(7);
let lastSortBy = "";

export function usePaginationVideos(
  filter: PaginationFilter,
  limitCount = 20,
  page = 1,
) {
  // Update the seed when the user selects 'random'
  if (filter.sortBy === "random" && lastSortBy !== "random") {
    globalRandomSeed = Math.random().toString(36).substring(7);
  }
  lastSortBy = filter.sortBy || "";

  return useQuery({
    queryKey: [
      "videos",
      "page",
      filter,
      limitCount,
      page,
      filter.sortBy === "random" ? globalRandomSeed : null,
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filter.category) params.append("category", filter.category);
      if (filter.tag) params.append("tag", filter.tag);
      if (filter.searchQuery) params.append("q", filter.searchQuery);
      if (filter.trending !== undefined) params.append("trending", filter.trending.toString());
      if (filter.sortBy) {
        params.append("sortBy", filter.sortBy);
        if (filter.sortBy === "random") {
          params.append("seed", globalRandomSeed);
        }
      }
      params.append("limitCount", limitCount.toString());
      params.append("page", page.toString());

      const res = await fetch(`/api/videos?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch videos");
      const data = await res.json();
      return data as PaginatedResponse;
    },
    initialData: () => {
      if (
        typeof window !== "undefined" &&
        (window as any).__INITIAL_CATEGORY_DATA__
      ) {
        const init = (window as any).__INITIAL_CATEGORY_DATA__;
        if (
          page === 1 &&
          (!filter.sortBy || filter.sortBy === "publishedAt") &&
          filter.category &&
          normalizeCategory(init.slug) === normalizeCategory(filter.category)
        ) {
          return {
            videos: init.videos,
            total: init.total,
            page: 1,
            totalPages: init.totalPages,
          };
        }
      }
      return undefined;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 60 * 24, // 24 hours
  });
}
