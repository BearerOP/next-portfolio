"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

interface CraftContextType {
  selectedComponent: string;
  setSelectedComponent: (id: string) => void;
}

const CraftContext = createContext<CraftContextType | undefined>(undefined);

const STORAGE_KEY = "craft-selected-component";
/** The newest craft, shown at /craft when nothing else was chosen. */
const DEFAULT = "comet-text";

interface CraftProviderProps {
  children: ReactNode;
  /** The craft named in the address (/craft/<id>). It wins over anything remembered. */
  initial?: string;
}

export function CraftProvider({ children, initial }: CraftProviderProps) {
  const [selectedComponent, setSelectedComponentState] = useState<string>(initial ?? DEFAULT);

  // At the bare /craft address, return to the craft that was open last
  useEffect(() => {
    if (initial) return;
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) setSelectedComponentState(saved);
  }, [initial]);

  const setSelectedComponent = (id: string) => {
    setSelectedComponentState(id);
    sessionStorage.setItem(STORAGE_KEY, id);
    // Keep the address on the open craft, so it can be copied or shared as it is.
    // No navigation: the page is already showing it.
    window.history.replaceState(null, "", `/craft/${id}`);
  };

  return (
    <CraftContext.Provider value={{ selectedComponent, setSelectedComponent }}>{children}</CraftContext.Provider>
  );
}

export function useCraft() {
  const context = useContext(CraftContext);
  if (context === undefined) {
    throw new Error("useCraft must be used within a CraftProvider");
  }
  return context;
}
