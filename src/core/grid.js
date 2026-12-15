import { GRID_COLS, GRID_ROWS, MAPS, MAP_ORDER, TOWER_TYPES } from './config.js';

export class Grid {
  constructor(mapId = MAP_ORDER[0]) {
    this.cols = GRID_COLS;
    this.rows = GRID_ROWS;
    this.cellSize = 44;
    this.offsetX = 0;
    this.offsetY = 0;
    this.viewWidth = 1280;
    this.viewHeight = 720;
    this.padTop = 70;
    this.padBottom = 144;

    // Interactive 2D Camera
    this.zoom = 1;
    this.minZoom = 0.85;
    this.maxZoom = 2.8;
    this.panX = 0;
    this.panY = 0;
    this.userAdjustedCamera = false;

    this.mapDef = MAPS[mapId] || MAPS[MAP_ORDER[0]];
    this.cellMap = new Array(this.cols * this.rows).fill('empty');
    this.lanes = [];
    this._buildCellMap();
  }

  _idx(col, row) {
    return row * this.cols + col;
  }

  setMap(mapId) {
    this.mapDef = MAPS[mapId] || MAPS[MAP_ORDER[0]];
    this._buildCellMap();
    this._rebuildWorldPaths();
    this.userAdjustedCamera = false;
    this.fitCamera();
  }

  _buildCellMap() {
    this.cellMap.fill('empty');
    const { coreCol, coreRow, paths } = this.mapDef;

    // Mark 3x3 Core footprint
    for (let r = coreRow - 1; r <= coreRow + 1; r++) {
      for (let c = coreCol - 1; c <= coreCol + 1; c++) {
        if (this.inBounds(c, r)) {
          this.cellMap[this._idx(c, r)] = 'core';
        }
      }
    }

    // Rasterize orthogonal conduit segments
    for (const path of paths) {
      for (let i = 0; i < path.length - 1; i++) {
        const [x0, y0] = path[i];
        const [x1, y1] = path[i + 1];

        const minC = Math.max(0, Math.min(Math.round(x0), Math.round(x1)));
        const maxC = Math.min(this.cols - 1, Math.max(Math.round(x0), Math.round(x1)));
        const minR = Math.max(0, Math.min(Math.round(y0), Math.round(y1)));
        const maxR = Math.min(this.rows - 1, Math.max(Math.round(y0), Math.round(y1)));

        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            if (this.cellMap[this._idx(c, r)] === 'empty') {
              this.cellMap[this._idx(c, r)] = 'conduit';
            }
          }
        }
      }
    }
  }

  resize(width, height) {
    this.viewWidth = Math.max(300, width);
    this.viewHeight = Math.max(240, height);

    const isMobile = this.viewWidth < 768;
    this.padTop = isMobile ? 82 : 70;
    this.padBottom = isMobile ? 140 : 144;
    const padSide = isMobile ? 14 : 28;

    const availW = Math.max(200, this.viewWidth - padSide * 2);
    const availH = Math.max(160, this.viewHeight - this.padTop - this.padBottom);

    this.cellSize = Math.floor(Math.min(availW / this.cols, availH / this.rows));
    this.cellSize = Math.max(14, this.cellSize);

    const boardW = this.cols * this.cellSize;
    const boardH = this.rows * this.cellSize;

    this.offsetX = Math.floor((this.viewWidth - boardW) * 0.5);
    this.offsetY = Math.floor(this.padTop + (availH - boardH) * 0.5);

    this._rebuildWorldPaths();

    if (!this.userAdjustedCamera) {
      this.fitCamera();
    } else {
      this.clampCamera();
    }
  }

  fitCamera() {
    const isPortraitMobile = this.viewWidth < 768 && this.viewHeight > this.viewWidth;
    if (isPortraitMobile) {
      // Zoom into center-arena so tiles are comfortable (~34-40px) for fingers
      const targetTilePx = 34;
      const desiredZoom = Math.max(1.35, Math.min(2.15, targetTilePx / this.cellSize));
      this.zoom = desiredZoom;
      const corePos = this.cellToWorld(this.mapDef.coreCol, this.mapDef.coreRow);
      const safeCenterY = this.padTop + (this.viewHeight - this.padTop - this.padBottom) * 0.5;
      this.panX = this.viewWidth * 0.5 - corePos.x * this.zoom;
      this.panY = safeCenterY - corePos.y * this.zoom;
    } else {
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
    }
    this.userAdjustedCamera = false;
    this.clampCamera();
  }

  zoomAt(screenX, screenY, factor) {
    const oldZoom = this.zoom;
    const newZoom = Math.max(this.minZoom, Math.min(this.maxZoom, oldZoom * factor));
    if (Math.abs(newZoom - oldZoom) < 1e-4) return;

    const wx = (screenX - this.panX) / oldZoom;
    const wy = (screenY - this.panY) / oldZoom;
    this.zoom = newZoom;
    this.panX = screenX - wx * newZoom;
    this.panY = screenY - wy * newZoom;
    this.userAdjustedCamera = true;
    this.clampCamera();
  }

  panBy(dx, dy) {
    this.panX += dx;
    this.panY += dy;
    this.userAdjustedCamera = true;
    this.clampCamera();
  }

  clampCamera() {
    const boardLeft = this.offsetX * this.zoom;
    const boardRight = (this.offsetX + this.cols * this.cellSize) * this.zoom;
    const boardTop = this.offsetY * this.zoom;
    const boardBottom = (this.offsetY + this.rows * this.cellSize) * this.zoom;

    const marginX = Math.min(140, this.viewWidth * 0.3);
    const marginY = Math.min(120, this.viewHeight * 0.28);

    const minPanX = marginX - boardRight;
    const maxPanX = this.viewWidth - marginX - boardLeft;
    const minPanY = marginY - boardBottom;
    const maxPanY = this.viewHeight - marginY - boardTop;

    if (minPanX <= maxPanX) {
      this.panX = Math.max(minPanX, Math.min(maxPanX, this.panX));
    }
    if (minPanY <= maxPanY) {
      this.panY = Math.max(minPanY, Math.min(maxPanY, this.panY));
    }
  }

  screenToWorld(sx, sy) {
    return {
      x: (sx - this.panX) / this.zoom,
      y: (sy - this.panY) / this.zoom,
    };
  }

  worldToScreen(wx, wy) {
    return {
      x: wx * this.zoom + this.panX,
      y: wy * this.zoom + this.panY,
    };
  }

  _rebuildWorldPaths() {
    this.lanes = this.mapDef.paths.map((gridPts) => {
      const points = gridPts.map(([gx, gy]) => this.gridPointToWorld(gx, gy));
      const segments = [];
      let totalLength = 0;

      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        segments.push({
          ax: a.x,
          ay: a.y,
          bx: b.x,
          by: b.y,
          dx: len > 0 ? dx / len : 0,
          dy: len > 0 ? dy / len : 0,
          len,
          startDist: totalLength,
          endDist: totalLength + len,
        });
        totalLength += len;
      }

      return { points, segments, totalLength };
    });
  }

  gridPointToWorld(gx, gy) {
    return {
      x: this.offsetX + (gx + 0.5) * this.cellSize,
      y: this.offsetY + (gy + 0.5) * this.cellSize,
    };
  }

  cellToWorld(col, row) {
    return {
      x: this.offsetX + (col + 0.5) * this.cellSize,
      y: this.offsetY + (row + 0.5) * this.cellSize,
    };
  }

  worldToCell(x, y) {
    const col = Math.floor((x - this.offsetX) / this.cellSize);
    const row = Math.floor((y - this.offsetY) / this.cellSize);
    if (!this.inBounds(col, row)) return null;
    return { col, row };
  }

  screenToCell(sx, sy) {
    const w = this.screenToWorld(sx, sy);
    return this.worldToCell(w.x, w.y);
  }

  inBounds(col, row) {
    return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
  }

  getCellType(col, row) {
    if (!this.inBounds(col, row)) return 'out';
    return this.cellMap[this._idx(col, row)];
  }

  getTowerAt(col, row, towers) {
    for (let i = 0; i < towers.length; i++) {
      const t = towers[i];
      if (t.col === col && t.row === row) return t;
    }
    return null;
  }

  canPlace(col, row, towers, buildType = null) {
    if (!this.inBounds(col, row)) return false;
    const def = buildType ? TOWER_TYPES[buildType] : null;
    const requiredCell = def && def.placeOn === 'conduit' ? 'conduit' : 'empty';
    if (this.getCellType(col, row) !== requiredCell) return false;
    return this.getTowerAt(col, row, towers) === null;
  }

  samplePath(laneIndex, distance) {
    const lane = this.lanes[laneIndex];
    if (!lane || lane.segments.length === 0) {
      return { x: 0, y: 0, angle: 0, done: true };
    }
    if (distance <= 0) {
      const s0 = lane.segments[0];
      return { x: s0.ax, y: s0.ay, angle: Math.atan2(s0.dy, s0.dx), done: false };
    }
    if (distance >= lane.totalLength) {
      const sl = lane.segments[lane.segments.length - 1];
      return { x: sl.bx, y: sl.by, angle: Math.atan2(sl.dy, sl.dx), done: true };
    }

    for (let i = 0; i < lane.segments.length; i++) {
      const seg = lane.segments[i];
      if (distance <= seg.endDist) {
        const local = distance - seg.startDist;
        return {
          x: seg.ax + seg.dx * local,
          y: seg.ay + seg.dy * local,
          angle: Math.atan2(seg.dy, seg.dx),
          done: false,
        };
      }
    }

    const last = lane.segments[lane.segments.length - 1];
    return { x: last.bx, y: last.by, angle: Math.atan2(last.dy, last.dx), done: true };
  }
}
