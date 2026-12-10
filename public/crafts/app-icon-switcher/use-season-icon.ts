import { useEffect } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DEFAULT_APP_ICON_ID, isSeasonalAppIcon, type AppIconId } from "./app-icons";
import { NO_SEASON_MEMORY, planSeasonIcon, winterIconFor, type SeasonIconMemory } from "./season-icon";
import { changeAppIcon, syncAppIconFromDevice } from "./use-app-icon";

const KEY = "season-icon-memory";
// iOS refuses an icon change while the app is launching, so wait, and try again if it says no
const ATTEMPTS_MS = [3000, 6000, 12000];

async function applySeasonIcon() {
  const saved = await AsyncStorage.getItem(KEY);
  const memory: SeasonIconMemory<AppIconId> = saved ? JSON.parse(saved) : { ...NO_SEASON_MEMORY };
  const season = winterIconFor(new Date());
  const plan = planSeasonIcon<AppIconId>(
    season ? "frost" : null, // map your calendar onto your own icon ids here
    season?.year ?? null,
    syncAppIconFromDevice(),
    memory,
    DEFAULT_APP_ICON_ID,
    isSeasonalAppIcon
  );
  if (!plan) return;
  if (plan.icon) await changeAppIcon(plan.icon);
  // Saved only once the icon has changed, so a refusal is planned again next time
  await AsyncStorage.setItem(KEY, JSON.stringify(plan.memory));
}

/**
 * Mount once, near the root. iOS only: on Android some launchers drop the
 * Home Screen icon when the alias changes, which is fine when the user asked
 * for a new icon and not when the app decided to. Android users pick the
 * seasonal icons by hand in the picker.
 */
export function useSeasonIcon() {
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const attempt = (index: number) => {
      timer = setTimeout(() => {
        if (cancelled) return;
        applySeasonIcon().catch(() => {
          if (index + 1 < ATTEMPTS_MS.length) attempt(index + 1);
        });
      }, ATTEMPTS_MS[index] - (index > 0 ? ATTEMPTS_MS[index - 1] : 0));
    };
    attempt(0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);
}
