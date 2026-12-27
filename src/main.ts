import '@fontsource/reenie-beanie/400.css';
import '@fontsource/schibsted-grotesk/400.css';
import '@fontsource/schibsted-grotesk/500.css';
import '@fontsource/schibsted-grotesk/700.css';
import '@fontsource/schibsted-grotesk/900.css';
import './shared.css';
import './style.css';

import { readBest } from './bestScore';
import { dareNote, readDare, type Dare } from './dare';
import { find, usesTouch } from './dom';
import { Game } from './game';
import { Hud } from './hud';
import { whenQuiet, type Screen } from './idle';
import { withCommas } from './maths';
import { setDare, signTypedName } from './results';
import { Sound } from './sound';
import { Stage } from './stage';

const stage = buildStage();
const sound = new Sound();
const hud = new Hud();
const game = new Game(stage, sound, hud);

/** Some work computers have 3D graphics switched off. Say so, instead of showing buttons that do nothing. */
function buildStage(): Stage {
  try {
    return new Stage(find('#view'), find('#shot'), find('#white'));
  } catch (error) {
    find('#no-3d').hidden = false;
    for (const part of ['#start .row', '#start .small']) find(part).hidden = true;
    throw error;
  }
}

/** At a booth, with ?event in the address, nothing on screen leads away from the game. */
const isEvent = new URLSearchParams(window.location.search).has('event');
document.documentElement.classList.toggle('event', isEvent);

/** A friend's score to beat, from a link that ends in #beat=4820.Walter. */
function showDare(dare: Dare | undefined): void {
  const note = find('#dare');
  note.textContent = dare ? dareNote(dare) : '';
  note.hidden = !dare;
  setDare(dare);
}

function readAddress(): void {
  showDare(isEvent ? undefined : readDare(window.location.hash));
}

function fitScreen(): void {
  stage.resize(window.innerWidth || 1, window.innerHeight || 1);
  hud.layOut(stage.frame);
}

function showBest(): void {
  const best = readBest();
  if (best) find('#best').textContent = `Best on this computer: ${withCommas(best)}`;
}

function goHome(): void {
  showBest();
  game.goHome();
}

/** Someone else's turn. Keep the last player's name if they typed one, and forget their settings and their dare. */
function nextPlayer(): void {
  signTypedName();
  showDare(undefined);
  history.replaceState(null, '', window.location.pathname + window.location.search);
  find<HTMLInputElement>('#soft').checked = false;
  stage.softFlash = false;
  goHome();
}

/** Start facing wherever the mouse already is. With touch or the keyboard, start in the middle. */
const positionOf = (event: MouseEvent): number =>
  event.detail === 0 || usesTouch() ? 0.5 : event.clientX / window.innerWidth;

find('#phones').addEventListener('click', (event) => game.start(positionOf(event), 'headphones'));
find('#speakers').addEventListener('click', (event) => game.start(positionOf(event), 'speakers'));
find('#again').addEventListener('click', (event) => {
  signTypedName();
  game.start(positionOf(event));
});
find('#skip').addEventListener('click', () => game.skipLessons());
find('#home').addEventListener('click', nextPlayer);
find('#quit').addEventListener('click', goHome);
find<HTMLInputElement>('#soft').addEventListener('change', (event) => {
  stage.softFlash = (event.target as HTMLInputElement).checked;
});

// Mouse: the pointer's place on screen is the direction you face. Touch: drag to turn, tap to shoot.
let drag: { x: number; travelled: number; startedAt: number } | undefined;

window.addEventListener('pointermove', (event) => {
  if (!game.isPlaying) return;
  if (event.pointerType === 'mouse') {
    game.faceScreenPosition(event.clientX / window.innerWidth);
  } else if (drag) {
    const moved = event.clientX - drag.x;
    game.turnBy((moved / window.innerWidth) * Math.PI * 1.1);
    drag.travelled += Math.abs(moved);
    drag.x = event.clientX;
  }
});

window.addEventListener('pointerdown', (event) => {
  if (!game.isPlaying || (event.target as Element).closest('button')) return;
  event.preventDefault();
  if (event.pointerType !== 'mouse') {
    drag = { x: event.clientX, travelled: 0, startedAt: performance.now() };
  } else if (event.button === 0) {
    game.shoot();
  }
});

window.addEventListener('pointerup', () => {
  const wasTap = drag && drag.travelled < 12 && performance.now() - drag.startedAt < 400;
  if (wasTap) game.shoot();
  drag = undefined;
});
window.addEventListener('pointercancel', () => (drag = undefined));

// Keyboard: arrows or A and D to turn, space to shoot, escape to leave.
const held = new Set<string>();

window.addEventListener('keydown', (event) => {
  held.add(event.code);
  if (!game.isPlaying) return;
  if (event.code === 'Escape') goHome();
  const onButton = event.target instanceof Element && event.target.closest('button');
  if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat && !onButton) {
    event.preventDefault();
    game.shoot();
  }
});
window.addEventListener('keyup', (event) => held.delete(event.code));
window.addEventListener('blur', () => held.clear());

function turnWithKeys(seconds: number): void {
  const right = held.has('ArrowRight') || held.has('KeyD');
  const left = held.has('ArrowLeft') || held.has('KeyA');
  if (right !== left && game.isPlaying) game.turnBy((right ? 1 : -1) * seconds * 2.1);
}

// When nobody has touched anything for a while, whoever was playing has walked away.
const leaving = find('#leaving');
let quietSeconds = 0;
let lastScreen: Screen = 'start';
let lastPointer = { x: 0, y: 0 };

function someoneIsHere(): void {
  quietSeconds = 0;
  leaving.hidden = true;
}

/** A mouse on a wobbly table sends tiny moves all day, so those don't count. */
function noticePointer(event: PointerEvent): void {
  const moved = Math.hypot(event.clientX - lastPointer.x, event.clientY - lastPointer.y);
  if (event.type === 'pointermove' && moved <= 5) return;
  lastPointer = { x: event.clientX, y: event.clientY };
  someoneIsHere();
}

window.addEventListener('pointermove', noticePointer);
window.addEventListener('pointerdown', noticePointer);
for (const type of ['wheel', 'keydown', 'input']) window.addEventListener(type, someoneIsHere);

function watchForQuiet(seconds: number): void {
  const screen = game.isPlaying ? 'playing' : find('#sheet').hidden ? 'start' : 'results';
  if (screen !== lastScreen) someoneIsHere();
  lastScreen = screen;
  quietSeconds += seconds;

  const { leave, countdown } = whenQuiet(screen, quietSeconds);
  if (leave) nextPlayer();
  if (countdown === undefined) return;
  const text = `Back to the start in ${countdown}`;
  if (leaving.textContent !== text) leaving.textContent = text;
  leaving.hidden = false;
}

document.addEventListener('visibilitychange', () => (document.hidden ? sound.pause() : sound.resume()));
window.addEventListener('resize', fitScreen);
window.addEventListener('hashchange', readAddress);

let previous = 0;
function frame(now: number): void {
  // A slow frame moves the game on by 50 ms at most, so nobody jumps past the player.
  const seconds = Math.min(0.05, (now - previous) / 1000 || 0);
  previous = now;
  turnWithKeys(seconds);
  game.update(seconds);
  watchForQuiet(seconds);
  stage.render();
  requestAnimationFrame(frame);
}

fitScreen();
showBest();
readAddress();
requestAnimationFrame(frame);

// Lets you poke at the running game from the browser console. Left out of the built version.
if (import.meta.env.DEV) Object.assign(window, { pinDrop: { game, stage, sound, hud } });
