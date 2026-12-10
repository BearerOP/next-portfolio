import type { ImageSourcePropType } from "react-native";

/**
 * Every app icon, in the order the picker shows them. The first is the app's
 * own icon. `nativeKey` is the key the icon has in app.json under
 * expo-dynamic-app-icon ("DEFAULT" for the app's own icon), and it is the
 * name both iOS and Android know the icon by.
 */
export type AppIconId = "classic" | "paper" | "midnight" | "sunrise" | "mint" | "frost";

export interface AppIconOption {
  id: AppIconId;
  nativeKey: string;
  name: string;
  /** What the icon looks like. Screen readers read this, so do not repeat the name. */
  subtitle: string;
  image: ImageSourcePropType;
  /** Set on icons that only show in the picker during a season. */
  season?: "winter";
}

export const APP_ICONS: readonly AppIconOption[] = [
  {
    id: "classic",
    nativeKey: "DEFAULT",
    name: "Classic",
    subtitle: "Cream star on indigo",
    image: require("@/assets/app-icons/classic.png"),
  },
  {
    id: "paper",
    nativeKey: "paper",
    name: "Paper",
    subtitle: "Indigo star on cream",
    image: require("@/assets/app-icons/paper.png"),
  },
  {
    id: "midnight",
    nativeKey: "midnight",
    name: "Midnight",
    subtitle: "White star on black",
    image: require("@/assets/app-icons/midnight.png"),
  },
  {
    id: "sunrise",
    nativeKey: "sunrise",
    name: "Sunrise",
    subtitle: "White star on an orange sky",
    image: require("@/assets/app-icons/sunrise.png"),
  },
  {
    id: "mint",
    nativeKey: "mint",
    name: "Mint",
    subtitle: "Dark green star on mint",
    image: require("@/assets/app-icons/mint.png"),
  },
  {
    id: "frost",
    nativeKey: "frost",
    name: "Frost",
    subtitle: "A snow-capped star on icy blue",
    image: require("@/assets/app-icons/frost.png"),
    season: "winter",
  },
];

export const DEFAULT_APP_ICON_ID: AppIconId = APP_ICONS[0].id;

export function getAppIconById(id: AppIconId): AppIconOption {
  return APP_ICONS.find((icon) => icon.id === id) ?? APP_ICONS[0];
}

/** The icon the device reports, as one of ours. An unknown key means the app's own icon. */
export function appIconIdFromNative(nativeKey: string | null | undefined): AppIconId {
  return APP_ICONS.find((icon) => icon.nativeKey === nativeKey)?.id ?? DEFAULT_APP_ICON_ID;
}

export function isSeasonalAppIcon(id: AppIconId): boolean {
  return getAppIconById(id).season !== undefined;
}

/** The icons to offer today: seasonal ones only while their season is on. */
export function availableAppIcons(inSeason: boolean): readonly AppIconOption[] {
  return APP_ICONS.filter((icon) => icon.season === undefined || inSeason);
}
