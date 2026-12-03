import { Cal_Sans } from "next/font/google";

// The fonts to try for the projects' years, loaded as plain text from
// Google Fonts, since the years don't stretch as the titles do.

const calSans = Cal_Sans({
  weight: "400",
  subsets: ["latin"],
});

/** The years' font. */
export const yearFont = calSans;
