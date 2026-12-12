import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDistanceToNow } from "date-fns/formatDistanceToNow";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatViews(views?: number): string {
  if (views === undefined || views === null || isNaN(views)) {
    return "0";
  }
  if (views >= 1000000) {
    return (views / 1000000).toFixed(1) + "M";
  }
  if (views >= 1000) {
    return (views / 1000).toFixed(1) + "K";
  }
  return views.toString();
}

export function formatTimeAgo(timestamp: any): string {
  if (!timestamp) return "";
  try {
    let date: Date;
    if (typeof timestamp?.toDate === "function") {
      date = timestamp.toDate();
    } else if (typeof timestamp?.seconds === "number") {
      date = new Date(timestamp.seconds * 1000);
    } else if (typeof timestamp?._seconds === "number") {
      date = new Date(timestamp._seconds * 1000);
    } else {
      date = new Date(timestamp);
    }
    if (isNaN(date.getTime())) return "";
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return "";
  }
}
