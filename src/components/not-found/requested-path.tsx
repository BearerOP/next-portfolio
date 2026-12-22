"use client";

import { usePathname } from "next/navigation";

// Runs while the HTML is read, so the address is right before the first paint
const writePath = "document.currentScript.previousElementSibling.textContent=location.pathname";

/**
 * The address that was asked for, shown as the panel's metadata.
 *
 * The 404 page is built once and served for every missing address, so the server's HTML says
 * "/_not-found" where the browser says the real one. Left alone, React finds the difference,
 * throws the whole page away and draws it again. The script puts the real address into the
 * HTML first, the way the scripts in `src/app/layout.tsx` do for saved choices.
 */
export function RequestedPath() {
  const pathname = usePathname();
  return (
    <>
      Requested: <span suppressHydrationWarning>{pathname}</span>
      <script dangerouslySetInnerHTML={{ __html: writePath }} />
    </>
  );
}
