import "./style.css";
import { FireworkAudio } from "./engine/audio";
import { CaptionRenderer } from "./engine/caption";
import { FireworksEngine } from "./engine/fireworks";
import { ForegroundRenderer } from "./engine/foreground";
import { SkylineRenderer } from "./engine/skyline";
import type { Viewport } from "./engine/types";

const canvas = document.getElementById("scene-canvas") as HTMLCanvasElement;
const ctx = canvas.getContext("2d", { alpha: false })!;
const soundToggle = document.getElementById(
  "sound-toggle",
) as HTMLButtonElement;

const skyCanvas = document.createElement("canvas");
const skyCtx = skyCanvas.getContext("2d", { alpha: false })!;

const audio = new FireworkAudio();
const fireworks = new FireworksEngine(audio);
const skyline = new SkylineRenderer();
const foreground = new ForegroundRenderer();
const caption = new CaptionRenderer();

let audioUnlocked = false;

function updateSoundIcon(): void {
  soundToggle.textContent = !audioUnlocked || audio.isMuted ? "🔇" : "🔊";
}

soundToggle.addEventListener("click", (e: MouseEvent) => {
  e.stopPropagation();
  if (!audioUnlocked) {
    audio.unlock();
    audioUnlocked = true;
    updateSoundIcon();
    return;
  }
  audio.toggleMute();
  updateSoundIcon();
});

const vp: Viewport = {
  width: 0,
  height: 0,
  horizonY: 0,
  dpr: 1,
  isMobile: false,
};

function resize(): void {
  vp.dpr = Math.min(window.devicePixelRatio || 1, 2);
  vp.width = window.innerWidth;
  vp.height = window.innerHeight;
  vp.horizonY = Math.floor(vp.height * 0.64);
  vp.isMobile = vp.width < 768;

  canvas.width = Math.floor(vp.width * vp.dpr);
  canvas.height = Math.floor(vp.height * vp.dpr);
  ctx.setTransform(vp.dpr, 0, 0, vp.dpr, 0, 0);

  skyCanvas.width = Math.floor(vp.width * vp.dpr);
  skyCanvas.height = Math.floor(vp.horizonY * vp.dpr);
  skyCtx.setTransform(vp.dpr, 0, 0, vp.dpr, 0, 0);

  skyline.rebuild(vp);
}

function drawRiverReflection(time: number): void {
  const riverH = vp.height - vp.horizonY;

  const riverGrad = ctx.createLinearGradient(0, vp.horizonY, 0, vp.height);
  riverGrad.addColorStop(0, "#0b1428");
  riverGrad.addColorStop(0.5, "#060c1a");
  riverGrad.addColorStop(1, "#02040a");
  ctx.fillStyle = riverGrad;
  ctx.fillRect(0, vp.horizonY, vp.width, riverH);

  const sliceH = vp.isMobile ? 3.5 : 2.5;
  const maxSrcH = Math.min(vp.horizonY, riverH * 1.15);

  ctx.save();
  for (let y = 0; y < riverH; y += sliceH) {
    const t = y / riverH;
    const srcY = vp.horizonY - t * maxSrcH - sliceH;
    if (srcY < 0) continue;

    const waveOffset =
      Math.sin(time * 2.3 + y * 0.14) * (1.8 + t * 5.2) +
      Math.sin(time * 1.2 - y * 0.07) * (1.0 + t * 2.4);

    ctx.globalAlpha = Math.max(0.05, 0.56 * (1 - t * 0.78));
    ctx.drawImage(
      skyCanvas,
      0,
      srcY * vp.dpr,
      vp.width * vp.dpr,
      sliceH * vp.dpr,
      waveOffset,
      vp.horizonY + y,
      vp.width,
      sliceH + 0.6,
    );
  }
  ctx.restore();

  ctx.save();
  for (let i = 0; i < 16; i++) {
    const ry = vp.horizonY + ((i + 0.5) / 16) * riverH * 0.85;
    const shimmer = 0.035 + 0.035 * Math.sin(time * 1.7 + i * 1.9);
    ctx.fillStyle = `rgba(176, 206, 255, ${shimmer})`;
    ctx.fillRect(0, ry, vp.width, 1);
  }
  ctx.restore();
}

canvas.addEventListener("pointerdown", (e: PointerEvent) => {
  if (!audioUnlocked) {
    audio.unlock();
    audioUnlocked = true;
    updateSoundIcon();
  }

  if (!fireworks.hasHeroExploded) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  if (y < vp.horizonY - 20) {
    fireworks.launchRandom(vp, x, y);
  }
});

window.addEventListener("resize", resize);
resize();

let lastTime = performance.now();
let elapsed = 0;

function loop(now: number): void {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  elapsed += dt;

  fireworks.update(dt, elapsed, vp);

  skyline.drawSkyAndStars(skyCtx, vp, elapsed);
  fireworks.draw(skyCtx, vp, elapsed);
  caption.draw(skyCtx, vp, elapsed, fireworks.timeSinceHeroBurst);
  skyline.drawCity(skyCtx, vp, elapsed, fireworks.flash);

  ctx.drawImage(skyCanvas, 0, 0, vp.width, vp.horizonY);
  drawRiverReflection(elapsed);
  foreground.draw(ctx, vp, elapsed, fireworks.flash);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
