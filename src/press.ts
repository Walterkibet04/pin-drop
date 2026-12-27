import { wordsFor, type FrontPage } from './frontPage';
import { withCommas } from './maths';

const WIDTH = 1080;
const HEIGHT = 1350;
const INK = '#161213';
const PAPER = '#f3f1ec';
const FONT = 'Schibsted Grotesk';

/** `address` is where the game is, without the https. */
export function drawFrontPage(page: FrontPage, photo: HTMLCanvasElement, address: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not draw the front page.');
  const words = wordsFor(page);

  context.fillStyle = PAPER;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = INK;
  context.textBaseline = 'alphabetic';
  context.textAlign = 'left';

  context.font = font(900, 112);
  const pinLeft = 46 + spacedWidth(context, 'P', -5.6) - 2.2;
  drawSpaced(context, 'P', 46, 125, -5.6);
  drawPin(context, pinLeft, 40.5, 97.4);
  drawSpaced(context, 'n Drop', pinLeft + 28.2, 125, -5.6);

  context.font = font(500, 25);
  context.textAlign = 'right';
  [address, 'Late edition', words.date].forEach((line, index) => context.fillText(line, 1034, 64 + index * 33));
  context.textAlign = 'left';

  context.fillRect(46, 157, 988, 7);

  context.font = font(900, 138);
  drawSpaced(context, words.headline[0], 46, 299, -7);
  drawSpaced(context, words.headline[1], 46, 421, -7);

  // The print is 1080 by 720. The page has room for 668, so it loses a little dark ceiling and floor.
  context.drawImage(photo, 0, 41, WIDTH, 668, 0, 461, WIDTH, 668);

  context.fillStyle = '#5b5453';
  context.font = font(500, 23);
  context.fillText(words.caption, 46, 1163);

  context.fillStyle = INK;
  context.font = font(900, 148);
  const scoreWidth = drawSpaced(context, withCommas(page.total), 46, 1310, -8.1);
  context.font = font(500, 27);
  const storyX = 46 + scoreWidth + 34;
  const storyLines = wrapWords(context, words.story, 1034 - storyX);
  const firstBaseline = 1307 - (storyLines.length - 1) * 35.6;
  storyLines.forEach((line, index) => context.fillText(line, storyX, firstBaseline + index * 35.6));

  return canvas;
}

function font(weight: number, size: number): string {
  return `${weight} ${size}px "${FONT}"`;
}

function drawSpaced(context: CanvasRenderingContext2D, text: string, x: number, baseline: number, spacing: number): number {
  const letters = Array.from(text);
  let at = x;
  letters.forEach((letter, index) => {
    context.fillText(letter, at, baseline);
    at += context.measureText(letter).width;
    if (index < letters.length - 1 && letter !== ' ' && letters[index + 1] !== ' ') at += spacing;
  });
  return at - x;
}

function spacedWidth(context: CanvasRenderingContext2D, text: string, spacing: number): number {
  return Array.from(text).reduce((width, letter, index, letters) =>
    width + context.measureText(letter).width + (index < letters.length - 1 && letter !== ' ' && letters[index + 1] !== ' ' ? spacing : 0), 0);
}

function drawPin(context: CanvasRenderingContext2D, x: number, y: number, height: number): void {
  const scale = height / 120;
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.fillStyle = INK;
  context.beginPath();
  context.moveTo(18.2, 24);
  context.lineTo(19.5, 118);
  context.lineTo(20.5, 118);
  context.lineTo(21.8, 24);
  context.closePath();
  context.fill();
  context.fillStyle = '#ff3126';
  context.beginPath();
  context.arc(20, 18, 17, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = 'rgba(255, 255, 255, 0.85)';
  context.beginPath();
  context.ellipse(14, 11.5, 5.4, 3.7, -36 * Math.PI / 180, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function wrapWords(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && context.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}
