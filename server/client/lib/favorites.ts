import AsyncStorage from "@react-native-async-storage/async-storage";

const FAVORITES_KEY = "@geometrics_favorites";
const RECENT_KEY = "@geometrics_recent";
const COMPARE_KEY = "@geometrics_compare";
const MAX_RECENT = 10;

export async function getFavorites(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function toggleFavorite(countryId: string): Promise<string[]> {
  try {
    const current = await getFavorites();
    const idx = current.indexOf(countryId);
    const next =
      idx >= 0
        ? current.filter((id) => id !== countryId)
        : [countryId, ...current];
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export async function isFavorite(countryId: string): Promise<boolean> {
  const favs = await getFavorites();
  return favs.includes(countryId);
}

export async function getRecentlyViewed(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function addRecentlyViewed(countryId: string): Promise<void> {
  try {
    const current = await getRecentlyViewed();
    const filtered = current.filter((id) => id !== countryId);
    const next = [countryId, ...filtered].slice(0, MAX_RECENT);
    await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {}
}

export async function clearRecentlyViewed(): Promise<void> {
  try {
    await AsyncStorage.removeItem(RECENT_KEY);
  } catch {}
}

export async function getSavedComparisons(): Promise<string[][]> {
  try {
    const raw = await AsyncStorage.getItem(COMPARE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveComparison(countryIds: string[]): Promise<void> {
  try {
    const current = await getSavedComparisons();
    const key = [...countryIds].sort().join(",");
    const filtered = current.filter((c) => [...c].sort().join(",") !== key);
    const next = [countryIds, ...filtered].slice(0, 5);
    await AsyncStorage.setItem(COMPARE_KEY, JSON.stringify(next));
  } catch {}
}

export async function clearAllData(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([FAVORITES_KEY, RECENT_KEY, COMPARE_KEY]);
  } catch {}
}
