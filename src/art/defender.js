/* =========================================================================
   defender.js — 向日葵蜂蜜炮（玩家单位）
   -------------------------------------------------------------------------
   组成：双木轮底盘 + 铆接黄铜锅炉 + 向日葵旋转炮塔 + 滴蜜炮管 +
   背挂蜜罐 + 花瓣护盾环。炮塔整体随瞄准角旋转，花瓣外圈轮辐转动，
   轮子按移动方向滚动，蓄力时炮口凝出蜂蜜球。
   ========================================================================= */

import {
  fillLin, fillRad, stroke, ellipsePath, petalPath, groundShadow,
  specHighlight, fuzz, glowDot, shadeColor, rrPath,
} from "./painter.js";

const PETAL_GOLD = ["#ffe08a", "#ffc93c", "#f7a51b"];
const BRASS = ["#e8c477", "#c9963f", "#96682a"];
const WOOD = ["#a8743d", "#8a5a28", "#6b4419"];

/* 以炮塔支点为原点绘制向日葵头 + 炮管 */
function drawTurret(ctx, aim, recoil, charge, firePulse, t) {
  ctx.save();
  ctx.rotate(0); /* 炮塔整体不倾斜，只有炮管与花瓣圈旋转 */
  const back = -recoil * 9;

  /* ---- 花瓣外圈（随炮管角度旋转） ---- */
  ctx.save();
  ctx.rotate(aim + Math.PI / 2);
  ctx.translate(0, back * 0.4);
  const petalW = 15;
  for (let ring = 0; ring < 2; ring++) {
    const count = ring === 0 ? 13 : 9;
    const len = ring === 0 ? 56 : 42;
    const rotOff = ring === 0 ? t * 0.25 : t * 0.25 + Math.PI / count;
    for (let i = 0; i < count; i++) {
      const a = rotOff + (Math.PI * 2 * i) / count;
      petalPath(ctx, 0, 0, len, petalW - ring * 2.5, a);
      const shade = Math.cos(a) * 0.5 + 0.5; /* 上亮下暗 */
      fillLin(ctx, Math.cos(a) * len, Math.sin(a) * len - 20, Math.cos(a) * len, Math.sin(a) * len + 20,
        [[0, shadeColor(PETAL_GOLD[1 + (shade > 0.5 ? 0 : 1)], 18)], [1, shadeColor(PETAL_GOLD[2], -8)]],
        () => ctx.fill());
      stroke(ctx, "rgba(122,74,18,0.85)", 2);
      /* 花瓣中脉 */
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(len * 0.72, 0);
      ctx.strokeStyle = "rgba(255,240,190,0.5)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();

  /* ---- 花心圆盘（花瓣根部） ---- */
  fillRad(ctx, -4, -6, 4, 34, [[0, "#c98f3f"], [0.55, "#a06a24"], [1, "#7a4a12"]], () => {
    ctx.beginPath();
    ctx.arc(0, 0, 33, 0, Math.PI * 2);
    ctx.fill();
  });
  /* 螺旋籽纹 */
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = "rgba(74,44,7,0.55)";
  ctx.lineWidth = 2.2;
  for (let s = 0; s < 3; s++) {
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 4.6; a += 0.18) {
      const r = 4 + a * (4.6 + s * 0.8) * 0.62;
      const px = Math.cos(a + s * 2.1) * r;
      const py = Math.sin(a + s * 2.1) * r;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
  stroke(ctx, "#5b3a17", 3);
  specHighlight(ctx, -12, -14, 12, 7, -0.6, 0.4);

  /* ---- 炮管（黄铜管 + 蜂蜜滴挂） ---- */
  ctx.save();
  ctx.rotate(aim);
  ctx.translate(back, 0);
  const L = 88;
  /* 管身 */
  fillLin(ctx, 0, -13, 0, 13, [[0, BRASS[0]], [0.42, BRASS[1]], [0.62, shadeColor(BRASS[2], 14)], [1, shadeColor(BRASS[2], -10)]], () => {
    rrPath(ctx, -6, -13, L + 10, 26, 12);
    ctx.fill();
  });
  stroke(ctx, "#5b3a17", 2.5);
  /* 加箍 */
  [16, 46, 74].forEach((bx) => {
    fillLin(ctx, bx, -14, bx, 14, [[0, "#f0d494"], [0.5, "#b98434"], [1, "#7a521c"]], () => {
      rrPath(ctx, bx, -14.5, 9, 29, 4);
      ctx.fill();
    });
    stroke(ctx, "rgba(74,44,7,0.8)", 1.6);
  });
  /* 炮口圈 */
  fillRad(ctx, L + 2, 0, 2, 16, [[0, "#ffe08a"], [0.6, "#c9963f"], [1, "#7a521c"]], () => {
    ellipsePath(ctx, L + 2, 0, 8, 15);
    ctx.fill();
  });
  stroke(ctx, "#5b3a17", 2.2);
  /* 管身高光 */
  ctx.save();
  rrPath(ctx, -6, -13, L + 10, 26, 12);
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  rrPath(ctx, 0, -10, L, 6, 3);
  ctx.fill();
  ctx.restore();
  /* 炮口蜂蜜 */
  if (charge > 0 || firePulse > 0) {
    const grow = Math.max(charge, firePulse);
    const r = 4 + grow * 15;
    glowDot(ctx, L + 12, 0, r * 2.4, "rgba(255,214,80,0.55)", 0.85);
    fillRad(ctx, L + 12, 0, 1, r, [[0, "#fff3c4"], [0.55, "#ffd23f"], [1, "#e8961f"]], () => {
      ctx.beginPath();
      ctx.arc(L + 12, 0, r, 0, Math.PI * 2);
      ctx.fill();
    });
    stroke(ctx, "rgba(140,84,10,0.9)", 2);
    /* 蓄满时的小气泡与滴落 */
    if (charge > 0.9) {
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(L + 8, -r * 0.35, r * 0.22, 0, Math.PI * 2);
      ctx.arc(L + 15, r * 0.3, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.restore();
}

/* 单只木轮 */
function drawWheel(ctx, x, y, r, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(phase);
  /* 轮胎 */
  fillRad(ctx, 0, 0, r * 0.4, r, [[0, "#5b4126"], [0.72, "#3d2b14"], [1, "#2c1d0c"]], () => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  });
  /* 胎面抓地图块 */
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "rgba(20,12,4,0.6)";
  for (let i = 0; i < 10; i++) {
    ctx.save();
    ctx.rotate((Math.PI * 2 * i) / 10);
    rrPath(ctx, -3.4, -r + 1, 6.8, 6, 2.4);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  /* 轮盘木面 */
  fillRad(ctx, -r * 0.25, -r * 0.25, 2, r * 0.8, [[0, WOOD[0]], [0.7, WOOD[1]], [1, WOOD[2]]], () => {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
  });
  /* 轮辐 */
  ctx.strokeStyle = "#6b4419";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((Math.PI * 2 * i) / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.72, 0);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,226,160,0.35)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(2, -1.5);
    ctx.lineTo(r * 0.68, -1.5);
    ctx.stroke();
    ctx.strokeStyle = "#6b4419";
    ctx.lineWidth = 4.5;
    ctx.restore();
  }
  /* 轮辋内缘 */
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  stroke(ctx, "#4a2f12", 3);
  /* 轮毂 */
  fillRad(ctx, -1.5, -1.5, 1, 8.5, [[0, "#ffe08a"], [0.6, "#c9963f"], [1, "#7a521c"]], () => {
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  });
  stroke(ctx, "#4a2f12", 2);
  ctx.fillStyle = "#5b3a17";
  ctx.beginPath();
  ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* 背挂蜜罐 */
function drawHoneyPot(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  fillLin(ctx, 0, -16, 0, 16, [[0, "#d9a441"], [0.5, "#b97f24"], [1, "#8a5a14"]], () => {
    ctx.beginPath();
    ctx.moveTo(-13, -12);
    ctx.bezierCurveTo(-16, 2, -12, 14, 0, 15);
    ctx.bezierCurveTo(12, 14, 16, 2, 13, -12);
    ctx.closePath();
    ctx.fill();
  });
  stroke(ctx, "#5b3a17", 2.4);
  /* 罐箍与标签 */
  ctx.fillStyle = "rgba(74,44,7,0.35)";
  rrPath(ctx, -12, -4, 24, 5, 2.5);
  ctx.fill();
  fillLin(ctx, -8, -8, -8, 0, [[0, "#fff3c4"], [1, "#ffd66b"]], () => {
    rrPath(ctx, -8, -9, 16, 9, 3);
    ctx.fill();
  });
  stroke(ctx, "rgba(74,44,7,0.7)", 1.4);
  /* 溢出的蜂蜜沿罐壁滴落 */
  fillLin(ctx, 6, 10, 6, 24, [[0, "#ffd23f"], [1, "#e8961f"]], () => {
    ctx.beginPath();
    ctx.moveTo(5, 8);
    ctx.quadraticCurveTo(9, 16, 7, 22);
    ctx.quadraticCurveTo(5.6, 25, 4.4, 22);
    ctx.quadraticCurveTo(3, 15, 2.6, 9);
    ctx.closePath();
    ctx.fill();
  });
  specHighlight(ctx, -5, -4, 3.4, 6.5, 0.12, 0.5);
  ctx.restore();
}

/* 花瓣护盾环 */
function drawShieldRing(ctx, r, t, shieldT) {
  const fade = Math.min(1, shieldT * 2);
  ctx.save();
  ctx.globalAlpha = fade * 0.9;
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = t * 0.9 + (Math.PI * 2 * i) / n;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r * 0.86;
    petalPath(ctx, px, py, 17, 7, a + Math.PI / 2);
    fillLin(ctx, px - 10, py - 10, px + 10, py + 10, [[0, "rgba(180,240,255,0.85)"], [1, "rgba(90,180,255,0.6)"]], () => ctx.fill());
    stroke(ctx, "rgba(50,120,200,0.7)", 1.5);
  }
  ctx.globalAlpha = fade * 0.35;
  glowDot(ctx, 0, -6, r * 0.9, "rgba(140,210,255,0.8)", 1);
  ctx.restore();
}

/**
 * 绘制蜂蜜炮整机
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} s {x, groundY, aim, wheelPhase, recoil, charge, firePulse, t, shieldT, hurt, moveDir}
 */
export function drawCannon(ctx, s) {
  const { x, groundY, aim, wheelPhase, recoil, charge, firePulse, t, shieldT = 0, hurt = 0 } = s;
  const baseY = groundY;

  /* 地面阴影 */
  groundShadow(ctx, x, baseY + 3, 64, 12, 0.3);

  /* 护盾（最外层，画在机身后） */
  if (shieldT > 0) drawShieldRing(ctx, 72, t, shieldT);

  /* ---- 轮子 ---- */
  const wy = baseY - 24;
  drawWheel(ctx, x - 40, wy, 24, wheelPhase);
  drawWheel(ctx, x + 40, wy, 24, wheelPhase);

  /* ---- 底盘（木梁） ---- */
  fillLin(ctx, x - 52, wy - 14, x - 52, wy + 4, [[0, WOOD[0]], [0.5, WOOD[1]], [1, WOOD[2]]], () => {
    rrPath(ctx, x - 52, wy - 15, 104, 17, 7);
    ctx.fill();
  });
  stroke(ctx, "#4a2f12", 2.4);
  /* 木纹 */
  ctx.save();
  rrPath(ctx, x - 52, wy - 15, 104, 17, 7);
  ctx.clip();
  ctx.strokeStyle = "rgba(60,38,14,0.5)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 50, wy - 11 + i * 5);
    ctx.quadraticCurveTo(x + Math.sin(i * 3) * 20, wy - 13 + i * 5, x + 50, wy - 10 + i * 5);
    ctx.stroke();
  }
  ctx.restore();

  /* 车轴装饰 */
  fillRad(ctx, x, wy, 1, 9, [[0, "#ffe08a"], [0.6, "#c9963f"], [1, "#7a521c"]], () => {
    ctx.beginPath();
    ctx.arc(x, wy, 8.5, 0, Math.PI * 2);
    ctx.fill();
  });
  stroke(ctx, "#4a2f12", 2);

  /* ---- 蜜罐（背后） ---- */
  drawHoneyPot(ctx, x - 46, wy - 34);

  /* ---- 锅炉机身 ---- */
  const by = wy - 34;
  fillRad(ctx, x - 8, by - 16, 6, 42, [[0, "#f6e3b0"], [0.45, "#d9b06a"], [0.8, "#b98434"], [1, "#8a5a20"]], () => {
    ctx.beginPath();
    ctx.moveTo(x - 30, wy - 8);
    ctx.quadraticCurveTo(x - 36, by - 18, x - 16, by - 26);
    ctx.quadraticCurveTo(x, by - 32, x + 16, by - 26);
    ctx.quadraticCurveTo(x + 36, by - 18, x + 30, wy - 8);
    ctx.closePath();
    ctx.fill();
  });
  stroke(ctx, "#5b3a17", 2.6);
  /* 铆钉两排 */
  ctx.fillStyle = "#8a5a20";
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 12, by - 2 + Math.abs(i) * 2.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,235,180,0.7)";
    ctx.beginPath();
    ctx.arc(x + i * 12 - 0.7, by - 2.7 + Math.abs(i) * 2.5, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8a5a20";
  }
  /* 机身高光 */
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 30, wy - 8);
  ctx.quadraticCurveTo(x - 36, by - 18, x - 16, by - 26);
  ctx.quadraticCurveTo(x, by - 32, x + 16, by - 26);
  ctx.quadraticCurveTo(x + 36, by - 18, x + 30, wy - 8);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.beginPath();
  ctx.ellipse(x - 10, by - 14, 18, 8, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  /* 压力表 */
  ctx.save();
  ctx.translate(x + 22, by - 4);
  fillRad(ctx, 0, 0, 1, 8, [[0, "#fffdf4"], [1, "#e8d4a0"]], () => {
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  stroke(ctx, "#7a521c", 2);
  ctx.strokeStyle = "#c26e12";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, 1);
  ctx.lineTo(Math.cos(-1.1) * 5, Math.sin(-1.1) * 5);
  ctx.stroke();
  ctx.restore();

  /* ---- 叶片装饰（机身两侧） ---- */
  for (const side of [-1, 1]) {
    petalPath(ctx, x + side * 27, by + 6, 17, 7.5, side > 0 ? -0.5 : Math.PI + 0.5);
    fillLin(ctx, x, by, x + side * 20, by + 12, [[0, "#7ec850"], [1, "#4c922a"]], () => ctx.fill());
    stroke(ctx, "#39701d", 1.6);
    ctx.save();
    ctx.translate(x + side * 27, by + 6);
    ctx.rotate(side > 0 ? -0.5 : Math.PI + 0.5);
    ctx.strokeStyle = "rgba(46,94,22,0.8)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.lineTo(13, 0);
    ctx.stroke();
    ctx.restore();
  }

  /* ---- 炮塔（向日葵 + 炮管） ---- */
  ctx.save();
  ctx.translate(x, by - 34);
  ctx.save();
  if (hurt > 0) {
    ctx.globalAlpha = 0.85;
  }
  drawTurret(ctx, aim, recoil, charge, firePulse, t);
  ctx.restore();
  /* 受击闪红 */
  if (hurt > 0) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = "rgba(255,60,40," + hurt * 0.55 + ")";
    ctx.beginPath();
    ctx.arc(0, 0, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.restore();

  /* 双倍蜂蜜时炮塔泛金光 */
  if (s.doubleT > 0) {
    glowDot(ctx, x, by - 40, 60, "rgba(255,214,80,0.5)", 0.4 + 0.2 * Math.sin(t * 6));
  }
}
