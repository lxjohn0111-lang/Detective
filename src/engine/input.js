// Keyboard / mouse / pointer-lock / touch input.
import { E } from './core.js';

export const isTouch = ('ontouchstart' in window || navigator.maxTouchPoints > 0) && matchMedia('(pointer: coarse)').matches;

export const Input = {
  keys: new Set(),
  lookDX: 0, lookDY: 0,
  moveX: 0, moveY: 0, // joystick
  mouseX: 0, mouseY: 0, // screen px
  ndcX: 0, ndcY: 0,
  locked: false, wantLock: false, dragLook: false, lockFails: 0,
  // free look is active: pointer locked, or (if the browser refuses pointer lock) drag-to-look
  get aiming() { return this.locked || (this.lockFails > 0 && this.wantLock && !this.touch); },
  sensitivity: 1, invertY: false,
  touch: isTouch,
  blocked: false, // UI open
  handlers: {},
  on(name, fn) { (this.handlers[name] ||= []).push(fn); return () => { this.handlers[name] = this.handlers[name].filter((f) => f !== fn); }; },
  emit(name, ...a) { for (const f of this.handlers[name] || []) f(...a); },
  consumeLook() { const r = [this.lookDX, this.lookDY]; this.lookDX = 0; this.lookDY = 0; return r; },
  down(code) { return this.keys.has(code); },
};

let canvas;
export function initInput(cv) {
  canvas = cv;
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    Input.keys.add(e.code);
    Input.emit('key', e.code, e);
  });
  window.addEventListener('keyup', (e) => { Input.keys.delete(e.code); });
  window.addEventListener('blur', () => Input.keys.clear());
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  // Drag-to-look fallback when pointer lock is refused (sandboxed frames, some browsers).
  let drag = null;
  canvas.addEventListener('mousedown', (e) => {
    if (Input.touch) return;
    if (Input.wantLock && !Input.locked && !Input.blocked) {
      if (Input.lockFails < 2) requestLock();
      if (Input.lockFails === 0) return;
      if (e.button === 0) { drag = { x: e.clientX, y: e.clientY, moved: 0 }; return; }
    }
    if (e.button === 2) Input.emit('rightclick');
    else Input.emit('click', e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', (e) => {
    if (!drag || e.button !== 0) return;
    const d = drag; drag = null;
    if (d.moved < 6 && !Input.locked) Input.emit('click', e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', (e) => {
    Input.mouseX = e.clientX; Input.mouseY = e.clientY;
    Input.ndcX = (e.clientX / window.innerWidth) * 2 - 1;
    Input.ndcY = -(e.clientY / window.innerHeight) * 2 + 1;
    if (Input.locked) {
      Input.lookDX += e.movementX * Input.sensitivity;
      Input.lookDY += e.movementY * Input.sensitivity * (Input.invertY ? -1 : 1);
    } else if (drag && (e.buttons & 1) && !Input.blocked) {
      drag.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
      Input.lookDX += e.movementX * Input.sensitivity * 1.4;
      Input.lookDY += e.movementY * Input.sensitivity * 1.4 * (Input.invertY ? -1 : 1);
    }
  });
  document.addEventListener('pointerlockchange', () => {
    const was = Input.locked;
    Input.locked = document.pointerLockElement === canvas;
    if (was && !Input.locked) Input.emit('unlock');
    if (Input.locked) Input.emit('lock');
  });
  document.addEventListener('pointerlockerror', () => { Input.lockFails++; Input.emit('lockfail'); });

  // ---------------- touch ----------------
  const touches = new Map();
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const left = t.clientX < window.innerWidth * 0.42 && Input.wantLock;
      touches.set(t.identifier, { x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY, left, t0: performance.now(), moved: 0 });
      if (left) Input.emit('stick', t.clientX, t.clientY, true);
    }
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const s = touches.get(t.identifier);
      if (!s) continue;
      const dx = t.clientX - s.x, dy = t.clientY - s.y;
      s.moved += Math.abs(dx) + Math.abs(dy);
      s.x = t.clientX; s.y = t.clientY;
      if (s.left) {
        const R = 55;
        let jx = (s.x - s.x0) / R, jy = (s.y - s.y0) / R;
        const l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; }
        Input.moveX = jx; Input.moveY = jy;
        Input.emit('stick', s.x0 + jx * R, s.y0 + jy * R, true, s.x0, s.y0);
      } else {
        Input.lookDX += dx * 1.6 * Input.sensitivity;
        Input.lookDY += dy * 1.6 * Input.sensitivity * (Input.invertY ? -1 : 1);
        Input.mouseX = t.clientX; Input.mouseY = t.clientY;
        Input.ndcX = (t.clientX / window.innerWidth) * 2 - 1;
        Input.ndcY = -(t.clientY / window.innerHeight) * 2 + 1;
        Input.emit('touchdrag', t.clientX, t.clientY);
      }
    }
  }, { passive: false });
  const end = (e) => {
    for (const t of e.changedTouches) {
      const s = touches.get(t.identifier);
      if (!s) continue;
      touches.delete(t.identifier);
      if (s.left) { Input.moveX = 0; Input.moveY = 0; Input.emit('stick', 0, 0, false); }
      if (s.moved < 14 && performance.now() - s.t0 < 350) {
        Input.ndcX = (t.clientX / window.innerWidth) * 2 - 1;
        Input.ndcY = -(t.clientY / window.innerHeight) * 2 + 1;
        Input.mouseX = t.clientX; Input.mouseY = t.clientY;
        Input.emit('tap', t.clientX, t.clientY);
      }
    }
  };
  canvas.addEventListener('touchend', end);
  canvas.addEventListener('touchcancel', end);
}

export function requestLock() {
  if (Input.touch || !canvas) return;
  try {
    const p = canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => { Input.lockFails++; Input.emit('lockfail'); });
  } catch (e) { Input.lockFails++; Input.emit('lockfail'); }
}
export function releaseLock() { if (document.pointerLockElement) document.exitPointerLock(); }

// WASD / arrows -> movement vector (x: strafe, y: forward)
export function moveVector() {
  let x = Input.moveX, y = -Input.moveY;
  if (!Input.blocked) {
    if (Input.down('KeyW') || Input.down('ArrowUp') || Input.down('KeyZ')) y += 1;
    if (Input.down('KeyS') || Input.down('ArrowDown')) y -= 1;
    if (Input.down('KeyA') || Input.down('ArrowLeft') || Input.down('KeyQ')) x -= 1;
    if (Input.down('KeyD') || Input.down('ArrowRight')) x += 1;
  }
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  return [x, y];
}
