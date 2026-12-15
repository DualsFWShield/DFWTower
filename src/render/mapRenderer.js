import { BEAM_COLORS, TOWER_TYPES } from '../core/config.js';
import { getWavePreview } from '../engine/waves.js';

const AMBIENT_MOTES = Array.from({ length: 34 }, (_, i) => ({
  u: ((i * 73 + 17) % 100) / 100,
  v: ((i * 41 + 53) % 100) / 100,
  speed: 0.008 + ((i * 19) % 10) * 0.002,
  size: 0.9 + (i % 3) * 0.55,
  phase: i * 1.37,
}));

function traceFilletedPolyline(ctx, points, radius) {
  if (!points || points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    const r = Math.min(radius, l1 * 0.45, l2 * 0.45);

    if (r > 1) {
      const p1x = curr.x + (v1x / l1) * r;
      const p1y = curr.y + (v1y / l1) * r;
      const p2x = curr.x + (v2x / l2) * r;
      const p2y = curr.y + (v2y / l2) * r;
      ctx.lineTo(p1x, p1y);
      ctx.quadraticCurveTo(curr.x, curr.y, p2x, p2y);
    } else {
      ctx.lineTo(curr.x, curr.y);
    }
  }

  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
}

function drawPolygon(ctx, cx, cy, radius, sides, rotationRad) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotationRad + (i / sides) * Math.PI * 2;
    const x = cx + Math.cos(a) * radius;
    const y = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function renderBackdrop(ctx, grid, theme) {
  const { viewWidth: w, viewHeight: h } = grid;
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * 0.22,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, theme.vignette);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

export function renderMap(ctx, grid, state, theme) {
  const { cellSize: cs, offsetX, offsetY, cols, rows } = grid;
  const boardW = cols * cs;
  const boardH = rows * cs;
  const { coreCol, coreRow } = grid.mapDef;

  // 1. Subtle recessed optical breadboard surface
  ctx.fillStyle = 'rgba(255, 255, 255, 0.012)';
  ctx.fillRect(offsetX, offsetY, boardW, boardH);

  // Sub-grid (half-cell) inside & slightly around board
  const padCells = 3;
  ctx.strokeStyle = theme.gridSub;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = -padCells; c <= cols + padCells; c++) {
    const x = offsetX + (c + 0.5) * cs;
    ctx.moveTo(x, offsetY - padCells * cs);
    ctx.lineTo(x, offsetY + (rows + padCells) * cs);
  }
  for (let r = -padCells; r <= rows + padCells; r++) {
    const y = offsetY + (r + 0.5) * cs;
    ctx.moveTo(offsetX - padCells * cs, y);
    ctx.lineTo(offsetX + (cols + padCells) * cs, y);
  }
  ctx.stroke();

  // Major grid lines
  ctx.strokeStyle = theme.gridMajor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = -padCells; c <= cols + padCells; c++) {
    const x = offsetX + c * cs;
    ctx.moveTo(x, offsetY - padCells * cs);
    ctx.lineTo(x, offsetY + (rows + padCells) * cs);
  }
  for (let r = -padCells; r <= rows + padCells; r++) {
    const y = offsetY + r * cs;
    ctx.moveTo(offsetX - padCells * cs, y);
    ctx.lineTo(offsetX + (cols + padCells) * cs, y);
  }
  ctx.stroke();

  // Playfield border frame
  ctx.strokeStyle = theme.conduitOuter;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(offsetX, offsetY, boardW, boardH);

  // Machined optical breadboard micro-holes at tile centers & intersections
  ctx.fillStyle = theme.gridDot;
  for (let r = 0; r <= rows; r++) {
    const y = offsetY + r * cs;
    for (let c = 0; c <= cols; c++) {
      const x = offsetX + c * cs;
      ctx.beginPath();
      ctx.arc(x, y, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Coordinate graduations
  ctx.fillStyle = theme.rulerText;
  ctx.font = '9px "JetBrains Mono", Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  for (let c = 0; c < cols; c += 2) {
    ctx.fillText(String(c + 1).padStart(2, '0'), offsetX + (c + 0.5) * cs, offsetY - 5);
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let r = 0; r < rows; r += 2) {
    ctx.fillText(String.fromCharCode(65 + r), offsetX - 6, offsetY + (r + 0.5) * cs);
  }

  // Subtle drifting ambient optical dust motes
  ctx.save();
  ctx.fillStyle = 'rgba(180, 225, 255, 0.16)';
  for (let i = 0; i < AMBIENT_MOTES.length; i++) {
    const m = AMBIENT_MOTES[i];
    const mx = offsetX + ((m.u + state.elapsedTime * m.speed) % 1) * boardW;
    const my = offsetY + ((m.v + Math.sin(state.elapsedTime * 0.4 + m.phase) * 0.025 + 1) % 1) * boardH;
    const a = 0.08 + 0.09 * Math.sin(state.elapsedTime * 1.5 + m.phase);
    ctx.globalAlpha = Math.max(0.02, a);
    ctx.beginPath();
    ctx.arc(mx, my, m.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Dynamic floor light pools beneath beam bounce/prism vertices
  if (state.beamHits && state.beamHits.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < state.beamHits.length; i++) {
      const hp = state.beamHits[i];
      const colHex = BEAM_COLORS[hp.color]?.mid || '#DCEBFF';
      const poolR = cs * 1.2;
      const g = ctx.createRadialGradient(hp.x, hp.y, 1, hp.x, hp.y, poolR);
      g.addColorStop(0, hp.color === 'white' ? 'rgba(200, 230, 255, 0.14)' : `${colHex}30`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, poolR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. High-Craft Metallic-Glass Conduits
  const trackWidth = cs * 0.78;
  const filletR = cs * 0.34;
  const nextWaveNum = state.phase === 'wave' ? state.wave : state.wave + 1;
  const wavePreview = getWavePreview(nextWaveNum, grid.lanes.length);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let l = 0; l < grid.lanes.length; l++) {
    const lane = grid.lanes[l];

    // Recessed drop shadow
    traceFilletedPolyline(ctx, lane.points, filletR);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = trackWidth + 7;
    ctx.stroke();

    // Outer metallic rail
    traceFilletedPolyline(ctx, lane.points, filletR);
    ctx.strokeStyle = theme.conduitOuter;
    ctx.lineWidth = trackWidth + 2.5;
    ctx.stroke();

    // Recessed floor channel
    traceFilletedPolyline(ctx, lane.points, filletR);
    ctx.strokeStyle = theme.conduitFill;
    ctx.lineWidth = trackWidth - 1;
    ctx.stroke();

    // Fiber-optic centerline
    traceFilletedPolyline(ctx, lane.points, filletR);
    ctx.strokeStyle = wavePreview.activeLanes.has(l) ? theme.conduitInner : 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  // Animated directional chevrons
  const chevronSpacing = cs * 2.6;
  const flowShift = (state.elapsedTime * cs * 0.8) % chevronSpacing;
  ctx.lineWidth = 1.45;

  for (let l = 0; l < grid.lanes.length; l++) {
    const lane = grid.lanes[l];
    const isIncoming = wavePreview.activeLanes.has(l);
    ctx.strokeStyle = isIncoming ? theme.chevron : 'rgba(255,255,255,0.08)';
    for (let d = flowShift + cs * 0.6; d < lane.totalLength - cs * 0.8; d += chevronSpacing) {
      const sample = grid.samplePath(l, d);
      const sz = cs * 0.14;
      ctx.save();
      ctx.translate(sample.x, sample.y);
      ctx.rotate(sample.angle);
      ctx.beginPath();
      ctx.moveTo(-sz * 0.55, -sz);
      ctx.lineTo(sz * 0.65, 0);
      ctx.lineTo(-sz * 0.55, sz);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Entry Portals with pulsing INCOMING beacon on active lanes for upcoming wave
  for (let l = 0; l < grid.lanes.length; l++) {
    const lane = grid.lanes[l];
    const entry = grid.samplePath(l, cs * 0.9);
    const active = wavePreview.activeLanes.has(l);
    const pulse = 0.55 + 0.45 * Math.sin(state.elapsedTime * 4.2 + l);

    ctx.save();
    ctx.translate(entry.x, entry.y);
    ctx.rotate(entry.angle);

    // Portal gate arc
    ctx.strokeStyle = active ? `rgba(255, 70, 105, ${0.45 + 0.45 * pulse})` : 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = active ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, cs * 0.34, -Math.PI * 0.65, Math.PI * 0.65);
    ctx.stroke();

    if (active) {
      ctx.fillStyle = `rgba(255, 70, 105, ${0.22 + 0.25 * pulse})`;
      ctx.beginPath();
      ctx.moveTo(cs * 0.22, 0);
      ctx.lineTo(-cs * 0.1, -cs * 0.16);
      ctx.lineTo(-cs * 0.1, cs * 0.16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();

  // 4. Holographic Gyroscope Core
  const corePos = grid.cellToWorld(coreCol, coreRow);
  const coreTileX = offsetX + (coreCol - 1) * cs;
  const coreTileY = offsetY + (coreRow - 1) * cs;
  const coreSpan = cs * 3;
  const coreR = cs * 1.18;

  // Machined dais plate
  ctx.save();
  ctx.fillStyle = 'rgba(12, 16, 26, 0.72)';
  ctx.fillRect(coreTileX + 2, coreTileY + 2, coreSpan - 4, coreSpan - 4);
  ctx.strokeStyle = theme.conduitOuter;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(coreTileX + 2, coreTileY + 2, coreSpan - 4, coreSpan - 4);

  // Circular Core socket
  ctx.fillStyle = 'rgba(7, 10, 16, 0.9)';
  ctx.beginPath();
  ctx.arc(corePos.x, corePos.y, coreR * 1.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Core radial glow (crimson on hit, cyan-gold during Overdrive)
  const hitAlpha = state.coreHitFlash;
  const odActive = state.overdriveTimer > 0;
  const glowR = coreR * (odActive ? 2.45 : 2.0 + Math.sin(state.elapsedTime * 2.2) * 0.08);
  const grad = ctx.createRadialGradient(corePos.x, corePos.y, coreR * 0.1, corePos.x, corePos.y, glowR);
  if (hitAlpha > 0.05) {
    grad.addColorStop(0, `rgba(255, 90, 110, ${0.62 * hitAlpha + 0.3})`);
    grad.addColorStop(0.55, `rgba(255, 69, 91, ${0.28 * hitAlpha})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else if (odActive) {
    grad.addColorStop(0, 'rgba(0, 240, 255, 0.65)');
    grad.addColorStop(0.45, 'rgba(255, 184, 0, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    grad.addColorStop(0, theme.coreGlow);
    grad.addColorStop(0.55, 'rgba(255, 214, 130, 0.09)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(corePos.x, corePos.y, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Radial Core HP ring around perimeter
  const hpFrac = Math.max(0, Math.min(1, state.coreHp / Math.max(1, state.maxCoreHp)));
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(corePos.x, corePos.y, coreR * 1.1, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = hitAlpha > 0.2 ? '#FF455B' : odActive ? '#00F0FF' : hpFrac <= 0.3 ? '#FF455B' : theme.coreStroke;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(corePos.x, corePos.y, coreR * 1.1, -Math.PI / 2, -Math.PI / 2 + hpFrac * Math.PI * 2);
  ctx.stroke();

  // Gyroscope rings
  const t = state.elapsedTime * (odActive ? 2.6 : 1);
  ctx.strokeStyle = hitAlpha > 0.2 ? '#FF758F' : odActive ? '#00F0FF' : theme.coreStroke;

  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 1.6;
  drawPolygon(ctx, corePos.x, corePos.y, coreR * 0.9, 6, t * 0.22);
  ctx.stroke();

  ctx.globalAlpha = 0.68;
  ctx.lineWidth = 1.3;
  drawPolygon(ctx, corePos.x, corePos.y, coreR * 0.7, 6, -t * 0.36 + Math.PI / 6);
  ctx.stroke();

  ctx.globalAlpha = 0.92;
  ctx.lineWidth = 1.4;
  drawPolygon(ctx, corePos.x, corePos.y, coreR * 0.48, 4, t * 0.55);
  ctx.stroke();
  drawPolygon(ctx, corePos.x, corePos.y, coreR * 0.48, 4, t * 0.55 + Math.PI / 4);
  ctx.stroke();

  // Radiant inner seed
  ctx.globalAlpha = 1;
  ctx.fillStyle = hitAlpha > 0.2 ? '#FFD0D8' : theme.coreInner;
  ctx.beginPath();
  ctx.arc(corePos.x, corePos.y, coreR * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Hover / Touch-locked placement reticle
  const activePreviewCell = state.pendingTouchCell || state.hoverCell;
  if (activePreviewCell && state.buildType) {
    const { col, row } = activePreviewCell;
    if (grid.inBounds(col, row)) {
      const valid = grid.canPlace(col, row, state.towers);
      const x = offsetX + col * cs;
      const y = offsetY + row * cs;

      ctx.save();
      ctx.fillStyle = valid ? theme.validHover : theme.invalidHover;
      ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);

      const b = Math.max(5, cs * 0.22);
      ctx.strokeStyle = valid ? '#00F0FF' : '#FF455B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + 2, y + b); ctx.lineTo(x + 2, y + 2); ctx.lineTo(x + b, y + 2);
      ctx.moveTo(x + cs - b, y + 2); ctx.lineTo(x + cs - 2, y + 2); ctx.lineTo(x + cs - 2, y + b);
      ctx.moveTo(x + cs - 2, y + cs - b); ctx.lineTo(x + cs - 2, y + cs - 2); ctx.lineTo(x + cs - b, y + cs - 2);
      ctx.moveTo(x + b, y + cs - 2); ctx.lineTo(x + 2, y + cs - 2); ctx.lineTo(x + 2, y + cs - b);
      ctx.stroke();

      // Preview range ring for turrets & resonators
      const def = TOWER_TYPES[state.buildType];
      if (def && (def.category === 'turret' || state.buildType === 'resonator')) {
        const lvl0 = def.levels[0];
        const rangeTiles = lvl0.rangeTiles || lvl0.radiusTiles;
        if (rangeTiles) {
          const cx = x + cs * 0.5;
          const cy = y + cs * 0.5;
          ctx.strokeStyle = valid ? 'rgba(0, 240, 255, 0.35)' : 'rgba(255, 69, 91, 0.25)';
          ctx.fillStyle = valid ? 'rgba(0, 240, 255, 0.04)' : 'rgba(255, 69, 91, 0.03)';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(cx, cy, rangeTiles * cs, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.restore();
    }
  }

  // 6. Selected tower tactical ring + turret/resonator range ring
  if (state.selectedTowerId !== null) {
    const sel = state.towers.find((tw) => tw.id === state.selectedTowerId);
    if (sel) {
      const pos = grid.cellToWorld(sel.col, sel.row);
      const r = cs * 0.7;
      ctx.save();

      if (sel.isTurret || sel.type === 'resonator') {
        const stats = sel.getStats();
        const rangeTiles = stats.rangeTiles || stats.radiusTiles;
        if (rangeTiles) {
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
          ctx.fillStyle = 'rgba(0, 240, 255, 0.035)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, rangeTiles * cs, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      ctx.strokeStyle = 'rgba(0, 240, 255, 0.82)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (sel.def.rotatable) {
        ctx.fillStyle = '#00F0FF';
        ctx.font = 'bold 10px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText('[R]', pos.x + r * 0.72, pos.y - r * 0.55);
      }
      ctx.restore();
    }
  }
}
