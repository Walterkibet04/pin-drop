import { encode } from 'uqr';

/** Draws a code that phones can scan, with the pale border of four squares that scanners look for. */
export function drawCode(svg: SVGSVGElement, text: string): void {
  const { size, data } = encode(text, { ecc: 'L', border: 4 });
  const squares = data.flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : '')));
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', squares.join(''));
  path.setAttribute('fill', '#161213');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.replaceChildren(path);
}
