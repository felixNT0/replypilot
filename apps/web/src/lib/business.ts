import { api } from "@/lib/api";

const CACHE_KEY = "rp_businesses";
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

interface CacheEntry {
  data: unknown[];
  ts: number;
}

function readCache(): unknown[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry;
    if (Date.now() - entry.ts > CACHE_TTL) return null;
    return entry.data;
  } catch {
    return null;
  }
}

function writeCache(data: unknown[]) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ data, ts: Date.now() }));
  } catch {
    // storage full / private mode — caching is best-effort
  }
}

/**
 * Fetch the user's businesses with a sessionStorage cache.
 * Every dashboard page calls /businesses on mount — without this each
 * navigation pays a full API roundtrip before page data can load.
 * Stale-while-revalidate: cached data returns instantly and a fresh
 * copy is fetched in the background.
 */
export async function getBusinesses<T = any>(): Promise<T[]> {
  const cached = readCache();
  if (cached) {
    api.get<T[]>("/businesses")
      .then((fresh) => writeCache(fresh))
      .catch(() => {});
    return cached as T[];
  }
  const data = await api.get<T[]>("/businesses");
  writeCache(data);
  return data;
}
