import type { FlashState, Viewport } from "./types";

interface Star {
  x: number;
  y: number;
  radius: number;
  color: string;
  phase: number;
  speed: number;
}

interface Building {
  x: number;
  w: number;
  h: number;
  layer: 0 | 1 | 2;
  hasSpire: boolean;
  spireH: number;
  windows: Array<{
    rx: number;
    ry: number;
    color: string;
    phase: number;
  }>;
}

export class SkylineRenderer {
  private stars: Star[] = [];
  private buildings: Building[] = [];

  public rebuild(vp: Viewport): void {
    this.stars = [];
    this.buildings = [];

    const starCount = Math.floor(
      (vp.width * vp.horizonY) / (vp.isMobile ? 4200 : 3400),
    );
    for (let i = 0; i < starCount; i++) {
      const roll = Math.random();
      this.stars.push({
        x: Math.random() * vp.width,
        y: Math.random() * (vp.horizonY * 0.84),
        radius: roll < 0.78 ? 0.75 : roll < 0.95 ? 1.15 : 1.5,
        color:
          roll < 0.6
            ? "214, 228, 255"
            : roll < 0.85
              ? "255, 242, 214"
              : "180, 210, 255",
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.8,
      });
    }

    // 3 depth layers for realistic atmospheric perspective
    for (const layer of [0, 1, 2] as const) {
      let x = -10;
      while (x < vp.width + 14) {
        const w =
          layer === 0
            ? 28 + Math.random() * 38
            : layer === 1
              ? 20 + Math.random() * 30
              : 16 + Math.random() * 24;
        const maxH =
          vp.horizonY * (layer === 0 ? 0.34 : layer === 1 ? 0.25 : 0.16);
        const minH =
          vp.horizonY * (layer === 0 ? 0.1 : layer === 1 ? 0.06 : 0.035);
        const h = minH + Math.random() * (maxH - minH);
        const hasSpire =
          Math.random() < (layer === 0 ? 0.3 : layer === 1 ? 0.18 : 0.08);
        const spireH = hasSpire ? 12 + Math.random() * 24 : 0;

        const windows: Building["windows"] = [];
        const stepX = layer === 0 ? 6 : 5;
        const stepY = layer === 0 ? 7 : 6;
        const density = layer === 0 ? 0.16 : layer === 1 ? 0.28 : 0.34;

        for (let wx = 4; wx < w - 5; wx += stepX) {
          for (let wy = 5; wy < h - 5; wy += stepY) {
            if (Math.random() < density) {
              const r = Math.random();
              const color =
                r < 0.62 ? "#ffd98a" : r < 0.85 ? "#b8d4ff" : "#fff1cc";
              windows.push({
                rx: wx,
                ry: wy,
                color,
                phase: Math.random() * Math.PI * 2,
              });
            }
          }
        }

        this.buildings.push({ x, w, h, layer, hasSpire, spireH, windows });
        x += w - (layer === 0 ? 5 : 3) + (Math.random() < 0.22 ? 4 : 0);
      }
    }
  }

  public drawSkyAndStars(
    ctx: CanvasRenderingContext2D,
    vp: Viewport,
    time: number,
  ): void {
    // Deep realistic night-sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, vp.horizonY);
    grad.addColorStop(0, "#02040a");
    grad.addColorStop(0.55, "#070d1e");
    grad.addColorStop(0.84, "#101b36");
    grad.addColorStop(1, "#1c2a4d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, vp.width, vp.horizonY);

    // Subtle warm city light-pollution dome rising from the horizon
    const dome = ctx.createRadialGradient(
      vp.width * 0.5,
      vp.horizonY,
      vp.width * 0.05,
      vp.width * 0.5,
      vp.horizonY,
      vp.width * 0.65,
    );
    dome.addColorStop(0, "rgba(255, 198, 128, 0.09)");
    dome.addColorStop(0.5, "rgba(88, 128, 204, 0.06)");
    dome.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = dome;
    ctx.fillRect(0, 0, vp.width, vp.horizonY);

    for (const s of this.stars) {
      const alpha =
        0.2 + 0.65 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
      ctx.fillStyle = `rgba(${s.color}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  public drawCity(
    ctx: CanvasRenderingContext2D,
    vp: Viewport,
    time: number,
    flash: FlashState,
  ): void {
    const layerColors = ["#0d152b", "#080e1f", "#050812"] as const;

    for (const layer of [0, 1, 2] as const) {
      for (const b of this.buildings) {
        if (b.layer !== layer) continue;
        const topY = vp.horizonY - b.h;

        ctx.fillStyle = layerColors[layer];
        ctx.fillRect(b.x, topY, b.w, b.h);

        // Subtle rooftop rim-light during bursts
        if (flash.alpha > 0.04) {
          ctx.fillStyle = `rgba(${flash.color.r}, ${flash.color.g}, ${flash.color.b}, ${
            flash.alpha * (layer === 0 ? 0.16 : layer === 1 ? 0.26 : 0.36)
          })`;
          ctx.fillRect(b.x, topY, b.w, 1.2);
        }

        if (b.hasSpire) {
          const midX = b.x + b.w * 0.5;
          ctx.fillStyle = "#101933";
          ctx.fillRect(midX - 0.6, topY - b.spireH, 1.2, b.spireH);
          const blink = Math.sin(time * 2.1 + midX) > 0.25 ? 0.9 : 0.15;
          ctx.fillStyle = `rgba(255, 76, 92, ${blink})`;
          ctx.fillRect(midX - 1, topY - b.spireH - 1.5, 2, 2);
        }

        for (const w of b.windows) {
          const flicker = 0.55 + 0.35 * Math.sin(time * 0.6 + w.phase);
          ctx.globalAlpha =
            flicker * (layer === 0 ? 0.42 : layer === 1 ? 0.72 : 0.9);
          ctx.fillStyle = w.color;
          ctx.fillRect(b.x + w.rx, topY + w.ry, 1.8, 2.4);
        }
        ctx.globalAlpha = 1;
      }
    }

    // Soft river-level mist along the skyline base
    const mist = ctx.createLinearGradient(0, vp.horizonY - 12, 0, vp.horizonY);
    mist.addColorStop(0, "rgba(24, 38, 72, 0)");
    mist.addColorStop(1, "rgba(44, 62, 102, 0.34)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, vp.horizonY - 12, vp.width, 12);
  }
}
