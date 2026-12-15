import { BEAM_COLORS } from '../core/config.js';

const DEG2RAD = Math.PI / 180;

function drawPolygon(ctx, cx, cy, r, sides, rot) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawStarFlare(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
}

export function drawTowerShape(ctx, type, x, y, angleDeg, cs, theme, options = {}) {
  const { level = 1, charge = 0, activeHitCount = 0, isGhost = false, elapsedTime = 0 } = options;
  const r = cs * 0.39;
  const rad = angleDeg * DEG2RAD;

  ctx.save();
  if (isGhost) {
    ctx.globalAlpha = 0.58;
  }

  // Subtle machined mounting plinth under every tower
  if (!isGhost) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.arc(x, y + 2, r * 1.06, 0, Math.PI * 2);
    ctx.fill();
  }

  if (type === 'emitter') {
    ctx.translate(x, y);
    ctx.rotate(rad);

    // Anodized dark-titanium hexagonal chassis with metallic gradient
    const chassisGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 1.1);
    chassisGrad.addColorStop(0, '#2C374B');
    chassisGrad.addColorStop(1, theme.towerBase);
    drawPolygon(ctx, 0, 0, r * 1.04, 6, 0);
    ctx.fillStyle = chassisGrad;
    ctx.fill();
    ctx.strokeStyle = level >= 2 ? '#DCEBFF' : theme.towerStroke;
    ctx.lineWidth = level === 3 ? 2.1 : 1.5;
    ctx.stroke();

    // Inner cooling collar
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.stroke();

    // Machined emitter nozzle barrel
    ctx.fillStyle = '#38465E';
    ctx.strokeStyle = '#B8CDE8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(r * 0.22, -r * 0.22, r * 0.78, r * 0.44, 3);
    ctx.fill();
    ctx.stroke();

    // Glowing collimation core
    const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.36);
    coreGrad.addColorStop(0, '#FFFFFF');
    coreGrad.addColorStop(0.55, '#9CEEFF');
    coreGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(r * 0.96, 0, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'mirror') {
    // Rotary degree dial base
    const baseGrad = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, 1, x, y, r * 0.72);
    baseGrad.addColorStop(0, '#263042');
    baseGrad.addColorStop(1, theme.towerBase);
    ctx.fillStyle = baseGrad;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle rotary dial ticks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.56);
      ctx.lineTo(x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66);
      ctx.stroke();
    }

    ctx.translate(x, y);
    ctx.rotate(rad);

    // Anodized bracket backing + thick quartz reflective plate
    const halfLen = r * 1.06;
    ctx.fillStyle = '#334257';
    ctx.beginPath();
    ctx.roundRect(-halfLen, -3.5, halfLen * 2, 7, 3.5);
    ctx.fill();

    const glassGrad = ctx.createLinearGradient(0, -2.5, 0, 2.5);
    glassGrad.addColorStop(0, '#FFFFFF');
    glassGrad.addColorStop(0.5, '#A9D6FF');
    glassGrad.addColorStop(1, '#5F92C9');
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.roundRect(-halfLen + 1, -2.2, halfLen * 2 - 2, 4.4, 2.2);
    ctx.fill();

    // Center pivot cap
    ctx.fillStyle = '#E6F4FF';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'prism') {
    // Circular optical rotary mount
    ctx.fillStyle = 'rgba(18, 24, 36, 0.72)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.translate(x, y);
    ctx.rotate(rad);

    // Beveled crystalline equilateral prism
    const pr = r * 1.08;
    const p1x = pr, p1y = 0;
    const p2x = -pr * 0.72, p2y = -pr * 0.88;
    const p3x = -pr * 0.72, p3y = pr * 0.88;

    // 3 shaded crystal facets meeting at internal apex
    ctx.fillStyle = 'rgba(0, 240, 255, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(p1x, p1y); ctx.lineTo(p2x, p2y);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = 'rgba(255, 42, 133, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(p1x, p1y); ctx.lineTo(p3x, p3y);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = 'rgba(255, 184, 0, 0.18)';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(p2x, p2y); ctx.lineTo(p3x, p3y);
    ctx.closePath(); ctx.fill();

    // Outer glass bevel stroke
    ctx.strokeStyle = '#E8F7FF';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(p1x, p1y); ctx.lineTo(p2x, p2y); ctx.lineTo(p3x, p3y);
    ctx.closePath();
    ctx.stroke();

    // Specular facet ribs
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(p1x, p1y);
    ctx.moveTo(0, 0); ctx.lineTo(p2x, p2y);
    ctx.moveTo(0, 0); ctx.lineTo(p3x, p3y);
    ctx.stroke();
  } else if (type === 'fork') {
    // Dichroic half-silvered beam-splitter cube
    ctx.fillStyle = 'rgba(18, 24, 36, 0.75)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.translate(x, y);
    ctx.rotate(rad);

    const s = r * 0.76;
    const cubeGrad = ctx.createLinearGradient(-s, -s, s, s);
    cubeGrad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    cubeGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.12)');
    cubeGrad.addColorStop(1, 'rgba(167, 85, 255, 0.25)');
    ctx.fillStyle = cubeGrad;
    ctx.strokeStyle = '#D5EEFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-s, -s, s * 2, s * 2, 4);
    ctx.fill();
    ctx.stroke();

    // Diagonal dichroic mirror film
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.78, -s * 0.78);
    ctx.lineTo(s * 0.78, s * 0.78);
    ctx.stroke();

    // Diverted output indicator arrow along +X (angleDeg)
    ctx.fillStyle = '#00F0FF';
    ctx.beginPath();
    ctx.moveTo(r * 1.05, 0);
    ctx.lineTo(r * 0.72, -r * 0.22);
    ctx.lineTo(r * 0.72, r * 0.22);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'resonator') {
    const resGrad = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, 2, x, y, r);
    resGrad.addColorStop(0, '#222D40');
    resGrad.addColorStop(1, theme.towerBase);

    ctx.fillStyle = resGrad;
    ctx.strokeStyle = activeHitCount > 0 ? '#00F0FF' : theme.towerStroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4 harmonic capacitor coils
    const rot = elapsedTime * (activeHitCount >= 2 ? 1.8 : 0.45);
    ctx.strokeStyle = activeHitCount > 0 ? 'rgba(0, 240, 255, 0.65)' : 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 4; k++) {
      const a = rot + (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.62, a - 0.45, a + 0.45);
      ctx.stroke();
    }

    // Charge radial progress arc
    if (charge > 0) {
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.8, -Math.PI / 2, -Math.PI / 2 + (charge / 100) * Math.PI * 2);
      ctx.stroke();
    }

    // Center crystal core
    const pulse = 0.24 + (activeHitCount > 0 ? 0.05 * Math.sin(elapsedTime * 8) : 0);
    ctx.fillStyle = activeHitCount > 0 ? '#00F0FF' : '#8FA6C4';
    ctx.beginPath();
    ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'amp') {
    ctx.translate(x, y);
    ctx.rotate(rad);

    // Anodized lens cradle arcs
    ctx.strokeStyle = theme.towerStroke;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.96, -Math.PI * 0.74, -Math.PI * 0.26);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.96, Math.PI * 0.26, Math.PI * 0.74);
    ctx.stroke();

    // Primary amber convex condenser lens
    const l1 = ctx.createLinearGradient(-r * 0.4, -r * 0.8, r * 0.05, r * 0.8);
    l1.addColorStop(0, 'rgba(255, 215, 110, 0.45)');
    l1.addColorStop(1, 'rgba(255, 184, 0, 0.14)');
    ctx.fillStyle = l1;
    ctx.strokeStyle = '#FFB800';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(-r * 0.24, 0, r * 0.24, r * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Secondary cyan-white condenser lens
    const l2 = ctx.createLinearGradient(0, -r * 0.8, r * 0.45, r * 0.8);
    l2.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    l2.addColorStop(1, 'rgba(0, 240, 255, 0.14)');
    ctx.fillStyle = l2;
    ctx.strokeStyle = '#E8F7FF';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(r * 0.24, 0, r * 0.24, r * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Level pips underneath tower
  if (!isGhost && level > 1) {
    ctx.save();
    const pipY = y + r * 1.15;
    const spacing = 5.5;
    const startX = x - ((level - 1) * spacing) / 2;
    ctx.fillStyle = '#FFB800';
    for (let i = 0; i < level; i++) {
      ctx.beginPath();
      ctx.arc(startX + i * spacing, pipY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function renderBeamsList(ctx, beams, isGhost, elapsedTime = 0) {
  if (!beams || beams.length === 0) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';

  if (isGhost) {
    ctx.setLineDash([7, 6]);
    for (let i = 0; i < beams.length; i++) {
      const b = beams[i];
      const palette = BEAM_COLORS[b.color] || BEAM_COLORS.white;
      ctx.strokeStyle = palette.mid;
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 2.2 * (b.widthScale || 1);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  // Pass 1: Soft outer bloom
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    const palette = BEAM_COLORS[b.color] || BEAM_COLORS.white;
    const w = b.widthScale || 1;
    ctx.strokeStyle = palette.glow;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 11 * w;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();
  }

  // Pass 2: Mid saturated glow
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    const palette = BEAM_COLORS[b.color] || BEAM_COLORS.white;
    const w = b.widthScale || 1;
    ctx.strokeStyle = palette.mid;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 4.8 * w;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();
  }

  // Pass 3: Crisp pure white core + traveling photon pulse beads
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    const palette = BEAM_COLORS[b.color] || BEAM_COLORS.white;
    const w = b.widthScale || 1;
    ctx.strokeStyle = palette.core;
    ctx.globalAlpha = 0.96;
    ctx.lineWidth = 1.9 * w;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();

    // Animated traveling photon pulse along beam
    const dx = b.x2 - b.x1;
    const dy = b.y2 - b.y1;
    const len = Math.hypot(dx, dy);
    if (len > 16) {
      const phase = ((elapsedTime * 2.1 + i * 0.29) % 1);
      const px = b.x1 + dx * phase;
      const py = b.y1 + dy * phase;
      ctx.fillStyle = palette.core;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.arc(px, py, 2.3 * Math.min(1.5, w), 0, Math.PI * 2);
      ctx.fill();
    }

    // Endpoint star flare
    ctx.globalAlpha = 0.78;
    drawStarFlare(ctx, b.x2, b.y2, 5.2 * Math.min(1.45, w), palette.core);
  }

  ctx.restore();
}

function renderEnemies(ctx, enemies, grid, elapsedTime) {
  const cs = grid.cellSize;

  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.dead || e.reachedCore) continue;
    const def = e.def;
    const r = cs * e.radiusRatio;

    ctx.save();

    // Smooth glowing motion wake trail
    if (e.trail.length > 1) {
      ctx.lineCap = 'round';
      for (let t = 0; t < e.trail.length - 1; t++) {
        const p0 = e.trail[t];
        const p1 = e.trail[t + 1];
        const frac = 1 - t / e.trail.length;
        ctx.strokeStyle = def.color;
        ctx.globalAlpha = frac * 0.24;
        ctx.lineWidth = r * 0.75 * frac;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Status aura indicators
    if (e.slowTimer > 0) {
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.6)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 1.26, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (e.vulnTimer > 0) {
      ctx.strokeStyle = 'rgba(255, 42, 133, 0.76)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 1.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Boss chromatic resistance ring
    if (e.type === 'boss' && e.resistColor) {
      const rc = BEAM_COLORS[e.resistColor]?.mid || '#FFFFFF';
      ctx.strokeStyle = rc;
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.86;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 1.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Sleek organic-tech silhouettes per enemy archetype
    const flash = e.hitFlash > 0.25;
    ctx.save();
    ctx.translate(e.x, e.y);

    if (e.type === 'swarmer') {
      ctx.rotate(e.angle);
      const hullGrad = ctx.createLinearGradient(-r, 0, r, 0);
      hullGrad.addColorStop(0, '#5A1024');
      hullGrad.addColorStop(1, flash ? '#FFFFFF' : '#FF3355');
      ctx.fillStyle = hullGrad;
      ctx.strokeStyle = flash ? '#FFFFFF' : '#FF9BAE';
      ctx.lineWidth = 1.4;
      // Swept dart interceptor
      ctx.beginPath();
      ctx.moveTo(r * 1.15, 0);
      ctx.quadraticCurveTo(r * 0.1, -r * 0.55, -r * 0.95, -r * 0.85);
      ctx.quadraticCurveTo(-r * 0.4, 0, -r * 0.95, r * 0.85);
      ctx.quadraticCurveTo(r * 0.1, r * 0.55, r * 1.15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Thruster core
      ctx.fillStyle = '#FFE4EA';
      ctx.beginPath();
      ctx.arc(-r * 0.15, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'aegis') {
      ctx.rotate(e.spinAngle * 0.4);
      const aGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r);
      aGrad.addColorStop(0, flash ? '#FFFFFF' : '#6A5323');
      aGrad.addColorStop(1, '#261E0D');
      ctx.fillStyle = aGrad;
      ctx.strokeStyle = flash ? '#FFFFFF' : '#F4D57A';
      ctx.lineWidth = 2.2;
      drawPolygon(ctx, 0, 0, r, 8, 0);
      ctx.fill();
      ctx.stroke();

      // Inner shield dome
      ctx.fillStyle = 'rgba(255, 226, 138, 0.22)';
      ctx.strokeStyle = e.vulnTimer > 0 ? '#FF2A85' : '#FFF4C8';
      ctx.lineWidth = 1.2;
      drawPolygon(ctx, 0, 0, r * 0.55, 8, Math.PI / 8);
      ctx.fill();
      ctx.stroke();
    } else if (e.type === 'splitter' || e.type === 'mini_splitter') {
      ctx.rotate(e.spinAngle);
      const sGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
      sGrad.addColorStop(0, flash ? '#FFFFFF' : '#E9D5FF');
      sGrad.addColorStop(0.45, '#9333EA');
      sGrad.addColorStop(1, '#2E1065');
      ctx.fillStyle = sGrad;
      ctx.strokeStyle = flash ? '#FFFFFF' : def.stroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-r * 0.78, -r * 0.78, r * 1.56, r * 1.56, r * 0.36);
      ctx.fill();
      ctx.stroke();

      if (e.type === 'splitter') {
        // Orbiting containment ring
        ctx.strokeStyle = 'rgba(223, 194, 255, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.12, r * 0.48, elapsedTime * 2.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (e.type === 'wraith') {
      ctx.rotate(e.angle);
      const wGrad = ctx.createLinearGradient(-r, 0, r, 0);
      wGrad.addColorStop(0, 'rgba(56, 189, 248, 0.2)');
      wGrad.addColorStop(1, flash ? '#FFFFFF' : '#38BDF8');
      ctx.fillStyle = wGrad;
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.4;
      // Sleek crescent stealth phantom
      ctx.beginPath();
      ctx.moveTo(r * 1.2, 0);
      ctx.bezierCurveTo(r * 0.4, -r * 0.9, -r * 0.6, -r * 0.95, -r * 1.05, -r * 0.5);
      ctx.quadraticCurveTo(-r * 0.3, 0, -r * 1.05, r * 0.5);
      ctx.bezierCurveTo(-r * 0.6, r * 0.95, r * 0.4, r * 0.9, r * 1.2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.type === 'mirror_drone') {
      ctx.rotate(e.angle);
      const cGrad = ctx.createLinearGradient(-r, -r, r, r);
      cGrad.addColorStop(0, '#F8FAFC');
      cGrad.addColorStop(0.5, '#64748B');
      cGrad.addColorStop(1, '#1E293B');
      ctx.fillStyle = flash ? '#FFFFFF' : cGrad;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      drawPolygon(ctx, 0, 0, r * 0.96, 6, 0);
      ctx.fill();
      ctx.stroke();

      // Specular chrome band
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.25);
      ctx.lineTo(r * 0.55, -r * 0.25);
      ctx.stroke();
    } else if (e.type === 'boss') {
      // Dreadnought multi-layered boss
      const bGrad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      bGrad.addColorStop(0, flash ? '#FFFFFF' : '#FF77AA');
      bGrad.addColorStop(0.55, '#6D1439');
      bGrad.addColorStop(1, '#1B0712');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      drawPolygon(ctx, 0, 0, r, 6, e.spinAngle * 0.5);
      ctx.fill();
      ctx.stroke();

      // Inner counter-rotating core & 6 satellite nodes
      ctx.strokeStyle = '#FFC2D9';
      ctx.lineWidth = 1.3;
      drawPolygon(ctx, 0, 0, r * 0.56, 6, -e.spinAngle);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      for (let s = 0; s < 6; s++) {
        const a = e.spinAngle * 0.5 + (s / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Thin radial HP ring around enemy
    const hpFrac = Math.max(0, Math.min(1, e.hp / e.maxHp));
    if (hpFrac < 0.999 || e.type === 'boss' || e.type === 'aegis' || e.type === 'mirror_drone') {
      const hpR = r + 4.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, hpR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = e.burnTimer > 0 ? '#FFB800' : def.color;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(e.x, e.y, hpR, -Math.PI / 2, -Math.PI / 2 + hpFrac * Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function renderParticlesAndFx(ctx, particles, state) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Optical surface 4-point star flares at active hit points
  if (state.beamHits && state.beamHits.length > 0) {
    for (let i = 0; i < state.beamHits.length; i++) {
      const hp = state.beamHits[i];
      const hex = BEAM_COLORS[hp.color]?.core || '#FFFFFF';
      const pulse = 5.5 + 2.2 * Math.sin(state.elapsedTime * 11 + i);
      ctx.globalAlpha = 0.72;
      drawStarFlare(ctx, hp.x, hp.y, pulse, hex);
    }
  }

  for (let i = 0; i < particles.shockwaves.length; i++) {
    const s = particles.shockwaves[i];
    if (!s.active) continue;
    const alpha = Math.max(0, s.life / s.maxLife);
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = alpha * 0.85;
    ctx.lineWidth = 3.4 * alpha + 1;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < particles.particles.length; i++) {
    const p = particles.particles[i];
    if (!p.active) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.font = 'bold 11px "JetBrains Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < particles.texts.length; i++) {
    const t = particles.texts[i];
    if (!t.active) continue;
    const alpha = Math.max(0, t.life / t.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillText(t.text, t.x + 1, t.y + 1);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}

export function renderFX(ctx, grid, state, particles, theme) {
  if (state.ghostBeams && state.ghostBeams.length > 0) {
    renderBeamsList(ctx, state.ghostBeams, true, state.elapsedTime);
  }

  const activePreviewCell = state.pendingTouchCell || state.hoverCell;
  if (activePreviewCell && state.buildType && grid.canPlace(activePreviewCell.col, activePreviewCell.row, state.towers)) {
    const pos = grid.cellToWorld(activePreviewCell.col, activePreviewCell.row);
    drawTowerShape(ctx, state.buildType, pos.x, pos.y, state.placementAngle, grid.cellSize, theme, {
      isGhost: true,
      elapsedTime: state.elapsedTime,
    });
  }

  renderBeamsList(ctx, state.beams, false, state.elapsedTime);

  for (let i = 0; i < state.towers.length; i++) {
    const t = state.towers[i];
    const pos = grid.cellToWorld(t.col, t.row);
    drawTowerShape(ctx, t.type, pos.x, pos.y, t.angleDeg, grid.cellSize, theme, {
      level: t.level,
      charge: t.charge,
      activeHitCount: t.activeHitCount,
      elapsedTime: state.elapsedTime,
    });
  }

  renderEnemies(ctx, state.enemies, grid, state.elapsedTime);
  renderParticlesAndFx(ctx, particles, state);
}
