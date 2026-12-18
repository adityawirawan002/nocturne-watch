import { PALETTE, PLAYER_CFG, WORLD } from './config.js';
import { castVisionPolygon, clamp } from './geometry.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function drawArchitecturalFloor(ctx, state) {
  ctx.fillStyle = PALETTE.floorShadowA;
  ctx.fillRect(WORLD.playLeft, WORLD.playTop, WORLD.playRight - WORLD.playLeft, WORLD.playBottom - WORLD.playTop);

  const ts = WORLD.tileSize;
  for (let y = WORLD.playTop; y < WORLD.playBottom; y += ts) {
    for (let x = WORLD.playLeft; x < WORLD.playRight; x += ts) {
      const ix = Math.floor((x - WORLD.playLeft) / ts);
      const iy = Math.floor((y - WORLD.playTop) / ts);
      if ((ix + iy) % 2 === 0) {
        ctx.fillStyle = PALETTE.floorShadowB;
        ctx.fillRect(x, y, ts, ts);
      }
    }
  }

  ctx.strokeStyle = PALETTE.floorGrid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = WORLD.playLeft; x <= WORLD.playRight; x += ts) {
    ctx.moveTo(x + 0.5, WORLD.playTop);
    ctx.lineTo(x + 0.5, WORLD.playBottom);
  }
  for (let y = WORLD.playTop; y <= WORLD.playBottom; y += ts) {
    ctx.moveTo(WORLD.playLeft, y + 0.5);
    ctx.lineTo(WORLD.playRight, y + 0.5);
  }
  ctx.stroke();

  const moonGrad = ctx.createLinearGradient(WORLD.playLeft, WORLD.playTop, WORLD.playRight, WORLD.playBottom);
  moonGrad.addColorStop(0, 'rgba(92, 138, 224, 0.08)');
  moonGrad.addColorStop(0.5, 'rgba(42, 68, 128, 0.03)');
  moonGrad.addColorStop(1, 'rgba(32, 180, 150, 0.07)');
  ctx.fillStyle = moonGrad;
  ctx.fillRect(WORLD.playLeft, WORLD.playTop, WORLD.playRight - WORLD.playLeft, WORLD.playBottom - WORLD.playTop);

  for (let i = 0; i < state.marbleZones.length; i++) {
    const m = state.marbleZones[i];
    ctx.save();
    const mGrad = ctx.createRadialGradient(m.x, m.y, 12, m.x, m.y, m.r);
    mGrad.addColorStop(0, 'rgba(130, 162, 220, 0.18)');
    mGrad.addColorStop(0.75, 'rgba(92, 120, 176, 0.11)');
    mGrad.addColorStop(1, 'rgba(72, 96, 148, 0.0)');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.floorMarbleRing;
    ctx.lineWidth = 1.4;
    for (let ring = 0.45; ring <= 1.0; ring += 0.275) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * ring, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (let i = 0; i < state.rugs.length; i++) {
    const r = state.rugs[i];
    ctx.save();
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 5);
    ctx.fillStyle = PALETTE.rugFill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 174, 88, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 3);
    ctx.strokeStyle = 'rgba(218, 174, 88, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}

export function drawShadowAndLanterns(ctx, state) {
  for (let i = 0; i < state.lanterns.length; i++) {
    const l = state.lanterns[i];
    if (!l.lit) continue;
    const flicker = 1 + Math.sin(state.time * 5.2 + l.pulsePhase) * 0.025;
    const rad = l.radius * flicker;
    const poly = castVisionPolygon(l.x, l.y, 0, Math.PI, rad, state.wallSegments, 54);

    ctx.save();
    ctx.beginPath();
    for (let k = 1; k < poly.length; k++) {
      if (k === 1) ctx.moveTo(poly[k].x, poly[k].y);
      else ctx.lineTo(poly[k].x, poly[k].y);
    }
    ctx.closePath();
    ctx.clip();

    const grad = ctx.createRadialGradient(l.x, l.y, 8, l.x, l.y, rad);
    grad.addColorStop(0, 'rgba(255, 214, 118, 0.44)');
    grad.addColorStop(0.45, 'rgba(240, 166, 62, 0.26)');
    grad.addColorStop(0.82, 'rgba(212, 128, 42, 0.10)');
    grad.addColorStop(1, 'rgba(180, 96, 28, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(l.x - rad, l.y - rad, rad * 2, rad * 2);

    ctx.strokeStyle = 'rgba(255, 212, 118, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(l.x, l.y, rad * 0.88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawPatrolRoutes(ctx, state) {
  ctx.save();
  for (let i = 0; i < state.guards.length; i++) {
    const g = state.guards[i];
    const wps = g.waypoints;
    if (wps.length < 2) continue;

    ctx.strokeStyle = 'rgba(232, 206, 152, 0.26)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(wps[0].x, wps[0].y);
    for (let j = 1; j < wps.length; j++) {
      ctx.lineTo(wps[j].x, wps[j].y);
    }
    if (wps.length > 2) ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    for (let j = 0; j < wps.length; j++) {
      const a = wps[j];
      const b = wps[(j + 1) % wps.length];
      if (wps.length === 2 && j === 1) continue;

      ctx.fillStyle = 'rgba(244, 205, 118, 0.45)';
      ctx.beginPath();
      ctx.arc(a.x, a.y, 3.2, 0, Math.PI * 2);
      ctx.fill();

      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);
      ctx.strokeStyle = 'rgba(244, 205, 118, 0.48)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-4, -4);
      ctx.lineTo(3, 0);
      ctx.lineTo(-4, 4);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawExitBeacon(ctx, state) {
  const e = state.exit;
  const cx = e.x + e.w * 0.5;
  const cy = e.y + e.h * 0.5;
  const pulse = 0.86 + Math.sin(state.time * 4.2) * 0.14;
  const open = e.unlocked;

  ctx.save();
  const glowRad = open ? 132 * pulse : 88;
  const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, glowRad);
  if (open) {
    halo.addColorStop(0, 'rgba(32, 246, 168, 0.54)');
    halo.addColorStop(0.55, 'rgba(24, 212, 142, 0.24)');
    halo.addColorStop(1, 'rgba(18, 170, 114, 0.0)');
  } else {
    halo.addColorStop(0, 'rgba(36, 214, 152, 0.30)');
    halo.addColorStop(0.65, 'rgba(220, 168, 66, 0.12)');
    halo.addColorStop(1, 'rgba(20, 140, 100, 0.0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, glowRad, 0, Math.PI * 2);
  ctx.fill();

  drawRoundedRect(ctx, e.x, e.y, e.w, e.h, 8);
  ctx.fillStyle = open ? 'rgba(11, 66, 52, 0.92)' : 'rgba(17, 36, 40, 0.92)';
  ctx.fill();
  ctx.lineWidth = open ? 3.2 : 2.2;
  ctx.strokeStyle = open ? '#2af8b0' : '#43c99a';
  ctx.stroke();

  ctx.strokeStyle = open ? 'rgba(116, 255, 206, 0.78)' : 'rgba(104, 214, 174, 0.36)';
  ctx.lineWidth = 2.2;
  for (let row = -1; row <= 1; row++) {
    const ry = cy + row * 24;
    const shift = open ? ((state.time * 24) % 14) - 7 : 0;
    ctx.beginPath();
    ctx.moveTo(cx - 10 + shift, ry - 7);
    ctx.lineTo(cx + 2 + shift, ry);
    ctx.lineTo(cx - 10 + shift, ry + 7);
    ctx.stroke();
  }

  drawRoundedRect(ctx, e.x - 6, e.y - 26, e.w + 12, 22, 6);
  ctx.fillStyle = open ? '#1cf0a4' : 'rgba(12, 24, 34, 0.95)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = open ? '#b8ffe6' : '#35d69f';
  ctx.stroke();

  ctx.font = '800 13px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = open ? '#071b14' : '#58f5bf';
  ctx.fillText('EXIT', cx, e.y - 15);

  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.fillStyle = open ? '#7cffcf' : '#e6b868';
  ctx.fillText(open ? 'OPEN' : 'LOCKED', cx, e.y + e.h + 13);
  ctx.restore();
}

export function drawVisionCones(ctx, state) {
  for (let i = 0; i < state.guards.length; i++) {
    const g = state.guards[i];
    const poly = g.visionPoly;
    if (!poly || poly.length < 3) continue;

    const isAlert = g.state === 'alerted' || g.state === 'searching';
    const isSus = g.state === 'suspicious';

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let k = 1; k < poly.length; k++) {
      ctx.lineTo(poly[k].x, poly[k].y);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(g.x, g.y, 10, g.x, g.y, g.visionRange);
    if (isAlert) {
      grad.addColorStop(0, 'rgba(255, 62, 86, 0.58)');
      grad.addColorStop(0.55, 'rgba(255, 76, 62, 0.34)');
      grad.addColorStop(1, 'rgba(255, 52, 74, 0.12)');
    } else if (isSus) {
      grad.addColorStop(0, 'rgba(255, 146, 42, 0.54)');
      grad.addColorStop(0.55, 'rgba(255, 134, 38, 0.30)');
      grad.addColorStop(1, 'rgba(248, 122, 34, 0.10)');
    } else {
      grad.addColorStop(0, 'rgba(255, 210, 88, 0.44)');
      grad.addColorStop(0.6, 'rgba(246, 178, 56, 0.23)');
      grad.addColorStop(1, 'rgba(228, 152, 38, 0.08)');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = isAlert ? 2.5 : isSus ? 2.2 : 1.8;
    ctx.strokeStyle = isAlert
      ? PALETTE.coneAlertEdge
      : isSus
        ? PALETTE.coneSuspiciousEdge
        : PALETTE.conePatrolEdge;
    ctx.stroke();

    ctx.clip();
    ctx.strokeStyle = isAlert
      ? 'rgba(255, 165, 175, 0.32)'
      : isSus
        ? 'rgba(255, 206, 130, 0.28)'
        : 'rgba(255, 232, 158, 0.22)';
    ctx.lineWidth = 1.2;
    const scanR = (state.time * 95 + i * 70) % g.visionRange;
    ctx.beginPath();
    ctx.arc(g.x, g.y, scanR, g.facing - g.visionHalfAngle, g.facing + g.visionHalfAngle);
    ctx.stroke();
    ctx.restore();

    if (g.lastSeen && (g.state === 'searching' || g.state === 'alerted' || (g.state === 'suspicious' && !g.seesPlayer))) {
      const ls = g.lastSeen;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 112, 128, 0.46)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(ls.x, ls.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const pulse = 1 + Math.sin(state.time * 6) * 0.1;
      ctx.strokeStyle = '#ff6b7f';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(ls.x, ls.y, 17 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(255, 90, 114, 0.28)';
      ctx.beginPath();
      ctx.arc(ls.x, ls.y, 11, 0, Math.PI * 2);
      ctx.fill();

      drawRoundedRect(ctx, ls.x - 36, ls.y - 34, 72, 18, 5);
      ctx.fillStyle = 'rgba(32, 12, 20, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#ff6b7f';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.font = '800 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ff9aa8';
      ctx.fillText('LAST SEEN', ls.x, ls.y - 25);
      ctx.restore();
    }
  }
}

export function drawFootstepRipples(ctx, state) {
  ctx.save();
  for (let i = 0; i < state.ripples.length; i++) {
    const rp = state.ripples[i];
    const t = clamp(rp.life / rp.maxLife, 0, 1);
    const alpha = t * t;

    if (rp.kind === 'chime') {
      ctx.strokeStyle = `rgba(77, 245, 216, ${0.90 * alpha})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 220, 118, ${0.56 * alpha})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, Math.max(4, rp.r * 0.7), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (rp.kind === 'guard-alert') {
      ctx.strokeStyle = `rgba(255, 114, 128, ${0.74 * alpha})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (rp.kind === 'guard-step') {
      ctx.strokeStyle = `rgba(206, 228, 255, ${0.62 * alpha})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      if (rp.r > 20) {
        ctx.strokeStyle = `rgba(206, 228, 255, ${0.34 * alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r * 0.62, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (rp.kind === 'player-sprint') {
      ctx.strokeStyle = `rgba(255, 224, 140, ${0.76 * alpha})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = `rgba(146, 240, 218, ${0.44 * alpha})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawCoverAndWalls(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 16, 0.56)';
  for (let i = 4; i < state.walls.length; i++) {
    const w = state.walls[i];
    ctx.fillRect(w.x + 6, w.y + 8, w.w, w.h);
  }
  for (let i = 0; i < state.covers.length; i++) {
    const c = state.covers[i];
    drawRoundedRect(ctx, c.x + 6, c.y + 8, c.w, c.h, 6);
    ctx.fill();
  }
  ctx.restore();

  for (let i = 0; i < state.walls.length; i++) {
    const w = state.walls[i];
    ctx.fillStyle = PALETTE.wallCore;
    ctx.fillRect(w.x, w.y, w.w, w.h);

    if (i >= 4) {
      ctx.fillStyle = PALETTE.wallTop;
      ctx.fillRect(w.x + 2, w.y + 2, w.w - 4, w.h - 4);
      ctx.strokeStyle = PALETTE.wallHighlight;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(w.x + 2.5, w.y + 2.5, w.w - 5, w.h - 5);
      ctx.strokeStyle = 'rgba(212, 168, 86, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(w.x + 6, w.y + 6, w.w - 12, w.h - 12);
    }
  }

  ctx.strokeStyle = 'rgba(212, 172, 92, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(
    WORLD.playLeft,
    WORLD.playTop,
    WORLD.playRight - WORLD.playLeft,
    WORLD.playBottom - WORLD.playTop
  );

  for (let i = 0; i < state.covers.length; i++) {
    const c = state.covers[i];
    const isPlayerCover = state.player.nearCover === c;

    ctx.save();
    drawRoundedRect(ctx, c.x, c.y, c.w, c.h, 6);
    ctx.fillStyle = PALETTE.plinthBase;
    ctx.fill();
    ctx.lineWidth = isPlayerCover ? 2.8 : 1.8;
    ctx.strokeStyle = isPlayerCover ? '#4af6d2' : PALETTE.plinthHighlight;
    ctx.stroke();

    drawRoundedRect(ctx, c.x + 5, c.y + 5, c.w - 10, c.h - 10, 4);
    ctx.fillStyle = PALETTE.plinthTop;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = PALETTE.plinthBrass;
    ctx.stroke();

    const cx = c.x + c.w * 0.5;
    const cy = c.y + c.h * 0.5;
    if (c.kind === 'orrery') {
      const rOuter = Math.min(c.w, c.h) * 0.34;
      ctx.strokeStyle = 'rgba(246, 206, 114, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter * 0.58, 0, Math.PI * 2);
      ctx.stroke();
      const orbAng = state.time * 0.8;
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6cf4d8';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(orbAng) * rOuter, cy + Math.sin(orbAng) * rOuter, 3.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(130, 178, 232, 0.16)';
      ctx.fillRect(c.x + 10, c.y + 10, c.w - 20, c.h - 20);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(c.x + 14, c.y + c.h - 14);
      ctx.lineTo(c.x + Math.min(c.w - 14, 34), c.y + 14);
      ctx.stroke();
    }

    ctx.fillStyle = '#f2c86e';
    const corners = [
      [c.x + 8, c.y + 8],
      [c.x + c.w - 8, c.y + 8],
      [c.x + 8, c.y + c.h - 8],
      [c.x + c.w - 8, c.y + c.h - 8],
    ];
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(corners[k][0], corners[k][1], 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawRelicsAndLanterns(ctx, state) {
  for (let i = 0; i < state.lanterns.length; i++) {
    const l = state.lanterns[i];
    ctx.save();
    if (l.lit) {
      const halo = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 24);
      halo.addColorStop(0, 'rgba(255, 234, 154, 0.95)');
      halo.addColorStop(0.5, 'rgba(255, 176, 56, 0.35)');
      halo.addColorStop(1, 'rgba(255, 150, 30, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 24, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(120, 170, 235, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(l.x, l.y, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = '#252c3d';
    ctx.strokeStyle = l.lit ? '#ffd46e' : '#6c82a8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(l.x, l.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = l.lit ? '#fff2be' : '#4a5a78';
    ctx.beginPath();
    ctx.arc(l.x, l.y, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < state.relics.length; i++) {
    const r = state.relics[i];
    if (r.collected) continue;
    const pulse = 1 + Math.sin(state.time * 4.5 + i) * 0.12;

    ctx.save();
    const glow = ctx.createRadialGradient(r.x, r.y, 4, r.x, r.y, 38 * pulse);
    glow.addColorStop(0, 'rgba(255, 224, 118, 0.74)');
    glow.addColorStop(0.55, 'rgba(244, 184, 58, 0.24)');
    glow.addColorStop(1, 'rgba(244, 184, 58, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 38 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3b1c2e';
    ctx.strokeStyle = '#f6cc68';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.translate(r.x, r.y);
    ctx.rotate(state.time * 1.4);
    ctx.strokeStyle = '#fff0b2';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 9);
    ctx.stroke();
    ctx.fillStyle = '#ffe588';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.font = '800 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe38d';
    ctx.fillText('RELIC', r.x, r.y + 26);
    ctx.restore();
  }
}

export function drawEntities(ctx, state, input) {
  const p = state.player;

  if (state.mode === 'playing' && input?.mouse.active && p.chimesLeft > 0) {
    const dx = input.mouse.x - p.x;
    const dy = input.mouse.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 28) {
      const clamped = Math.min(d, PLAYER_CFG.chimeMaxRange);
      const tx = p.x + (dx / d) * clamped;
      const ty = p.y + (dy / d) * clamped;
      ctx.save();
      ctx.strokeStyle = 'rgba(77, 245, 216, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(tx, ty, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  for (let i = 0; i < state.guards.length; i++) {
    const g = state.guards[i];
    if (g.awareness < 0.18) continue;
    const ang = Math.atan2(g.y - p.y, g.x - p.x);
    const span = 0.22 + g.awareness * 0.42;
    ctx.save();
    ctx.strokeStyle =
      g.state === 'alerted' || g.state === 'searching'
        ? 'rgba(255, 74, 98, 0.92)'
        : 'rgba(255, 168, 66, 0.88)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, ang - span, ang + span);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  if (p.stealthStatus === 'HIDDEN') {
    ctx.strokeStyle = 'rgba(56, 242, 200, 0.74)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (p.stealthStatus === 'EXPOSED') {
    ctx.strokeStyle = 'rgba(255, 206, 94, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(4, 8, 16, 0.65)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 4, 14, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(p.x, p.y);
  ctx.rotate(p.facing);
  const scale = p.crouching ? 0.92 : 1.04;
  ctx.scale(scale, scale);

  ctx.fillStyle = PALETTE.playerCloak;
  ctx.strokeStyle = PALETTE.playerTrim;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(13, 0);
  ctx.quadraticCurveTo(4, -13, -12, -10);
  ctx.lineTo(-15, 0);
  ctx.lineTo(-12, 10);
  ctx.quadraticCurveTo(4, 13, 13, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.playerHood;
  ctx.beginPath();
  ctx.arc(2, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0c2328';
  ctx.beginPath();
  ctx.arc(4.5, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (p.stealthStatus === 'HIDDEN' || p.stealthStatus === 'EXPOSED') {
    ctx.save();
    const isHidden = p.stealthStatus === 'HIDDEN';
    const label = isHidden ? 'HIDDEN' : 'LIT';
    const bw = isHidden ? 52 : 34;
    drawRoundedRect(ctx, p.x - bw * 0.5, p.y - 34, bw, 16, 5);
    ctx.fillStyle = isHidden ? 'rgba(9, 34, 38, 0.94)' : 'rgba(46, 30, 10, 0.94)';
    ctx.fill();
    ctx.strokeStyle = isHidden ? '#3cf2c8' : '#ffcb5e';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.font = '800 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isHidden ? '#6cf9dc' : '#ffe088';
    ctx.fillText(label, p.x, p.y - 26);
    ctx.restore();
  }

  for (let i = 0; i < state.guards.length; i++) {
    const g = state.guards[i];
    const isAlert = g.state === 'alerted' || g.state === 'searching';
    const isSus = g.state === 'suspicious';

    ctx.save();
    ctx.fillStyle = 'rgba(4, 8, 16, 0.68)';
    ctx.beginPath();
    ctx.arc(g.x + 2, g.y + 4, 16.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isAlert ? '#ff586e' : isSus ? '#ffaa4a' : '#f4cf74';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(g.x, g.y, 17, 0, Math.PI * 2);
    ctx.stroke();

    ctx.translate(g.x, g.y);
    ctx.rotate(g.facing);

    ctx.fillStyle = PALETTE.guardMantle;
    ctx.strokeStyle = '#ffd584';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-1, 0, 11.5, 14.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isAlert ? '#ff5d73' : '#ffe188';
    ctx.beginPath();
    ctx.moveTo(17, 0);
    ctx.lineTo(9, -6);
    ctx.lineTo(9, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.guardHelmet;
    ctx.strokeStyle = '#472c0c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.guardBrass;
    ctx.beginPath();
    ctx.arc(-2, -2.5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (g.awareness >= 0.16 || g.state !== 'patrol') {
      const gx = g.x;
      const gy = g.y - 31;
      ctx.save();
      ctx.fillStyle = 'rgba(11, 16, 28, 0.94)';
      ctx.beginPath();
      ctx.arc(gx, gy, 12.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx, gy, 11, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isAlert ? '#ff4d64' : '#ff9f38';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(gx, gy, 11, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * clamp(g.awareness, 0.15, 1));
      ctx.stroke();

      ctx.font = '900 14px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isAlert ? '#ff7c8d' : '#ffd17a';
      ctx.fillText(isAlert ? '!' : '?', gx, gy + 0.5);
      ctx.restore();
    }
  }
}

export function drawChimeAndEffects(ctx, state) {
  for (let i = 0; i < state.chimes.length; i++) {
    const c = state.chimes[i];
    ctx.save();
    if (!c.landed) {
      const arcHeight = Math.sin(clamp(c.t, 0, 1) * Math.PI) * 34;
      ctx.strokeStyle = 'rgba(77, 245, 216, 0.58)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(c.startX, c.startY);
      ctx.quadraticCurveTo(
        (c.startX + c.targetX) * 0.5,
        (c.startY + c.targetY) * 0.5 - 38,
        c.targetX,
        c.targetY
      );
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffe38c';
      ctx.strokeStyle = '#57f6dc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y - arcHeight, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      const pulse = 1 + Math.sin(state.time * 12) * 0.16;
      ctx.fillStyle = '#ffe38c';
      ctx.strokeStyle = '#57f6dc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 5.5 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  for (let i = 0; i < state.particles.length; i++) {
    const pt = state.particles[i];
    const alpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < state.floatingTags.length; i++) {
    const tag = state.floatingTags[i];
    const alpha = clamp(tag.life / tag.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha * 1.4);
    ctx.font = '800 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(tag.text).width + 14;
    drawRoundedRect(ctx, tag.x - w * 0.5, tag.y - 9, w, 18, 5);
    ctx.fillStyle = 'rgba(10, 16, 28, 0.90)';
    ctx.fill();
    ctx.strokeStyle = tag.color;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = tag.color;
    ctx.fillText(tag.text, tag.x, tag.y);
    ctx.restore();
  }
}

export function renderFrame(ctx, state, input) {
  ctx.clearRect(0, 0, WORLD.width, WORLD.height);
  drawArchitecturalFloor(ctx, state);
  drawShadowAndLanterns(ctx, state);
  drawPatrolRoutes(ctx, state);
  drawExitBeacon(ctx, state);
  drawVisionCones(ctx, state);
  drawFootstepRipples(ctx, state);
  drawCoverAndWalls(ctx, state);
  drawRelicsAndLanterns(ctx, state);
  drawEntities(ctx, state, input);
  drawChimeAndEffects(ctx, state);
}
