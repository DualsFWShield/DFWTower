import { MAX_ACTIVE_BEAMS, MAX_BOUNCES, OVERDRIVE_CONFIG, TOWER_TYPES } from '../core/config.js';
import { getPerkCount } from '../core/state.js';

const DEG2RAD = Math.PI / 180;

export function rayCircleIntersect(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;

  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b - sqrtDisc) * 0.5;
  const t2 = (-b + sqrtDisc) * 0.5;

  if (t1 > 2) return t1;
  if (t2 > 2) return t2;
  return null;
}

export function segmentCircleIntersect(x1, y1, x2, y2, cx, cy, r) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 1e-6) {
    const d2 = (cx - x1) * (cx - x1) + (cy - y1) * (cy - y1);
    return d2 <= r * r ? { hit: true, t: 0, hx: x1, hy: y1 } : null;
  }
  let t = ((cx - x1) * vx + (cy - y1) * vy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const hx = x1 + t * vx;
  const hy = y1 + t * vy;
  const dx = cx - hx;
  const dy = cy - hy;
  if (dx * dx + dy * dy <= r * r) {
    return { hit: true, t, hx, hy };
  }
  return null;
}

function clipRayToBounds(ox, oy, dx, dy, maxDist, bounds) {
  let tMax = maxDist;
  const { minX, maxX, minY, maxY } = bounds;

  if (dx > 1e-6) tMax = Math.min(tMax, (maxX - ox) / dx);
  else if (dx < -1e-6) tMax = Math.min(tMax, (minX - ox) / dx);

  if (dy > 1e-6) tMax = Math.min(tMax, (maxY - oy) / dy);
  else if (dy < -1e-6) tMax = Math.min(tMax, (minY - oy) / dy);

  return Math.max(0, tMax);
}

/**
 * Traces all optical beams across active (non-EMP-disabled) emitters, mirrors,
 * prisms, forks, and amps, and measures beam intersections against resonators & turrets.
 */
export function computeBeams(towers, grid, options = {}) {
  const { updateResonators = true, state = null } = options;
  const beams = [];
  const hitPoints = [];
  const cs = grid.cellSize;
  const hitRadius = cs * 0.34;

  const quartzBonus = state ? getPerkCount(state, 'polished_quartz') * 0.15 : 0;
  const wideStacks = state ? getPerkCount(state, 'wide_aperture') : 0;
  const spectrumBonus = state ? getPerkCount(state, 'spectrum_mastery') * 0.18 : 0;
  const overdriveActive = Boolean(state && state.overdriveTimer > 0);
  const dpsGlobalMult = (1 + wideStacks * 0.2) * (overdriveActive ? OVERDRIVE_CONFIG.dmgMult : 1);
  const widthGlobalMult = (1 + wideStacks * 0.14) * (overdriveActive ? OVERDRIVE_CONFIG.widthMult : 1);

  const bounds = {
    minX: grid.offsetX - cs * 0.45,
    maxX: grid.offsetX + grid.cols * cs + cs * 0.45,
    minY: grid.offsetY - cs * 0.45,
    maxY: grid.offsetY + grid.rows * cs + cs * 0.45,
  };

  const opticalTowers = [];
  const pulsarTowers = [];
  const nexusTowers = [];
  const turretTowers = [];
  const emitters = [];

  for (let i = 0; i < towers.length; i++) {
    const t = towers[i];
    const isDisabled = t.disabledTimer > 0;
    const pos = grid.cellToWorld(t.col, t.row);
    const entry = { tower: t, x: pos.x, y: pos.y };

    if (t.type === 'emitter') {
      if (!isDisabled) emitters.push(entry);
    } else if (t.type === 'mirror' || t.type === 'spectrum' || t.type === 'amp') {
      if (!isDisabled) opticalTowers.push(entry);
    } else if (t.type === 'pulsar') {
      if (!isDisabled) pulsarTowers.push(entry);
      if (updateResonators) {
        t.activeHitCount = 0;
        t.hasAmplifiedHit = false;
        t.avgHitMultiplier = 1;
      }
    } else if (t.type === 'nexus') {
      if (!isDisabled) nexusTowers.push(entry);
      if (updateResonators) {
        t.nexusInputDps = 0;
        t.nexusColor = 'white';
        t.nexusPierce = false;
        t.nexusArmorPen = 0;
      }
    } else if (t.isTurret) {
      if (!isDisabled) turretTowers.push(entry);
      if (updateResonators) {
        t.overcharged = false;
      }
    }
  }

  const queue = [];

  for (let i = 0; i < emitters.length; i++) {
    const em = emitters[i];
    const stats = em.tower.getStats();
    const rad = em.tower.angleDeg * DEG2RAD;
    const baseDps = stats.dps * dpsGlobalMult * (em.tower.beaconMult || 1);
    queue.push({
      ox: em.x,
      oy: em.y,
      dx: Math.cos(rad),
      dy: Math.sin(rad),
      color: 'white',
      dps: baseDps,
      baseDps,
      remainingRange: stats.rangeTiles * cs,
      depth: 0,
      bounces: 0,
      widthScale: widthGlobalMult,
      pierceShield: overdriveActive,
      amplified: overdriveActive,
      armorPen: em.tower.getArmorPen(),
      sourceId: em.tower.id,
      visitedEdges: new Set(),
      visitedAmps: new Set(),
      visitedSpectrums: new Set(),
    });
  }

  while (queue.length > 0 && beams.length < MAX_ACTIVE_BEAMS) {
    const ray = queue.shift();
    if (ray.remainingRange <= 4 || ray.depth > MAX_BOUNCES) continue;

    const dLen = Math.hypot(ray.dx, ray.dy);
    if (dLen < 1e-6) continue;
    const dx = ray.dx / dLen;
    const dy = ray.dy / dLen;

    let closestT = clipRayToBounds(ray.ox, ray.oy, dx, dy, ray.remainingRange, bounds);
    let hitEntry = null;

    for (let i = 0; i < opticalTowers.length; i++) {
      const candidate = opticalTowers[i];
      const ct = candidate.tower;
      if (ct.id === ray.sourceId) continue;

      if (ct.type === 'amp' && ray.visitedAmps.has(ct.id)) continue;
      if (ct.type === 'spectrum' && ray.visitedSpectrums.has(ct.id)) continue;

      const t = rayCircleIntersect(ray.ox, ray.oy, dx, dy, candidate.x, candidate.y, hitRadius);
      if (t === null || t <= 2 || t >= closestT) continue;

      if (ct.type === 'mirror') {
        const mRad = ct.angleDeg * DEG2RAD;
        const nx = -Math.sin(mRad);
        const ny = Math.cos(mRad);
        if (Math.abs(dx * nx + dy * ny) < 0.06) {
          continue;
        }
      }

      closestT = t;
      hitEntry = candidate;
    }

    const endX = hitEntry ? hitEntry.x : ray.ox + dx * closestT;
    const endY = hitEntry ? hitEntry.y : ray.oy + dy * closestT;
    const segLen = Math.hypot(endX - ray.ox, endY - ray.oy);

    beams.push({
      x1: ray.ox,
      y1: ray.oy,
      x2: endX,
      y2: endY,
      color: ray.color,
      dps: ray.dps,
      bounces: ray.bounces,
      widthScale: ray.widthScale,
      pierceShield: ray.pierceShield,
      amplified: ray.amplified,
      armorPen: ray.armorPen || 0,
      multiplier: ray.dps / Math.max(1, ray.baseDps),
      depth: ray.depth,
    });

    if (!hitEntry || ray.depth >= MAX_BOUNCES || beams.length >= MAX_ACTIVE_BEAMS) {
      continue;
    }

    const target = hitEntry.tower;
    const edgeKey = `${ray.sourceId}->${target.id}`;
    if (ray.visitedEdges.has(edgeKey)) {
      continue;
    }

    const nextEdges = new Set(ray.visitedEdges);
    nextEdges.add(edgeKey);
    const nextRange = Math.max(cs * 3, ray.remainingRange - segLen);

    hitPoints.push({ x: hitEntry.x, y: hitEntry.y, color: ray.color, type: target.type });

    if (target.type === 'mirror') {
      const mRad = target.angleDeg * DEG2RAD;
      const nx = -Math.sin(mRad);
      const ny = Math.cos(mRad);
      const dot = dx * nx + dy * ny;
      const rx = dx - 2 * dot * nx;
      const ry = dy - 2 * dot * ny;

      if (rx * dx + ry * dy < -0.985 && ray.visitedEdges.has(`${target.id}->${ray.sourceId}`)) {
        continue;
      }

      const mStats = target.getStats();
      const maxDps = ray.baseDps * TOWER_TYPES.mirror.maxMultiplier;
      const boostedDps = Math.min(maxDps, ray.dps * (1 + mStats.bounceBonus + quartzBonus));

      queue.push({
        ox: hitEntry.x,
        oy: hitEntry.y,
        dx: rx,
        dy: ry,
        color: ray.color,
        dps: boostedDps,
        baseDps: ray.baseDps,
        remainingRange: Math.max(nextRange, cs * 11),
        depth: ray.depth + 1,
        bounces: ray.bounces + 1,
        widthScale: ray.widthScale,
        pierceShield: ray.pierceShield,
        amplified: ray.amplified,
        armorPen: Math.max(ray.armorPen || 0, target.getArmorPen()),
        sourceId: target.id,
        visitedEdges: nextEdges,
        visitedAmps: new Set(ray.visitedAmps),
        visitedSpectrums: new Set(ray.visitedSpectrums),
      });
    } else if (target.type === 'spectrum') {
      const sStats = target.getStats();
      const sRad = target.angleDeg * DEG2RAD;
      const nextSpectrums = new Set(ray.visitedSpectrums);
      nextSpectrums.add(target.id);

      queue.push({
        ox: hitEntry.x,
        oy: hitEntry.y,
        dx: Math.cos(sRad),
        dy: Math.sin(sRad),
        color: 'prismatic',
        dps: ray.dps * (sStats.mult + spectrumBonus),
        baseDps: ray.baseDps,
        remainingRange: Math.max(nextRange, sStats.rangeTiles * cs),
        depth: ray.depth + 1,
        bounces: ray.bounces,
        widthScale: Math.max(ray.widthScale, 1.28),
        pierceShield: ray.pierceShield,
        amplified: true,
        armorPen: Math.max(ray.armorPen || 0, target.getArmorPen()),
        sourceId: target.id,
        visitedEdges: nextEdges,
        visitedAmps: new Set(ray.visitedAmps),
        visitedSpectrums: nextSpectrums,
      });
    } else if (target.type === 'amp') {
      const aStats = target.getStats();
      const nextAmps = new Set(ray.visitedAmps);
      nextAmps.add(target.id);

      queue.push({
        ox: hitEntry.x,
        oy: hitEntry.y,
        dx,
        dy,
        color: ray.color,
        dps: ray.dps * aStats.mult,
        baseDps: ray.baseDps,
        remainingRange: Math.max(nextRange, cs * 12),
        depth: ray.depth + 1,
        bounces: ray.bounces,
        widthScale: Math.max(ray.widthScale, aStats.widthScale),
        pierceShield: true,
        amplified: true,
        armorPen: Math.max(ray.armorPen || 0, target.getArmorPen()),
        sourceId: target.id,
        visitedEdges: nextEdges,
        visitedAmps: nextAmps,
        visitedSpectrums: new Set(ray.visitedSpectrums),
      });
    }
  }

  if (
    updateResonators &&
    (pulsarTowers.length > 0 || nexusTowers.length > 0 || turretTowers.length > 0)
  ) {
    const resRadius = cs * 0.44;

    for (let i = 0; i < pulsarTowers.length; i++) {
      const pul = pulsarTowers[i];
      let hits = 0;
      let amplified = false;
      let multSum = 0;

      for (let b = 0; b < beams.length; b++) {
        const beam = beams[b];
        if (segmentCircleIntersect(beam.x1, beam.y1, beam.x2, beam.y2, pul.x, pul.y, resRadius)) {
          hits++;
          if (beam.amplified || beam.bounces >= 1 || beam.color === 'prismatic') {
            amplified = true;
          }
          multSum += beam.multiplier;
        }
      }

      pul.tower.activeHitCount = hits;
      pul.tower.hasAmplifiedHit = amplified;
      pul.tower.avgHitMultiplier = hits > 0 ? multSum / hits : 1;
    }

    for (let i = 0; i < nexusTowers.length; i++) {
      const nex = nexusTowers[i];
      for (let b = 0; b < beams.length; b++) {
        const beam = beams[b];
        if (segmentCircleIntersect(beam.x1, beam.y1, beam.x2, beam.y2, nex.x, nex.y, resRadius)) {
          nex.tower.nexusInputDps += beam.dps;
          if (beam.color === 'prismatic') {
            nex.tower.nexusColor = 'prismatic';
          } else if (nex.tower.nexusColor === 'white' && beam.color !== 'white') {
            nex.tower.nexusColor = beam.color;
          }
          if (beam.pierceShield) {
            nex.tower.nexusPierce = true;
          }
          if ((beam.armorPen || 0) > (nex.tower.nexusArmorPen || 0)) {
            nex.tower.nexusArmorPen = beam.armorPen;
          }
        }
      }
    }

    for (let i = 0; i < turretTowers.length; i++) {
      const tur = turretTowers[i];
      for (let b = 0; b < beams.length; b++) {
        const beam = beams[b];
        if (segmentCircleIntersect(beam.x1, beam.y1, beam.x2, beam.y2, tur.x, tur.y, resRadius)) {
          tur.tower.overcharged = true;
          break;
        }
      }
    }
  }

  return { beams, hitPoints };
}
