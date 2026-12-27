import '@fontsource/schibsted-grotesk/500.css';
import '@fontsource/schibsted-grotesk/700.css';
import '@fontsource/schibsted-grotesk/900.css';
import './shared.css';
import './page.css';

import { writeDare } from './dare';
import { find } from './dom';
import { dareAddress, printedAddress, readLink, wordsFor, type FrontPage } from './frontPage';
import { withCommas } from './maths';
import { drawFrontPage } from './press';
import { Stage } from './stage';

const FILE_NAME = 'pin-drop-front-page.jpg';
const here = window.location.href;

async function showFrontPage(): Promise<void> {
  const page = readLink(window.location.hash);
  if (!page) {
    find('#lost').hidden = false;
    return;
  }
  // The player who made it wants to share it. A friend who was dared wants to play.
  const isFriend = new URLSearchParams(window.location.search).has('dare');
  find('#for-player').hidden = isFriend;
  find('#for-friend').hidden = !isFriend;
  offerGame(page);
  offerDare(page);
  // An empty sheet holds the place while the photo is taken again.
  find('#front').hidden = false;

  const words = wordsFor(page);
  await loadFonts([...words.headline, words.date, words.caption, words.story, withCommas(page.total), printedAddress(here)]);
  const picture = await print(page);
  const poster = find<HTMLImageElement>('#poster');
  poster.src = URL.createObjectURL(picture);
  poster.alt = `${words.headline.join(' ')}. ${words.story}`;
  offerPicture(picture);
}

/** Without this the first visitor gets a front page in Arial. A font that won't load is no reason to give up. */
async function loadFonts(words: string[]): Promise<void> {
  const name = '"Schibsted Grotesk"';
  await Promise.all([`900 138px ${name}`, `500 27px ${name}`].map((font) => document.fonts.load(font, words.join(' '))))
    .catch(() => undefined);
}

function print(page: FrontPage): Promise<Blob> {
  const stage = new Stage(find('#view'), find('#shot'), find('#white'));
  stage.resize(1560, 1040, 1);
  stage.retake(page.shot);
  const sheet = drawFrontPage(page, stage.print(1080), printedAddress(here));
  return new Promise((resolve, reject) => {
    sheet.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/jpeg', 0.92);
  });
}

/** Both views have a link to the game. It carries the score, unless there is nothing to beat. */
function offerGame(page: FrontPage): void {
  if (page.total === 0) return;
  const score = withCommas(page.total);
  find('#for-player .play').textContent = `Beat ${score} yourself`;
  find('#for-friend .play').textContent = `Beat ${score}`;
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.play')) {
    link.href = `./#${writeDare({ score: page.total, name: page.name })}`;
  }
}

/** Only the link goes out, and it brings its own picture. Sent together with a file, WhatsApp on a Samsung phone dropped the file. */
function offerDare(page: FrontPage): void {
  const button = find<HTMLButtonElement>('#dare');
  const url = dareAddress(page, here);
  const text = page.total > 0
    ? `I guarded a trophy in the dark and got ${withCommas(page.total)}. Can you beat that?`
    : 'I was meant to guard a trophy in the dark. It’s gone. Can you do better?';
  const copy = () => {
    void navigator.clipboard.writeText(`${text} ${url}`).then(() => { button.textContent = 'Link copied'; });
  };
  button.addEventListener('click', () => {
    if (typeof navigator.share === 'function') openShareMenu({ text, url }, copy);
    else copy();
  });
}

/** iPhones only open the share menu straight after a tap, so the picture has to be ready before the button works. */
function offerPicture(picture: Blob): void {
  const button = find<HTMLButtonElement>('#picture');
  const share: ShareData = { files: [new File([picture], FILE_NAME, { type: 'image/jpeg' })] };
  const canShare = navigator.canShare?.(share);
  button.textContent = canShare ? 'Send just the picture' : 'Save the picture';
  button.disabled = false;
  button.addEventListener('click', () => {
    if (canShare) openShareMenu(share, () => save(picture));
    else save(picture);
  });
}

/** Closing the menu counts as an error, and so does a second tap while it opens. Neither is a reason for plan B. */
function openShareMenu(data: ShareData, planB: () => void): void {
  navigator.share(data).catch((error: Error) => {
    if (error.name !== 'AbortError' && error.name !== 'InvalidStateError') planB();
  });
}

function save(picture: Blob): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(picture);
  link.download = FILE_NAME;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// Taking the photo again needs 3D graphics, and some work computers have them switched off.
showFrontPage().catch(() => {
  find('#front').hidden = true;
  find('#no-3d').hidden = false;
});
