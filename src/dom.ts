/** Finds an element that has to be on the page, and says which one is missing if it isn't. */
export function find<T extends Element = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`The page has no ${selector}`);
  return element;
}

/** Phones and tablets: people drag and tap instead of using a mouse. */
export const usesTouch = (): boolean => window.matchMedia('(pointer: coarse)').matches;
