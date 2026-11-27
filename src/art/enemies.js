/* =========================================================================
   enemies.js — 黄蜂军团（敌人单位绘制）
   -------------------------------------------------------------------------
   四种原创敌人：黄蜂侦察兵（快速脆弱）、胡蜂轰炸兵（投掷荆棘炸弹）、
   甲壳重装兵（装甲厚实散射棘刺）、胡蜂女王（Boss，王冠 + 披风领）。
   每只都含：条纹腹部 / 绒毛胸部 / 复眼 / 触角 / 半透明振翅（脉络），
   朝向随飞行方向翻转，受击闪白。
   ========================================================================= */

import {
  fillLin, fillRad, stroke, ellipsePath, petalPath, blobPath,
  specHighlight, fuzz, glowDot, shadeColor, starPath,
} from "./painter.js";

/* --- 通用部件 ---------------------------------------------------------- */

function wing(ctx, x, y, len, wid, rot, flap, tint = "rgba(225,245,255,0.6)") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, flap);
  /* 膜翅 */
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.35, -wid * 0.9, len * 0.95, -wid * 0.55, len, 0);
  ctx.bezierCurveTo(len * 0.9, wid * 0.5, len * 0.3, wid * 0.75, 0, 0);
  ctx.closePath();
  fillLin(ctx, 0, -wid, len, wid, [[0, tint], [0.85, "rgba(255,255,255,0.28)"], [1, "rgba(190,220,240,0.4)"]], () => ctx.fill());
  stroke(ctx, "rgba(140,180,210,0.75)", 1.4);
  /* 翅脉 */
  ctx.strokeStyle = "rgba(150,190,215,0.65)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(len * 0.1, 0);
  ctx.quadraticCurveTo(len * 0.5, -wid * 0.2, len * 0.88, -wid * 0.06);
  ctx.moveTo(len * 0.12, 0);
  ctx.quadraticCurveTo(len * 0.55, wid * 0.12, len * 0.85, wid * 0.05);
  ctx.stroke();
  ctx.restore();
}

function compoundEye(ctx, x, y, r, lookX = 0) {
  fillRad(ctx, x - r * 0.3 + lookX, y - r * 0.3, r * 0.1, r, [[0, "#6b4b8a"], [0.4, "#3a2b52"], [1, "#1c1128"]], () => {
    ellipsePath(ctx, x, y, r * 0.95, r, -0.2);
    ctx.fill();
  });
  /* 复眼网格 */
  ctx.save();
  ellipsePath(ctx, x, y, r * 0.95, r, -0.2);
  ctx.clip();
  ctx.strokeStyle = "rgba(200,170,255,0.28)";
  ctx.lineWidth = 0.8;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x - r + i * 3, y - r);
    ctx.lineTo(x - r + i * 3 + r * 0.5, y + r);
    ctx.stroke();
  }
  ctx.restore();
  /* 高光 */
  specHighlight(ctx, x - r * 0.35, y - r * 0.42, r * 0.3, r * 0.18, -0.5, 0.85);
  specHighlight(ctx, x + r * 0.2, y + r * 0.3, r * 0.12, r * 0.08, 0.6, 0.4);
}

function antenna(ctx, x, y, rot, len = 13) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = "#2c1d0c";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.6, -len * 0.45, len, -len * 0.28);
  ctx.stroke();
  ctx.fillStyle = "#2c1d0c";
  ctx.beginPath();
  ctx.arc(len, -len * 0.28, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function legPair(ctx, x, y, spread, swing) {
  ctx.strokeStyle = "#2c1d0c";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + s * 6 + swing * 2, y + 6, x + s * spread + swing * 4, y + 13);
    ctx.stroke();
  }
}

function stripedAbdomen(ctx, cx, cy, rx, ry, rot, stripes, colA, colB, stinger = true) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  /* 腹体 */
  ctx.beginPath();
  ctx.moveTo(rx * 0.98, 0);
  ctx.bezierCurveTo(rx * 0.7, -ry, -rx * 0.55, -ry * 0.92, -rx, 0);
  ctx.bezierCurveTo(-rx * 0.55, ry * 0.92, rx * 0.7, ry, rx * 0.98, 0);
  ctx.closePath();
  fillLin(ctx, 0, -ry, 0, ry, [[0, shadeColor(colA, 26)], [0.45, colA], [1, shadeColor(colA, -36)]], () => ctx.fill());
  ctx.save();
  ctx.clip();
  stripes.forEach((sx, i) => {
    ctx.fillStyle = i % 2 === 0 ? colB : shadeColor(colB, 16);
    ctx.beginPath();
    ctx.ellipse(sx, 0, rx * 0.13, ry * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  /* 腹部光泽 */
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.ellipse(-rx * 0.18, -ry * 0.45, rx * 0.4, ry * 0.22, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  stroke(ctx, "rgba(30,18,4,0.9)", 2.2);
  if (stinger) {
    ctx.beginPath();
    ctx.moveTo(-rx + 1, -2.5);
    ctx.lineTo(-rx - 9, 0);
    ctx.lineTo(-rx + 1, 2.5);
    ctx.closePath();
    ctx.fillStyle = "#2c1d0c";
    ctx.fill();
  }
  ctx.restore();
}

function hurtOverlay(ctx, r, hurt) {
  if (hurt <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = "rgba(255,255,255," + Math.min(0.85, hurt * 2.4) + ")";
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* --- 黄蜂侦察兵 -------------------------------------------------------- */
export function drawWasp(ctx, e, t) {
  const flap = 0.35 + 0.65 * Math.abs(Math.sin(e.wingPhase));
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.dir < 0) ctx.scale(-1, 1);
  const s = e.size / 34;

  glowDot(ctx, 0, 0, 34 * s, "rgba(255,220,120,0.35)", 0.5);

  /* 后翅（先画，被前翅压住） */
  wing(ctx, -2 * s, -6 * s, 20 * s, 9 * s, -2.5 + flap * 0.2, flap * 0.8, "rgba(215,235,250,0.5)");
  /* 前翅 */
  wing(ctx, 0, -8 * s, 26 * s, 11 * s, -0.85 - flap * 0.25, flap);

  /* 腹部（在后，上翘） */
  ctx.save();
  ctx.translate(-16 * s, 2 * s);
  ctx.rotate(0.25);
  stripedAbdomen(ctx, 0, 0, 17 * s, 10.5 * s, 0, [-8, 2, 12, 22], "#ffd23f", "#3d2b14", true);
  ctx.restore();

  /* 胸（绒毛） */
  fillRad(ctx, -2, -4, 2, 11 * s, [[0, "#8a5a28"], [0.6, "#6b4419"], [1, "#4a2f12"]], () => {
    ellipsePath(ctx, -2 * s, -3 * s, 9.5 * s, 8.5 * s);
    ctx.fill();
  });
  fuzz(ctx, -2 * s, -3 * s, 9.5 * s, 14, 3.2 * s, "rgba(255,190,80,0.75)", Math.PI * 0.9, Math.PI * 2.1);

  /* 头 */
  fillRad(ctx, 9 * s, -4 * s, 1, 8.5 * s, [[0, "#5b3a17"], [1, "#3d2b14"]], () => {
    ctx.beginPath();
    ctx.arc(8 * s, -4 * s, 7.5 * s, 0, Math.PI * 2);
    ctx.fill();
  });
  compoundEye(ctx, 10.5 * s, -6 * s, 4.6 * s, 1);
  /* 愤怒眉 + 口器 */
  ctx.strokeStyle = "#1c1128";
  ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  ctx.moveTo(4 * s, -11 * s);
  ctx.lineTo(11 * s, -9.4 * s);
  ctx.stroke();
  ctx.fillStyle = "#2c1d0c";
  ctx.beginPath();
  ctx.moveTo(10 * s, -0.5 * s);
  ctx.lineTo(14 * s, 0.5 * s);
  ctx.lineTo(10 * s, 2 * s);
  ctx.closePath();
  ctx.fill();
  antenna(ctx, 9 * s, -9.5 * s, -0.7, 12 * s);
  antenna(ctx, 12 * s, -9 * s, -0.35, 11 * s);
  legPair(ctx, 0, 5 * s, 8 * s, Math.sin(e.wingPhase * 0.5) * 2);

  hurtOverlay(ctx, 24 * s, e.hurt || 0);
  ctx.restore();
}

/* --- 胡蜂轰炸兵 -------------------------------------------------------- */
export function drawHornet(ctx, e, t) {
  const flap = 0.35 + 0.65 * Math.abs(Math.sin(e.wingPhase));
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.dir < 0) ctx.scale(-1, 1);
  const s = e.size / 40;

  glowDot(ctx, 0, 0, 40 * s, "rgba(255,150,60,0.35)", 0.5);

  wing(ctx, -2 * s, -7 * s, 24 * s, 10 * s, -2.45 + flap * 0.2, flap * 0.8, "rgba(230,215,250,0.5)");
  wing(ctx, 0, -9 * s, 30 * s, 12 * s, -0.8 - flap * 0.28, flap);

  /* 腹部：深橙黑条纹，末端毒刺更醒目 */
  ctx.save();
  ctx.translate(-19 * s, 2 * s);
  ctx.rotate(0.22);
  stripedAbdomen(ctx, 0, 0, 21 * s, 13 * s, 0, [-9, 2, 13, 24], "#ff8c1a", "#2c1d14", true);
  ctx.restore();

  /* 胸 */
  fillRad(ctx, -2, -4, 2, 13 * s, [[0, "#7a3d14"], [0.6, "#5b2c0e"], [1, "#3d1d0a"]], () => {
    ellipsePath(ctx, -2 * s, -3 * s, 11.5 * s, 10 * s);
    ctx.fill();
  });
  fuzz(ctx, -2 * s, -3 * s, 11.5 * s, 16, 3.8 * s, "rgba(255,150,40,0.8)", Math.PI * 0.9, Math.PI * 2.1);

  /* 头（更大更凶） */
  fillRad(ctx, 9 * s, -4 * s, 1, 10 * s, [[0, "#5b2c0e"], [1, "#3d1d0a"]], () => {
    ctx.beginPath();
    ctx.arc(9 * s, -4 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
  });
  compoundEye(ctx, 12 * s, -6 * s, 5.4 * s, 1);
  ctx.strokeStyle = "#1c1128";
  ctx.lineWidth = 2.2 * s;
  ctx.beginPath();
  ctx.moveTo(4 * s, -13 * s);
  ctx.lineTo(13 * s, -10.5 * s);
  ctx.stroke();
  /* 獠牙口器 */
  ctx.fillStyle = "#fff0c8";
  for (const dy of [-1, 3]) {
    ctx.beginPath();
    ctx.moveTo(14 * s, dy * s);
    ctx.lineTo(19 * s, (dy + 1.5) * s);
    ctx.lineTo(14 * s, (dy + 3) * s);
    ctx.closePath();
    ctx.fill();
    stroke(ctx, "rgba(30,18,4,0.8)", 1.2);
  }
  antenna(ctx, 9 * s, -11.5 * s, -0.65, 14 * s);
  antenna(ctx, 13 * s, -11 * s, -0.3, 13 * s);
  legPair(ctx, 0, 6 * s, 10 * s, Math.sin(e.wingPhase * 0.5) * 2.4);

  /* 挂载的荆棘炸弹 */
  if (e.bombReady) {
    ctx.save();
    ctx.translate(-8 * s, 16 * s);
    const pulse = 1 + 0.05 * Math.sin(t * 7);
    ctx.scale(pulse, pulse);
    fillRad(ctx, 0, -2, 2, 12, [[0, "#7ea24c"], [0.6, "#4c7028"], [1, "#2f4a16"]], () => {
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
    });
    stroke(ctx, "#22370f", 2);
    /* 荆棘尖刺 */
    ctx.fillStyle = "#3a5c1c";
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + 0.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.28) * 9, Math.sin(a - 0.28) * 9);
      ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.lineTo(Math.cos(a + 0.28) * 9, Math.sin(a + 0.28) * 9);
      ctx.closePath();
      ctx.fill();
    }
    glowDot(ctx, 0, 0, 9, "rgba(255,90,40," + (0.35 + 0.25 * Math.sin(t * 9)) + ")", 1);
    specHighlight(ctx, -3, -4, 3, 2, -0.5, 0.6);
    ctx.restore();
  }

  hurtOverlay(ctx, 28 * s, e.hurt || 0);
  ctx.restore();
}

/* --- 甲壳重装兵 -------------------------------------------------------- */
export function drawBeetle(ctx, e, t) {
  const buzz = Math.abs(Math.sin(e.wingPhase * 1.4));
  ctx.save();
  ctx.translate(e.x, e.y + Math.sin(t * 2.1 + e.seed) * 3);
  if (e.dir < 0) ctx.scale(-1, 1);
  const s = e.size / 48;

  glowDot(ctx, 0, 0, 46 * s, "rgba(120,220,190,0.3)", 0.5);

  /* 鞘翅下露出的膜翅 */
  wing(ctx, -6 * s, -12 * s, 22 * s, 8 * s, -2.2 + buzz * 0.3, 0.5 + buzz * 0.4, "rgba(210,250,230,0.5)");
  wing(ctx, 2 * s, -13 * s, 24 * s, 9 * s, -2.0 - buzz * 0.3, 0.5 + buzz * 0.4, "rgba(210,250,230,0.5)");

  /* 六条腿 */
  ctx.strokeStyle = "#1d2b12";
  ctx.lineWidth = 2.6 * s;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const ly = -4 * s + i * 8 * s;
    const swing = Math.sin(t * 6 + i * 2 + (e.seed || 0)) * 3;
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sd * 10 * s, ly);
      ctx.quadraticCurveTo(sd * 20 * s, ly + 4 * s + swing, sd * 24 * s, ly + 12 * s);
      ctx.stroke();
    }
  }

  /* 鞘翅大圆盾：彩虹渐变 */
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -2 * s, 22 * s, 19 * s, 0, 0, Math.PI * 2);
  fillLin(ctx, -20 * s, -20 * s, 20 * s, 18 * s,
    [[0, "#9fe8b8"], [0.32, "#4cc08a"], [0.62, "#2a8f7a"], [1, "#1d5e5e"]], () => ctx.fill());
  ctx.clip();
  /* 中央缝线 */
  ctx.strokeStyle = "rgba(12,40,38,0.85)";
  ctx.lineWidth = 2.2 * s;
  ctx.beginPath();
  ctx.moveTo(0, -20 * s);
  ctx.lineTo(0, 17 * s);
  ctx.stroke();
  /* 鞘翅刻点 */
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  for (let i = 0; i < 14; i++) {
    const px = (i % 7 - 3) * 6 * s + (i > 6 ? 3 * s : -3 * s);
    const py = Math.floor(i / 7) * 12 * s - 10 * s;
    ctx.beginPath();
    ctx.arc(px, py, 1.6 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  /* 金属高光带 */
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.ellipse(-7 * s, -9 * s, 9 * s, 4.5 * s, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  stroke(ctx, "#12332c", 2.6 * s);
  /* 珠光反光弧 */
  ctx.beginPath();
  ctx.ellipse(0, -2 * s, 22 * s, 19 * s, 0, -2.4, -1.3);
  stroke(ctx, "rgba(220,255,240,0.55)", 2.4 * s);

  /* 头 + 犄角 */
  fillRad(ctx, 20 * s, -2 * s, 1, 9 * s, [[0, "#2a6b56"], [1, "#173f38"]], () => {
    ctx.beginPath();
    ctx.arc(19 * s, -2 * s, 8 * s, 0, Math.PI * 2);
    ctx.fill();
  });
  stroke(ctx, "#12332c", 2);
  compoundEye(ctx, 21 * s, -4.5 * s, 3.4 * s, 1);
  /* 鹿角状颚 */
  ctx.strokeStyle = "#d9b06a";
  ctx.lineWidth = 3.4 * s;
  ctx.lineCap = "round";
  for (const up of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(25 * s, up * 2 * s);
    ctx.quadraticCurveTo(33 * s, (up * 5 - 2) * s, 36 * s, (up * 2 - 4) * s);
    ctx.stroke();
  }
  ctx.strokeStyle = "#b98f4a";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(25 * s, -2 * s);
  ctx.quadraticCurveTo(31 * s, -8 * s, 34 * s, -8 * s);
  ctx.stroke();

  /* 背部小尖刺 */
  ctx.fillStyle = "#1d5e5e";
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 9 * s - 3 * s, -19 * s);
    ctx.lineTo(i * 9 * s, -26 * s);
    ctx.lineTo(i * 9 * s + 3 * s, -19 * s);
    ctx.closePath();
    ctx.fill();
  }

  hurtOverlay(ctx, 30 * s, e.hurt || 0);
  ctx.restore();
}

/* --- 胡蜂女王（Boss） --------------------------------------------------- */
export function drawQueen(ctx, e, t) {
  const flap = 0.4 + 0.6 * Math.abs(Math.sin(e.wingPhase * 0.9));
  const enraged = e.enraged;
  ctx.save();
  ctx.translate(e.x, e.y + Math.sin(t * 1.6) * 5);
  if (e.dir < 0) ctx.scale(-1, 1);
  const s = e.size / 96;

  glowDot(ctx, 0, 4 * s, 90 * s, enraged ? "rgba(255,80,60,0.4)" : "rgba(224,139,255,0.4)", 0.65);

  /* 大型四翅 */
  wing(ctx, -4 * s, -16 * s, 52 * s, 20 * s, -2.5 + flap * 0.22, flap * 0.85, "rgba(235,215,255,0.5)");
  wing(ctx, 4 * s, -20 * s, 62 * s, 24 * s, -0.75 - flap * 0.3, flap);
  wing(ctx, -10 * s, -10 * s, 44 * s, 16 * s, -2.7 + flap * 0.3, flap * 0.7, "rgba(225,205,255,0.4)");
  wing(ctx, -2 * s, -12 * s, 50 * s, 18 * s, -0.95 - flap * 0.35, flap * 0.9, "rgba(225,205,255,0.45)");

  /* 长腹（金紫条纹 + 发光毒刺） */
  ctx.save();
  ctx.translate(-40 * s, 6 * s);
  ctx.rotate(0.3);
  stripedAbdomen(ctx, 0, 0, 44 * s, 22 * s, 0, [-16, -2, 12, 26, 40], "#f7c948", "#4a2860", false);
  /* 发光毒刺 */
  ctx.beginPath();
  ctx.moveTo(-43 * s, -3 * s);
  ctx.lineTo(-58 * s, 0);
  ctx.lineTo(-43 * s, 3 * s);
  ctx.closePath();
  ctx.fillStyle = enraged ? "#ff4d4d" : "#e08bff";
  ctx.fill();
  stroke(ctx, "rgba(40,10,50,0.9)", 2);
  glowDot(ctx, -52 * s, 0, 14 * s, enraged ? "rgba(255,70,60,0.85)" : "rgba(224,139,255,0.85)", 0.9);
  ctx.restore();

  /* 披风领（紫色绒毛） */
  fuzz(ctx, -6 * s, -6 * s, 26 * s, 26, 9 * s, "rgba(140,60,190,0.85)", Math.PI * 0.75, Math.PI * 2.25);

  /* 胸 */
  fillRad(ctx, -4, -8, 2, 20 * s, [[0, "#6b3d91"], [0.6, "#4a2860"], [1, "#301743"]], () => {
    ellipsePath(ctx, -4 * s, -6 * s, 17 * s, 15 * s);
    ctx.fill();
  });
  fuzz(ctx, -4 * s, -6 * s, 17 * s, 18, 4.5 * s, "rgba(220,170,255,0.8)", Math.PI * 0.9, Math.PI * 2.1);

  /* 头 */
  fillRad(ctx, 14 * s, -8 * s, 1, 15 * s, [[0, "#4a2860"], [1, "#301743"]], () => {
    ctx.beginPath();
    ctx.arc(14 * s, -8 * s, 13 * s, 0, Math.PI * 2);
    ctx.fill();
  });
  stroke(ctx, "#1d0d2c", 2.5);
  compoundEye(ctx, 18 * s, -11 * s, 7.5 * s, 1);
  if (enraged) {
    glowDot(ctx, 18 * s, -11 * s, 12 * s, "rgba(255,60,60,0.75)", 1);
  }
  /* 尖牙 */
  ctx.fillStyle = "#fff0c8";
  for (const dy of [-1, 4]) {
    ctx.beginPath();
    ctx.moveTo(22 * s, dy * s);
    ctx.lineTo(30 * s, (dy + 2) * s);
    ctx.lineTo(22 * s, (dy + 4) * s);
    ctx.closePath();
    ctx.fill();
    stroke(ctx, "rgba(30,18,4,0.8)", 1.4);
  }
  /* 长触角（带羽枝） */
  for (const [ax, ay, rot] of [[12 * s, -18 * s, -0.75], [19 * s, -17.4 * s, -0.35]]) {
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(rot);
    ctx.strokeStyle = "#2c1240";
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(16 * s, -8 * s, 26 * s, -5 * s);
    ctx.stroke();
    ctx.fillStyle = "#4a2860";
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.ellipse(6 * s * i, -1.6 * s * i, 3 * s, 1.6 * s, rot - 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* 王冠 */
  ctx.save();
  ctx.translate(12 * s, -24 * s);
  ctx.rotate(-0.12);
  fillLin(ctx, 0, -14, 0, 6, [[0, "#ffe08a"], [0.55, "#f7b733"], [1, "#c26e12"]], () => {
    ctx.beginPath();
    ctx.moveTo(-14 * s, 4 * s);
    ctx.lineTo(-14 * s, -4 * s);
    ctx.lineTo(-8 * s, 0);
    ctx.lineTo(-3 * s, -12 * s);
    ctx.lineTo(2 * s, -2 * s);
    ctx.lineTo(8 * s, -12 * s);
    ctx.lineTo(12 * s, -2 * s);
    ctx.lineTo(17 * s, -5 * s);
    ctx.lineTo(15 * s, 4 * s);
    ctx.closePath();
    ctx.fill();
  });
  stroke(ctx, "#7a4a12", 2);
  /* 宝石 */
  const gems = ["#ff4d6d", "#4dd2ff", "#ff4d6d"];
  gems.forEach((gc, i) => {
    ctx.fillStyle = gc;
    ctx.beginPath();
    ctx.arc((-8 + i * 8) * s, 0, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();
    glowDot(ctx, (-8 + i * 8) * s, 0, 5 * s, gc, 0.55);
  });
  ctx.restore();

  /* 前肢 */
  ctx.strokeStyle = "#2c1240";
  ctx.lineWidth = 3 * s;
  for (const sd of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(4 * s, 8 * s);
    ctx.quadraticCurveTo(14 * s + sd * 3 * s, 16 * s, 22 * s, (12 + sd * 4) * s);
    ctx.stroke();
  }

  hurtOverlay(ctx, 62 * s, e.hurt || 0);
  ctx.restore();
}

/* 敌人绘制分发 */
export function drawEnemy(ctx, e, t) {
  switch (e.type) {
    case "wasp": return drawWasp(ctx, e, t);
    case "hornet": return drawHornet(ctx, e, t);
    case "beetle": return drawBeetle(ctx, e, t);
    case "queen": return drawQueen(ctx, e, t);
    default: return drawWasp(ctx, e, t);
  }
}
