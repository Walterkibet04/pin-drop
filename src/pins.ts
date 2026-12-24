/** One colour per round, like a tin of glass-headed pins. */
export const PIN_COLOURS = ['#e0263c', '#2f62e8', '#f0a81c', '#1fa873', '#8a55e0', '#f3f1ec'];

export const pinSvg = (colour: string): string => `
  <svg class="pin" viewBox="0 0 40 120" aria-hidden="true">
    <path d="M18.2 24 19.5 118h1L21.8 24z" fill="#c9ccd1"/>
    <circle cx="20" cy="18" r="17" fill="${colour}"/>
    <ellipse cx="14" cy="11.5" rx="5.4" ry="3.7" fill="#fff" opacity=".8" transform="rotate(-36 14 11.5)"/>
  </svg>`;

/** Small tilts, in degrees, so the prints look pinned up by hand. */
export const TILTS = [-1.8, 1.1, -0.7, 1.6, -1.2, 2];
