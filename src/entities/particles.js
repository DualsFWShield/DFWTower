const MAX_PARTICLES = 480;
const MAX_TEXTS = 96;
const MAX_SHOCKWAVES = 20;
const MAX_BOLTS = 48;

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

    // Short-lived laser bolts / jagged Tesla ion arcs
    this.bolts = Array.from({ length: MAX_BOLTS }, () => ({
      active: false,
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 0,
      life: 0,
      maxLife: 0.12,
      color: '#00F0FF',
      width: 2.5,
      jagged: false,
      seed: 0,
    }));
    this.bCursor = 0;
  }

  clear() {
    for (let i = 0; i < MAX_PARTICLES; i++) this.particles[i].active = false;
    for (let i = 0; i < MAX_TEXTS; i++) this.texts[i].active = false;
    for (let i = 0; i < MAX_SHOCKWAVES; i++) this.shockwaves[i].active = false;
    for (let i = 0; i < MAX_BOLTS; i++) this.bolts[i].active = false;
    this.activeCount = 0;
  }

  // O(1) ring-buffer allocation — never scans the pool
  _allocParticle() {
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
    p.maxLife = 0.2 + Math.random() * 0.22;
    p.life = p.maxLife;
    p.size = 1.4 + Math.random() * 1.7 * intensity;
    p.color = color;
  }

  spawnBurst(x, y, color = '#FFFFFF', count = 12, speedScale = 1) {
    const n = Math.min(count, 28);
    for (let i = 0; i < n; i++) {
      const p = this._allocParticle();
      const angle = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const speed = (50 + Math.random() * 145) * speedScale;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.maxLife = 0.3 + Math.random() * 0.32;
      p.life = p.maxLife;
      p.size = 1.7 + Math.random() * 2.2;
      p.color = color;
    }
  }

  spawnFloatingText(x, y, text, colorKey = '#FFFFFF') {
    let color = colorKey;
    if (colorKey === 'cyan') color = '#00F0FF';
    else if (colorKey === 'magenta') color = '#FF2A85';
    else if (colorKey === 'amber') color = '#FFB800';
    else if (colorKey === 'white') color = '#FFFFFF';

    const slot = this.texts[this.tCursor];
    this.tCursor = (this.tCursor + 1) % MAX_TEXTS;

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
    const slot = this.shockwaves[this.sCursor];
    this.sCursor = (this.sCursor + 1) % MAX_SHOCKWAVES;

    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.radius = 8;
    slot.maxRadius = maxRadius;
    slot.maxLife = 0.42;
    slot.life = slot.maxLife;
    slot.color = color;
  }

  spawnBolt(x1, y1, x2, y2, color = '#60A5FA', width = 2.6, jagged = false, duration = 0.13) {
    const slot = this.bolts[this.bCursor];
    this.bCursor = (this.bCursor + 1) % MAX_BOLTS;

    slot.active = true;
    slot.x1 = x1;
    slot.y1 = y1;
    slot.x2 = x2;
    slot.y2 = y2;
    slot.maxLife = duration;
    slot.life = duration;
    slot.color = color;
    slot.width = width;
    slot.jagged = jagged;
    slot.seed = Math.random() * 100;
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

    for (let i = 0; i < MAX_BOLTS; i++) {
      const b = this.bolts[i];
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
      }
    }
  }
}
