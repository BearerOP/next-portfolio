import { Plus_Jakarta_Sans } from "next/font/google";

/** The round, heavy sans the Prize Card is drawn with. The craft reads it from `--font-prize`. */
export const prizeFont = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-prize", preload: false });
