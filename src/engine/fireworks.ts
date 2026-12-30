import type { FireworkAudio } from "./audio";
import type { FlashState, RGB, Viewport } from "./types";

interface TrailPoint {
  x: number;
  y: number;
}

type ShellType =
  | "grand-opening"
  | "kamuro"
  | "chrysanthemum"
  | "peony"
  | "palm"
  | "strobe"
  | "double";

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: RGB;
  trail: TrailPoint[];
  isGrand: boolean;
  shellType: ShellType;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
  size: number;
  color: RGB;
  coolColor: RGB;
  trail: TrailPoint[];
  maxTrail: number;
  strobe: boolean;
  crackle: boolean;
  glowScale: number;
}

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: RGB;
}

const WARM_WHITE: RGB = { r: 255, g: 249, b: 235 };
const CHAMPAGNE: RGB = { r: 255, g: 224, b: 158 };
const GOLD: RGB = { r: 255, g: 196, b: 86 };
const AMBER: RGB = { r: 255, g: 140, b: 46 };
const COPPER: RGB = { r: 222, g: 98, b: 48 };
const ROSE: RGB = { r: 255, g: 126, b: 168 };
const RUBY: RGB = { r: 255, g: 72, b: 102 };
const ICE_BLUE: RGB = { r: 142, g: 208, b: 255 };
const SAPPHIRE: RGB = { r: 82, g: 150, b: 255 };
const MINT: RGB = { r: 124, g: 242, b: 186 };
const LAVENDER: RGB = { r: 204, g: 158, b: 255 };
const SILVER: RGB = { r: 236, g: 242, b: 255 };

const PALETTES: Array<[RGB, RGB]> = [
  [GOLD, COPPER],
  [CHAMPAGNE, AMBER],
  [ROSE, RUBY],
  [ICE_BLUE, SAPPHIRE],
  [LAVENDER, ROSE],
  [MINT, ICE_BLUE],
  [SILVER, ICE_BLUE],
];

const SHELL_INTENSITY: Record<ShellType, number> = {
  "grand-opening": 1.0,
  kamuro: 0.78,
  double: 0.74,
  palm: 0.68,
  chrysanthemum: 0.65,
  peony: 0.52,
  strobe: 0.48,
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function lerpRGB(a: RGB, b: RGB, t: number): RGB {
  const k = Math.max(0, Math.min(1, t));
  return {
    r: Math.round(a.r + (b.r - a.r) * k),
    g: Math.round(a.g + (b.g - a.g) * k),
    b: Math.round(a.b + (b.b - a.b) * k),
  };
}

function rgbStr(c: RGB, alpha: number): string {
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha})`;
}

function randomSphereDir(): { x: number; y: number; z: number } {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  return {
    x: Math.sin(phi) * Math.cos(theta),
    y: Math.sin(phi) * Math.sin(theta),
    z: Math.cos(phi),
  };
}

function createGlowSprite(c: RGB): HTMLCanvasElement {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const gctx = canvas.getContext("2d")!;
  const half = size * 0.5;
  const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, rgbStr(WARM_WHITE, 0.95));
  grad.addColorStop(0.22, rgbStr(c, 0.72));
  grad.addColorStop(0.55, rgbStr(c, 0.18));
  grad.addColorStop(1, "rgba(0,0,0,0)");
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, size, size);
  return canvas;
}

export class FireworksEngine {
  private rockets: Rocket[] = [];
  private particles: Particle[] = [];
  private smoke: SmokePuff[] = [];
  private glowCache = new Map<string, HTMLCanvasElement>();
  private spawnTimer = 0;
  private grandLaunched = false;
  private grandExploded = false;
  private endlessStarted = false;
  private grandExplodeTime = -1;
  private audio?: FireworkAudio;

  public flash: FlashState = {
    alpha: 0,
    x: 0,
    y: 0,
    color: CHAMPAGNE,
  };

  constructor(audio?: FireworkAudio) {
    this.audio = audio;
  }

  public get hasHeroExploded(): boolean {
    return this.grandExploded;
  }

  public get timeSinceHeroBurst(): number {
    return this.grandExplodeTime;
  }

  private getGlowSprite(c: RGB): HTMLCanvasElement {
    const key = `${c.r >> 4},${c.g >> 4},${c.b >> 4}`;
    let sprite = this.glowCache.get(key);
    if (!sprite) {
      sprite = createGlowSprite(c);
      this.glowCache.set(key, sprite);
    }
    return sprite;
  }

  public launchGrandOpening(vp: Viewport): void {
    const startX = vp.width * 0.5;
    const startY = vp.horizonY + 6;
    const targetY = vp.horizonY * 0.34;
    const duration = 1.75;

    this.rockets.push({
      x: startX,
      y: startY,
      vx: 0,
      vy: -(startY - targetY) / duration,
      targetY,
      color: CHAMPAGNE,
      trail: [],
      isGrand: true,
      shellType: "grand-opening",
    });
    this.grandLaunched = true;
    this.audio?.playLaunch(true);
  }

  public launchRandom(vp: Viewport, targetX?: number, targetY?: number): void {
    const margin = vp.width * 0.14;
    const tx = targetX ?? margin + Math.random() * (vp.width - margin * 2);
    const minY = vp.horizonY * 0.24;
    const maxY = vp.horizonY * 0.56;
    const ty =
      targetY !== undefined
        ? Math.max(minY, Math.min(maxY, targetY))
        : minY + Math.random() * (maxY - minY);

    const startX = tx + (Math.random() - 0.5) * Math.min(80, vp.width * 0.14);
    const startY = vp.horizonY + 6;
    const duration = 0.9 + Math.random() * 0.45;
    const [primary] = pick(PALETTES);

    const roll = Math.random();
    const shellType: ShellType =
      roll < 0.24
        ? "chrysanthemum"
        : roll < 0.44
          ? "kamuro"
          : roll < 0.62
            ? "peony"
            : roll < 0.76
              ? "double"
              : roll < 0.89
                ? "palm"
                : "strobe";

    this.rockets.push({
      x: startX,
      y: startY,
      vx: (tx - startX) / duration,
      vy: -(startY - ty) / duration,
      targetY: ty,
      color: primary,
      trail: [],
      isGrand: false,
      shellType,
    });
    this.audio?.playLaunch(false);
  }

  private addParticle(p: Particle, maxParticles: number): void {
    if (this.particles.length >= maxParticles) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  private spawnSmoke(x: number, y: number, color: RGB, isGrand: boolean): void {
    const count = isGrand ? 7 : 3;
    for (let i = 0; i < count; i++) {
      this.smoke.push({
        x: x + (Math.random() - 0.5) * (isGrand ? 45 : 22),
        y: y + (Math.random() - 0.5) * (isGrand ? 35 : 18),
        vx: (Math.random() - 0.5) * 10,
        vy: -4 - Math.random() * 8,
        radius: isGrand ? 36 + Math.random() * 28 : 20 + Math.random() * 16,
        life: isGrand ? 3.2 : 2.0,
        maxLife: isGrand ? 3.2 : 2.0,
        color,
      });
    }
  }

  private explode(r: Rocket, vp: Viewport): void {
    const density = vp.isMobile ? 0.68 : 1.0;
    const maxParticles = vp.isMobile ? 900 : 1600;
    const scale = Math.max(
      0.66,
      Math.min(1.25, Math.min(vp.width, vp.height * 0.95) / 500),
    );

    this.flash = {
      alpha: r.isGrand ? 0.65 : 0.25,
      x: r.x,
      y: r.y,
      color: r.color,
    };

    this.audio?.playBurst(SHELL_INTENSITY[r.shellType]);
    this.spawnSmoke(r.x, r.y, r.color, r.isGrand);

    if (r.shellType === "grand-opening") {
      this.grandExploded = true;
      this.grandExplodeTime = 0;

      // 1. Massive weeping golden Kamuro dome
      const outerCount = Math.round(310 * density);
      for (let i = 0; i < outerCount; i++) {
        const dir = randomSphereDir();
        const speed = (145 + Math.random() * 135) * scale;
        const depth = 0.82 + dir.z * 0.22;
        this.addParticle(
          {
            x: r.x,
            y: r.y,
            vx: dir.x * speed * depth,
            vy: dir.y * speed * depth,
            gravity: 78 * scale,
            drag: 0.958,
            life: 3.1 + Math.random() * 1.4,
            maxLife: 4.5,
            size: (1.5 + Math.random() * 1.0) * Math.max(0.8, depth),
            color: i % 4 === 0 ? WARM_WHITE : CHAMPAGNE,
            coolColor: i % 3 === 0 ? COPPER : AMBER,
            trail: [],
            maxTrail: vp.isMobile ? 12 : 16,
            strobe: false,
            crackle: Math.random() < 0.2,
            glowScale: 4.2,
          },
          maxParticles,
        );
      }

      // 2. Shimmering silver-gold mid-layer strobes
      const strobeCount = Math.round(95 * density);
      for (let i = 0; i < strobeCount; i++) {
        const dir = randomSphereDir();
        const speed = (75 + Math.random() * 88) * scale;
        this.addParticle(
          {
            x: r.x,
            y: r.y,
            vx: dir.x * speed,
            vy: dir.y * speed,
            gravity: 48 * scale,
            drag: 0.954,
            life: 2.2 + Math.random() * 1.0,
            maxLife: 3.2,
            size: 1.7,
            color: SILVER,
            coolColor: GOLD,
            trail: [],
            maxTrail: 5,
            strobe: true,
            crackle: false,
            glowScale: 4.8,
          },
          maxParticles,
        );
      }

      // 3. Warm rose-gold inner pistil
      const coreCount = Math.round(75 * density);
      for (let i = 0; i < coreCount; i++) {
        const dir = randomSphereDir();
        const speed = (28 + Math.random() * 52) * scale;
        this.addParticle(
          {
            x: r.x,
            y: r.y,
            vx: dir.x * speed,
            vy: dir.y * speed,
            gravity: 34 * scale,
            drag: 0.952,
            life: 1.3 + Math.random() * 0.55,
            maxLife: 1.85,
            size: 1.9,
            color: WARM_WHITE,
            coolColor: ROSE,
            trail: [],
            maxTrail: 4,
            strobe: false,
            crackle: false,
            glowScale: 4.5,
          },
          maxParticles,
        );
      }
      return;
    }

    const [primary, secondary] = pick(PALETTES);
    this.flash.color = primary;

    if (r.shellType === "kamuro") {
      const count = Math.round(160 * density);
      for (let i = 0; i < count; i++) {
        const dir = randomSphereDir();
        const speed = (95 + Math.random() * 90) * scale;
        this.addParticle(
          {
            x: r.x,
            y: r.y,
            vx: dir.x * speed,
            vy: dir.y * speed,
            gravity: 82 * scale,
            drag: 0.96,
            life: 2.2 + Math.random() * 1.1,
            maxLife: 3.3,
            size: 1.45,
            color: CHAMPAGNE,
            coolColor: COPPER,
            trail: [],
            maxTrail: vp.isMobile ? 10 : 14,
            strobe: false,
            crackle: Math.random() < 0.14,
            glowScale: 3.8,
          },
          maxParticles,
        );
      }
    } else if (r.shellType === "palm") {
      const branches = 11 + Math.floor(Math.random() * 4);
      for (let i = 0; i < branches; i++) {
        const angle =
          (Math.PI * 2 * i) / branches + (Math.random() - 0.5) * 0.16;
        const speed = (120 + Math.random() * 52) * scale;
        for (let k = 0; k < 4; k++) {
          const spread = 1 - k * 0.085;
          this.addParticle(
            {
              x: r.x,
              y: r.y,
              vx: Math.cos(angle) * speed * spread,
              vy: Math.sin(angle) * speed * spread,
              gravity: 74 * scale,
              drag: 0.955,
              life: 1.45 + Math.random() * 0.55,
              maxLife: 2.0,
              size: 2.2 - k * 0.25,
              color: WARM_WHITE,
              coolColor: GOLD,
              trail: [],
              maxTrail: vp.isMobile ? 11 : 15,
              strobe: false,
              crackle: k === 0 && Math.random() < 0.35,
              glowScale: 4.4,
            },
            maxParticles,
          );
        }
      }
    } else if (r.shellType === "double") {
      const [innerP, innerS] = pick(PALETTES);
      for (let i = 0; i < Math.round(115 * density); i++) {
        const dir = randomSphereDir();
        const speed = (115 + Math.random() * 45) * scale;
        this.addParticle(
          {
            x: r.x,
            y: r.y,
            vx: dir.x * speed,
            vy: dir.y * speed,
            gravity: 52 * scale,
            drag: 0.955,
            life: 1.55 + Math.random() * 0.45,
            maxLife: 2.0,
            size: 1.6,
            color: primary,
            coolColor: secondary,
            trail: [],
            maxTrail: 8,
            strobe: false,
            crackle: false,
            glowScale: 4.0,
          },
          maxParticles,
        );
      }
      for (let i = 0; i < Math.round(58 * density); i++) {
        const dir = randomSphereDir();
        const speed = (46 + Math.random() * 26) * scale;
        this.addParticle(
          {
            x: r.x,
            y: r.y,
            vx: dir.x * speed,
            vy: dir.y * speed,
            gravity: 40 * scale,
            drag: 0.952,
            life: 1.15 + Math.random() * 0.4,
            maxLife: 1.55,
            size: 1.7,
            color: innerP,
            coolColor: innerS,
            trail: [],
            maxTrail: 4,
            strobe: true,
            crackle: false,
            glowScale: 4.5,
          },
          maxParticles,
        );
      }
    } else if (r.shellType === "strobe" || r.shellType === "peony") {
      const isStrobe = r.shellType === "strobe";
      for (let i = 0; i < Math.round(120 * density); i++) {
        const dir = randomSphereDir();
        const speed = (85 + Math.random() * 55) * scale;
        this.addParticle(
          {
            x: r.x,
            y: r.y,
            vx: dir.x * speed,
            vy: dir.y * speed,
            gravity: 46 * scale,
            drag: 0.952,
            life: (isStrobe ? 1.8 : 1.35) + Math.random() * 0.6,
            maxLife: isStrobe ? 2.4 : 1.95,
            size: 1.85,
            color: isStrobe ? SILVER : primary,
            coolColor: isStrobe ? primary : secondary,
            trail: [],
            maxTrail: 4,
            strobe: isStrobe,
            crackle: false,
            glowScale: 4.6,
          },
          maxParticles,
        );
      }
    } else {
      // Chrysanthemum
      for (let i = 0; i < Math.round(135 * density); i++) {
        const dir = randomSphereDir();
        const speed = (105 + Math.random() * 52) * scale;
        this.addParticle(
          {
            x: r.x,
            y: r.y,
            vx: dir.x * speed,
            vy: dir.y * speed,
            gravity: 56 * scale,
            drag: 0.956,
            life: 1.6 + Math.random() * 0.6,
            maxLife: 2.2,
            size: 1.6,
            color: primary,
            coolColor: secondary,
            trail: [],
            maxTrail: vp.isMobile ? 8 : 11,
            strobe: false,
            crackle: Math.random() < 0.1,
            glowScale: 4.1,
          },
          maxParticles,
        );
      }
    }
  }

  public update(dt: number, elapsed: number, vp: Viewport): void {
    const maxParticles = vp.isMobile ? 900 : 1600;

    if (!this.grandLaunched && elapsed >= 0.6) {
      this.launchGrandOpening(vp);
    }

    if (this.grandExploded) {
      this.grandExplodeTime += dt;
      if (!this.endlessStarted && this.grandExplodeTime >= 4.4) {
        this.endlessStarted = true;
        this.spawnTimer = 0.25;
      }
    }

    if (this.endlessStarted) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.launchRandom(vp);
        if (Math.random() < 0.34) {
          this.launchRandom(vp);
        }
        this.spawnTimer = 1.05 + Math.random() * 1.45;
      }
    }

    this.flash.alpha = Math.max(0, this.flash.alpha - dt * 0.48);
    const windX = Math.sin(elapsed * 0.35) * 9;

    // Smoke puffs
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const s = this.smoke[i];
      s.x += (s.vx + windX * 0.4) * dt;
      s.y += s.vy * dt;
      s.radius += dt * 14;
      s.life -= dt;
      if (s.life <= 0) this.smoke.splice(i, 1);
    }

    // Rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > (r.isGrand ? 22 : 13)) {
        r.trail.shift();
      }
      r.x += r.vx * dt;
      r.y += r.vy * dt;

      if (Math.random() < (r.isGrand ? 0.85 : 0.4)) {
        this.addParticle(
          {
            x: r.x + (Math.random() - 0.5) * 2,
            y: r.y + 2,
            vx: (Math.random() - 0.5) * 14,
            vy: 18 + Math.random() * 24,
            gravity: 55,
            drag: 0.94,
            life: 0.28 + Math.random() * 0.2,
            maxLife: 0.48,
            size: 1.2,
            color: WARM_WHITE,
            coolColor: GOLD,
            trail: [],
            maxTrail: 2,
            strobe: true,
            crackle: false,
            glowScale: 3.0,
          },
          maxParticles,
        );
      }

      if (r.y <= r.targetY) {
        this.explode(r, vp);
        this.rockets.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > p.maxTrail) {
        p.trail.shift();
      }

      const dragFactor = Math.pow(p.drag, dt * 60);
      p.vx = p.vx * dragFactor + windX * dt * 0.25;
      p.vy = p.vy * dragFactor + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      if (p.life <= 0) {
        if (p.crackle && this.particles.length < maxParticles - 10) {
          this.audio?.playCrackle(0.6);
          for (let k = 0; k < 4; k++) {
            const a = (Math.PI * 2 * k) / 4 + Math.random() * 0.5;
            const s = 18 + Math.random() * 28;
            this.addParticle(
              {
                x: p.x,
                y: p.y,
                vx: Math.cos(a) * s,
                vy: Math.sin(a) * s,
                gravity: 34,
                drag: 0.91,
                life: 0.22 + Math.random() * 0.16,
                maxLife: 0.38,
                size: 1.3,
                color: WARM_WHITE,
                coolColor: CHAMPAGNE,
                trail: [],
                maxTrail: 3,
                strobe: true,
                crackle: false,
                glowScale: 3.4,
              },
              maxParticles,
            );
          }
        }
        this.particles.splice(i, 1);
      }
    }
  }

  public draw(ctx: CanvasRenderingContext2D, vp: Viewport, time: number): void {
    // 1. Faint illuminated burst smoke
    if (this.smoke.length > 0) {
      ctx.save();
      for (const s of this.smoke) {
        const ratio = s.life / s.maxLife;
        const alpha = ratio * (0.045 + this.flash.alpha * 0.08);
        const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.radius);
        grad.addColorStop(0, rgbStr(s.color, alpha));
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    // 2. Atmospheric sky bloom from active burst
    if (this.flash.alpha > 0.01) {
      const radius = Math.max(vp.width, vp.horizonY) * 0.8;
      const grad = ctx.createRadialGradient(
        this.flash.x,
        this.flash.y,
        0,
        this.flash.x,
        this.flash.y,
        radius,
      );
      grad.addColorStop(0, rgbStr(this.flash.color, this.flash.alpha * 0.38));
      grad.addColorStop(
        0.35,
        rgbStr(this.flash.color, this.flash.alpha * 0.11),
      );
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, vp.width, vp.horizonY);
    }

    // 3. Rockets
    for (const r of this.rockets) {
      if (r.trail.length > 1) {
        for (let i = 1; i < r.trail.length; i++) {
          const prev = r.trail[i - 1];
          const curr = r.trail[i];
          const ratio = i / r.trail.length;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.strokeStyle = rgbStr(r.color, ratio * 0.82);
          ctx.lineWidth = (r.isGrand ? 2.6 : 1.7) * ratio;
          ctx.stroke();
        }
      }
      const sprite = this.getGlowSprite(r.color);
      const gs = r.isGrand ? 16 : 11;
      ctx.drawImage(sprite, r.x - gs * 0.5, r.y - gs * 0.5, gs, gs);
    }

    // 4. Particles with smooth tapered trails & cached optical bloom
    for (const p of this.particles) {
      if (p.y > vp.horizonY) continue;
      const lifeRatio = Math.max(0, p.life / p.maxLife);
      const age = 1 - lifeRatio;
      const color = lerpRGB(p.color, p.coolColor, Math.pow(age, 1.3));

      let flicker = 1;
      if (p.strobe) {
        flicker = Math.sin(time * 34 + p.x * 0.9 + p.y * 0.7) > 0.1 ? 1 : 0.12;
      } else if (lifeRatio < 0.35) {
        flicker = 0.55 + 0.45 * Math.sin(time * 24 + p.x);
      }

      const alpha = Math.min(1, lifeRatio * 1.38) * flicker;
      if (alpha < 0.02) continue;

      if (p.trail.length > 1) {
        const len = p.trail.length;
        for (let i = 1; i < len; i++) {
          const prev = p.trail[i - 1];
          const curr = p.trail[i];
          if (curr.y > vp.horizonY) continue;
          const tRatio = i / len;
          const segAlpha = alpha * tRatio * 0.55;
          if (segAlpha < 0.015) continue;

          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.strokeStyle = rgbStr(color, segAlpha);
          ctx.lineWidth = p.size * (0.22 + 0.78 * tRatio);
          ctx.stroke();
        }
      }

      const sprite = this.getGlowSprite(color);
      const glowSize = p.size * p.glowScale * (0.6 + 0.4 * lifeRatio);
      ctx.globalAlpha = alpha;
      ctx.drawImage(
        sprite,
        p.x - glowSize * 0.5,
        p.y - glowSize * 0.5,
        glowSize,
        glowSize,
      );
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }
}
