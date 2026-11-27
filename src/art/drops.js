/* =========================================================================
   drops.js — 蒲公英降落伞补给
   -------------------------------------------------------------------------
   上方蒲公英种团（绒毛簇），垂下弯曲伞绳，吊着一颗类型色的露珠，
   露珠内绘对应符号（花蜜滴 / 双倍滴 / 花瓣盾 / 心形蜂王浆 / 时钟籽 /
   金花粉星）。摆动为钟摆运动。
   ========================================================================= */

import {
  fillLin, fillRad, stroke, ellipsePath, dropPath, specHighlight,
  glowDot, starPath, shadeColor,
} from "./painter.js";

const GLYPHS = {
  nectar: "drop",
  double: "x2",
  shield: "petal",
  jelly: "heart",
  sunseed: "clock",
  pollen: "star",
};

function seedPuff(ctx, x, y, r, t) {
  /* 蒲公英种团：中心小盘 + 一圈带绒毛冠的种子 */
  fillRad(ctx, x, y, 1, r * 0.5, [[0, "#e8d9a0"], [0.7, "#c9b06c"], [1, "#a08b4c"]], () => {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  });
  stroke(ctx, "#8a743a", 1.6);
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.sin(t * 0.8 + i) * 0.04;
    const tipX = x + Math.cos(a) * r;
    const tipY = y + Math.sin(a) * r;
    /* 伞柄 */
    ctx.strokeStyle = "rgba(240,230,200,0.9)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.36, y + Math.sin(a) * r * 0.36);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    /* 冠毛（放射细羽） */
    ctx.strokeStyle = "rgba(255,252,240,0.92)";
    ctx.lineWidth = 1;
    for (let k = -2; k <= 2; k++) {
      const fa = a + k * 0.16;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX + Math.cos(fa) * r * 0.34, tipY + Math.sin(fa) * r * 0.34);
      ctx.stroke();
    }
  }
  specHighlight(ctx, x - r * 0.16, y - r * 0.18, r * 0.14, r * 0.08, -0.5, 0.7);
}

function drawGlyph(ctx, kind, r) {
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.strokeStyle = "rgba(60,30,4,0.85)";
  ctx.fillStyle = "rgba(60,30,4,0.85)";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  switch (GLYPHS[kind] || "drop") {
    case "drop":
      dropPath(ctx, 0, r * 0.08, r * 0.42);
      ctx.fill();
      break;
    case "x2":
      ctx.font = "800 " + r * 0.85 + "px 'Baloo 2', 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("×2", 0, r * 0.06);
      break;
    case "petal": {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.5);
      ctx.bezierCurveTo(r * 0.55, -r * 0.2, r * 0.55, r * 0.3, 0, r * 0.55);
      ctx.bezierCurveTo(-r * 0.55, r * 0.3, -r * 0.55, -r * 0.2, 0, -r * 0.5);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case "heart": {
      const rr = r * 0.4;
      ctx.beginPath();
      ctx.moveTo(0, rr * 0.9);
      ctx.bezierCurveTo(-rr * 1.6, -rr * 0.2, -rr * 0.8, -rr * 1.3, 0, -rr * 0.4);
      ctx.bezierCurveTo(rr * 0.8, -rr * 1.3, rr * 1.6, -rr * 0.2, 0, rr * 0.9);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "clock": {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 0.3);
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.22, r * 0.1);
      ctx.stroke();
      break;
    }
    case "star":
      starPath(ctx, 0, 0, r * 0.5, r * 0.22, 5);
      ctx.fill();
      break;
  }
}

/**
 * 绘制一个补给
 * @param {object} d {x, y, type, sway, t}
 */
export function drawDrop(ctx, d, t) {
  const color = d.color;
  const dark = shadeColor(color, -70);
  const swing = Math.sin(d.sway) * 0.22;
  const R = 30;             /* 种团半径 */
  const ropeLen = 52;

  ctx.save();
  ctx.translate(d.x, d.y);

  /* 种团 */
  seedPuff(ctx, 0, 0, R, t);

  /* 伞绳（钟摆偏转） */
  ctx.save();
  ctx.translate(0, R * 0.36);
  ctx.rotate(swing);
  ctx.strokeStyle = "rgba(250,244,225,0.95)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    const bx = (i - 2) * (R * 0.34);
    ctx.beginPath();
    ctx.moveTo(bx, 2);
    ctx.quadraticCurveTo(bx * 0.45, ropeLen * 0.55, 0, ropeLen);
    ctx.stroke();
  }
  /* 露珠 */
  ctx.translate(0, ropeLen + 10);
  const bob = Math.sin(t * 2.4 + d.sway * 2) * 0.04;
  ctx.scale(1 + bob, 1 - bob);
  glowDot(ctx, 0, 0, 30, color, 0.5);
  dropPath(ctx, 0, 0, 15, 1.4);
  fillRad(ctx, -4, -5, 2, 20, [[0, "#ffffff"], [0.25, shadeColor(color, 60)], [0.6, color], [1, dark]], () => ctx.fill());
  stroke(ctx, dark, 2.2);
  /* 内部符号 */
  ctx.save();
  ctx.translate(0, 3);
  drawGlyph(ctx, d.type, 15);
  ctx.restore();
  specHighlight(ctx, -4.5, -7, 3.2, 4.6, -0.4, 0.85);
  ctx.restore();

  ctx.restore();
}
