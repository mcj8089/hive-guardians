/* =========================================================================
   effects.js — 弹体绘制与粒子特效系统
   -------------------------------------------------------------------------
   弹体：蜂蜜弹（普通 / 蓄力大弹，带拖尾与高光）、荆棘炸弹、甲虫棘刺。
   特征粒子：蜂蜜溅射、虫群爆裂（含飞旋的翅膀碎片）、荆棘爆炸
   （火光 + 烟团 + 火花）、花瓣飞散、金粉闪耀、飘分数字。
   ========================================================================= */

import { rand, clamp, lerp } from "../core/utils.js";
import {
  fillLin, fillRad, stroke, ellipsePath, dropPath, specHighlight,
  glowDot, starPath, petalPath, shadeColor,
} from "./painter.js";

/* ------------------------------------------------------------ 弹体绘制 */

export function drawHoneyBlob(ctx, b, t) {
  ctx.save();
  ctx.translate(b.x, b.y);
  const r = b.radius;
  const squash = 1 + Math.sin(t * 14 + b.seed) * 0.06;
  /* 拖尾 */
  const tl = clamp(Math.hypot(b.vx, b.vy) / 60, 0, 1) * r * 2.4;
  if (tl > 4) {
    ctx.save();
    ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI);
    fillLin(ctx, 0, 0, tl, 0, [[0, "rgba(255,210,63,0.55)"], [1, "rgba(255,210,63,0)"]], () => {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.55);
      ctx.quadraticCurveTo(tl, 0, 0, r * 0.55);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }
  /* 蓄力弹带辉光 */
  if (b.charged) glowDot(ctx, 0, 0, r * 2.6, "rgba(255,214,80,0.6)", 0.9);
  /* 本体（不规则摇曳的蜜团） */
  ctx.save();
  ctx.scale(squash, 1 / squash);
  ctx.rotate(Math.sin(t * 6 + b.seed) * 0.14);
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (Math.PI * 2 * i) / 9;
    const rr = r * (0.92 + 0.1 * Math.sin(a * 3 + t * 5 + b.seed));
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.quadraticCurveTo(Math.cos(a - 0.3) * r * 1.02, Math.sin(a - 0.3) * r * 1.02, px, py);
  }
  ctx.closePath();
  fillRad(ctx, -r * 0.3, -r * 0.35, 1, r * 1.15, [[0, "#fff6d0"], [0.4, "#ffd23f"], [0.85, "#eda419"], [1, "#c9820e"]], () => ctx.fill());
  stroke(ctx, "rgba(140,84,10,0.9)", 2);
  ctx.restore();
  specHighlight(ctx, -r * 0.34, -r * 0.4, r * 0.26, r * 0.15, -0.6, 0.9);
  ctx.restore();
}

export function drawThornBomb(ctx, b, t) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.rot);
  const r = b.radius;
  glowDot(ctx, 0, 0, r * 2.2, "rgba(255,90,40," + (0.3 + 0.2 * Math.sin(t * 10 + b.seed)) + ")", 1);
  /* 荆棘球体 */
  fillRad(ctx, -r * 0.25, -r * 0.25, 1, r, [[0, "#9cc45e"], [0.55, "#5d8a30"], [1, "#35521a"]], () => {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
  });
  /* 尖刺 */
  ctx.fillStyle = "#4a7022";
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + b.seed;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.24) * r * 0.75, Math.sin(a - 0.24) * r * 0.75);
    ctx.lineTo(Math.cos(a) * r * 1.28, Math.sin(a) * r * 1.28);
    ctx.lineTo(Math.cos(a + 0.24) * r * 0.75, Math.sin(a + 0.24) * r * 0.75);
    ctx.closePath();
    ctx.fill();
  }
  stroke(ctx, "#22370f", 2);
  /* 危险光核闪烁 */
  glowDot(ctx, 0, 0, r * 0.9, "rgba(255,120,40," + (0.5 + 0.4 * Math.sin(t * 12 + b.seed)) + ")", 1);
  specHighlight(ctx, -r * 0.3, -r * 0.35, r * 0.2, r * 0.12, -0.5, 0.7);
  ctx.restore();
}

export function drawSpike(ctx, b, t) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
  fillLin(ctx, 0, -10, 0, 10, [[0, "#ffe08a"], [0.5, "#c9a04c"], [1, "#8a6a24"]], () => {
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(5, 6);
    ctx.quadraticCurveTo(0, 11, -5, 6);
    ctx.closePath();
    ctx.fill();
  });
  stroke(ctx, "#5b4212", 1.6);
  ctx.restore();
}

/* ------------------------------------------------------------ 粒子系统 */

const POOL = [];

function spawn(props) {
  const p = Object.assign({
    x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, age: 0,
    size: 6, rot: 0, vr: 0, drag: 0.99, kind: "puff",
    color: "#ffd23f", color2: null, alpha: 1, data: null,
  }, props);
  POOL.push(p);
  return p;
}

export function clearParticles() {
  POOL.length = 0;
}

/* 蜂蜜溅射（命中点） */
export function honeySplash(x, y, big = false) {
  const n = big ? 14 : 8;
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2);
    const sp = rand(60, big ? 260 : 170);
    spawn({
      kind: "honey", x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      g: 620, life: rand(0.5, 0.9), size: rand(3, big ? 9 : 6),
      color: ["#ffd23f", "#ffdf7e", "#eda419"][i % 3],
    });
  }
  for (let i = 0; i < (big ? 6 : 3); i++) {
    spawn({
      kind: "glow", x, y, life: 0.35, size: rand(14, big ? 34 : 22),
      color: "rgba(255,220,120,0.7)", vy: -10,
    });
  }
}

/* 虫子爆裂：烟团 + 碎屑 + 旋转小翅膀 + 星光 */
export function bugBurst(x, y, color, big = false) {
  for (let i = 0; i < (big ? 10 : 6); i++) {
    spawn({
      kind: "puff", x: x + rand(-6, 6), y: y + rand(-6, 6),
      vx: rand(-70, 70), vy: rand(-90, 10), g: -40,
      life: rand(0.4, 0.75), size: rand(8, 16), color: "rgba(245,240,225,0.75)",
      drag: 0.94,
    });
  }
  for (let i = 0; i < (big ? 12 : 7); i++) {
    const a = rand(0, Math.PI * 2);
    spawn({
      kind: "shard", x, y,
      vx: Math.cos(a) * rand(80, 240), vy: Math.sin(a) * rand(80, 240) - 40,
      g: 500, life: rand(0.5, 0.9), size: rand(3, 6),
      rot: rand(0, 6.3), vr: rand(-9, 9),
      color: i % 2 ? color : "#3d2b14",
    });
  }
  /* 两片旋转飘落的小翅膀 */
  for (let i = 0; i < 2; i++) {
    spawn({
      kind: "wing", x, y,
      vx: rand(-50, 50), vy: rand(-120, -40), g: 130,
      life: rand(0.8, 1.3), size: rand(7, 11),
      rot: rand(0, 6.3), vr: rand(-6, 6), drag: 0.985,
    });
  }
  for (let i = 0; i < 5; i++) {
    spawn({
      kind: "spark", x, y,
      vx: rand(-160, 160), vy: rand(-160, 60), g: 300,
      life: rand(0.25, 0.5), size: rand(2, 3.5), color: "#fff3c4",
    });
  }
}

/* 荆棘炸弹爆炸（地面/空中）：火光 + 冲击环 + 烟 + 火花 */
export function bombBlast(x, y) {
  spawn({ kind: "ring", x, y, life: 0.4, size: 12, growth: 320, color: "rgba(255,160,60,0.8)" });
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 + rand(-0.3, 0.3);
    spawn({
      kind: "fire", x, y,
      vx: Math.cos(a) * rand(90, 200), vy: Math.sin(a) * rand(90, 200) - 40,
      life: rand(0.3, 0.55), size: rand(12, 22), drag: 0.9,
    });
  }
  for (let i = 0; i < 8; i++) {
    spawn({
      kind: "puff", x: x + rand(-8, 8), y: y + rand(-8, 8),
      vx: rand(-60, 60), vy: rand(-100, -20), g: -60,
      life: rand(0.6, 1.1), size: rand(12, 24), color: "rgba(90,80,70,0.65)",
      drag: 0.95,
    });
  }
  for (let i = 0; i < 12; i++) {
    const a = rand(0, Math.PI * 2);
    spawn({
      kind: "spark", x, y,
      vx: Math.cos(a) * rand(150, 340), vy: Math.sin(a) * rand(150, 340) - 60,
      g: 420, life: rand(0.3, 0.6), size: rand(2, 4),
      color: i % 2 ? "#ffb347" : "#fff3c4",
    });
  }
}

/* 炮口烟与蜜滴 */
export function muzzlePuff(x, y, aim) {
  for (let i = 0; i < 5; i++) {
    const a = aim + rand(-0.5, 0.5);
    spawn({
      kind: "puff", x, y,
      vx: Math.cos(a) * rand(60, 140), vy: Math.sin(a) * rand(60, 140),
      life: rand(0.3, 0.5), size: rand(6, 12), color: "rgba(255,240,200,0.6)",
      drag: 0.92,
    });
  }
}

/* 补给拾取：花瓣 + 光环 + 露珠碎光 */
export function pickupBurst(x, y, color) {
  spawn({ kind: "ring", x, y, life: 0.45, size: 8, growth: 260, color: "rgba(255,255,255,0.75)" });
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 + rand(-0.2, 0.2);
    spawn({
      kind: "petal", x, y,
      vx: Math.cos(a) * rand(70, 160), vy: Math.sin(a) * rand(70, 160) - 60,
      g: 320, life: rand(0.6, 1.0), size: rand(7, 12),
      rot: rand(0, 6.3), vr: rand(-7, 7), color,
    });
  }
  for (let i = 0; i < 8; i++) {
    spawn({
      kind: "spark", x, y,
      vx: rand(-140, 140), vy: rand(-180, -20), g: 260,
      life: rand(0.3, 0.7), size: rand(2, 3.6), color: "#ffffff",
    });
  }
}

/* 金粉（连击时炮台周身闪耀） */
export function goldSparkle(x, y) {
  spawn({
    kind: "spark", x: x + rand(-40, 40), y: y + rand(-50, 10),
    vx: rand(-20, 20), vy: rand(-70, -30), g: -20,
    life: rand(0.5, 0.9), size: rand(1.6, 3), color: "#ffe08a",
  });
}

/* 飘分数字 */
export function scorePopup(x, y, text, color = "#fff", big = false) {
  spawn({
    kind: "score", x, y, vy: -64, life: 0.95,
    color, data: text, size: big ? 30 : 20, drag: 0.985,
  });
}

/* 更新与绘制所有粒子 */
export function updateParticles(dt) {
  for (let i = POOL.length - 1; i >= 0; i--) {
    const p = POOL[i];
    p.age += dt;
    if (p.age >= p.life) {
      POOL.splice(i, 1);
      continue;
    }
    p.vy += (p.g || 0) * dt;
    if (p.drag) {
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.vr) p.rot += p.vr * dt;
    if (p.growth) p.size += p.growth * dt;
  }
}

export function drawParticles(ctx, t) {
  for (const p of POOL) {
    const k = 1 - p.age / p.life; /* 剩余生命比例 */
    ctx.save();
    ctx.globalAlpha = clamp(k * 1.4, 0, 1) * (p.alpha || 1);
    switch (p.kind) {
      case "puff": {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.6 + 0.6 * (1 - k)), 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "glow":
        glowDot(ctx, p.x, p.y, p.size * (0.6 + 0.8 * (1 - k)), p.color, 1);
        break;
      case "honey": {
        const sq = clamp(Math.abs(p.vy) / 300, 0, 0.5);
        ctx.translate(p.x, p.y);
        ctx.scale(1 - sq * 0.4, 1 + sq);
        fillRad(ctx, 0, 0, 0.5, p.size, [[0, "#fff0b0"], [0.6, p.color], [1, shadeColor(p.color, -60)]], () => {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * (0.5 + 0.5 * k), 0, Math.PI * 2);
          ctx.fill();
        });
        break;
      }
      case "shard": {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        rrPathLocal(ctx, -p.size / 2, -p.size / 4, p.size, p.size / 2, p.size / 4);
        ctx.fill();
        break;
      }
      case "wing": {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot + Math.sin(t * 20) * 0.4);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(p.size, -p.size * 0.8, p.size * 1.6, -p.size * 0.2, p.size * 1.2, p.size * 0.3);
        ctx.bezierCurveTo(p.size * 0.7, p.size * 0.55, p.size * 0.2, p.size * 0.35, 0, 0);
        ctx.fillStyle = "rgba(230,245,255,0.8)";
        ctx.fill();
        stroke(ctx, "rgba(150,190,215,0.7)", 1);
        break;
      }
      case "fire": {
        glowDot(ctx, p.x, p.y, p.size * (0.7 + (1 - k)), "rgba(255," + Math.round(120 + 100 * k) + ",40,0.85)", 1);
        break;
      }
      case "spark": {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.stroke();
        break;
      }
      case "ring": {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 + 4 * k;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case "petal": {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        petalPath(ctx, 0, 0, p.size, p.size * 0.44, 0);
        ctx.fillStyle = p.color;
        ctx.fill();
        stroke(ctx, "rgba(60,34,4,0.4)", 1);
        break;
      }
      case "score": {
        ctx.font = "800 " + p.size + "px 'Baloo 2', 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(40,24,4,0.85)";
        ctx.strokeText(p.data, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.data, p.x, p.y);
        break;
      }
    }
    ctx.restore();
  }
}

function rrPathLocal(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function particleCount() {
  return POOL.length;
}
