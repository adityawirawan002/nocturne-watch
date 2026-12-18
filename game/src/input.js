import { WORLD } from './config.js';

export class InputManager {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.keys = new Set();
    this.crouchQueued = false;
    this.interactQueued = false;
    this.clickQueued = null;
    this.mouse = { x: WORLD.width * 0.5, y: WORLD.height * 0.5, active: false };
    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener('keydown', (ev) => {
      const code = ev.code;
      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        ev.preventDefault();
      }

      if (!ev.repeat) {
        if (code === 'Space' || code === 'KeyC') this.crouchQueued = true;
        if (code === 'KeyE') this.interactQueued = true;
        if (code === 'KeyR') this.callbacks.onRetry?.();
        if (code === 'KeyM') this.callbacks.onMute?.();
        if (code === 'Escape' || code === 'KeyP') this.callbacks.onPause?.();
        if (code === 'Digit1') this.callbacks.onMissionSelect?.(0);
        if (code === 'Digit2') this.callbacks.onMissionSelect?.(1);
        if (code === 'Digit3') this.callbacks.onMissionSelect?.(2);
        if (code === 'Digit4') this.callbacks.onMissionSelect?.(3);
      }
      this.keys.add(code);
    });

    window.addEventListener('keyup', (ev) => {
      this.keys.delete(ev.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    this.canvas.addEventListener('mousemove', (ev) => {
      const pt = this.clientToWorld(ev.clientX, ev.clientY);
      this.mouse.x = pt.x;
      this.mouse.y = pt.y;
      this.mouse.active = true;
    });

    this.canvas.addEventListener('mousedown', (ev) => {
      if (ev.button !== 0) return;
      const pt = this.clientToWorld(ev.clientX, ev.clientY);
      this.mouse.x = pt.x;
      this.mouse.y = pt.y;
      this.mouse.active = true;
      this.clickQueued = { x: pt.x, y: pt.y };
      this.callbacks.onPointerActivate?.();
    });
  }

  clientToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = WORLD.width / Math.max(1, rect.width);
    const sy = WORLD.height / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * sx,
      y: (clientY - rect.top) * sy,
    };
  }

  getMoveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  isSprinting() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  consumeCrouchToggle() {
    const v = this.crouchQueued;
    this.crouchQueued = false;
    return v;
  }

  consumeInteract() {
    const v = this.interactQueued;
    this.interactQueued = false;
    return v;
  }

  consumeClick() {
    const c = this.clickQueued;
    this.clickQueued = null;
    return c;
  }

  clearTransient() {
    this.crouchQueued = false;
    this.interactQueued = false;
    this.clickQueued = null;
  }
}
