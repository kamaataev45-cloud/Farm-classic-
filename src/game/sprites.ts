import {
  AnimalEntity,
  BearEntity,
  BEAR_DEFS,
  FACTORY_DEFS,
  FACTORY_ORDER,
  FactoryId,
  FactoryState,
  GrassPatch,
  GroundItem,
  ItemType,
  TruckState,
  ITEM_DEFS,
} from './types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WorldLayout {
  w: number;
  h: number;
  skyBottom: number;
  terraceTop: number;
  terraceBottom: number;
  lawn: Rect;
  well: { cx: number; cy: number; r: number; rect: Rect };
  factories: Record<FactoryId, Rect>;
  warehouse: Rect;
  roadTop: number;
  roadBottom: number;
  truckParkedX: number;
  truckY: number;
  truckW: number;
  truckH: number;
  scale: number;
}

export function computeWorldLayout(w: number, h: number): WorldLayout {
  const safeW = Math.max(320, w);
  const safeH = Math.max(420, h);
  const scale = Math.max(0.76, Math.min(1.22, Math.min(safeW / 400, safeH / 700)));

  const skyBottom = Math.round(Math.max(58, Math.min(108, safeH * 0.13)));
  const terraceTop = skyBottom;
  const factoryH = Math.round(Math.max(58, Math.min(82, safeH * 0.11)));
  const terraceBottom = terraceTop + factoryH + 14;

  const roadH = Math.round(Math.max(66, Math.min(92, safeH * 0.13)));
  const roadBottom = safeH;
  const roadTop = roadBottom - roadH;

  const marginX = Math.max(10, Math.round(safeW * 0.032));
  const lawn: Rect = {
    x: marginX,
    y: terraceBottom + 8,
    w: safeW - marginX * 2,
    h: Math.max(180, roadTop - terraceBottom - 16),
  };

  // Place 5 compact factories evenly along the upper terrace
  const fGap = Math.max(4, Math.round(safeW * 0.014));
  const usableW = safeW - marginX * 2;
  const fW = (usableW - fGap * 4) / 5;
  const factories = {} as Record<FactoryId, Rect>;
  FACTORY_ORDER.forEach((fid, idx) => {
    factories[fid] = {
      x: marginX + idx * (fW + fGap),
      y: terraceTop + 6,
      w: fW,
      h: factoryH,
    };
  });

  // Well nestled right at top-center of the lawn
  const wellR = Math.round(Math.max(26, Math.min(36, 31 * scale)));
  const wellCx = safeW / 2;
  const wellCy = lawn.y + wellR * 0.72;
  const wellRect: Rect = {
    x: wellCx - wellR * 1.15,
    y: wellCy - wellR * 1.1,
    w: wellR * 2.3,
    h: wellR * 2.1,
  };

  // Warehouse sits on bottom-left corner of the road/lawn edge
  const whW = Math.round(Math.max(82, Math.min(118, safeW * 0.27)));
  const whH = Math.round(Math.max(58, Math.min(76, roadH * 0.92)));
  const warehouse: Rect = {
    x: marginX,
    y: roadTop - whH * 0.54,
    w: whW,
    h: whH,
  };

  // Truck parks right beside the warehouse on the road
  const truckW = Math.round(Math.max(92, Math.min(130, 108 * scale)));
  const truckH = Math.round(truckW * 0.56);
  const truckParkedX = warehouse.x + warehouse.w + Math.max(8, safeW * 0.03);
  const truckY = roadTop + roadH * 0.52;

  return {
    w: safeW,
    h: safeH,
    skyBottom,
    terraceTop,
    terraceBottom,
    lawn,
    well: { cx: wellCx, cy: wellCy, r: wellR, rect: wellRect },
    factories,
    warehouse,
    roadTop,
    roadBottom,
    truckParkedX,
    truckY,
    truckW,
    truckH,
    scale,
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  layout: WorldLayout,
  time: number
) {
  const { w, h, skyBottom, terraceBottom, lawn, roadTop, roadBottom } = layout;

  // Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, skyBottom + 18);
  skyGrad.addColorStop(0, '#3D90D9');
  skyGrad.addColorStop(0.6, '#7BC6F4');
  skyGrad.addColorStop(1, '#C5ECFA');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, skyBottom + 18);

  // Sun with gentle rotating rays
  const sunX = w * 0.84;
  const sunY = skyBottom * 0.42;
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.rotate(time * 0.12);
  for (let i = 0; i < 10; i++) {
    ctx.rotate((Math.PI * 2) / 10);
    ctx.fillStyle = 'rgba(255, 244, 179, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-9, -skyBottom * 0.95);
    ctx.lineTo(9, -skyBottom * 0.95);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 3, sunX, sunY, 26);
  sunGrad.addColorStop(0, '#FFFBE0');
  sunGrad.addColorStop(0.55, '#FFD94A');
  sunGrad.addColorStop(1, 'rgba(255, 196, 46, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds
  const clouds = [
    { speed: 8, y: skyBottom * 0.36, s: 0.9, off: 40 },
    { speed: 5.5, y: skyBottom * 0.56, s: 0.68, off: 210 },
    { speed: 6.8, y: skyBottom * 0.28, s: 0.78, off: 340 },
  ];
  for (const c of clouds) {
    const cx = ((c.off + time * c.speed) % (w + 110)) - 55;
    drawCloud(ctx, cx, c.y, c.s);
  }

  // Rolling distant hills
  ctx.fillStyle = '#73B947';
  ctx.beginPath();
  ctx.moveTo(0, skyBottom + 12);
  ctx.quadraticCurveTo(w * 0.22, skyBottom - 26, w * 0.48, skyBottom - 4);
  ctx.quadraticCurveTo(w * 0.76, skyBottom - 28, w, skyBottom + 4);
  ctx.lineTo(w, skyBottom + 20);
  ctx.lineTo(0, skyBottom + 20);
  ctx.closePath();
  ctx.fill();

  // Tiny distant red barn on left hill
  const barnX = w * 0.14;
  const barnY = skyBottom - 16;
  ctx.save();
  ctx.fillStyle = '#BA3B34';
  ctx.fillRect(barnX - 11, barnY - 8, 22, 13);
  ctx.fillStyle = '#7A2520';
  ctx.beginPath();
  ctx.moveTo(barnX - 14, barnY - 7);
  ctx.lineTo(barnX, barnY - 17);
  ctx.lineTo(barnX + 14, barnY - 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFF5DD';
  ctx.fillRect(barnX - 4, barnY - 2, 8, 7);
  ctx.restore();

  // Foreground hill base / factory terrace
  const terraceGrad = ctx.createLinearGradient(0, skyBottom, 0, terraceBottom + 14);
  terraceGrad.addColorStop(0, '#599B35');
  terraceGrad.addColorStop(0.55, '#4A892A');
  terraceGrad.addColorStop(1, '#3D7122');
  ctx.fillStyle = terraceGrad;
  ctx.fillRect(0, skyBottom, w, terraceBottom - skyBottom + 14);

  // Subtle dirt walkway beneath factories
  const pathGrad = ctx.createLinearGradient(0, terraceBottom - 14, 0, terraceBottom + 12);
  pathGrad.addColorStop(0, '#D4B07A');
  pathGrad.addColorStop(1, '#B38952');
  ctx.fillStyle = pathGrad;
  ctx.fillRect(0, terraceBottom - 12, w, 24);
  ctx.fillStyle = 'rgba(255,245,214,0.22)';
  ctx.fillRect(0, terraceBottom - 12, w, 2);

  // Main sunlit green lawn background
  const meadowGrad = ctx.createLinearGradient(0, terraceBottom + 4, 0, roadTop);
  meadowGrad.addColorStop(0, '#72C242');
  meadowGrad.addColorStop(0.5, '#62B337');
  meadowGrad.addColorStop(1, '#4E9A2A');
  ctx.fillStyle = meadowGrad;
  ctx.fillRect(0, terraceBottom + 8, w, roadTop - terraceBottom);

  // Mower checkerboard stripes inside lawn
  const cols = 6;
  const rows = 5;
  const cw = lawn.w / cols;
  const ch = lawn.h / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r + c) % 2 === 0) {
        ctx.fillStyle = 'rgba(255, 255, 190, 0.065)';
        ctx.fillRect(lawn.x + c * cw, lawn.y + r * ch, cw, ch);
      } else {
        ctx.fillStyle = 'rgba(20, 70, 12, 0.045)';
        ctx.fillRect(lawn.x + c * cw, lawn.y + r * ch, cw, ch);
      }
    }
  }

  // Decorative wildflowers & grass tufts around edges
  ctx.save();
  for (let i = 0; i < 24; i++) {
    const seed = Math.sin(i * 12.9898) * 43758.5453;
    const fx = lawn.x + ((seed - Math.floor(seed)) * 0.94 + 0.03) * lawn.w;
    const seed2 = Math.sin(i * 78.233) * 19534.12;
    const fy = lawn.y + ((seed2 - Math.floor(seed2)) * 0.92 + 0.04) * lawn.h;
    ctx.strokeStyle = 'rgba(42, 102, 22, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx - 3, fy - 6);
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + 3, fy - 5);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,240,0.65)' : 'rgba(255,222,89,0.7)';
      ctx.beginPath();
      ctx.arc(fx, fy - 6, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Top & side wooden picket fences framing the lawn
  drawHorizontalFence(ctx, 4, w - 4, terraceBottom + 6, 16);
  drawVerticalFenceSide(ctx, 4, terraceBottom + 10, roadTop - 6);
  drawVerticalFenceSide(ctx, w - 10, terraceBottom + 10, roadTop - 6);

  // Road curb & dirt/cobble road
  const roadGrad = ctx.createLinearGradient(0, roadTop, 0, roadBottom);
  roadGrad.addColorStop(0, '#9E7B4F');
  roadGrad.addColorStop(0.16, '#87796A');
  roadGrad.addColorStop(0.55, '#6C645C');
  roadGrad.addColorStop(1, '#504A44');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, roadTop, w, roadBottom - roadTop);

  // Curb highlight
  ctx.fillStyle = '#C9B38D';
  ctx.fillRect(0, roadTop - 3, w, 5);
  ctx.fillStyle = '#5C442B';
  ctx.fillRect(0, roadTop + 2, w, 2);

  // Dashed lane markings
  ctx.fillStyle = 'rgba(245, 224, 165, 0.52)';
  const dashY = roadTop + (roadBottom - roadTop) * 0.52;
  for (let x = -20; x < w + 30; x += 48) {
    roundRectPath(ctx, x, dashY - 2, 26, 4, 2);
    ctx.fill();
  }

  // Lower grass shoulder
  if (h - roadBottom > 0) {
    ctx.fillStyle = '#4A892A';
    ctx.fillRect(0, roadBottom, w, h - roadBottom);
  }
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.arc(15, -4, 17, 0, Math.PI * 2);
  ctx.arc(32, 0, 13, 0, Math.PI * 2);
  ctx.arc(16, 6, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHorizontalFence(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  postH: number
) {
  ctx.save();
  // Rails
  ctx.fillStyle = '#A86D38';
  ctx.strokeStyle = '#5A3415';
  ctx.lineWidth = 1.4;
  ctx.fillRect(x1, y - postH * 0.65, x2 - x1, 4);
  ctx.strokeRect(x1, y - postH * 0.65, x2 - x1, 4);
  ctx.fillRect(x1, y - postH * 0.3, x2 - x1, 4);
  ctx.strokeRect(x1, y - postH * 0.3, x2 - x1, 4);

  // Posts
  const step = 28;
  for (let x = x1 + 6; x <= x2 - 4; x += step) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 2, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#C6884E';
    ctx.beginPath();
    ctx.moveTo(x - 3.5, y + 1);
    ctx.lineTo(x - 3.5, y - postH + 3);
    ctx.lineTo(x, y - postH - 2);
    ctx.lineTo(x + 3.5, y - postH + 3);
    ctx.lineTo(x + 3.5, y + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawVerticalFenceSide(ctx: CanvasRenderingContext2D, x: number, y1: number, y2: number) {
  ctx.save();
  ctx.fillStyle = '#B87B42';
  ctx.strokeStyle = '#5A3415';
  ctx.lineWidth = 1.2;
  ctx.fillRect(x, y1, 6, y2 - y1);
  ctx.strokeRect(x, y1, 6, y2 - y1);
  for (let y = y1 + 10; y < y2; y += 34) {
    ctx.fillStyle = '#D4985B';
    ctx.fillRect(x - 1, y, 8, 8);
    ctx.strokeRect(x - 1, y, 8, 8);
  }
  ctx.restore();
}

export function drawWell(
  ctx: CanvasRenderingContext2D,
  layout: WorldLayout,
  water: number,
  waterMax: number,
  wellCost: number,
  coins: number,
  time: number
) {
  const { cx, cy, r } = layout.well;
  const ratio = waterMax > 0 ? Math.max(0, Math.min(1, water / waterMax)) : 0;
  const isEmpty = water <= 0;
  const canAfford = coins >= wellCost || isEmpty;

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(20, 50, 10, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.68, r * 1.08, r * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stone base cylinder
  const stoneGrad = ctx.createLinearGradient(cx - r * 0.8, cy, cx + r * 0.8, cy);
  stoneGrad.addColorStop(0, '#8A827A');
  stoneGrad.addColorStop(0.45, '#BDB6AE');
  stoneGrad.addColorStop(1, '#706861');
  ctx.fillStyle = stoneGrad;
  ctx.strokeStyle = '#3A2E25';
  ctx.lineWidth = 2;
  roundRectPath(ctx, cx - r * 0.82, cy - r * 0.1, r * 1.64, r * 0.78, 8);
  ctx.fill();
  ctx.stroke();

  // Stone brick lines
  ctx.strokeStyle = 'rgba(58,46,37,0.38)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.8, cy + r * 0.28);
  ctx.lineTo(cx + r * 0.8, cy + r * 0.28);
  ctx.moveTo(cx - r * 0.25, cy - r * 0.08);
  ctx.lineTo(cx - r * 0.25, cy + r * 0.28);
  ctx.moveTo(cx + r * 0.32, cy - r * 0.08);
  ctx.lineTo(cx + r * 0.32, cy + r * 0.28);
  ctx.moveTo(cx, cy + r * 0.28);
  ctx.lineTo(cx, cy + r * 0.66);
  ctx.stroke();

  // Water surface inside well rim
  ctx.fillStyle = '#2B4254';
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.08, r * 0.72, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  if (ratio > 0) {
    const wGrad = ctx.createRadialGradient(cx - 4, cy - r * 0.12, 2, cx, cy - r * 0.08, r * 0.65);
    wGrad.addColorStop(0, '#8CE2FF');
    wGrad.addColorStop(1, '#1A85D6');
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.08, r * 0.62 * (0.4 + 0.6 * ratio), r * 0.22 * (0.45 + 0.55 * ratio), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rim border
  ctx.strokeStyle = '#3A2E25';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.08, r * 0.78, r * 0.31, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Wooden support posts
  ctx.fillStyle = '#9D6231';
  ctx.strokeStyle = '#4A2B11';
  ctx.lineWidth = 1.6;
  ctx.fillRect(cx - r * 0.72, cy - r * 0.92, r * 0.18, r * 0.85);
  ctx.strokeRect(cx - r * 0.72, cy - r * 0.92, r * 0.18, r * 0.85);
  ctx.fillRect(cx + r * 0.54, cy - r * 0.92, r * 0.18, r * 0.85);
  ctx.strokeRect(cx + r * 0.54, cy - r * 0.92, r * 0.18, r * 0.85);

  // Rope & swinging bucket
  const bucketBob = isEmpty ? Math.sin(time * 7) * 2.5 : Math.sin(time * 2) * 1;
  ctx.strokeStyle = '#D9BE8C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.72);
  ctx.lineTo(cx + bucketBob, cy - r * 0.22);
  ctx.stroke();

  ctx.fillStyle = '#6B4226';
  ctx.strokeStyle = '#3A2110';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cx - 5 + bucketBob, cy - r * 0.25);
  ctx.lineTo(cx + 5 + bucketBob, cy - r * 0.25);
  ctx.lineTo(cx + 4 + bucketBob, cy - r * 0.06);
  ctx.lineTo(cx - 4 + bucketBob, cy - r * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sloped wooden roof
  const roofGrad = ctx.createLinearGradient(cx, cy - r * 1.25, cx, cy - r * 0.7);
  roofGrad.addColorStop(0, '#B54736');
  roofGrad.addColorStop(1, '#7D281D');
  ctx.fillStyle = roofGrad;
  ctx.strokeStyle = '#3E150F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.95, cy - r * 0.72);
  ctx.lineTo(cx, cy - r * 1.25);
  ctx.lineTo(cx + r * 0.95, cy - r * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Roof ridge highlight
  ctx.strokeStyle = 'rgba(255,215,170,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.75, cy - r * 0.8);
  ctx.lineTo(cx, cy - r * 1.18);
  ctx.stroke();

  // Water progress bar below well
  const bw = r * 1.85;
  const bh = 9;
  const bx = cx - bw / 2;
  const by = cy + r * 0.72;
  ctx.fillStyle = 'rgba(30, 20, 12, 0.82)';
  roundRectPath(ctx, bx, by, bw, bh, 4.5);
  ctx.fill();

  if (ratio > 0) {
    const barGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
    barGrad.addColorStop(0, '#38BDF8');
    barGrad.addColorStop(1, '#0284C7');
    ctx.fillStyle = barGrad;
    roundRectPath(ctx, bx + 1.5, by + 1.5, (bw - 3) * ratio, bh - 3, 3);
    ctx.fill();
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(Math.max(9, r * 0.31))}px Rubik, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isEmpty ? 'ПОПОЛНИТЬ' : `${water}/${waterMax}`, cx, by + bh / 2 + 0.5);

  // Subtle pulsing alert badge when empty
  if (isEmpty && canAfford) {
    const pulse = 1 + Math.sin(time * 7) * 0.1;
    ctx.save();
    ctx.translate(cx + r * 0.75, cy - r * 0.95);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#0EA5E9';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 9px Rubik, sans-serif';
    ctx.fillText(`${wellCost}`, 0, 0.5);
    ctx.restore();
  }

  ctx.restore();
}

export function drawFactory(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  state: FactoryState,
  hasInput: boolean,
  time: number
) {
  const def = FACTORY_DEFS[state.id];
  const { x, y, w, h } = rect;
  const cx = x + w / 2;
  const baseY = y + h;
  const bounceY = state.bounce > 0 ? Math.sin(state.bounce * Math.PI) * 5 : 0;

  ctx.save();
  ctx.translate(cx, baseY - bounceY);
  const scaleX = state.active ? 1 + Math.sin(time * 12) * 0.025 : 1;
  const scaleY = state.active ? 1 - Math.sin(time * 12) * 0.022 : 1;
  ctx.scale(scaleX, scaleY);
  ctx.translate(-w / 2, -h);

  // Ground shadow
  ctx.fillStyle = 'rgba(22, 46, 12, 0.3)';
  roundRectPath(ctx, 2, h - 7, w - 4, 11, 5);
  ctx.fill();

  // Smokestack
  const chX = w * 0.72;
  const chW = Math.max(8, w * 0.14);
  ctx.fillStyle = '#75685C';
  ctx.strokeStyle = '#3B2819';
  ctx.lineWidth = 1.6;
  ctx.fillRect(chX, 2, chW, h * 0.42);
  ctx.strokeRect(chX, 2, chW, h * 0.42);
  ctx.fillStyle = '#52473E';
  ctx.fillRect(chX - 2, 0, chW + 4, 5);
  ctx.strokeRect(chX - 2, 0, chW + 4, 5);

  // Building walls
  const wallY = h * 0.34;
  const wallH = h * 0.62;
  const wallGrad = ctx.createLinearGradient(0, wallY, 0, wallY + wallH);
  wallGrad.addColorStop(0, def.wallColor);
  wallGrad.addColorStop(1, '#DCC9A8');
  ctx.fillStyle = wallGrad;
  ctx.strokeStyle = '#4B2E16';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 4, wallY, w - 8, wallH, 6);
  ctx.fill();
  ctx.stroke();

  // Door
  const doorW = Math.max(12, w * 0.24);
  const doorH = wallH * 0.5;
  ctx.fillStyle = '#7D4E28';
  roundRectPath(ctx, w * 0.12, h - doorH - 4, doorW, doorH, 4);
  ctx.fill();
  ctx.strokeStyle = '#3E220D';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Output item icon window on right side of building
  const iconX = w * 0.62;
  const iconY = wallY + wallH * 0.52;
  ctx.fillStyle = state.active
    ? '#FFF8D6'
    : hasInput
      ? '#E7FFE0'
      : 'rgba(255,255,255,0.68)';
  ctx.strokeStyle = hasInput && !state.active ? '#2F9F28' : '#7D5B3B';
  ctx.lineWidth = hasInput && !state.active ? 2.2 : 1.4;
  ctx.beginPath();
  ctx.arc(iconX, iconY, Math.min(14, w * 0.2), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawItemIcon(ctx, def.output, iconX, iconY, Math.min(20, w * 0.29));

  // Roof
  const roofGrad = ctx.createLinearGradient(0, h * 0.14, 0, wallY + 4);
  roofGrad.addColorStop(0, def.roofColor);
  roofGrad.addColorStop(1, '#4A2518');
  ctx.fillStyle = roofGrad;
  ctx.strokeStyle = '#3B1E11';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, wallY + 4);
  ctx.lineTo(w * 0.14, h * 0.14);
  ctx.lineTo(w * 0.86, h * 0.14);
  ctx.lineTo(w, wallY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Roof stripe highlight
  ctx.fillStyle = def.accentColor;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(6, wallY - 1, w - 12, 4);
  ctx.globalAlpha = 1;

  // Progress bar when active
  if (state.active) {
    const bw = w - 12;
    const bh = 8;
    ctx.fillStyle = 'rgba(26, 18, 10, 0.86)';
    roundRectPath(ctx, 6, h - 10, bw, bh, 4);
    ctx.fill();
    const pg = ctx.createLinearGradient(6, 0, 6 + bw, 0);
    pg.addColorStop(0, '#FFD43B');
    pg.addColorStop(1, '#5CD64E');
    ctx.fillStyle = pg;
    roundRectPath(ctx, 7.5, h - 8.5, Math.max(4, (bw - 3) * state.progress), bh - 3, 3);
    ctx.fill();
  } else {
    // Compact label bar
    ctx.fillStyle = 'rgba(42, 24, 10, 0.78)';
    roundRectPath(ctx, 5, h - 11, w - 10, 12, 4);
    ctx.fill();
    ctx.fillStyle = '#FFF5DC';
    ctx.font = `800 ${Math.max(8, Math.round(w * 0.125))}px Rubik, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.shortName, w / 2, h - 5);
  }

  // Bouncing ready arrow when input is available in warehouse!
  if (hasInput && !state.active) {
    const bob = Math.sin(time * 6) * 3;
    ctx.save();
    ctx.translate(w / 2, h * 0.08 + bob);
    ctx.fillStyle = '#4ADE80';
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.lineTo(-7, -2);
    ctx.lineTo(-3, -2);
    ctx.lineTo(-3, -8);
    ctx.lineTo(3, -8);
    ctx.lineTo(3, -2);
    ctx.lineTo(7, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function drawWarehouse(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  used: number,
  cap: number
) {
  const { x, y, w, h } = rect;
  const ratio = cap > 0 ? Math.min(1, used / cap) : 0;

  ctx.save();
  // Shadow
  ctx.fillStyle = 'rgba(20, 15, 8, 0.35)';
  roundRectPath(ctx, x - 3, y + h - 8, w + 8, 12, 6);
  ctx.fill();

  // Barn body
  const bodyGrad = ctx.createLinearGradient(x, y + h * 0.25, x, y + h);
  bodyGrad.addColorStop(0, '#C24D3A');
  bodyGrad.addColorStop(1, '#8F3022');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#3F1610';
  ctx.lineWidth = 2.2;
  roundRectPath(ctx, x + 4, y + h * 0.28, w - 8, h * 0.72, 6);
  ctx.fill();
  ctx.stroke();

  // Double barn door
  const dw = w * 0.56;
  const dh = h * 0.5;
  const dx = x + (w - dw) / 2;
  const dy = y + h - dh - 2;
  ctx.fillStyle = '#5A2C16';
  roundRectPath(ctx, dx, dy, dw, dh, 4);
  ctx.fill();
  ctx.strokeStyle = '#F7DFB3';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(dx + dw / 2, dy);
  ctx.lineTo(dx + dw / 2, dy + dh);
  ctx.moveTo(dx, dy);
  ctx.lineTo(dx + dw / 2, dy + dh);
  ctx.moveTo(dx + dw, dy);
  ctx.lineTo(dx + dw / 2, dy + dh);
  ctx.stroke();

  // Crates stacked based on usage
  const crateCount = Math.min(3, Math.ceil(ratio * 3));
  for (let i = 0; i < crateCount; i++) {
    ctx.fillStyle = '#E0A458';
    ctx.strokeStyle = '#5C3814';
    ctx.lineWidth = 1.2;
    const cx = x + w * 0.08 + i * 11;
    const cy = y + h - 12 - (i === 2 ? 9 : 0);
    ctx.fillRect(cx, cy, 11, 10);
    ctx.strokeRect(cx, cy, 11, 10);
  }

  // Roof
  ctx.fillStyle = '#75251A';
  ctx.strokeStyle = '#3A120C';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x - 3, y + h * 0.34);
  ctx.lineTo(x + w / 2, y);
  ctx.lineTo(x + w + 3, y + h * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Capacity bar on front gable
  const bw = w - 16;
  const bh = 11;
  const bx = x + 8;
  const by = y + h * 0.23;
  ctx.fillStyle = 'rgba(28, 16, 8, 0.88)';
  roundRectPath(ctx, bx, by, bw, bh, 5);
  ctx.fill();
  if (ratio > 0) {
    ctx.fillStyle = ratio > 0.88 ? '#EF4444' : ratio > 0.65 ? '#F59E0B' : '#4ADE80';
    roundRectPath(ctx, bx + 1.5, by + 1.5, Math.max(4, (bw - 3) * ratio), bh - 3, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 9px Rubik, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`СКЛАД ${used}/${cap}`, x + w / 2, by + bh / 2 + 0.5);

  ctx.restore();
}

export function drawTruck(
  ctx: CanvasRenderingContext2D,
  layout: WorldLayout,
  truck: TruckState,
  time: number
) {
  const { truckParkedX, truckY, truckW, truckH, w } = layout;

  if (truck.status === 'away') {
    // Draw clean progress indicator along road when truck is traveling
    const remain = Math.max(0, truck.tripDuration - truck.tripElapsed);
    const pct = truck.tripDuration > 0 ? Math.min(1, truck.tripElapsed / truck.tripDuration) : 1;
    const bx = Math.max(layout.warehouse.x + layout.warehouse.w + 14, w * 0.35);
    const bw = Math.min(w - bx - 16, 200);
    const by = truckY - 14;

    ctx.save();
    ctx.fillStyle = 'rgba(34, 22, 10, 0.85)';
    roundRectPath(ctx, bx, by, bw, 28, 8);
    ctx.fill();
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const barW = bw - 14;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRectPath(ctx, bx + 7, by + 17, barW, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#4ADE80';
    roundRectPath(ctx, bx + 7, by + 17, Math.max(6, barW * pct), 6, 3);
    ctx.fill();

    const m = Math.floor(Math.ceil(remain) / 60);
    const s = Math.ceil(remain) % 60;
    ctx.fillStyle = '#FFF5DC';
    ctx.font = '800 11px Rubik, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`В пути: ${m}:${s < 10 ? '0' : ''}${s}`, bx + bw / 2, by + 9.5);
    ctx.restore();
    return;
  }

  const tx = truckParkedX + truck.x;
  const bounce =
    truck.status === 'parked'
      ? Math.sin(time * 2.5) * 0.6
      : Math.sin(time * 28) * 1.8;

  ctx.save();
  ctx.translate(tx, truckY + bounce);

  // Shadow
  ctx.fillStyle = 'rgba(20, 15, 10, 0.42)';
  ctx.beginPath();
  ctx.ellipse(truckW * 0.5, truckH * 0.36, truckW * 0.49, truckH * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden cargo bed (left side)
  const bedW = truckW * 0.6;
  const bedH = truckH * 0.56;
  const bedY = -truckH * 0.44;
  ctx.fillStyle = '#9D622E';
  ctx.strokeStyle = '#3B220C';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 2, bedY, bedW, bedH, 5);
  ctx.fill();
  ctx.stroke();

  // Wooden slats
  ctx.strokeStyle = 'rgba(59,34,12,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(4, bedY + bedH * 0.35);
  ctx.lineTo(bedW, bedY + bedH * 0.35);
  ctx.moveTo(4, bedY + bedH * 0.68);
  ctx.lineTo(bedW, bedY + bedH * 0.68);
  ctx.stroke();

  // Cargo items visible inside bed when carrying
  const cargoKeys = Object.keys(truck.cargo) as ItemType[];
  if (cargoKeys.length > 0 && truck.status !== 'returning') {
    cargoKeys.slice(0, 3).forEach((k, i) => {
      drawItemIcon(ctx, k, 16 + i * 16, bedY + 2, 16);
    });
  }

  // Chassis
  ctx.fillStyle = '#3B3530';
  roundRectPath(ctx, 0, truckH * 0.08, truckW - 6, truckH * 0.16, 4);
  ctx.fill();

  // Truck cab (right side)
  const cabX = bedW - 2;
  const cabW = truckW * 0.39;
  const cabGrad = ctx.createLinearGradient(cabX, -truckH * 0.52, cabX, truckH * 0.16);
  cabGrad.addColorStop(0, '#FF6B4A');
  cabGrad.addColorStop(0.55, '#E03E2D');
  cabGrad.addColorStop(1, '#A92418');
  ctx.fillStyle = cabGrad;
  ctx.strokeStyle = '#47120C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cabX, truckH * 0.16);
  ctx.lineTo(cabX, -truckH * 0.44);
  ctx.lineTo(cabX + cabW * 0.58, -truckH * 0.44);
  ctx.lineTo(cabX + cabW * 0.78, -truckH * 0.12);
  ctx.lineTo(cabX + cabW, -truckH * 0.06);
  ctx.lineTo(cabX + cabW, truckH * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Windshield
  const glassGrad = ctx.createLinearGradient(cabX + cabW * 0.2, -truckH * 0.38, cabX + cabW * 0.7, -truckH * 0.1);
  glassGrad.addColorStop(0, '#CBEFFF');
  glassGrad.addColorStop(1, '#5FA8D3');
  ctx.fillStyle = glassGrad;
  ctx.strokeStyle = '#2A4B61';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cabX + cabW * 0.18, -truckH * 0.1);
  ctx.lineTo(cabX + cabW * 0.18, -truckH * 0.35);
  ctx.lineTo(cabX + cabW * 0.54, -truckH * 0.35);
  ctx.lineTo(cabX + cabW * 0.72, -truckH * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Headlight
  ctx.fillStyle = '#FFF3A1';
  ctx.beginPath();
  ctx.ellipse(cabX + cabW - 2, truckH * 0.04, 4, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Spinning spoked wheels
  const wheelR = truckH * 0.2;
  drawWheel(ctx, truckW * 0.24, truckH * 0.22, wheelR, truck.wheelAngle);
  drawWheel(ctx, truckW * 0.78, truckH * 0.22, wheelR, truck.wheelAngle);

  // Subtle label on parked truck
  if (truck.status === 'parked') {
    ctx.fillStyle = 'rgba(34, 22, 10, 0.78)';
    roundRectPath(ctx, truckW * 0.08, bedY + bedH * 0.24, bedW * 0.84, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#FFE8A3';
    ctx.font = '800 9.5px Rubik, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('РЫНОК', truckW * 0.08 + bedW * 0.42, bedY + bedH * 0.24 + 7.5);
  }

  ctx.restore();
}

function drawWheel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#262321';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#C8BEB3';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#524940';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-r * 0.52, 0);
  ctx.lineTo(r * 0.52, 0);
  ctx.moveTo(0, -r * 0.52);
  ctx.lineTo(0, r * 0.52);
  ctx.stroke();
  ctx.fillStyle = '#E03E2D';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGrass(ctx: CanvasRenderingContext2D, g: GrassPatch, time: number) {
  const amt = Math.max(0, Math.min(1, g.amount));
  const s = Math.max(0.15, g.growth) * (0.1 + 0.9 * Math.pow(amt, 0.72));
  const sway = Math.sin(time * 2.6 + g.swayPhase) * 3.2 * g.growth * (0.3 + 0.7 * amt);
  const alpha = amt < 0.25 ? amt / 0.25 : 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(g.x, g.y);

  // Soft soil shadow
  ctx.fillStyle = 'rgba(30, 62, 14, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 22 * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base moss cushion
  ctx.fillStyle = '#2D8A24';
  ctx.beginPath();
  ctx.ellipse(0, 1, 18 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Swaying grass blades
  const blades = [
    { x: -12, h: 17, tilt: -8, c: '#38B02B' },
    { x: -6, h: 23, tilt: -4, c: '#4DD039' },
    { x: 0, h: 26, tilt: 0, c: '#65E64B' },
    { x: 6, h: 22, tilt: 4, c: '#45C431' },
    { x: 12, h: 16, tilt: 9, c: '#34A327' },
  ];

  for (const b of blades) {
    const bx = b.x * s;
    const bh = b.h * s;
    const tipX = bx + b.tilt * s + sway * (b.h / 24);
    ctx.fillStyle = b.c;
    ctx.strokeStyle = '#1E5E17';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx - 3.5 * s, 2);
    ctx.quadraticCurveTo(bx - 1 * s, -bh * 0.6, tipX, -bh);
    ctx.quadraticCurveTo(bx + 3 * s, -bh * 0.55, bx + 3.5 * s, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Tiny flower when mature
  if (g.hasFlower && g.growth > 0.72 && g.amount > 0.55) {
    const fx = sway * 0.6;
    const fy = -20 * s;
    ctx.fillStyle = g.flowerColor;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 3, fy + Math.sin(a) * 3, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFE047';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawAnimal(ctx: CanvasRenderingContext2D, a: AnimalEntity, time: number, scale: number) {
  ctx.save();
  ctx.translate(a.x, a.y);

  const isProducer =
    a.type === 'chicken' || a.type === 'pig' || a.type === 'cow' || a.type === 'ostrich';
  const isHungry = isProducer && a.fullness < 26;
  const isMoving = Math.abs(a.vx) > 2 || Math.abs(a.vy) > 2;

  // Soft layered ground shadow
  if (a.state !== 'tossed') {
    const sr =
      a.type === 'cow' ? 27 : a.type === 'pig' ? 22 : a.type === 'ostrich' ? 20 : a.type === 'dog' ? 19 : 16;
    const sg = ctx.createRadialGradient(0, 6 * scale, 2, 0, 6 * scale, sr * scale);
    sg.addColorStop(0, 'rgba(18, 42, 8, 0.36)');
    sg.addColorStop(0.65, 'rgba(18, 42, 8, 0.18)');
    sg.addColorStop(1, 'rgba(18, 42, 8, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, 6.5 * scale, sr * scale, sr * 0.34 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Motion transforms: hop, squash & stretch, tossed spin
  let bob = 0;
  let tilt = 0;
  let sx = a.facing * scale;
  let sy = scale;

  if (a.state === 'tossed') {
    ctx.rotate(a.tossSpin);
    sx *= 0.92;
    sy *= 0.92;
  } else if (a.state === 'eating') {
    bob = Math.abs(Math.sin(time * 9)) * 1.4;
    tilt = 0.08 + 0.12 * Math.abs(Math.sin(time * 7.5));
  } else if (isMoving) {
    const walkFreq = a.type === 'cow' ? 3.2 : a.type === 'ostrich' ? 4.4 : 3.8;
    bob = Math.abs(Math.sin(a.walkPhase)) * walkFreq;
    tilt = Math.sin(a.walkPhase) * 0.055;
  } else {
    // Subtle breathing idle
    sy *= 1 + Math.sin(time * 2.8 + a.id) * 0.018;
    sx *= 1 - Math.sin(time * 2.8 + a.id) * 0.01;
  }

  if (a.squash > 0) {
    const hop = Math.sin(a.squash * Math.PI);
    bob += hop * 15;
    sx *= 1 - hop * 0.14;
    sy *= 1 + hop * 0.2;
  }

  if (isHungry && a.state !== 'eating') {
    tilt += Math.sin(time * 11) * 0.04;
  }

  ctx.save();
  ctx.translate(0, -bob);
  ctx.rotate(a.facing * tilt);
  ctx.scale(sx, sy);

  const legSwing = isMoving ? Math.sin(a.walkPhase) : 0;
  const phase = a.walkPhase;
  const eating = a.state === 'eating';
  switch (a.type) {
    case 'chicken':
      drawChickenSprite(ctx, legSwing, a.isBlinking, eating, time + a.id * 0.7);
      break;
    case 'pig':
      drawPigSprite(ctx, legSwing, a.isBlinking, eating, time + a.id * 0.9);
      break;
    case 'cow':
      drawCowSprite(ctx, legSwing, a.isBlinking, eating, time + a.id * 0.6);
      break;
    case 'ostrich':
      drawOstrichSprite(ctx, legSwing, a.isBlinking, eating, time + a.id * 0.8);
      break;
    case 'cat':
      drawCatSprite(ctx, legSwing, a.isBlinking, time + a.id * 0.5, isMoving);
      break;
    case 'dog':
      drawDogSprite(ctx, legSwing, a.isBlinking, a.barkCooldown > 0.65, time + a.id * 0.4, phase);
      break;
  }
  ctx.restore();

  // Fullness bar + subtle digesting indicator for farm animals
  if (a.state !== 'tossed' && isProducer) {
    const barW = a.type === 'cow' ? 38 : 31;
    const barH = 5;
    const topY =
      a.type === 'ostrich' ? -56 * scale : a.type === 'cow' ? -47 * scale : -37 * scale;
    ctx.fillStyle = 'rgba(26, 18, 10, 0.76)';
    roundRectPath(ctx, -barW / 2, topY, barW, barH, 2.5);
    ctx.fill();
    const f = Math.max(0, Math.min(1, a.fullness / 100));
    ctx.fillStyle = f < 0.26 ? '#EF4444' : f < 0.55 ? '#F59E0B' : '#4ADE80';
    roundRectPath(ctx, -barW / 2 + 1, topY + 1, Math.max(0, (barW - 2) * f), barH - 2, 2);
    ctx.fill();

    // Thin gold production progress sliver directly beneath fullness when digesting
    if (a.canProduce && a.produceTimer > 0) {
      const defTime =
        a.type === 'chicken' ? 22 : a.type === 'pig' ? 30 : a.type === 'cow' ? 36 : 42;
      const pp = clamp01(1 - a.produceTimer / defTime);
      ctx.fillStyle = 'rgba(26, 18, 10, 0.62)';
      roundRectPath(ctx, -barW / 2 + 2, topY + barH + 1.5, barW - 4, 2.8, 1.4);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      roundRectPath(ctx, -barW / 2 + 2.5, topY + barH + 1.8, (barW - 5) * pp, 2.2, 1.1);
      ctx.fill();
    }

    // Hunger alert badge when starving / needs grass
    if (isHungry) {
      const pulse = 1 + Math.sin(time * 8) * 0.1;
      ctx.save();
      ctx.translate(barW * 0.55, topY - 4);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 9.5px Rubik, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 0.5);
      ctx.restore();
    }
  }

  ctx.restore();
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function drawChickenSprite(
  ctx: CanvasRenderingContext2D,
  legSwing: number,
  blink: boolean,
  eating: boolean,
  t: number
) {
  const outline = '#472B12';
  const tailWag = Math.sin(t * 4.5) * 0.08;

  // Back articulated leg with 3 toes
  const drawHenLeg = (ox: number, swing: number, dark: boolean) => {
    const footX = ox + swing * 5.2;
    const footY = 6.5 - Math.max(0, swing * 1.4);
    const kneeX = ox + swing * 1.8 - 1.2;
    const kneeY = -1.5;
    ctx.strokeStyle = dark ? '#C47010' : '#E88F1C';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ox, -7);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Toes
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(footX - 3.6, footY + 0.6);
    ctx.lineTo(footX, footY);
    ctx.lineTo(footX + 4.4, footY + 0.5);
    ctx.moveTo(footX, footY);
    ctx.lineTo(footX + 2.5, footY + 2.1);
    ctx.stroke();
  };

  drawHenLeg(-3.5, -legSwing, true);

  // Feathered arched tail plume (drawn behind body)
  ctx.save();
  ctx.translate(-12, -13);
  ctx.rotate(tailWag);
  const tailGrad = ctx.createLinearGradient(-12, -12, 2, 2);
  tailGrad.addColorStop(0, '#FFF8E7');
  tailGrad.addColorStop(0.55, '#E9CFA0');
  tailGrad.addColorStop(1, '#C9A46B');
  ctx.fillStyle = tailGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(2, 2);
  ctx.bezierCurveTo(-5, -4, -14, -12, -11, -15);
  ctx.quadraticCurveTo(-5, -15, -3, -9);
  ctx.bezierCurveTo(-7, -11, -10, -7, -14, -8);
  ctx.quadraticCurveTo(-11, -2, -5, -1);
  ctx.quadraticCurveTo(-9, 1, -12, 4);
  ctx.quadraticCurveTo(-5, 6, 3, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Front articulated leg
  drawHenLeg(3, legSwing, false);

  // Plump anatomical chicken body (breast, rounded belly, tapered rump)
  const bodyGrad = ctx.createRadialGradient(2, -16, 2, -1, -11, 20);
  bodyGrad.addColorStop(0, '#FFFFFF');
  bodyGrad.addColorStop(0.55, '#FFF2D4');
  bodyGrad.addColorStop(1, '#DFBE86');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-14, -12);
  ctx.bezierCurveTo(-15, -20, -4, -22, 6, -21);
  ctx.bezierCurveTo(15, -20, 18, -11, 13, -4);
  ctx.bezierCurveTo(7, 2, -8, 2, -13, -4);
  ctx.quadraticCurveTo(-16, -7, -14, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soft underside belly shadow
  ctx.fillStyle = 'rgba(166, 118, 56, 0.22)';
  ctx.beginPath();
  ctx.moveTo(-12, -6);
  ctx.bezierCurveTo(-5, 0, 6, 0, 12, -6);
  ctx.bezierCurveTo(6, -3, -5, -3, -12, -6);
  ctx.fill();

  // Detailed curved wing with scalloped feather edge
  ctx.save();
  ctx.translate(-1, -11);
  ctx.rotate(eating ? -0.18 : Math.sin(t * 5) * 0.05);
  const wGrad = ctx.createLinearGradient(-8, -5, 8, 6);
  wGrad.addColorStop(0, '#FFF5DE');
  wGrad.addColorStop(1, '#CFA86E');
  ctx.fillStyle = wGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-10, -2);
  ctx.bezierCurveTo(-5, -8, 7, -6, 9, -1);
  ctx.bezierCurveTo(8, 3, 5, 5, 2, 4);
  ctx.quadraticCurveTo(0, 6, -3, 4);
  ctx.quadraticCurveTo(-6, 5, -9, 2);
  ctx.quadraticCurveTo(-11, 0, -10, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wing feather strokes
  ctx.strokeStyle = 'rgba(116, 76, 30, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.quadraticCurveTo(-1, -1, 3, 1);
  ctx.moveTo(-4, -3);
  ctx.quadraticCurveTo(1, -3.5, 5, -1.5);
  ctx.stroke();
  ctx.restore();

  // Expressive head & curved neck
  ctx.save();
  const hx = eating ? 13 : 9.5;
  const hy = eating ? -11 + Math.sin(t * 15) * 1.4 : -22 + Math.sin(t * 3.8) * 0.8;
  const headRot = eating ? 0.85 : Math.sin(t * 3.2) * 0.05;
  ctx.translate(hx, hy);
  ctx.rotate(headRot);

  // Curved neck feathers connecting smoothly into breast
  const neckGrad = ctx.createLinearGradient(-6, 2, 4, 12);
  neckGrad.addColorStop(0, '#FFFDF7');
  neckGrad.addColorStop(1, '#F1D9A8');
  ctx.fillStyle = neckGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-6.5, 1);
  ctx.quadraticCurveTo(-9, 9, -6, 12);
  ctx.quadraticCurveTo(1, 13, 6, 9);
  ctx.quadraticCurveTo(7, 4, 5, 0);
  ctx.closePath();
  ctx.fill();

  // Wattle (under chin)
  ctx.fillStyle = '#E03131';
  ctx.strokeStyle = '#6E1414';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(5, 2.5);
  ctx.bezierCurveTo(10, 3, 10, 9.5, 6.2, 9.5);
  ctx.bezierCurveTo(3.5, 9.5, 3, 5, 5, 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sculpted head dome
  const hGrad = ctx.createRadialGradient(-2, -3, 1, 0, 0, 9.5);
  hGrad.addColorStop(0, '#FFFFFF');
  hGrad.addColorStop(1, '#F3DFB7');
  ctx.fillStyle = hGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-7, 2);
  ctx.bezierCurveTo(-8.5, -5, -4, -9.5, 2, -9);
  ctx.bezierCurveTo(7.5, -8.5, 9.5, -2.5, 7.2, 3);
  ctx.bezierCurveTo(5, 7.5, -4.5, 7.5, -7, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Three-lobed plump red comb
  const combGrad = ctx.createLinearGradient(0, -15, 0, -6);
  combGrad.addColorStop(0, '#FF5C5C');
  combGrad.addColorStop(1, '#C92A2A');
  ctx.fillStyle = combGrad;
  ctx.strokeStyle = '#6E1414';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-4, -7.5);
  ctx.bezierCurveTo(-7, -14.5, -1, -15.5, 0, -10.5);
  ctx.bezierCurveTo(1.5, -16.5, 6.5, -15, 5, -9.5);
  ctx.bezierCurveTo(8, -12, 9.5, -7.5, 5.5, -5.5);
  ctx.quadraticCurveTo(0, -6.5, -4, -7.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Two-part curved orange beak
  ctx.fillStyle = '#FF9F1C';
  ctx.strokeStyle = '#7C3E00';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(6.5, -2.2);
  ctx.quadraticCurveTo(12.5, -2, 14.5, 1.2);
  ctx.quadraticCurveTo(10.5, 1.8, 6.5, 1.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#E87A0C';
  ctx.beginPath();
  ctx.moveTo(6.8, 1.1);
  ctx.quadraticCurveTo(11, 1.6, 12.6, 3.2);
  ctx.quadraticCurveTo(8.5, 4, 6.2, 2.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm cheek blush
  ctx.fillStyle = 'rgba(244, 114, 114, 0.34)';
  ctx.beginPath();
  ctx.ellipse(3, 2, 2.5, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive eye with double catchlight
  if (blink) {
    ctx.strokeStyle = '#2B180A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(1.2, -2);
    ctx.quadraticCurveTo(3.3, -0.5, 5.3, -2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1C1108';
    ctx.beginPath();
    ctx.ellipse(3.4, -2, 2.1, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4.1, -2.8, 0.9, 0, Math.PI * 2);
    ctx.arc(2.8, -1.2, 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPigSprite(
  ctx: CanvasRenderingContext2D,
  legSwing: number,
  blink: boolean,
  eating: boolean,
  t: number
) {
  const outline = '#5B252E';

  // Corkscrew curly tail
  ctx.save();
  ctx.translate(-19, -15);
  ctx.rotate(Math.sin(t * 5.2) * 0.14);
  ctx.strokeStyle = '#E07A8E';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, 1);
  ctx.bezierCurveTo(-5, 1, -7, -6, -3, -7);
  ctx.bezierCurveTo(1, -8, 1, -2, -4, -2);
  ctx.bezierCurveTo(-8, -2, -10, -7, -7, -9);
  ctx.stroke();
  ctx.restore();

  // Tapered leg helper with dark cloven hoof
  const drawPigLeg = (lx: number, swing: number, far: boolean) => {
    const off = swing * 4.2;
    const lg = ctx.createLinearGradient(lx, -7, lx, 6);
    lg.addColorStop(0, far ? '#DA7E90' : '#F49CAC');
    lg.addColorStop(1, far ? '#C76A7C' : '#E38295');
    ctx.fillStyle = lg;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lx - 4, -7);
    ctx.quadraticCurveTo(lx - 3.6 + off * 0.4, 0, lx - 3 + off, 5);
    ctx.lineTo(lx + 3 + off, 5);
    ctx.quadraticCurveTo(lx + 3.6 + off * 0.4, 0, lx + 4.2, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cloven dark hoof
    ctx.fillStyle = '#4B282E';
    ctx.beginPath();
    ctx.moveTo(lx - 3.2 + off, 3.2);
    ctx.lineTo(lx + 3.2 + off, 3.2);
    ctx.lineTo(lx + 3.5 + off, 6.8);
    ctx.lineTo(lx + 0.5 + off, 6.8);
    ctx.lineTo(lx + off, 5.2);
    ctx.lineTo(lx - 0.6 + off, 6.8);
    ctx.lineTo(lx - 3.4 + off, 6.8);
    ctx.closePath();
    ctx.fill();
  };

  // Far pair
  drawPigLeg(-12, -legSwing, true);
  drawPigLeg(7, legSwing, true);

  // Massive plump pig body with sloped shoulders & rounded belly
  const bodyGrad = ctx.createRadialGradient(-2, -21, 3, -1, -13, 27);
  bodyGrad.addColorStop(0, '#FFE0E6');
  bodyGrad.addColorStop(0.55, '#F6A5B5');
  bodyGrad.addColorStop(1, '#CE6F82');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.moveTo(-20, -14);
  ctx.bezierCurveTo(-21, -24, -10, -28, 2, -26);
  ctx.bezierCurveTo(13, -25, 21, -20, 21, -12);
  ctx.bezierCurveTo(21, -4, 10, -1.5, -2, -1.5);
  ctx.bezierCurveTo(-13, -1.5, -19, -5.5, -20, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Belly underside shadow
  ctx.fillStyle = 'rgba(138, 52, 68, 0.22)';
  ctx.beginPath();
  ctx.moveTo(-16, -6);
  ctx.bezierCurveTo(-7, -1, 7, -1, 16, -6);
  ctx.bezierCurveTo(7, -4, -7, -4, -16, -6);
  ctx.fill();

  // Back highlight sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.ellipse(-4, -22, 9, 3, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Near pair
  drawPigLeg(-7, legSwing, false);
  drawPigLeg(12, -legSwing, false);

  // Sculpted head with folded ears & cylindrical snout
  ctx.save();
  ctx.translate(15, eating ? -11 + Math.sin(t * 14) * 1.1 : -16 + Math.sin(t * 3.2) * 0.7);
  ctx.rotate(eating ? 0.35 : 0);

  // Far ear
  ctx.fillStyle = '#D67386';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(2, -9);
  ctx.quadraticCurveTo(5, -17, 10, -15);
  ctx.quadraticCurveTo(11, -10, 6, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rounded pig head & jowls
  const headGrad = ctx.createRadialGradient(-2, -4, 2, 1, 0, 14);
  headGrad.addColorStop(0, '#FFE0E7');
  headGrad.addColorStop(0.65, '#F5A0B0');
  headGrad.addColorStop(1, '#D67486');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.moveTo(-10, -3);
  ctx.bezierCurveTo(-11, -11, -2, -13, 6, -10);
  ctx.bezierCurveTo(12, -7, 13, 2, 10, 7);
  ctx.bezierCurveTo(6, 11, -6, 10, -9, 4);
  ctx.quadraticCurveTo(-11, 1, -10, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Projecting snout disc
  const snoutGrad = ctx.createLinearGradient(8, -2, 16, 6);
  snoutGrad.addColorStop(0, '#FFD4DF');
  snoutGrad.addColorStop(1, '#E38497');
  ctx.fillStyle = snoutGrad;
  ctx.beginPath();
  ctx.moveTo(8, -2);
  ctx.bezierCurveTo(13, -3.5, 17, -1, 17, 2.6);
  ctx.bezierCurveTo(17, 6.5, 12, 8, 7.5, 6);
  ctx.bezierCurveTo(6, 3, 6.5, -0.5, 8, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Nostrils
  ctx.fillStyle = '#6B2834';
  ctx.beginPath();
  ctx.ellipse(11.3, 2.2, 1.3, 2, -0.15, 0, Math.PI * 2);
  ctx.ellipse(14.6, 2.4, 1.15, 1.85, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Smile
  ctx.strokeStyle = '#6B2834';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(6, 6.6);
  ctx.quadraticCurveTo(9, 8.2, 11.5, 6.8);
  ctx.stroke();

  // Near floppy ear folded slightly forward
  ctx.fillStyle = '#EC8A9C';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-2, -8);
  ctx.bezierCurveTo(-7, -16, -13, -15, -12, -9);
  ctx.bezierCurveTo(-11, -5, -6, -4, -3, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#D16579';
  ctx.beginPath();
  ctx.moveTo(-5, -8.5);
  ctx.quadraticCurveTo(-9, -12.5, -10, -9);
  ctx.quadraticCurveTo(-7.5, -7, -5, -8.5);
  ctx.fill();

  // Cheek blush
  ctx.fillStyle = 'rgba(225, 90, 115, 0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 3.8, 3.2, 1.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(1.5, -3);
    ctx.quadraticCurveTo(3.8, -1.3, 6, -3);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#241317';
    ctx.beginPath();
    ctx.ellipse(3.6, -3.2, 2.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4.3, -4.1, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCowSprite(
  ctx: CanvasRenderingContext2D,
  legSwing: number,
  blink: boolean,
  eating: boolean,
  t: number
) {
  const outline = '#332219';

  // Swishing tail with dark fluffy tuft
  ctx.save();
  ctx.translate(-24, -22);
  ctx.rotate(Math.sin(t * 3.1) * 0.14);
  ctx.strokeStyle = '#E5DCCD';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-8, 3, -9, 13, -5, 19);
  ctx.stroke();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#3C2B22';
  ctx.beginPath();
  ctx.moveTo(-5, 16);
  ctx.bezierCurveTo(-9, 19, -8.5, 25, -4, 24);
  ctx.bezierCurveTo(-1, 23, -1, 18, -5, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Articulated leg helper with dark hooves
  const drawCowLeg = (lx: number, swing: number, far: boolean, rear: boolean) => {
    const off = swing * 4.2;
    const lg = ctx.createLinearGradient(lx, -10, lx, 8);
    lg.addColorStop(0, far ? '#DFD7C8' : '#FFFFFF');
    lg.addColorStop(1, far ? '#C7BCAE' : '#EAE3D6');
    ctx.fillStyle = lg;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    if (rear) {
      ctx.moveTo(lx - 5.2, -11);
      ctx.quadraticCurveTo(lx - 4.5 + off * 0.3, -2, lx - 3 + off, 5.5);
      ctx.lineTo(lx + 3 + off, 5.5);
      ctx.quadraticCurveTo(lx + 4.4 + off * 0.3, -3, lx + 4.8, -11);
    } else {
      ctx.moveTo(lx - 3.8, -11);
      ctx.quadraticCurveTo(lx - 3.5 + off * 0.3, -2, lx - 2.9 + off, 5.5);
      ctx.lineTo(lx + 2.9 + off, 5.5);
      ctx.quadraticCurveTo(lx + 3.6 + off * 0.3, -2, lx + 3.8, -11);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hoof
    ctx.fillStyle = '#362720';
    ctx.beginPath();
    ctx.moveTo(lx - 3.1 + off, 4.2);
    ctx.lineTo(lx + 3.1 + off, 4.2);
    ctx.lineTo(lx + 3.7 + off, 7.8);
    ctx.lineTo(lx - 3.6 + off, 7.8);
    ctx.closePath();
    ctx.fill();
  };

  // Far legs
  drawCowLeg(-16, -legSwing, true, true);
  drawCowLeg(8, legSwing, true, false);

  // Shaded pink udder
  const udderGrad = ctx.createRadialGradient(-6, -7, 1, -6, -6, 8);
  udderGrad.addColorStop(0, '#FFD4DE');
  udderGrad.addColorStop(1, '#E597A9');
  ctx.fillStyle = udderGrad;
  ctx.strokeStyle = '#6E3240';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-13, -9);
  ctx.bezierCurveTo(-13, -1, 1, -1, 1, -9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#DF879B';
  ctx.fillRect(-10, -2.5, 2.2, 3.2);
  ctx.fillRect(-5.5, -2.2, 2.2, 3.2);

  // Broad anatomical cow torso with shoulder hump, straight back & deep chest
  const bodyGrad = ctx.createLinearGradient(0, -34, 0, -4);
  bodyGrad.addColorStop(0, '#FFFFFF');
  bodyGrad.addColorStop(0.65, '#F6F1E7');
  bodyGrad.addColorStop(1, '#D7CCBB');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-25, -20);
  ctx.bezierCurveTo(-25, -28, -17, -30, -8, -29);
  ctx.bezierCurveTo(2, -29, 8, -32, 16, -31);
  ctx.bezierCurveTo(24, -30, 26, -21, 24, -12);
  ctx.bezierCurveTo(22, -4, 12, -3.5, 0, -5);
  ctx.bezierCurveTo(-12, -4, -23, -7, -25, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Organic irregular cow spots (Bezier patches — never plain ellipses!)
  ctx.fillStyle = '#3C2A21';
  ctx.beginPath();
  ctx.moveTo(-19, -24);
  ctx.bezierCurveTo(-14, -29, -4, -28, -3, -22);
  ctx.bezierCurveTo(-2, -16, -10, -13, -14, -17);
  ctx.bezierCurveTo(-19, -15, -22, -20, -19, -24);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(4, -21);
  ctx.bezierCurveTo(9, -24, 16, -20, 14, -14);
  ctx.bezierCurveTo(13, -9, 5, -10, 3, -14);
  ctx.quadraticCurveTo(0, -18, 4, -21);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#5B3D2C';
  ctx.beginPath();
  ctx.moveTo(-7, -11);
  ctx.bezierCurveTo(-3, -13, 1, -10, -1, -7);
  ctx.quadraticCurveTo(-6, -5, -7, -11);
  ctx.closePath();
  ctx.fill();

  // Near legs
  drawCowLeg(-11, legSwing, false, true);
  drawCowLeg(13, -legSwing, false, false);

  // Leather collar & golden cowbell
  ctx.strokeStyle = '#7C2D12';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(15, -28);
  ctx.quadraticCurveTo(21, -18, 22, -11);
  ctx.stroke();
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(18.5, -12.5);
  ctx.lineTo(24.5, -12.5);
  ctx.lineTo(25.5, -6.5);
  ctx.lineTo(17.5, -6.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sculpted angular cow head
  ctx.save();
  ctx.translate(22, eating ? -16 + Math.sin(t * 13) * 1 : -26 + Math.sin(t * 2.8) * 0.8);
  ctx.rotate(eating ? 0.55 : 0);

  // Curved ivory horns
  const hornGrad = ctx.createLinearGradient(0, -18, 0, -8);
  hornGrad.addColorStop(0, '#B08950');
  hornGrad.addColorStop(1, '#F5E4B8');
  ctx.fillStyle = hornGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-5, -10);
  ctx.bezierCurveTo(-11, -13, -12, -20, -7, -19);
  ctx.quadraticCurveTo(-7.5, -14, -1.5, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(3, -10);
  ctx.bezierCurveTo(9, -13, 12, -20, 7, -19);
  ctx.quadraticCurveTo(7, -14, 1, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Far ear
  ctx.fillStyle = '#EAE2D2';
  ctx.beginPath();
  ctx.moveTo(-7, -7);
  ctx.bezierCurveTo(-15, -9, -16, -2, -9, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head silhouette sloping smoothly into muzzle
  const hGrad = ctx.createRadialGradient(0, -4, 2, 2, 0, 16);
  hGrad.addColorStop(0, '#FFFFFF');
  hGrad.addColorStop(1, '#E5DDD0');
  ctx.fillStyle = hGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.bezierCurveTo(-7, -13, 5, -13, 8, -7);
  ctx.bezierCurveTo(13, -4, 17, 1, 15, 7);
  ctx.bezierCurveTo(12, 12, 0, 11, -5, 6);
  ctx.bezierCurveTo(-9, 2, -9, -2, -8, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark brow patch on head
  ctx.fillStyle = '#3C2A21';
  ctx.beginPath();
  ctx.moveTo(-7, -6);
  ctx.bezierCurveTo(-5, -12, 3, -11, 2, -5);
  ctx.quadraticCurveTo(-2, -1, -7, -6);
  ctx.closePath();
  ctx.fill();

  // Broad wet pink muzzle with glossy highlight
  const mGrad = ctx.createLinearGradient(2, 0, 15, 10);
  mGrad.addColorStop(0, '#FFD4DE');
  mGrad.addColorStop(1, '#E596A8');
  ctx.fillStyle = mGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(2, 1);
  ctx.bezierCurveTo(7, -1.5, 16, 0, 16.5, 5.2);
  ctx.bezierCurveTo(16.5, 10, 7, 11.5, 2.5, 9);
  ctx.bezierCurveTo(0.5, 6.8, 0.5, 2.5, 2, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wet highlight & nostrils
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(9, 2.3, 4.5, 1.4, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#52252F';
  ctx.beginPath();
  ctx.ellipse(7.2, 5.5, 1.4, 2, -0.35, 0, Math.PI * 2);
  ctx.ellipse(12.8, 5.2, 1.35, 1.9, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Near drooping ear
  ctx.fillStyle = '#F7F3EA';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-6, -5);
  ctx.bezierCurveTo(-12, -2, -16, 3, -11, 4.5);
  ctx.bezierCurveTo(-7, 5, -5, 0, -4, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F2B2BF';
  ctx.beginPath();
  ctx.moveTo(-7, -2);
  ctx.quadraticCurveTo(-12, 1.5, -10, 3);
  ctx.quadraticCurveTo(-7, 2, -6, -1);
  ctx.fill();

  // Warm eye with lashes
  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(1.5, -3.5);
    ctx.quadraticCurveTo(4, -2, 6.2, -3.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1D130D';
    ctx.beginPath();
    ctx.ellipse(3.8, -3.8, 2.3, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4.6, -4.7, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(1.4, -5.2);
    ctx.lineTo(0.2, -6.5);
    ctx.moveTo(3.2, -6.2);
    ctx.lineTo(2.7, -7.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOstrichSprite(
  ctx: CanvasRenderingContext2D,
  legSwing: number,
  blink: boolean,
  eating: boolean,
  t: number
) {
  const outline = '#241C18';

  // Long muscular two-toed ostrich legs
  const drawOstLeg = (ox: number, swing: number, far: boolean) => {
    const footX = ox + swing * 8;
    const kneeX = ox + swing * 2.5 - 2.5;
    const kneeY = -8;
    ctx.strokeStyle = far ? '#C78073' : '#ED9F92';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ox, -19);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, 7);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Strong two-toed foot
    ctx.fillStyle = far ? '#B87266' : '#E29285';
    ctx.beginPath();
    ctx.moveTo(footX - 2.5, 6);
    ctx.lineTo(footX + 7, 7);
    ctx.lineTo(footX + 2, 8.8);
    ctx.lineTo(footX - 3.5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  drawOstLeg(-3.5, -legSwing, true);

  // Fluffy arched creamy-white tail plume
  ctx.save();
  ctx.translate(-15, -25);
  ctx.rotate(Math.sin(t * 4.2) * 0.08);
  const tailGrad = ctx.createRadialGradient(-4, -3, 2, -6, 0, 12);
  tailGrad.addColorStop(0, '#FFFFFF');
  tailGrad.addColorStop(1, '#DDD6C9');
  ctx.fillStyle = tailGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.bezierCurveTo(-4, -10, -14, -9, -15, -2);
  ctx.quadraticCurveTo(-11, -1, -13, 3);
  ctx.quadraticCurveTo(-9, 3, -10, 7);
  ctx.quadraticCurveTo(-3, 7, 2, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  drawOstLeg(3, legSwing, false);

  // Voluminous dark charcoal feathered body with scalloped plume bottom
  const bGrad = ctx.createRadialGradient(0, -28, 3, -1, -22, 20);
  bGrad.addColorStop(0, '#4B484B');
  bGrad.addColorStop(0.55, '#2A2729');
  bGrad.addColorStop(1, '#191718');
  ctx.fillStyle = bGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.moveTo(-16, -24);
  ctx.bezierCurveTo(-17, -34, -4, -36, 6, -32);
  ctx.bezierCurveTo(15, -29, 16, -20, 11, -15);
  ctx.quadraticCurveTo(6, -12, 2, -14);
  ctx.quadraticCurveTo(-2, -11, -7, -14);
  ctx.quadraticCurveTo(-13, -13, -16, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fluffy layered wing with white tips
  ctx.fillStyle = '#3B383B';
  ctx.beginPath();
  ctx.moveTo(-10, -24);
  ctx.bezierCurveTo(-4, -30, 8, -28, 9, -22);
  ctx.bezierCurveTo(6, -17, -4, -16, -10, -20);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FAF6EC';
  ctx.strokeStyle = '#6B6258';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-11, -22);
  ctx.quadraticCurveTo(-14, -19, -10, -17);
  ctx.quadraticCurveTo(-7, -15, -4, -18);
  ctx.quadraticCurveTo(-1, -15, 2, -18);
  ctx.quadraticCurveTo(4, -20, 1, -22);
  ctx.quadraticCurveTo(-5, -20, -11, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Graceful S-curved slender neck
  const neckSway = Math.sin(t * 2.8) * 2.2;
  const headX = eating ? 23 : 14 + neckSway;
  const headY = eating ? -13 + Math.sin(t * 14) * 1.4 : -48;

  ctx.strokeStyle = outline;
  ctx.lineWidth = 9.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -25);
  ctx.bezierCurveTo(18, -32, eating ? 25 : 9 + neckSway, eating ? -26 : -40, headX, headY);
  ctx.stroke();

  ctx.strokeStyle = '#F2ACA0';
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(8, -25);
  ctx.bezierCurveTo(18, -32, eating ? 25 : 9 + neckSway, eating ? -26 : -40, headX, headY);
  ctx.stroke();

  // Soft white feather collar at base of neck
  ctx.fillStyle = '#F7F1E4';
  ctx.beginPath();
  ctx.ellipse(9, -25, 6.5, 3.8, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Characteristic flat-crowned ostrich head & broad amber beak
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(eating ? 0.65 : 0);

  ctx.fillStyle = '#F4B1A5';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-6, 1);
  ctx.bezierCurveTo(-7, -5, -1, -7.5, 4.5, -6);
  ctx.bezierCurveTo(8, -4.5, 8.5, 1, 5.5, 4.5);
  ctx.bezierCurveTo(2, 6, -4.5, 5, -6, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Broad flat beak
  ctx.fillStyle = '#FFBE42';
  ctx.strokeStyle = '#7C4B00';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(6, -1.5);
  ctx.quadraticCurveTo(13, -1, 16, 1.5);
  ctx.quadraticCurveTo(11, 3.5, 5.5, 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Large glossy ostrich eye
  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -1.8);
    ctx.lineTo(4.2, -1.8);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1E1410';
    ctx.beginPath();
    ctx.ellipse(2.3, -2, 2.6, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(3.2, -3, 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCatSprite(
  ctx: CanvasRenderingContext2D,
  legSwing: number,
  blink: boolean,
  t: number,
  isMoving: boolean
) {
  const outline = '#4E2A12';

  // Long graceful S-curved ginger tail swaying smoothly
  ctx.save();
  ctx.translate(-12, -11);
  const sw = Math.sin(t * 4.2) * 5;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 6.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-10, -4, -13, -18 + sw * 0.4, -7 + sw * 0.7, -27);
  ctx.stroke();

  ctx.strokeStyle = '#F59E42';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-10, -4, -13, -18 + sw * 0.4, -7 + sw * 0.7, -27);
  ctx.stroke();

  // Cream tail tip
  ctx.strokeStyle = '#FFF3DC';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(-8.5 + sw * 0.45, -22.5);
  ctx.lineTo(-7 + sw * 0.7, -27);
  ctx.stroke();
  ctx.restore();

  // Agile cat legs with white socks
  const drawCatLeg = (lx: number, swing: number, far: boolean) => {
    const off = isMoving ? swing * 5.2 : 0;
    ctx.fillStyle = far ? '#D97B29' : '#F6A043';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lx - 3, -8);
    ctx.quadraticCurveTo(lx - 2.5 + off * 0.5, -1, lx - 2.4 + off, 4.5);
    ctx.lineTo(lx + 2.8 + off, 4.5);
    ctx.quadraticCurveTo(lx + 3 + off * 0.5, -1, lx + 3.4, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White sock paw
    ctx.fillStyle = '#FFF7EA';
    ctx.beginPath();
    ctx.ellipse(lx + 0.6 + off, 4.8, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  drawCatLeg(-9, -legSwing, true);
  drawCatLeg(6, legSwing, true);

  // Lithe arched feline torso
  const bGrad = ctx.createRadialGradient(2, -14, 2, -1, -10, 17);
  bGrad.addColorStop(0, '#FFD08A');
  bGrad.addColorStop(0.55, '#F59E42');
  bGrad.addColorStop(1, '#CC6F1F');
  ctx.fillStyle = bGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-14, -10);
  ctx.bezierCurveTo(-15, -18, -5, -20, 4, -17);
  ctx.bezierCurveTo(12, -15, 14, -8, 10, -4);
  ctx.bezierCurveTo(4, -1, -8, -1, -13, -5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream chest fluff
  ctx.fillStyle = '#FFF5E0';
  ctx.beginPath();
  ctx.ellipse(9, -8, 4.5, 5, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Curved tabby stripes
  ctx.strokeStyle = 'rgba(154, 68, 15, 0.72)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -16);
  ctx.quadraticCurveTo(-4, -12, -7, -9);
  ctx.moveTo(-1, -16.5);
  ctx.quadraticCurveTo(1, -12.5, -1.5, -9);
  ctx.moveTo(4, -15.5);
  ctx.quadraticCurveTo(5.5, -12, 3.5, -10);
  ctx.stroke();

  drawCatLeg(-5, legSwing, false);
  drawCatLeg(9.5, -legSwing, false);

  // Blue collar with gleaming gold bell
  ctx.fillStyle = '#2563EB';
  ctx.strokeStyle = '#1E3A8A';
  ctx.lineWidth = 1.1;
  roundRectPath(ctx, 5, -12, 10, 3.2, 1.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#713F12';
  ctx.beginPath();
  ctx.arc(12, -8.2, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sculpted cat head
  ctx.save();
  ctx.translate(11, -19 + Math.sin(t * 3.5) * 0.6);

  // Ears with pink inner triangles
  const drawCatEar = (ex: number, ey: number, tipX: number, tipY: number, ex2: number) => {
    ctx.fillStyle = '#F7A952';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.quadraticCurveTo(tipX, tipY, ex2, ey - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F4A2B2';
    ctx.beginPath();
    ctx.moveTo(ex + 1.5, ey - 1);
    ctx.lineTo((ex + tipX + ex2) / 3, tipY + 4);
    ctx.lineTo(ex2 - 1.5, ey - 1.5);
    ctx.closePath();
    ctx.fill();
  };
  drawCatEar(-6.5, -5.5, -7, -15, -1);
  drawCatEar(1, -6.5, 6.5, -15, 7);

  const hGrad = ctx.createRadialGradient(-1, -3, 1, 0, 0, 10);
  hGrad.addColorStop(0, '#FFD494');
  hGrad.addColorStop(1, '#EC9134');
  ctx.fillStyle = hGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.bezierCurveTo(-8.5, -7, -2, -9.5, 4, -8);
  ctx.bezierCurveTo(9, -6.5, 10.5, 0, 8, 4.5);
  ctx.bezierCurveTo(4.5, 8, -5.5, 7.5, -8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream muzzle pads
  ctx.fillStyle = '#FFF5E0';
  ctx.beginPath();
  ctx.ellipse(3.5, 3, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny pink nose
  ctx.fillStyle = '#E05D74';
  ctx.beginPath();
  ctx.moveTo(4, 0.8);
  ctx.lineTo(7, 0.8);
  ctx.lineTo(5.6, 2.8);
  ctx.closePath();
  ctx.fill();

  // Whiskers
  ctx.strokeStyle = '#5B3418';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(7, 2);
  ctx.quadraticCurveTo(11.5, 1, 14, 0);
  ctx.moveTo(7, 3.2);
  ctx.quadraticCurveTo(11.5, 3.5, 14.5, 4.2);
  ctx.moveTo(2, 2.5);
  ctx.quadraticCurveTo(-2.5, 2, -5.5, 1.2);
  ctx.stroke();

  // Emerald almond eye with vertical slit pupil
  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0.5, -2.5);
    ctx.quadraticCurveTo(3, -1, 5.2, -2.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#16A34A';
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(3, -2.6, 2.5, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(3.3, -2.6, 0.85, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4, -3.5, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDogSprite(
  ctx: CanvasRenderingContext2D,
  legSwing: number,
  blink: boolean,
  barking: boolean,
  t: number,
  phase: number
) {
  const outline = '#361E10';

  // Expressive wagging curved tail
  ctx.save();
  ctx.translate(-16, -15);
  ctx.rotate(Math.sin(t * 9.5 + phase) * 0.28);
  ctx.fillStyle = '#9C5C2E';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(1, 2);
  ctx.bezierCurveTo(-7, -3, -12, -13, -6, -17);
  ctx.quadraticCurveTo(-2, -14, -2, -7);
  ctx.quadraticCurveTo(1, -2, 3, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Sturdy dog legs with paws
  const drawDogLeg = (lx: number, swing: number, far: boolean) => {
    const off = swing * 5.8;
    ctx.fillStyle = far ? '#9C5F33' : '#C6824B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lx - 3.6, -9);
    ctx.quadraticCurveTo(lx - 3 + off * 0.5, -1, lx - 2.6 + off, 5.5);
    ctx.lineTo(lx + 3 + off, 5.5);
    ctx.quadraticCurveTo(lx + 3.4 + off * 0.5, -1, lx + 3.8, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = far ? '#B97B4C' : '#E7BC8E';
    ctx.beginPath();
    ctx.ellipse(lx + 1.2 + off, 6, 3.8, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  drawDogLeg(-11, -legSwing, true);
  drawDogLeg(7, legSwing, true);

  // Athletic shepherd/hound torso (broad chest, tucked waist)
  const bGrad = ctx.createRadialGradient(3, -16, 3, -1, -12, 22);
  bGrad.addColorStop(0, '#E7AD74');
  bGrad.addColorStop(0.6, '#C47D44');
  bGrad.addColorStop(1, '#8C5024');
  ctx.fillStyle = bGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-17, -14);
  ctx.bezierCurveTo(-18, -22, -6, -23, 5, -22);
  ctx.bezierCurveTo(15, -21, 18, -12, 13, -5);
  ctx.bezierCurveTo(7, -1, -3, -4, -10, -4);
  ctx.bezierCurveTo(-16, -4, -18, -9, -17, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lighter chest fluff
  ctx.fillStyle = '#F3D3AA';
  ctx.beginPath();
  ctx.moveTo(9, -17);
  ctx.bezierCurveTo(16, -15, 16, -8, 10, -6);
  ctx.quadraticCurveTo(6, -10, 9, -17);
  ctx.fill();

  drawDogLeg(-7, legSwing, false);
  drawDogLeg(11, -legSwing, false);

  // Red leather collar with brass tag
  ctx.fillStyle = '#DC2626';
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 1.2;
  roundRectPath(ctx, 6, -15, 12, 4, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#78350F';
  ctx.beginPath();
  ctx.arc(14.5, -10, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sculpted hound head
  ctx.save();
  ctx.translate(14, -22 + Math.sin(t * 4) * 0.6);

  // Head dome
  const hGrad = ctx.createRadialGradient(-1, -4, 1, 2, 0, 13);
  hGrad.addColorStop(0, '#EAB278');
  hGrad.addColorStop(1, '#B8713A');
  ctx.fillStyle = hGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-8, -3);
  ctx.bezierCurveTo(-8, -10, 0, -12, 6, -9);
  ctx.bezierCurveTo(10, -7, 11, 2, 7, 6);
  ctx.bezierCurveTo(3, 9, -6, 7, -8, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Elongated tapering muzzle
  ctx.fillStyle = '#F5D5B0';
  ctx.beginPath();
  ctx.moveTo(4, -3);
  ctx.bezierCurveTo(11, -4, 17, -2, 16.5, 2);
  ctx.bezierCurveTo(16, 5.5, 10, 6.2, 4.5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Panting pink tongue when barking or running
  if (barking || Math.abs(legSwing) > 0.25) {
    ctx.fillStyle = '#F47288';
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(10, 4.5);
    ctx.bezierCurveTo(13, 5.5, 13.5, 10.5, 10.5, 10.5);
    ctx.bezierCurveTo(8, 10.5, 8.5, 6, 10, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Shiny black nose
  ctx.fillStyle = '#1E140E';
  ctx.beginPath();
  ctx.ellipse(15.5, -0.5, 2.7, 2.2, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(16.1, -1.3, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Velvety drooping hound ear
  ctx.fillStyle = '#6B3B1B';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.bezierCurveTo(-11, -6, -12, 3, -7, 4.5);
  ctx.bezierCurveTo(-3, 5, -1, -2, -1, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Alert eye
  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0.5, -3.2);
    ctx.lineTo(4.8, -3.2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1B110B';
    ctx.beginPath();
    ctx.ellipse(3, -3.4, 2.2, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(3.7, -4.2, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bark shockwaves
  if (barking) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(20, 0, 5.5, -0.7, 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(20, 0, 10, -0.7, 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBear(ctx: CanvasRenderingContext2D, b: BearEntity, time: number, scale: number) {
  const def = BEAR_DEFS[b.type];
  ctx.save();
  ctx.translate(b.x, b.y);

  // Layered ground shadow
  const shadowScale = b.state === 'falling' ? Math.max(0.35, 1 - b.fallY / 260) : 1;
  const sg = ctx.createRadialGradient(0, 10 * scale, 4, 0, 10 * scale, 34 * scale * shadowScale);
  sg.addColorStop(0, 'rgba(18, 36, 10, 0.42)');
  sg.addColorStop(1, 'rgba(18, 36, 10, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.ellipse(0, 10 * scale, 34 * scale * shadowScale, 12 * scale * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawY = -b.fallY;
  ctx.translate(0, drawY);

  // Parachute during fall
  if (b.state === 'falling') {
    ctx.save();
    ctx.translate(0, -52 * scale);
    ctx.strokeStyle = '#FFFDF5';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-28 * scale, 0);
    ctx.lineTo(-9 * scale, 34 * scale);
    ctx.moveTo(28 * scale, 0);
    ctx.lineTo(9 * scale, 34 * scale);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 34 * scale);
    ctx.stroke();

    const pGrad = ctx.createLinearGradient(0, -25 * scale, 0, 0);
    pGrad.addColorStop(0, '#FB7185');
    pGrad.addColorStop(1, '#BE123C');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = '#4C0519';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 29 * scale, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFF1F2';
    ctx.beginPath();
    ctx.arc(0, 0, 12 * scale, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const shakeX = b.cageShake > 0 ? Math.sin(time * 42) * b.cageShake * 4 : 0;
  const hitScale = b.hitFlash > 0 ? 1 + b.hitFlash * 0.1 : 1;
  const walkBob = b.state === 'roam' ? Math.abs(Math.sin(b.walkPhase)) * 4.5 : 0;
  const walkTilt = b.state === 'roam' ? Math.sin(b.walkPhase) * 0.065 : 0;

  // Back cage bars behind bear for genuine 3D cage enclosure!
  const showCage = b.taps > 0;
  const cageProgress = Math.min(1, b.taps / b.maxTaps);
  const cageW = 68 * scale;
  const cageH = 70 * scale;
  const cageLeft = -cageW / 2 + shakeX;
  const cageTop = -cageH + 9 * scale;

  if (showCage && (cageProgress >= 0.35 || b.state === 'caged')) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    roundRectPath(ctx, cageLeft + 2, cageTop + 4, cageW - 4, cageH - 6, 4);
    ctx.fill();
    const backBars = 6;
    for (let i = 0; i < backBars; i++) {
      const bx = cageLeft + 6 + (i / (backBars - 1)) * (cageW - 12);
      ctx.fillStyle = 'rgba(51, 65, 85, 0.72)';
      ctx.fillRect(bx - 1.5, cageTop + 4, 3, cageH - 8);
    }
    ctx.restore();
  }

  // Sculpted shaggy bear body with muscular shoulder hump, claws & muzzle
  ctx.save();
  ctx.translate(shakeX, -walkBob);
  ctx.rotate(walkTilt);
  ctx.scale(b.facing * scale * hitScale, scale * hitScale);

  const isPanda = b.type === 'panda';
  const isPolar = b.type === 'polar';
  const isGrizzly = b.type === 'grizzly';
  const furMain = b.hitFlash > 0.32 ? '#FFFFFF' : def.colorBody;
  const furDark = isPanda
    ? '#18181B'
    : isPolar
      ? '#BDD0DC'
      : isGrizzly
        ? '#312014'
        : '#543015';
  const furLight = isPanda
    ? '#FFFFFF'
    : isPolar
      ? '#FFFFFF'
      : isGrizzly
        ? '#8D6E52'
        : '#B57B48';
  const outline = isPolar ? '#334155' : '#21140C';
  const swing = b.state === 'roam' ? Math.sin(b.walkPhase) : 0;

  // Draw heavy bear leg with broad paw & curved claws
  const drawBearLeg = (lx: number, sw: number, dark: boolean) => {
    const off = sw * 5;
    ctx.fillStyle = isPanda ? '#1F2022' : dark ? furDark : furMain;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx - 8, -19);
    ctx.bezierCurveTo(lx - 10 + off * 0.4, -7, lx - 8 + off, 1, lx - 7 + off, 6);
    ctx.lineTo(lx + 9 + off, 6);
    ctx.bezierCurveTo(lx + 9 + off * 0.4, -3, lx + 8, -11, lx + 7, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ivory claws
    ctx.fillStyle = '#F5EDD8';
    ctx.strokeStyle = '#3B2818';
    ctx.lineWidth = 1;
    for (let c = 0; c < 3; c++) {
      const cx = lx + 2 + c * 3.1 + off;
      ctx.beginPath();
      ctx.moveTo(cx, 5.5);
      ctx.quadraticCurveTo(cx + 3.2, 6, cx + 2.8, 9.2);
      ctx.lineTo(cx - 0.8, 7.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  };

  // Far legs
  drawBearLeg(-12, -swing, true);
  drawBearLeg(11, swing, true);

  // Massive shaggy bear torso with signature shoulder hump!
  const torsoGrad = ctx.createRadialGradient(4, -34, 4, -2, -26, 30);
  torsoGrad.addColorStop(0, b.hitFlash > 0.32 ? '#FFFFFF' : isPanda ? '#FFFFFF' : furLight);
  torsoGrad.addColorStop(0.45, furMain);
  torsoGrad.addColorStop(1, b.hitFlash > 0.32 ? '#F1F5F9' : furDark);
  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(-24, -18);
  ctx.bezierCurveTo(-26, -32, -16, -42, -5, -40);
  // Muscular shoulder hump
  ctx.bezierCurveTo(2, -49, 15, -49, 21, -38);
  ctx.bezierCurveTo(28, -32, 27, -16, 19, -11);
  // Shaggy chest & belly tufts
  ctx.quadraticCurveTo(10, -7, 4, -11);
  ctx.quadraticCurveTo(-2, -7, -9, -10);
  ctx.quadraticCurveTo(-18, -7, -24, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Panda distinctive black shoulder saddle
  if (isPanda && b.hitFlash <= 0.32) {
    ctx.fillStyle = '#202124';
    ctx.beginPath();
    ctx.moveTo(4, -44);
    ctx.bezierCurveTo(14, -46, 22, -39, 22, -26);
    ctx.bezierCurveTo(16, -24, 9, -29, 4, -44);
    ctx.closePath();
    ctx.fill();
  }

  // Belly/chest fur patch
  ctx.fillStyle = isPanda ? '#FFFFFF' : furLight;
  ctx.globalAlpha = isPanda ? 1 : 0.45;
  ctx.beginPath();
  ctx.ellipse(2, -20, 12, 10, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Near legs
  drawBearLeg(-6, swing, false);

  // Articulated swiping forepaw with claws
  const armAngle = b.state === 'roar' ? -1.05 : b.state === 'caged' ? -0.3 : 0.25 + swing * 0.12;
  ctx.save();
  ctx.translate(15, -31);
  ctx.rotate(armAngle);
  ctx.fillStyle = isPanda ? '#202124' : furMain;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -6);
  ctx.bezierCurveTo(6, -8, 16, -5, 16, 2);
  ctx.bezierCurveTo(16, 8, 5, 8, -4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Claws on forepaw
  ctx.fillStyle = '#F5EDD8';
  ctx.lineWidth = 1;
  for (let c = 0; c < 3; c++) {
    const cy = -2.5 + c * 3.1;
    ctx.beginPath();
    ctx.moveTo(15, cy);
    ctx.quadraticCurveTo(19.5, cy + 0.5, 19, cy + 3.2);
    ctx.lineTo(14.5, cy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Sculpted shaggy bear head & projecting muzzle
  ctx.save();
  ctx.translate(18, -46);
  ctx.rotate(b.state === 'roar' ? -0.18 : Math.sin(time * 3 + b.id) * 0.04);

  // Rounded furry ears
  const drawBearEar = (ex: number, ey: number) => {
    ctx.fillStyle = isPanda ? '#1F2022' : furMain;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(ex, ey, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isPanda ? '#3A3A3D' : furDark;
    ctx.beginPath();
    ctx.arc(ex, ey + 0.5, 3, 0, Math.PI * 2);
    ctx.fill();
  };
  drawBearEar(-8, -11);
  drawBearEar(3, -12.5);

  // Head silhouette with shaggy cheek tufts
  const hGrad = ctx.createRadialGradient(-2, -4, 2, 0, 0, 18);
  hGrad.addColorStop(0, b.hitFlash > 0.32 ? '#FFFFFF' : isPanda ? '#FFFFFF' : furLight);
  hGrad.addColorStop(0.6, furMain);
  hGrad.addColorStop(1, furDark);
  ctx.fillStyle = hGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-13, -3);
  ctx.bezierCurveTo(-14, -13, -3, -17, 6, -13);
  ctx.bezierCurveTo(13, -10, 13, 2, 9, 8);
  ctx.quadraticCurveTo(3, 12, -3, 9);
  // Shaggy cheek fur
  ctx.quadraticCurveTo(-9, 12, -13, 5);
  ctx.quadraticCurveTo(-16, 1, -13, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Projecting bear snout / muzzle
  ctx.fillStyle = isPanda ? '#FFFFFF' : isPolar ? '#E2ECF2' : furLight;
  ctx.beginPath();
  ctx.moveTo(5, -2);
  ctx.bezierCurveTo(13, -3, 18, 0, 17, 5);
  ctx.bezierCurveTo(16, 9, 9, 10, 4, 7.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Open roaring jaw with fangs
  if (b.state === 'roar') {
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.moveTo(6, 5);
    ctx.bezierCurveTo(13, 4.5, 16, 9, 13, 13);
    ctx.bezierCurveTo(9, 14, 5, 10, 6, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(8, 5);
    ctx.lineTo(9.4, 8.6);
    ctx.lineTo(10.8, 5);
    ctx.moveTo(12, 5.2);
    ctx.lineTo(13.2, 8.4);
    ctx.lineTo(14.3, 5.2);
    ctx.fill();
  }

  // Shiny black bear nose
  ctx.fillStyle = '#18100B';
  ctx.beginPath();
  ctx.ellipse(15, 1.5, 3.6, 2.7, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.arc(15.8, 0.5, 1, 0, Math.PI * 2);
  ctx.fill();

  // Panda organic eye patch
  if (isPanda && b.hitFlash <= 0.32) {
    ctx.fillStyle = '#202124';
    ctx.beginPath();
    ctx.ellipse(4, -3.5, 5, 4, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fierce eye
  ctx.fillStyle = b.state === 'roar' ? '#FF3B30' : isPanda ? '#FFFFFF' : '#1B110B';
  ctx.beginPath();
  ctx.arc(4.8, -4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  if (isPanda) {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(5.1, -4, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // Front Heavy Riveted Iron Cage construction!
  if (showCage) {
    const totalBars = 6;
    const shownBars = b.state === 'caged' ? totalBars : Math.ceil(cageProgress * totalBars);

    ctx.save();
    // Base steel floor plate
    if (cageProgress >= 0.35 || b.state === 'caged') {
      const fGrad = ctx.createLinearGradient(0, cageTop + cageH - 9, 0, cageTop + cageH + 2);
      fGrad.addColorStop(0, '#64748B');
      fGrad.addColorStop(1, '#1E293B');
      ctx.fillStyle = fGrad;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      roundRectPath(ctx, cageLeft - 3, cageTop + cageH - 8, cageW + 6, 9, 3);
      ctx.fill();
      ctx.stroke();
    }

    // Thick cylindrical vertical iron bars with metallic sheen
    for (let i = 0; i < shownBars; i++) {
      const bx = cageLeft + 2 + (i / (totalBars - 1)) * (cageW - 4);
      const barGrad = ctx.createLinearGradient(bx - 3.2, 0, bx + 3.2, 0);
      barGrad.addColorStop(0, '#1E293B');
      barGrad.addColorStop(0.32, '#94A3B8');
      barGrad.addColorStop(0.5, '#E2E8F0');
      barGrad.addColorStop(0.75, '#475569');
      barGrad.addColorStop(1, '#0F172A');
      ctx.fillStyle = barGrad;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.2;
      roundRectPath(ctx, bx - 3, cageTop, 6, cageH, 2);
      ctx.fill();
      ctx.stroke();
    }

    // Horizontal reinforced steel crossbeams with rivets
    const drawRivetedBand = (by: number, bh: number) => {
      const bg = ctx.createLinearGradient(0, by, 0, by + bh);
      bg.addColorStop(0, '#94A3B8');
      bg.addColorStop(0.45, '#475569');
      bg.addColorStop(1, '#1E293B');
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, cageLeft - 4, by, cageW + 8, bh, 2.5);
      ctx.fill();
      ctx.stroke();

      // Rivets at each bar intersection
      for (let i = 0; i < totalBars; i++) {
        const rx = cageLeft + 2 + (i / (totalBars - 1)) * (cageW - 4);
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.arc(rx, by + bh / 2, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (cageProgress >= 0.58 || b.state === 'caged') {
      drawRivetedBand(cageTop + cageH * 0.45, 7);
    }
    if (b.state === 'caged') {
      drawRivetedBand(cageTop - 3, 8);
      drawRivetedBand(cageTop + cageH * 0.14, 5.5);

      // Heavy brass padlock on center latch
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.4;
      roundRectPath(ctx, -9 + shakeX, cageTop + cageH * 0.43, 18, 12, 3);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(shakeX, cageTop + cageH * 0.45, 4.5, Math.PI, 0);
      ctx.stroke();

      const lockGrad = ctx.createLinearGradient(-7, 0, 7, 0);
      lockGrad.addColorStop(0, '#CA8A04');
      lockGrad.addColorStop(0.5, '#FEF08A');
      lockGrad.addColorStop(1, '#A16207');
      ctx.fillStyle = lockGrad;
      ctx.strokeStyle = '#422006';
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, -6.5 + shakeX, cageTop + cageH * 0.45, 13, 11, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#422006';
      ctx.beginPath();
      ctx.arc(shakeX, cageTop + cageH * 0.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Slowed aura from dog
  if (b.slowTimer > 0 && b.state === 'roam') {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 8 * scale, 34 * scale, 13 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Capture / Escape bar above bear
  const barW = 58 * scale;
  const barH = 8;
  const topY = -78 * scale;
  ctx.fillStyle = 'rgba(20, 14, 10, 0.85)';
  roundRectPath(ctx, -barW / 2, topY, barW, barH, 4);
  ctx.fill();

  if (b.state === 'caged') {
    const pct = Math.max(0, b.cageEscapeTimer / def.cageEscapeTime);
    ctx.fillStyle = pct < 0.3 ? '#EF4444' : '#38BDF8';
    roundRectPath(ctx, -barW / 2 + 1.5, topY + 1.5, (barW - 3) * pct, barH - 3, 3);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 9px Rubik, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`ЗАБРАТЬ +${def.sellValue}`, 0, topY - 8);
  } else {
    const pct = b.taps / b.maxTaps;
    ctx.fillStyle = pct > 0.6 ? '#4ADE80' : '#F59E0B';
    roundRectPath(ctx, -barW / 2 + 1.5, topY + 1.5, Math.max(0, (barW - 3) * pct), barH - 3, 3);
    ctx.fill();
    ctx.fillStyle = '#FFE4E6';
    ctx.font = '800 9.5px Rubik, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${def.name} · ${b.taps}/${b.maxTaps}`, 0, topY - 8);
  }

  ctx.restore();
}

export function drawGroundItem(ctx: CanvasRenderingContext2D, item: GroundItem, time: number, scale: number) {
  const pulse = item.age > item.lifeTime - 6 ? (Math.sin(time * 14) > 0 ? 1 : 0.45) : 1;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.translate(item.x, item.y);

  // Ground shadow
  if (!item.collecting) {
    ctx.fillStyle = 'rgba(22, 48, 12, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 6 * scale, 13 * scale, 5.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle glow ring so products stand out effortlessly on touch screens
  const hover = Math.sin(time * 4 + item.id) * 2;
  ctx.fillStyle = 'rgba(255, 252, 200, 0.25)';
  ctx.beginPath();
  ctx.arc(0, -item.z - 6 + hover, 17 * scale, 0, Math.PI * 2);
  ctx.fill();

  drawItemIcon(ctx, item.type, 0, -item.z - 6 + hover, 26 * scale);

  // Tiny price hint underneath for valuable processed goods
  const def = ITEM_DEFS[item.type];
  if (def && def.price >= 50 && !item.collecting) {
    ctx.fillStyle = 'rgba(30,18,8,0.72)';
    roundRectPath(ctx, -16, 4, 32, 11, 4);
    ctx.fill();
    ctx.fillStyle = '#FFE066';
    ctx.font = '800 8px Rubik, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+${def.price}`, 0, 9.5);
  }

  ctx.restore();
}

export function drawItemIcon(
  ctx: CanvasRenderingContext2D,
  type: ItemType,
  x: number,
  y: number,
  size: number
) {
  const s = size / 28;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#3E2612';

  switch (type) {
    case 'egg': {
      const g = ctx.createRadialGradient(-3, -4, 2, 0, 0, 13);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(1, '#F2DFC2');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 1, 9, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(-3, -4, 2.2, 4, 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'powder': {
      ctx.fillStyle = '#FFF3C4';
      roundRectPath(ctx, -10, -8, 20, 19, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(-10, -1, 20, 6);
      ctx.fillStyle = '#A16207';
      roundRectPath(ctx, -7, -12, 14, 5, 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'cake': {
      ctx.fillStyle = '#F5C487';
      roundRectPath(ctx, -11, -3, 22, 13, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF99B8';
      ctx.beginPath();
      ctx.ellipse(0, -3, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E11D48';
      ctx.beginPath();
      ctx.arc(0, -9, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'meat': {
      ctx.fillStyle = '#C93A3A';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 8.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F8D4D4';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9.2, 6, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#B82D2D';
      ctx.beginPath();
      ctx.ellipse(-1, 0, 6.5, 4, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.arc(3, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'smoked_meat': {
      ctx.fillStyle = '#7C2D12';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5, 8.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FDBA74';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(-4, 4);
      ctx.moveTo(0, -5);
      ctx.lineTo(2, 5);
      ctx.moveTo(6, -4);
      ctx.lineTo(8, 3);
      ctx.stroke();
      break;
    }
    case 'milk': {
      ctx.fillStyle = '#FFFFFF';
      roundRectPath(ctx, -7, -6, 14, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-7, 1, 14, 5.5);
      ctx.fillStyle = '#F8FAFC';
      roundRectPath(ctx, -4.5, -12, 9, 7, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(-5, -13, 10, 3);
      break;
    }
    case 'cheese': {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-12, 9);
      ctx.lineTo(-10, -4);
      ctx.lineTo(10, -9);
      ctx.lineTo(12, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#CA8A04';
      ctx.beginPath();
      ctx.arc(-4, 2, 2.6, 0, Math.PI * 2);
      ctx.arc(5, 4, 2.2, 0, Math.PI * 2);
      ctx.arc(3, -3, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'feather': {
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.moveTo(-10, 10);
      ctx.quadraticCurveTo(-8, -8, 11, -11);
      ctx.quadraticCurveTo(9, 4, -7, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-11, 11);
      ctx.quadraticCurveTo(0, 0, 10, -10);
      ctx.stroke();
      break;
    }
    case 'fan': {
      ctx.fillStyle = '#2DD4BF';
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.arc(0, 10, 19, Math.PI * 1.15, Math.PI * 1.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(0, 10, 12, Math.PI * 1.2, Math.PI * 1.8);
      ctx.lineTo(0, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, 10, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default: {
      // Caged bear icon
      ctx.fillStyle =
        type === 'bear_panda' ? '#F3F4F6' : type === 'bear_polar' ? '#E2E8F0' : type === 'bear_grizzly' ? '#5B3D28' : '#854D27';
      roundRectPath(ctx, -10, -9, 20, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, -10);
      ctx.lineTo(-5, 10);
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
      ctx.moveTo(5, -10);
      ctx.lineTo(5, 10);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}
