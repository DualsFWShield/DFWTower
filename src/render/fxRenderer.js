import { ATTACK_IMMUNITY_META, BEAM_COLORS } from '../core/config.js';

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
  const {
    level = 1,
    charge = 0,
    activeHitCount = 0,
    isGhost = false,
    elapsedTime = 0,
    aimAngle = 0,
    overcharged = false,
    firingFlash = 0,
    disabledTimer = 0,
    damageFlash = 0,
    mineCooldown = 0,
    mineStats = null,
    pulsarBoostTimer = 0,
    beaconMult = 1,
    nexusInputDps = 0,
  } = options;
  const r = cs * 0.39;
  const rad = angleDeg * DEG2RAD;

  ctx.save();
  if (isGhost) {
    ctx.globalAlpha = 0.58;
  } else if (disabledTimer > 0) {
    ctx.globalAlpha = 0.52;
  }

  if (!isGhost) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.arc(x, y + 2, r * 1.06, 0, Math.PI * 2);
    ctx.fill();
  }

  if (level >= 4 && !isGhost) {
    ctx.strokeStyle = level === 5 ? 'rgba(255, 214, 100, 0.72)' : 'rgba(255, 184, 0, 0.42)';
    ctx.lineWidth = level === 5 ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.18, 0, Math.PI * 2);
    ctx.stroke();
  }

  if ((overcharged || pulsarBoostTimer > 0 || beaconMult > 1.01) && !isGhost && disabledTimer <= 0) {
    ctx.strokeStyle = overcharged
      ? 'rgba(0, 240, 255, 0.72)'
      : pulsarBoostTimer > 0
        ? 'rgba(232, 121, 249, 0.72)'
        : 'rgba(255, 214, 100, 0.45)';
    ctx.lineWidth = overcharged ? 1.8 : 1.4;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.12, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (type === 'emitter') {
    ctx.translate(x, y);
    ctx.rotate(rad);

    const chassisGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 1.1);
    chassisGrad.addColorStop(0, '#2C374B');
    chassisGrad.addColorStop(1, theme.towerBase);
    drawPolygon(ctx, 0, 0, r * 1.04, 6, 0);
    ctx.fillStyle = chassisGrad;
    ctx.fill();
    ctx.strokeStyle = level >= 2 ? '#DCEBFF' : theme.towerStroke;
    ctx.lineWidth = level === 3 ? 2.1 : 1.5;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#38465E';
    ctx.strokeStyle = '#B8CDE8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(r * 0.22, -r * 0.22, r * 0.78, r * 0.44, 3);
    ctx.fill();
    ctx.stroke();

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

    ctx.fillStyle = '#E6F4FF';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'spectrum') {
    // Spectrum Hyper-Beam Crystal Converter
    ctx.fillStyle = 'rgba(18, 22, 38, 0.8)';
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.translate(x, y);
    ctx.rotate(rad);

    const sGrad = ctx.createLinearGradient(-r, -r, r, r);
    sGrad.addColorStop(0, 'rgba(0, 240, 255, 0.45)');
    sGrad.addColorStop(0.5, 'rgba(255, 42, 133, 0.42)');
    sGrad.addColorStop(1, 'rgba(255, 184, 0, 0.45)');
    drawPolygon(ctx, 0, 0, r * 0.96, 6, 0);
    ctx.fillStyle = sGrad;
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Directional emission nozzle
    ctx.fillStyle = '#00F0FF';
    ctx.beginPath();
    ctx.moveTo(r * 1.12, 0);
    ctx.lineTo(r * 0.68, -r * 0.28);
    ctx.lineTo(r * 0.68, r * 0.28);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'nexus') {
    // Nexus 360 Optical Relay
    const nGrad = ctx.createRadialGradient(x, y, 2, x, y, r);
    nGrad.addColorStop(0, nexusInputDps > 0 ? '#164E63' : '#1E293B');
    nGrad.addColorStop(1, theme.towerBase);
    ctx.fillStyle = nGrad;
    ctx.strokeStyle = nexusInputDps > 0 ? '#00F0FF' : '#94A3B8';
    ctx.lineWidth = 1.6;
    drawPolygon(ctx, x, y, r * 0.94, 4, Math.PI / 4);
    ctx.fill();
    ctx.stroke();

    const rot = elapsedTime * (nexusInputDps > 0 ? 2.4 : 0.6);
    ctx.strokeStyle = nexusInputDps > 0 ? '#E879F9' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.4;
    drawPolygon(ctx, x, y, r * 0.56, 4, rot);
    ctx.stroke();

    ctx.fillStyle = nexusInputDps > 0 ? '#FFFFFF' : '#7DD3FC';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'pulsar') {
    // Pulsar Nova Capacitor
    const resGrad = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, 2, x, y, r);
    resGrad.addColorStop(0, '#2C1E4A');
    resGrad.addColorStop(1, theme.towerBase);

    ctx.fillStyle = resGrad;
    ctx.strokeStyle = activeHitCount > 0 ? '#E879F9' : theme.towerStroke;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const rot = elapsedTime * (activeHitCount >= 1 ? 2.0 : 0.45);
    ctx.strokeStyle = activeHitCount > 0 ? 'rgba(0, 240, 255, 0.72)' : 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 4; k++) {
      const a = rot + (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.62, a - 0.45, a + 0.45);
      ctx.stroke();
    }

    if (charge > 0) {
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 3.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.82, -Math.PI / 2, -Math.PI / 2 + (charge / 100) * Math.PI * 2);
      ctx.stroke();
    }

    const pulse = 0.26 + (activeHitCount > 0 ? 0.05 * Math.sin(elapsedTime * 8) : 0);
    ctx.fillStyle = activeHitCount > 0 ? '#E879F9' : '#94A3B8';
    ctx.beginPath();
    ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'amp') {
    ctx.translate(x, y);
    ctx.rotate(rad);

    ctx.strokeStyle = theme.towerStroke;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.96, -Math.PI * 0.74, -Math.PI * 0.26);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.96, Math.PI * 0.26, Math.PI * 0.74);
    ctx.stroke();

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
  } else if (type === 'pulse') {
    // Auto-targeting Pulse Laser Turret (twin rail barrel)
    ctx.fillStyle = theme.towerBase;
    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.translate(x, y);
    ctx.rotate(aimAngle);

    ctx.fillStyle = '#25354D';
    ctx.strokeStyle = '#93C5FD';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-r * 0.45, -r * 0.42, r * 0.9, r * 0.84, 4);
    ctx.fill();
    ctx.stroke();

    // Twin precision rails
    ctx.fillStyle = firingFlash > 0.2 ? '#FFFFFF' : '#60A5FA';
    ctx.fillRect(r * 0.2, -r * 0.28, r * 0.85, r * 0.16);
    ctx.fillRect(r * 0.2, r * 0.12, r * 0.85, r * 0.16);

    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'cryo') {
    // Cryo Lock-On Turret (octagonal cryo core + triple crystal emitters)
    drawPolygon(ctx, x, y, r * 0.94, 8, Math.PI / 8);
    ctx.fillStyle = '#0D2235';
    ctx.fill();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.translate(x, y);
    ctx.rotate(aimAngle);

    ctx.fillStyle = 'rgba(0, 240, 255, 0.28)';
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r * 0.95, 0);
    ctx.lineTo(-r * 0.4, -r * 0.52);
    ctx.lineTo(-r * 0.22, 0);
    ctx.lineTo(-r * 0.4, r * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#EEFEFF';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'tesla') {
    // Tesla Ion Coil Turret
    const tGrad = ctx.createRadialGradient(x, y, 2, x, y, r);
    tGrad.addColorStop(0, '#3B1D6E');
    tGrad.addColorStop(1, '#120E24');
    ctx.fillStyle = tGrad;
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Copper/violet coil rings
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.64, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = firingFlash > 0.2 ? '#FFFFFF' : '#D8B4FE';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'solar') {
    // Solar Thermal Cannon
    const sGrad = ctx.createRadialGradient(x, y, 2, x, y, r);
    sGrad.addColorStop(0, '#4B2809');
    sGrad.addColorStop(1, '#18110B');
    drawPolygon(ctx, x, y, r * 0.98, 6, 0);
    ctx.fillStyle = sGrad;
    ctx.fill();
    ctx.strokeStyle = '#FFB800';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    ctx.translate(x, y);
    ctx.rotate(aimAngle);

    ctx.fillStyle = '#45260A';
    ctx.strokeStyle = '#FCD34D';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-r * 0.35, -r * 0.34, r * 1.18, r * 0.68, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = firingFlash > 0.2 ? '#FFFBEB' : '#FFB800';
    ctx.beginPath();
    ctx.arc(r * 0.15, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'rail') {
    // Railgun Long-Range Electromagnetic Sniper
    ctx.fillStyle = '#0D211B';
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.translate(x, y);
    ctx.rotate(aimAngle);

    ctx.fillStyle = '#14382C';
    ctx.strokeStyle = '#6EE7B7';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-r * 0.45, -r * 0.36, r * 1.0, r * 0.72, 3);
    ctx.fill();
    ctx.stroke();

    // Long accelerator rails
    ctx.fillStyle = firingFlash > 0.2 ? '#FFFFFF' : '#34D399';
    ctx.fillRect(r * 0.15, -r * 0.26, r * 1.15, r * 0.14);
    ctx.fillRect(r * 0.15, r * 0.12, r * 1.15, r * 0.14);

    ctx.fillStyle = '#ECFDF5';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'nova') {
    // Nova AoE Plasma Mortar
    const nGrad = ctx.createRadialGradient(x, y, 2, x, y, r);
    nGrad.addColorStop(0, '#7F1D1D');
    nGrad.addColorStop(1, '#1F0C12');
    drawPolygon(ctx, x, y, r * 0.98, 8, Math.PI / 8);
    ctx.fillStyle = nGrad;
    ctx.fill();
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 184, 0, 0.7)';
    ctx.lineWidth = 1.4;
    drawPolygon(ctx, x, y, r * 0.62, 4, elapsedTime * 0.7);
    ctx.stroke();

    ctx.fillStyle = firingFlash > 0.2 ? '#FFFFFF' : '#FDA4AF';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'vortex') {
    // Vortex Gravity & Vulnerability Projector
    const vGrad = ctx.createRadialGradient(x, y, 1, x, y, r);
    vGrad.addColorStop(0, '#1B0B2E');
    vGrad.addColorStop(1, '#0C0818');
    ctx.fillStyle = vGrad;
    ctx.strokeStyle = '#E879F9';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const rot = elapsedTime * 1.6;
    ctx.strokeStyle = '#F0ABFC';
    ctx.lineWidth = 1.8;
    for (let k = 0; k < 2; k++) {
      const a = rot + k * Math.PI;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.58, a, a + 1.4);
      ctx.stroke();
    }

    ctx.fillStyle = firingFlash > 0.2 ? '#FFFFFF' : '#FF2A85';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'beacon') {
    // Overclock Beacon Module
    const bGrad = ctx.createRadialGradient(x, y, 2, x, y, r);
    bGrad.addColorStop(0, '#422006');
    bGrad.addColorStop(1, '#151209');
    drawPolygon(ctx, x, y, r * 0.94, 6, Math.PI / 6);
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    const p = 0.52 + 0.08 * Math.sin(elapsedTime * 3.5);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, r * p, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'harvester') {
    // Flux & Overdrive Harvester Module
    const hGrad = ctx.createRadialGradient(x, y, 2, x, y, r);
    hGrad.addColorStop(0, '#064E3B');
    hGrad.addColorStop(1, '#081814');
    drawPolygon(ctx, x, y, r * 0.94, 6, 0);
    ctx.fillStyle = hGrad;
    ctx.fill();
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    ctx.strokeStyle = '#6EE7B7';
    ctx.lineWidth = 1.3;
    drawPolygon(ctx, x, y, r * 0.54, 3, elapsedTime * 0.9);
    ctx.stroke();

    ctx.fillStyle = '#ECFDF5';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'stasis') {
    // Flush Conduit Chrono Stasis Pad
    ctx.fillStyle = 'rgba(6, 78, 109, 0.45)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    drawPolygon(ctx, x, y, r * 0.92, 4, Math.PI / 4);
    ctx.fill();
    ctx.stroke();

    const pulseR = r * (0.45 + 0.1 * Math.sin(elapsedTime * 4));
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, pulseR, 0, Math.PI * 2);
    ctx.stroke();
  } else if (type === 'mine') {
    // Flush Conduit Quantum Mine
    const armed = mineCooldown <= 0;
    ctx.fillStyle = armed ? 'rgba(136, 19, 55, 0.65)' : 'rgba(30, 41, 59, 0.55)';
    ctx.strokeStyle = armed ? '#FF2A85' : '#64748B';
    ctx.lineWidth = 1.7;
    drawPolygon(ctx, x, y, r * 0.85, 8, Math.PI / 8);
    ctx.fill();
    ctx.stroke();

    if (!armed && mineStats && mineStats.rearmTime > 0) {
      const frac = Math.max(0, Math.min(1, 1 - mineCooldown / mineStats.rearmTime));
      ctx.strokeStyle = '#FF2A85';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.65, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    } else if (armed) {
      const p = 0.26 + 0.08 * Math.sin(elapsedTime * 7);
      ctx.fillStyle = '#FFB800';
      ctx.beginPath();
      ctx.arc(x, y, r * p, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  if (!isGhost && level > 1) {
    ctx.save();
    const pipY = y + r * 1.15;
    const spacing = 4.6;
    const startX = x - ((level - 1) * spacing) / 2;
    ctx.fillStyle = level === 5 ? '#FFEAB0' : '#FFB800';
    for (let i = 0; i < level; i++) {
      ctx.beginPath();
      ctx.arc(startX + i * spacing, pipY, level === 5 ? 1.9 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Boss EMP cooldown indicator
  if (!isGhost) {
    if (damageFlash > 0.1) {
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${damageFlash * 0.85})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.05, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (disabledTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(x, y, r * 1.12, elapsedTime * 3, elapsedTime * 3 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#7DD3FC';
      ctx.font = 'bold 8.5px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`IEM ${disabledTimer.toFixed(1)}s`, x, y - r * 1.18);
      ctx.restore();
    }
  }
}

function renderBeamsList(ctx, beams, isGhost, elapsedTime = 0) {
  if (!beams || beams.length === 0) return;
  const PRISM_CYCLES = ['#00F0FF', '#FF2A85', '#FFB800'];
  const getPalette = (b, idx) => {
    if (b.color === 'prismatic') {
      const col = PRISM_CYCLES[Math.floor(elapsedTime * 6 + idx) % PRISM_CYCLES.length];
      return { core: '#FFFFFF', mid: col, glow: 'rgba(232, 121, 249, 0.92)' };
    }
    return BEAM_COLORS[b.color] || BEAM_COLORS.white;
  };

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';

  if (isGhost) {
    ctx.setLineDash([7, 6]);
    for (let i = 0; i < beams.length; i++) {
      const b = beams[i];
      const palette = getPalette(b, i);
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

  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    const palette = getPalette(b, i);
    const w = b.widthScale || 1;
    ctx.strokeStyle = palette.glow;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 11 * w;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();
  }

  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    const palette = getPalette(b, i);
    const w = b.widthScale || 1;
    ctx.strokeStyle = palette.mid;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 4.8 * w;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();
  }

  for (let i = 0; i < beams.length; i++) {
    const b = beams[i];
    const palette = getPalette(b, i);
    const w = b.widthScale || 1;
    ctx.strokeStyle = palette.core;
    ctx.globalAlpha = 0.96;
    ctx.lineWidth = 1.9 * w;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();

    const dx = b.x2 - b.x1;
    const dy = b.y2 - b.y1;
    const len = Math.hypot(dx, dy);
    if (len > 16) {
      const phase = (elapsedTime * 2.1 + i * 0.29) % 1;
      const px = b.x1 + dx * phase;
      const py = b.y1 + dy * phase;
      ctx.fillStyle = palette.core;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.arc(px, py, 2.3 * Math.min(1.5, w), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 0.78;
    drawStarFlare(ctx, b.x2, b.y2, 5.2 * Math.min(1.45, w), palette.core);
  }

  ctx.restore();
}

function renderTurretBeams(ctx, towers, grid) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  const cs = grid.cellSize;

  for (let i = 0; i < towers.length; i++) {
    const tw = towers[i];
    const pos = grid.cellToWorld(tw.col, tw.row);

    if (tw.type === 'beacon' && tw.disabledTimer <= 0) {
      const rPx = tw.getStats().rangeTiles * cs;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, rPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }

    if (tw.type === 'nexus' && tw.nexusBeams && tw.nexusBeams.length > 0) {
      for (let bi = 0; bi < tw.nexusBeams.length; bi++) {
        const nb = tw.nexusBeams[bi];
        const col = nb.color === 'prismatic' ? '#E879F9' : BEAM_COLORS[nb.color]?.mid || '#00F0FF';
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.34;
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        ctx.lineTo(nb.x, nb.y);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.globalAlpha = 0.92;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        ctx.lineTo(nb.x, nb.y);
        ctx.stroke();
        drawStarFlare(ctx, nb.x, nb.y, 5.2, '#FFFFFF');
      }
      ctx.globalAlpha = 1;
      continue;
    }

    if (tw.type !== 'cryo' && tw.type !== 'solar') continue;
    if (tw.beamEndX === null || tw.beamEndY === null) continue;

    const color = tw.type === 'cryo' ? '#00F0FF' : '#FFB800';
    const rampScale = tw.type === 'solar' ? 1 + (tw.rampTime / 3.0) * 1.1 : 1;

    const drawContinuous = (ex, ey) => {
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 8 * rampScale;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 1.9 * rampScale;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      drawStarFlare(ctx, ex, ey, 6 * rampScale, '#FFFFFF');
    };

    drawContinuous(tw.beamEndX, tw.beamEndY);
    if (tw.secBeamEndX !== null && tw.secBeamEndY !== null) {
      drawContinuous(tw.secBeamEndX, tw.secBeamEndY);
    }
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
    if (e.freezeTimer > 0) {
      ctx.fillStyle = 'rgba(125, 211, 252, 0.26)';
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.8;
      drawPolygon(ctx, e.x, e.y, r * 1.28, 6, 0);
      ctx.fill();
      ctx.stroke();
    } else if (e.slowTimer > 0 || e.cryoSlowTimer > 0) {
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 1.26, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (e.vulnTimer > 0 || e.ionVulnTimer > 0) {
      ctx.strokeStyle = e.ionVulnTimer > 0 ? 'rgba(192, 132, 252, 0.8)' : 'rgba(255, 42, 133, 0.76)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 1.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (e.immuneTo && ATTACK_IMMUNITY_META[e.immuneTo]) {
      const im = ATTACK_IMMUNITY_META[e.immuneTo];
      const flashBoost = e.immuneFlash > 0 ? e.immuneFlash * 0.4 : 0;
      ctx.strokeStyle = im.color;
      ctx.lineWidth = e.immuneFlash > 0.2 ? 3.2 : 2.3;
      ctx.globalAlpha = Math.min(1, 0.72 + flashBoost + 0.14 * Math.sin(elapsedTime * 5));
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 1.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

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
      ctx.beginPath();
      ctx.moveTo(r * 1.15, 0);
      ctx.quadraticCurveTo(r * 0.1, -r * 0.55, -r * 0.95, -r * 0.85);
      ctx.quadraticCurveTo(-r * 0.4, 0, -r * 0.95, r * 0.85);
      ctx.quadraticCurveTo(r * 0.1, r * 0.55, r * 1.15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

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

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.25);
      ctx.lineTo(r * 0.55, -r * 0.25);
      ctx.stroke();
    } else if (e.type === 'disruptor') {
      ctx.rotate(e.angle);
      ctx.fillStyle = flash ? '#FFFFFF' : '#0B2942';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.6;
      drawPolygon(ctx, 0, 0, r * 0.96, 5, 0);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.type === 'ravager') {
      ctx.rotate(e.angle);
      ctx.fillStyle = flash ? '#FFFFFF' : '#3B180A';
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 1.9;
      drawPolygon(ctx, 0, 0, r * 1.02, 5, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FED7AA';
      ctx.fillRect(r * 0.1, -r * 0.22, r * 0.85, r * 0.44);
    } else if (e.type === 'leech') {
      ctx.rotate(e.angle);
      ctx.fillStyle = flash ? '#FFFFFF' : '#064E3B';
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(r * 1.15, 0);
      ctx.quadraticCurveTo(0, -r * 0.85, -r * 0.95, -r * 0.35);
      ctx.lineTo(-r * 0.45, 0);
      ctx.lineTo(-r * 0.95, r * 0.35);
      ctx.quadraticCurveTo(0, r * 0.85, r * 1.15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.type === 'medic') {
      ctx.fillStyle = flash ? '#FFFFFF' : '#064E3B';
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 1.7;
      drawPolygon(ctx, 0, 0, r * 0.94, 6, e.spinAngle * 0.4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ECFDF5';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, 0); ctx.lineTo(r * 0.42, 0);
      ctx.moveTo(0, -r * 0.42); ctx.lineTo(0, r * 0.42);
      ctx.stroke();
    } else if (e.type === 'juggernaut') {
      ctx.rotate(e.angle);
      const jGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      jGrad.addColorStop(0, flash ? '#FFFFFF' : '#6B21A8');
      jGrad.addColorStop(1, '#1E0833');
      ctx.fillStyle = jGrad;
      ctx.strokeStyle = '#E9D5FF';
      ctx.lineWidth = 2.2;
      drawPolygon(ctx, 0, 0, r, 8, Math.PI / 8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 1.4;
      drawPolygon(ctx, 0, 0, r * 0.56, 4, 0);
      ctx.stroke();
    } else if (e.isBoss) {
      const bossMid = e.type === 'boss_emp' ? '#0891B2' : e.type === 'boss_titan' ? '#C2410C' : e.type === 'boss_overlord' ? '#BE123C' : '#6D1439';
      const bossCore = e.type === 'boss_emp' ? '#67E8F9' : e.type === 'boss_titan' ? '#FDBA74' : e.type === 'boss_overlord' ? '#FDA4AF' : '#FF77AA';
      const bGrad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      bGrad.addColorStop(0, flash ? '#FFFFFF' : bossCore);
      bGrad.addColorStop(0.55, bossMid);
      bGrad.addColorStop(1, '#120612');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.3;
      drawPolygon(ctx, 0, 0, r, def.sides, e.spinAngle * 0.5);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = def.stroke;
      ctx.lineWidth = 1.4;
      drawPolygon(ctx, 0, 0, r * 0.56, def.sides, -e.spinAngle);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      for (let s = 0; s < def.sides; s++) {
        const a = e.spinAngle * 0.5 + (s / def.sides) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    const hpFrac = Math.max(0, Math.min(1, e.hp / e.maxHp));
    if (hpFrac < 0.999 || e.isBoss || e.type === 'aegis' || e.type === 'mirror_drone' || e.type === 'juggernaut') {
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

  if (state.beamHits && state.beamHits.length > 0) {
    for (let i = 0; i < state.beamHits.length; i++) {
      const hp = state.beamHits[i];
      const hex = BEAM_COLORS[hp.color]?.core || '#FFFFFF';
      const pulse = 5.5 + 2.2 * Math.sin(state.elapsedTime * 11 + i);
      ctx.globalAlpha = 0.72;
      drawStarFlare(ctx, hp.x, hp.y, pulse, hex);
    }
  }

  // Pulse laser bolts & Tesla jagged ion arcs
  for (let i = 0; i < particles.bolts.length; i++) {
    const b = particles.bolts[i];
    if (!b.active) continue;
    const alpha = Math.max(0, b.life / b.maxLife);
    ctx.globalAlpha = alpha * 0.9;
    ctx.strokeStyle = b.color;
    ctx.lineWidth = b.width;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    if (b.jagged) {
      const segments = 4;
      const dx = b.x2 - b.x1;
      const dy = b.y2 - b.y1;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      for (let s = 1; s < segments; s++) {
        const t = s / segments;
        const jitter = Math.sin(b.seed + s * 7.3) * 9;
        ctx.lineTo(b.x1 + dx * t + nx * jitter, b.y1 + dy * t + ny * jitter);
      }
    }
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(1, b.width * 0.45);
    ctx.stroke();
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
  if (
    activePreviewCell &&
    state.buildType &&
    grid.canPlace(activePreviewCell.col, activePreviewCell.row, state.towers, state.buildType)
  ) {
    const pos = grid.cellToWorld(activePreviewCell.col, activePreviewCell.row);
    drawTowerShape(ctx, state.buildType, pos.x, pos.y, state.placementAngle, grid.cellSize, theme, {
      isGhost: true,
      elapsedTime: state.elapsedTime,
    });
  }

  renderBeamsList(ctx, state.beams, false, state.elapsedTime);
  renderTurretBeams(ctx, state.towers, grid);

  for (let i = 0; i < state.towers.length; i++) {
    const t = state.towers[i];
    const pos = grid.cellToWorld(t.col, t.row);
    drawTowerShape(ctx, t.type, pos.x, pos.y, t.angleDeg, grid.cellSize, theme, {
      level: t.level,
      charge: t.charge,
      activeHitCount: t.activeHitCount,
      elapsedTime: state.elapsedTime,
      aimAngle: t.aimAngle,
      overcharged: t.overcharged,
      firingFlash: t.firingFlash,
      disabledTimer: t.disabledTimer,
      damageFlash: t.damageFlash,
      mineCooldown: t.mineCooldown,
      mineStats: t.type === 'mine' ? t.getStats() : null,
      pulsarBoostTimer: t.pulsarBoostTimer,
      beaconMult: t.beaconMult,
      nexusInputDps: t.nexusInputDps,
    });
  }

  renderEnemies(ctx, state.enemies, grid, state.elapsedTime);
  renderParticlesAndFx(ctx, particles, state);
}
