import { DOTS } from "@/components/logo-mark";

export const contentType = "image/svg+xml";

// The navbar's LogoMark as an SVG favicon; the media query follows the browser's theme, since the tab bar isn't the page.
export default function Icon() {
  const circles = DOTS.map(({ cx, cy, r, opacity }) => `<circle cx="${cx}" cy="${cy}" r="${r}" opacity="${opacity}"/>`).join("");
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><style>svg{fill:#141414}@media (prefers-color-scheme:dark){svg{fill:#f2f2ef}}</style>${circles}</svg>`,
    { headers: { "Content-Type": contentType } },
  );
}
