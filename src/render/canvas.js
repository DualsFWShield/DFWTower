import { THEMES } from '../core/config.js';
import { renderFX } from './fxRenderer.js';
import { renderBackdrop, renderMap } from './mapRenderer.js';

export class CanvasRenderer {
  constructor(canvas, grid) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.grid = grid;
    this.dpr = 1;
    this.shakeIntensity = 0;
  }

  resize() {
    const rect = this.canvas.parentElement
      ? this.canvas.parentElement.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };

    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(240, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    this.grid.resize(width, height);
  }

  addShake(amount) {
    this.shakeIntensity = Math.min(14, Math.max(this.shakeIntensity, amount));
  }

  updateShake(dt) {
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 28);
    }
  }

  render(state, particles) {
    const ctx = this.ctx;
    const theme = THEMES[state.theme] || THEMES.obsidian;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    renderBackdrop(ctx, this.grid, theme);

    ctx.save();
    if (this.shakeIntensity > 0.15) {
      const sx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      ctx.translate(sx, sy);
    }

    ctx.translate(this.grid.panX, this.grid.panY);
    ctx.scale(this.grid.zoom, this.grid.zoom);

    renderMap(ctx, this.grid, state, theme);
    renderFX(ctx, this.grid, state, particles, theme);
    ctx.restore();
  }
}
