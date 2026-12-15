const MAX_PARTICLES = 1200;
const MAX_TEXTS = 160;
const MAX_SHOCKWAVES = 24;

export class ParticleSystem {
  constructor() {
    this.particles = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 2,
      color: '#FFFFFF',
      drag: 0.94,
    }));
    this.pCursor = 0;
    this.activeCount = 0;

    this.texts = Array.from({ length: MAX_TEXTS }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -28,
      life: 0,
      maxLife: 0.75,
      text: '',
      color: '#FFFFFF',
    }));
    this.tCursor = 0;

    this.shockwaves = Array.from({ length: MAX_SHOCKWAVES }, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 0,
      maxRadius: 100,
      life: 0,
      maxLife: 0.45,
      color: '#00F0FF',
    }));
    this.sCursor = 0;
  }

  clear() {
    for (let i = 0; i < MAX_PARTICLES; i++) this.particles[i].active = false;
    for (let i = 0; i < MAX_TEXTS; i++) this.texts[i].active = false;
    for (let i = 0; i < MAX_SHOCKWAVES; i++) this.shockwaves[i].active = false;
    this.activeCount = 0;
  }

  _allocParticle() {
    for (let n = 0; n < MAX_PARTICLES; n++) {
      const idx = (this.pCursor + n) % MAX_PARTICLES;
      if (!this.particles[idx].active) {
        this.pCursor = (idx + 1) % MAX_PARTICLES;
        return this.particles[idx];
      }
    }
    const p = this.particles[this.pCursor];
    this.pCursor = (this.pCursor + 1) % MAX_PARTICLES;
    return p;
  }

  spawnSpark(x, y, color = '#FFFFFF', intensity = 1) {
    const p = this._allocParticle();
    const angle = Math.random() * Math.PI * 2;
    const speed = (35 + Math.random() * 110) * intensity;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    p.maxLife = 0.22 + Math.random() * 0.24;
    p.life = p.maxLife;
    p.size = 1.4 + Math.random() * 1.8 * intensity;
    p.color = color;
    p.drag = 0.91;
  }

  spawnBurst(x, y, color = '#FFFFFF', count = 16, speedScale = 1) {
    for (let i = 0; i < count; i++) {
      const p = this._allocParticle();
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const speed = (50 + Math.random() * 155) * speedScale;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.maxLife = 0.35 + Math.random() * 0.38;
      p.life = p.maxLife;
      p.size = 1.8 + Math.random() * 2.4;
      p.color = color;
      p.drag = 0.92;
    }
  }

  spawnFloatingText(x, y, text, colorKey = '#FFFFFF') {
    let color = colorKey;
    if (colorKey === 'cyan') color = '#00F0FF';
    else if (colorKey === 'magenta') color = '#FF2A85';
    else if (colorKey === 'amber') color = '#FFB800';
    else if (colorKey === 'white') color = '#FFFFFF';

    let slot = this.texts[this.tCursor];
    for (let n = 0; n < MAX_TEXTS; n++) {
      const idx = (this.tCursor + n) % MAX_TEXTS;
      if (!this.texts[idx].active) {
        slot = this.texts[idx];
        this.tCursor = (idx + 1) % MAX_TEXTS;
        break;
      }
    }

    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vy = -26;
    slot.maxLife = 0.72;
    slot.life = slot.maxLife;
    slot.text = text;
    slot.color = color;
  }

  spawnShockwave(x, y, maxRadius, color = '#00F0FF') {
    let slot = this.shockwaves[this.sCursor];
    for (let n = 0; n < MAX_SHOCKWAVES; n++) {
      const idx = (this.sCursor + n) % MAX_SHOCKWAVES;
      if (!this.shockwaves[idx].active) {
        slot = this.shockwaves[idx];
        this.sCursor = (idx + 1) % MAX_SHOCKWAVES;
        break;
      }
    }

    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.radius = 8;
    slot.maxRadius = maxRadius;
    slot.maxLife = 0.42;
    slot.life = slot.maxLife;
    slot.color = color;
  }

  update(dt) {
    let count = 0;
    const damp = Math.pow(0.92, dt * 60);

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      count++;
    }
    this.activeCount = count;

    for (let i = 0; i < MAX_TEXTS; i++) {
      const t = this.texts[i];
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        continue;
      }
      t.y += t.vy * dt;
    }

    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const s = this.shockwaves[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        continue;
      }
      const prog = 1 - s.life / s.maxLife;
      const eased = 1 - (1 - prog) * (1 - prog);
      s.radius = s.maxRadius * eased;
    }
  }
}
