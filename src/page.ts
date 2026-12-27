import '@fontsource/schibsted-grotesk/500.css';
import '@fontsource/schibsted-grotesk/700.css';
import '@fontsource/schibsted-grotesk/900.css';
import './shared.css';
import './page.css';

import { find } from './dom';
import { printedAddress, readLink, wordsFor, type FrontPage } from './frontPage';
import { withCommas } from './maths';
import { drawFrontPage } from './press';
import { Stage } from './stage';

const FILE_NAME = 'pin-drop-front-page.jpg';

async function showFrontPage(): Promise<void> {
  const page = readLink(window.location.hash);
  if (!page) {
    showLost();
    return;
  }
  // An empty sheet holds the place while the photo is taken again.
  find('#front').hidden = false;
  const words = wordsFor(page);
  const score = withCommas(page.total);
  // Nobody needs daring to beat a score of nothing.
  if (page.total > 0) {
    const beat = find<HTMLAnchorElement>('#beat');
    beat.textContent = `Beat ${score}`;
    beat.href = `./#beat=${page.total}.${encodeURIComponent(page.name)}`;
  }

  await loadFonts([...words.headline, words.date, words.caption, words.story, score, printedAddress(window.location.href)].join(' '));
  const picture = await print(page);
  const poster = find<HTMLImageElement>('#poster');
  poster.src = URL.createObjectURL(picture);
  poster.alt = `${words.headline.join(' ')}. ${words.story}`;
  letThemShare(picture, page.total > 0
    ? `I guarded a trophy in the dark and got ${score}. Can you beat that?`
    : 'I was meant to guard a trophy in the dark. It’s gone. Can you do better?');
}

/** Without this the first visitor gets a front page in Arial. A font that won't load is no reason to give up. */
async function loadFonts(text: string): Promise<void> {
  const name = '"Schibsted Grotesk"';
  await Promise.all([`900 138px ${name}`, `500 27px ${name}`].map((font) => document.fonts.load(font, text)))
    .catch(() => undefined);
}

function print(page: FrontPage): Promise<Blob> {
  const stage = new Stage(find('#view'), find('#shot'), find('#white'));
  stage.resize(1560, 1040, 1);
  stage.retake(page.shot);
  const sheet = drawFrontPage(page, stage.print(1080), printedAddress(window.location.href));
  return new Promise((resolve, reject) => {
    sheet.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/jpeg', 0.92);
  });
}

/** iPhones only open the share menu straight after a tap, so the picture has to be ready before the button works. */
function letThemShare(picture: Blob, text: string): void {
  const button = find<HTMLButtonElement>('#share');
  const share: ShareData = {
    files: [new File([picture], FILE_NAME, { type: 'image/jpeg' })],
    text,
    url: window.location.href,
  };
  const canShare = typeof navigator.share === 'function' && navigator.canShare?.(share) === true;
  button.textContent = canShare ? 'Share it' : 'Save it';
  button.disabled = false;
  button.addEventListener('click', () => {
    // Closing the menu without choosing anything counts as an error, and isn't one.
    if (canShare) void navigator.share(share).catch(() => undefined);
    else save(picture);
  });
}

function save(picture: Blob): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(picture);
  link.download = FILE_NAME;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function showLost(): void {
  find('#front').hidden = true;
  find('#lost').hidden = false;
}

// A phone that can't draw the arena ends up here too.
showFrontPage().catch(showLost);
