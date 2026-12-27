/** As many letters as the name box takes. */
const MAX_LENGTH = 12;

/** A name for the end of a link. Chat apps cut a full stop or a bracket off the end, so those are escaped as well. */
export const writeName = (name: string): string =>
  encodeURIComponent(name).replace(/[!'()*.]/g, (letter) => `%${letter.charCodeAt(0).toString(16)}`);

/** Undefined if the link is broken, or if the name is longer than the game allows. */
export function readName(text: string): string | undefined {
  try {
    const name = decodeURIComponent(text);
    return Array.from(name).length > MAX_LENGTH ? undefined : name;
  } catch {
    return undefined;
  }
}
