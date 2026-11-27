/* =========================================================================
   background.js — 花田场景
   -------------------------------------------------------------------------
   AI 生成花田全景作为基底，叠加程序化动态层：
   漂移云朵（两层视差）、飘浮花粉光尘、前景摇曳野花、暖色暗角。
   ========================================================================= */

import { assetUrl, rand, clamp, lerp } from "../core/utils.js";
import { drawWildflower, glowDot, ellipsePath } from "./painter.js";

const WORLD_W = 1280;
const WORLD_H = 720;

function makeCloud(seed) {
  const puffs = [];
  const n = 5 + Math.floor(rand(0, 3));
  for (let i = 0; i < n; i++) {
    puffs.push({
      dx: (i - n / 2) * rand(18, 30),
      dy: rand(-10, 8),
      r: rand(20, 34) * (1 - Math.abs(i - n / 2) / (n + 2)),
    });
  }
  return {
    x: rand(0, WORLD_W),
    y: rand(50, 260),
    speed: rand(5, 11) * (seed % 2 === 0 ? 1 : 1.6),
    scale: rand(0.75, 1.45),
    alpha: rand(0.5, 0.8),
    puffs,
  };
}

export class MeadowBackground {
  constructor() {
    this.img = null;
    this.t = 0;
    this.clouds = [];
    for (let i = 0; i < 7; i++) this.clouds.push(makeCloud(i));
    this.motes = [];
    for (let i = 0; i < 26; i++) {
      this.motes.push({
        x: rand(0, WORLD_W),
        y: rand(80, 620),
        r: rand(1.6, 3.6),
        vx: rand(-6, 10),
        vy: rand(-14, -4),
        ph: rand(0, Math.PI * 2),
        a: rand(0.25, 0.6),
      });
    }
    /* 前景野花（左右各一丛，带视差与摇曳） */
    this.flowers = [];
    const palettes = [
      ["#ff8fb1", "#ffd23f"], ["#c58cff", "#ffe066"], ["#ffd23f", "#e8961f"],
      ["#7ec4ff", "#fff7dd"], ["#ff6f91", "#ffe066"], ["#a8e063", "#f7b733"],
    ];
    for (let i = 0; i < 10; i++) {
      const side = i < 5 ? 0 : 1;
      this.flowers.push({
        x: side === 0 ? rand(10, 130) : rand(WORLD_W - 130, WORLD_W - 10),
        y: rand(WORLD_H - 46, WORLD_H - 6),
        s: rand(1.15, 2.0),
        ph: rand(0, Math.PI * 2),
        petal: palettes[i % palettes.length][0],
        core: palettes[i % palettes.length][1],
        depth: rand(0.5, 1),
      });
    }
    this.flowers.sort((a, b) => a.s - b.s);
  }

  async load(onProgress) {
    try {
      const img = new Image();
      img.decoding = "async";
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = assetUrl("assets/images/meadow-bg.webp");
      });
      this.img = img;
    } catch (err) {
      this.img = null; /* 图片缺失时用程序化天空兜底 */
    }
    if (onProgress) onProgress(1);
  }

  update(dt) {
    this.t += dt;
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > WORLD_W + 160) c.x = -160;
    }
    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(this.t * 0.8 + m.ph) * 6) * dt;
      m.y += m.vy * dt;
      if (m.y < 40) {
        m.y = rand(520, 660);
        m.x = rand(0, WORLD_W);
      }
      if (m.x < -10) m.x = WORLD_W + 10;
      if (m.x > WORLD_W + 10) m.x = -10;
    }
  }

  draw(ctx, opts = {}) {
    const { camX = 0, dim = 0, flash = 0 } = opts;
    ctx.clearRect(0, 0, WORLD_W, WORLD_H);

    if (this.img) {
      /* cover 铺满并随 camX 轻微视差 */
      const iw = this.img.width;
      const ih = this.img.height;
      const scale = Math.max(WORLD_W / iw, WORLD_H / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (WORLD_W - dw) / 2 - camX * 0.012;
      const dy = (WORLD_H - dh) / 2;
      ctx.drawImage(this.img, dx, dy, dw, dh);
    } else {
      /* 兜底：程序化天空 + 草地 */
      const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
      g.addColorStop(0, "#8fd0f0");
      g.addColorStop(0.62, "#cdeffd");
      g.addColorStop(0.66, "#9fd97a");
      g.addColorStop(1, "#57a32e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    /* 云层（后层慢、前层快） */
    this.drawClouds(ctx, 0.55, 0.55);
    this.drawClouds(ctx, 1, 0.85);

    /* 花粉光尘 */
    for (const m of this.motes) {
      const tw = 0.65 + 0.35 * Math.sin(this.t * 2.2 + m.ph);
      glowDot(ctx, m.x, m.y, m.r * 3.2, "rgba(255,236,150,0.9)", m.a * tw);
      ctx.fillStyle = "rgba(255,250,220," + m.a * tw + ")";
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 全局压暗（受击闪红由 engine 单独画） */
    if (dim > 0) {
      ctx.fillStyle = "rgba(30,18,4," + clamp(dim, 0, 0.85) + ")";
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
    if (flash > 0) {
      ctx.fillStyle = "rgba(255,120,80," + clamp(flash, 0, 0.4) + ")";
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
  }

  /* 前景层：野花在炮台之前绘制 */
  drawForeground(ctx, camX = 0) {
    for (const f of this.flowers) {
      const sway = Math.sin(this.t * 1.4 + f.ph);
      ctx.save();
      ctx.translate(-camX * 0.05 * f.depth, 0);
      drawWildflower(ctx, f.x, f.y, f.s, this.t + f.ph, f.petal, f.core, sway * f.depth);
      ctx.restore();
    }
  }

  drawClouds(ctx, speedScale, alpha) {
    for (const c of this.clouds) {
      if (c.speed > 9 && speedScale < 1) continue;
      if (c.speed <= 9 && speedScale >= 1) continue;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.globalAlpha = alpha * c.alpha;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      for (const p of c.puffs) {
        ctx.moveTo(p.dx + p.r, p.dy);
        ctx.arc(p.dx, p.dy, p.r, 0, Math.PI * 2);
      }
      ctx.fill();
      /* 云底淡影 */
      ctx.globalAlpha = alpha * c.alpha * 0.5;
      ctx.fillStyle = "#d8ecf7";
      ctx.beginPath();
      for (const p of c.puffs) {
        ctx.moveTo(p.dx + p.r * 0.9, p.dy + p.r * 0.35);
        ctx.arc(p.dx, p.dy + p.r * 0.35, p.r * 0.9, 0, Math.PI);
      }
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
