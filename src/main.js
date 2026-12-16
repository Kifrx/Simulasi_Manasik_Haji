import * as T from 'three';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import './style.css';
import { Audio } from './core/Audio.js';
import { PlayerController } from './core/PlayerController.js';
import { nextStage, SceneManager } from './core/SceneManager.js';
import { byId, stages } from './data/manasikContent.js';
import { HUDManager } from './ui/HUDManager.js';
import { TutorialTour } from './ui/TutorialTour.js';
import { AudioManager } from './utils/AudioManager.js';

const canvas = document.getElementById('world');
const hud = new HUDManager();
const audio = new Audio();
const voice = new AudioManager(audio, message => hud.readingStatus(message));
const camera = new T.PerspectiveCamera(63, 1, .065, 450);
const player = new PlayerController(camera, canvas, audio);
const scenes = new SceneManager();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const completed = new Set();
const learned = new Set();
let ihram = false;
let saved = [];
try { saved = JSON.parse(localStorage.getItem('manasik-keterangan') ?? '[]'); } catch { /* Start with an empty guide. */ }
const seen = new Set(Array.isArray(saved) ? saved.filter(key => Object.hasOwn(byId, key)) : []);
const notify = (message, tone) => hud.notify(message, tone);
let renderer, current = 4, request = 0, mode = 'menu', modal = '', card = null, miqatVariant = 'bir-ali', pendingTutorial = false;
let journalStage = -1, journalScroll = 0, previewReady = false, retry, navigationFocus, restoreLock;
const completionDelay = 2000, fadeTime = 500, coveredTime = 2500;
let transition, finaleStart;
const previewCaption = document.querySelector('.preview-caption');
const tour = new TutorialTour(() => finishTour());
player.inputEnabled = () => (mode === 'play' || mode === 'feedback') && !tour.active;

function startTour() {
  if (mode !== 'play' || !scenes.current) return;
  hideModal();
  player.setModalOpen(true);
  if (player.locked) player.controls.unlock();
  hud.aim();
  voice.setPaused(true);
  scenes.current?.setAudioPaused?.(true);
  tour.start();
}

function finishTour() {
  player.setModalOpen(false);
  if (mode !== 'play' || !scenes.current) return;
  audio.unlock();
  scenes.current?.setAudioPaused?.(false);
  if (voice.clip) voice.setPaused(false);
  else updateHUD(scenes.current.status(), true);
  player.focus();
}

function updateHUD(status, playReading = true) {
  hud.update(current, status, seen.size, player.locked, ihram, completed);
  if (playReading && status.steps.some(([, done]) => !done)) {
    voice.select(status.prayer ?? stages[current].prayer, current);
  }
}

function syncVoiceControls() {
  for (const button of document.querySelectorAll('[data-command="mute-reading"]')) {
    button.setAttribute('aria-pressed', String(voice.muted));
    button.querySelector('[data-reading-mute]').textContent = voice.muted ? 'Aktifkan suara bacaan' : 'Bisukan suara bacaan';
  }
}

try {
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.outputColorSpace = T.SRGBColorSpace;
} catch (error) {
  console.error(error);
}
hud.sound(audio.muted);
syncVoiceControls();

function resize() {
  camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
  camera.updateProjectionMatrix();
  renderer?.setPixelRatio(Math.min(devicePixelRatio, 1.55));
  renderer?.setSize(canvas.clientWidth, canvas.clientHeight, false);
}
window.addEventListener('resize', resize);
resize();

function showModal(name, paint) {
  if (!modal) {
    navigationFocus = document.activeElement;
    restoreLock = player.locked;
  }
  modal = name;
  player.setModalOpen(true);
  if (player.locked) player.controls.unlock();
  hud.aim();
  paint();
  syncVoiceControls();
}

function pause() {
  if (mode !== 'play') return;
  scenes.current?.setAudioPaused?.(true);
  showModal('pause', () => hud.pause(player.controls.pointerSpeed, current));
  hud.sound(audio.muted);
}

document.addEventListener('pointerlockchange', () => {
  if (!player.locked && mode === 'play' && !modal && !tour.active) { pause(); restoreLock = true; }
  if (player.locked && (modal || tour.active || mode === 'menu' || mode === 'done')) player.controls.unlock();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) player.cancelInput();
});

function hideModal() {
  modal = ''; card = null; restoreLock = false;
  hud.close();
  player.setModalOpen(false);
}

function resume() {
  const relock = restoreLock;
  hideModal();
  if (mode === 'play') {
    scenes.current?.setAudioPaused?.(false);
    audio.unlock();
    player.focus();
    if (relock) void player.requestLock();
  } else navigationFocus?.focus({ preventScroll: true });
}

function showFinish() {
  mode = 'done';
  finaleStart = performance.now();
  animateFinale(finaleStart, scenes.current.finishView);
  hideModal();
  player.resetInputState();
  if (player.locked) player.controls.unlock();
  hud.finish(completed, learned.size);
}

function showJournal(keepScroll = false) {
  if (!keepScroll) journalScroll = 0;
  showModal('journal', () => hud.journal(seen, journalStage));
  if (keepScroll) hud.body.scrollTop = journalScroll;
}

function openCard(id, fromGuide = false) {
  const world = scenes.current;
  if (!fromGuide) {
    world.inspect?.(id);
    seen.add(id);
    learned.add(id);
    try { localStorage.setItem('manasik-keterangan', JSON.stringify([...seen])); } catch { /* The guide remains available for this session. */ }
  }
  card = id;
  showModal(fromGuide ? 'reference' : 'card', () => hud.card(id, fromGuide ? null : world.action(id), fromGuide));
  audio.play('card');
}

function closeModal() {
  if (modal === 'miqat-select') pendingTutorial = false;
  if (modal === 'reference') showJournal(true);
  else resume();
}

async function home({ reset = false } = {}) {
  const key = ++request;
  mode = 'menu';
  scenes.current?.stopAudio?.();
  if (reset) {
    completed.clear();
    learned.clear();
    ihram = false;
    journalStage = -1;
    journalScroll = 0;
    voice.reset();
    hud.resetProgress();
    hud.sound(audio.muted);
    syncVoiceControls();
  } else voice.clear();
  transition = finaleStart = null;
  hideModal();
  player.resetInputState();
  if (player.locked) player.controls.unlock();
  hud.view(mode); hud.notify('');
  if (!renderer) {
    previewCaption.hidden = true;
    return;
  }
  if (reset) document.querySelector('[data-command="start"]').focus({ preventScroll: true });
  if (previewReady && scenes.current) return;
  scenes.clear();
  renderer.shadowMap.autoUpdate = true;
  renderer.clear();
  previewCaption.hidden = true;
  try {
    const world = await scenes.init(4);
    if (!world || key !== request) return;
    current = 4;
    previewReady = true;
    previewCaption.hidden = false;
  } catch (error) {
    if (key !== request) return;
    console.error(error);
    const alternate = await scenes.init(0);
    if (alternate && key === request) current = 0;
  }
}

async function enter(index, reset = false, variant = miqatVariant) {
  if (!stages[index]) return;
  if (!renderer) {
    showModal('error', () => hud.error('Aktifkan WebGL 2 dan akselerasi grafis di peramban, lalu muat ulang halaman.', false));
    return;
  }
  const key = ++request;
  const showTutorial = pendingTutorial && index === 0 && !TutorialTour.isCompleted();
  pendingTutorial = false;
  if (index === 0 && variant) miqatVariant = variant;
  if (reset) {
    completed.clear();
    learned.clear();
    ihram = index > 0;
  }
  const reuse = previewReady && index === 4 && current === 4;
  previewReady = false;
  retry = index;
  mode = 'loading';
  hideModal();
  player.resetInputState();
  scenes.current?.stopAudio?.();
  voice.clear();
  hud.view(mode); hud.load(index, undefined, miqatVariant); hud.notify('');
  audio.unlock();
  if (!showTutorial) void player.requestLock();
  try {
    const next = reuse ? scenes.current : await scenes.init(index, p => { if (key === request) hud.load(index, p, miqatVariant); }, { miqatVariant });
    if (!next || key !== request) return;
    current = index;
    player.place(next);
    mode = 'play';
    player.syncControls();
    updateHUD(next.status(), !showTutorial);
    hud.view(mode);
    if (showTutorial) {
      startTour();
    } else {
      player.focus();
    }
  } catch (error) {
    if (key !== request) return;
    showStageError(index, error);
  }
}

function showStageError(index, error) {
  console.error(error);
  transition = null;
  mode = 'menu';
  player.resetInputState();
  renderer.shadowMap.autoUpdate = true;
  hud.view(mode);
  showModal('error', () => hud.error(index === 4 ?
    'Model Masjidil Haram gagal dimuat. Coba lagi untuk memuat model dan dekoder.' : 'Tahap gagal disiapkan. Coba muat tahap ini kembali.', true));
}

function completeStage(status) {
  if (mode !== 'play' || status.steps.some(([, done]) => !done)) return false;
  completed.add(current);
  hud.update(current, status, seen.size, player.locked, ihram, completed);
  const next = nextStage(current);
  const relock = next !== null && restoreLock;
  voice.completeStage(next === null);
  transition = { next, phase: 'feedback', completedAt: performance.now() };
  retry = next;
  mode = 'feedback';
  hideModal();
  hud.view(mode);
  player.focus();
  if (relock) void player.requestLock();
  return true;
}

async function swapStage(sequence) {
  scenes.clear();
  try {
    const w = await scenes.init(sequence.next);
    if (!w || transition !== sequence) return;
    current = sequence.next;
    player.place(w);
    updateHUD(w.status(), false);
    renderer.shadowMap.autoUpdate = true;
    sequence.phase = 'render-next';
  } catch (error) {
    if (transition === sequence) showStageError(sequence.next, error);
  }
}

function beginCover(sequence, now) {
  if (sequence.next === null) {
    transition = null;
    showFinish();
    return;
  }
  sequence.start = now;
  sequence.phase = 'cover';
  sequence.position = camera.position.clone();
  sequence.direction = camera.getWorldDirection(new T.Vector3()).setY(0).normalize();
  mode = 'transition';
  player.setTransitioning(true);
  renderer.shadowMap.autoUpdate = false;
  hud.notify('');
  hud.startTransition(current, sequence.next);
}

function animateTransition(now) {
  const sequence = transition;
  if (sequence.phase === 'feedback') {
    if (now - sequence.completedAt >= completionDelay) beginCover(sequence, now);
  } else if (sequence.phase === 'cover') {
    const progress = T.MathUtils.smoothstep(now - sequence.start, 0, fadeTime);
    hud.transitionOpacity(progress);
    if (!reducedMotion) {
      camera.position.copy(sequence.position).addScaledVector(sequence.direction, .58 * progress);
      camera.position.y += .28 * progress;
    }
    if (progress === 1) sequence.phase = 'covered';
  } else if (sequence.phase === 'covered') {
    sequence.coveredAt = now;
    sequence.phase = 'loading';
    void swapStage(sequence);
  } else if (sequence.phase === 'loading' || sequence.phase === 'render-next' || sequence.phase === 'hold') {
    const progress = (now - sequence.coveredAt) / coveredTime;
    hud.transitionProgress(Math.min(.96, progress));
    if (sequence.phase === 'hold' && progress >= 1) {
      sequence.revealAt = now;
      sequence.phase = 'reveal';
      hud.transitionProgress(1);
      updateHUD(scenes.current.status());
    }
  } else if (sequence.phase === 'reveal') {
    const fade = 1 - T.MathUtils.smoothstep(now - sequence.revealAt, 0, fadeTime);
    hud.transitionOpacity(fade);
    if (fade === 0) {
      transition = null;
      mode = 'play';
      player.resetInputState();
      hud.view(mode);
      player.focus();
    }
  }
}

function ritual() {
  if (modal !== 'card' || !card) return;
  const world = scenes.current;
  const action = world.action(card);
  if (!action?.enabled) return;
  action.run();
  if (card === 'gate' || action.ihram) ihram = true;
  if (card === 'tahallul') ihram = false;
  const status = world.status();
  updateHUD(status);
  if (completeStage(status)) return;
  audio.play(action.sound ?? (action.repeat ? 'stone' : 'complete'));
  hud.cardFooter(world.action(card));
}

const commands = {
  start: () => { pendingTutorial = true; showModal('miqat-select', () => hud.miqatSelect()); },
  'replay-tutorial': () => startTour(),
  choose: value => {
    const index = Number(value);
    if (mode === 'menu' && stages[index]) {
      pendingTutorial = false;
      if (index === 0) showModal('miqat-select', () => hud.miqatSelect());
      else enter(index, true);
    }
  },
  'miqat-select': () => { pendingTutorial = false; showModal('miqat-select', () => hud.miqatSelect(mode === 'play' ? miqatVariant : '')); },
  'choose-miqat': value => enter(0, true, value),
  select: () => { if (mode === 'menu') showModal('select', () => hud.select()); },
  pause: () => pause(),
  resume, ritual,
  guide: () => showModal('guide', () => hud.guide()),
  credits: () => showModal('credits', () => hud.credits()),
  home: () => home({ reset: true }),
  history: () => showModal('history', () => hud.history(learned)),
  'finish-home': () => home({ reset: true }),
  close: closeModal,
  retry: () => enter(retry),
  mute: () => hud.sound(audio.toggle()),
  'replay-reading': () => { if (mode === 'play') void voice.replay(true); },
  'mute-reading': () => { voice.toggle(); syncVoiceControls(); },
  journal: () => showJournal(),
  'journal-tab': value => { journalStage = Number(value); showJournal(); },
  'journal-back': () => showJournal(true),
  read: value => { if (seen.has(value)) { journalScroll = hud.body.scrollTop; openCard(value, true); } },
  copy: (value, control) => hud.copy(value, control),
};

document.addEventListener('input', event => {
  if (modal === 'pause' && event.target.id === 'camera-speed') {
    player.controls.pointerSpeed = event.target.valueAsNumber;
    document.getElementById('camera-speed-value').value = event.target.value + '×';
  }
});
document.addEventListener('click', event => {
  if (mode === 'transition' || mode === 'feedback') return;
  const control = event.target.closest('button[data-command]');
  if (control && !control.disabled) commands[control.dataset.command]?.(control.dataset.value, control);
});
hud.overlay.addEventListener('click', event => { if (event.target === hud.overlay) closeModal(); });
window.addEventListener('keydown', event => {
  if (tour.active) { tour.handleKeydown(event); return; }
  if (mode === 'transition' || mode === 'feedback' || (mode === 'done' && !modal) || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  const w = scenes.current;
  if (event.code === 'Tab' && modal) {
    const items = [...hud.panel.querySelectorAll('button:not(:disabled), input, a[href]')];
    if (!items.length) return;
    const [first, last] = [items[0], items.at(-1)];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === hud.panel)) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === hud.panel)) {
      event.preventDefault(); first.focus();
    }
    return;
  }
  if (event.code === 'Escape') {
    if (modal) { event.preventDefault(); closeModal(); }
    else if (mode === 'play') { event.preventDefault(); pause(); }
  } else if (event.code === 'KeyJ' && mode !== 'loading') {
    event.preventDefault();
    if (modal === 'journal') closeModal();
    else showJournal(modal === 'reference');
  } else if (event.code === 'KeyE' && mode === 'play') {
    if (modal === 'card') { event.preventDefault(); closeModal(); }
    else if (!modal && player.active && w) {
      const target = player.inspect(w);
      if (target) { event.preventDefault(); openCard(target.id); }
    }
  } else if (event.code === 'KeyR' && mode === 'play' && (!modal || modal === 'pause' || modal === 'card')) {
    event.preventDefault(); commands['replay-reading']();
  }
});
player.onPrimaryAction = () => {
  const w = scenes.current;
  if (mode === 'play' && w) w.shoot({ player, target: player.inspect(w), audio, voice, notify });
};

const orbitCenter = new T.Vector3(), lookAt = new T.Vector3();
function animateFinale(now, view) {
  const elapsed = Math.max(0, (now - finaleStart) / 1000);
  const easedTime = elapsed - (1 - Math.exp(-elapsed * 1.1)) / 1.1;
  const angle = view.angle + (reducedMotion ? 0 : Math.sin(easedTime * .11) * .34);
  camera.position.set(view.x + Math.cos(angle) * view.radius, view.height, view.z + Math.sin(angle) * view.radius);
  lookAt.set(view.x - Math.min(3.8, camera.aspect * 2.2), view.y, view.z);
  camera.lookAt(lookAt);
}
let lastTime = 0, lookAngle = 0;
function frame(milliseconds) {
  const time = milliseconds / 1000, dt = Math.min(.05, Math.max(0, time - (lastTime || time)));
  lastTime = time;
  if (transition) animateTransition(milliseconds);
  if (mode === 'transition' && transition.phase !== 'cover' && transition.phase !== 'render-next') return;
  const w = scenes.current;
  if (!w) return;
  const active = player.active;
  if (active) {
    const movement = player.move(dt, w);
    if (mode === 'play') {
      scenes.update(dt, time, { ...movement, player, position: camera.position, audio, notify });
      hud.aim(player.inspect(w)?.id);
    } else scenes.update(dt, time);
    const px = Math.round(camera.position.x / 22) * 22, pz = Math.round(camera.position.z / 22) * 22;
    const lightOffset = w.lightOffset ??= w.sun.position.clone();
    w.sun.target.position.set(px, 0, pz);
    w.sun.position.copy(lightOffset).add(w.sun.target.position);
  } else if (mode === 'transition' || mode === 'done') {
    scenes.update(dt, time);
    if (mode === 'done') animateFinale(milliseconds, w.finishView);
  } else if (mode === 'menu') {
    scenes.update(dt, time);
    const p = w.preview;
    lookAngle += reducedMotion ? 0 : dt * .093;
    const a = (p.angle ?? .95) + Math.sin(lookAngle) * .44;
    orbitCenter.set(p.x, p.y, p.z);
    camera.position.set(p.x + Math.cos(a) * p.radius, p.height + Math.sin(lookAngle * .62) * .5, p.z + Math.sin(a) * p.radius);
    lookAt.copy(orbitCenter);
    if (p.hero) {
      const offset = Math.min(10.15, camera.aspect * 6.1);
      lookAt.x -= Math.sin(a) * offset; lookAt.z += Math.cos(a) * offset;
    }
    camera.lookAt(lookAt);
  }
  if (mode === 'play') {
    const status = w.status();
    updateHUD(status, !tour.active);
    if (active) completeStage(status);
  }
  renderer.render(w.scene, camera);
  if (transition?.phase === 'render-next') transition.phase = 'hold';
}

renderer?.setAnimationLoop(frame);
home();

