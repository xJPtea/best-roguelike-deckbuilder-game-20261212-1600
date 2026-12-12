// Boot and the one loop. The game starts playing itself the moment the
// page opens: attract mode, driven by the autopilot, with the full HUD on
// screen from frame one. There is no title screen and no "press start" gate.
// The first key press or click hands the run to the player, mid-run.
//
// ?seed=N fixes the run's random stream. ?shot=cover|map|reward|boss (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { VIEW, render } from './render.js';
import { startRun } from './run.js';
import { attachInput } from './input.js';
import { autopilotBeat, stageShot } from './pilot.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

let run = startRun(seed);
run.startedAt = performance.now();
let mode = 'attract';
let staged = false;

if (shot) {
  stageShot(shot, run);
  staged = true;
  mode = 'staged';
}

// Exposed for headless playtests: window.__deck reads the live run,
// window.__beat advances the autopilot one beat.
window.__deck = run;
window.__beat = () => { autopilotBeat(run); window.__deck = run; };

function announce(message) {
  status.textContent = message;
}

function paint() {
  render(ctx, run);
}

function runShot() {
  let painted = 0;
  function frame() {
    paint();
    painted += 1;
    if (painted < 2) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

function runGame() {
  attachInput(canvas, run, {
    onFirstInput() {
      if (mode === 'attract') {
        mode = 'play';
        announce('Playing. Your turn: play a card, or discard one and feed the boss.');
      }
    },
    onRestart() {
      run = startRun(run.seed + 1);
      window.__deck = run;
      mode = 'play';
    },
  });

  let lastBeat = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (mode === 'attract' && now - lastBeat > 700) {
      lastBeat = now;
      autopilotBeat(run);
      // The autopilot may have swapped in a fresh run after a win or loss.
      window.__deck = run;
    }
    paint();
  }

  announce('Every Card You Discard, the Boss Draws. Attract mode is playing; press any key to take over.');
  requestAnimationFrame(frame);
}

if (staged) runShot();
else runGame();
