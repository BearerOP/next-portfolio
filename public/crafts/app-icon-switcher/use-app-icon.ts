import { getAppIcon, setAppIcon, supportsAlternateIcons } from "expo-dynamic-app-icon";
import { useEffect, useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { appIconIdFromNative, DEFAULT_APP_ICON_ID, getAppIconById, type AppIconId } from "./app-icons";

/**
 * The app icon in use, and a way to change it.
 *
 * The device is the source of truth. A reinstall resets the icon, and iOS can
 * refuse a change, so nothing here is saved: the value is read from the
 * system at launch and whenever a picker mounts. A change shows as picked at
 * once and is put back if the platform refuses it.
 */
interface AppIconState {
  selected: AppIconId;
  /** True while a change is with the system. iOS shows its own alert during this. */
  changing: boolean;
}

let state: AppIconState = { selected: DEFAULT_APP_ICON_ID, changing: false };
const listeners = new Set<() => void>();

function set(next: Partial<AppIconState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether this device and build can change the icon at all. Hide the picker when it cannot. */
export function canChangeAppIcon(): boolean {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return false;
  try {
    return supportsAlternateIcons();
  } catch {
    return false;
  }
}

/** Reads the icon from the system. Whatever the device reports wins. */
export function syncAppIconFromDevice(): AppIconId {
  try {
    const selected = appIconIdFromNative(getAppIcon());
    if (selected !== state.selected) set({ selected });
  } catch {
    // Expo Go, or a build without the module: keep what we have
  }
  return state.selected;
}

/**
 * Changes the icon. Resolves once the system has it; rejects, with the old
 * icon back in place, if the system refuses. On iOS the system's own alert is
 * the confirmation, so show no toast of your own on success.
 */
export async function changeAppIcon(id: AppIconId): Promise<void> {
  if (state.changing || id === state.selected) return;
  const previous = state.selected;
  set({ changing: true, selected: id });
  try {
    const result = await setAppIcon(getAppIconById(id).nativeKey);
    if (result === false) throw new Error("The app icon could not be changed");
  } catch (error) {
    set({ selected: previous });
    throw error;
  } finally {
    set({ changing: false });
  }
}

export function useAppIcon() {
  const current = useSyncExternalStore(subscribe, () => state, () => state);
  useEffect(() => {
    syncAppIconFromDevice();
  }, []);
  return { ...current, change: changeAppIcon };
}
