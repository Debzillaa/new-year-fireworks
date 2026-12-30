import type { Viewport } from "./types";

export class CaptionRenderer {
  public draw(
    ctx: CanvasRenderingContext2D,
    vp: Viewport,
    time: number,
    timeSinceHeroBurst: number,
  ): void {
    const startDelay = 2.0;
    if (timeSinceHeroBurst < startDelay) return;

    const localT = timeSinceHeroBurst - startDelay;
    const progress = Math.min(1, localT / 2.2);
    const eased = 1 - Math.pow(1 - progress, 3);

    const text =
      vp.width < 420
        ? "· ✦  happy new year  ✦ ·"
        : "·  ✦   h a p p y   n e w   y e a r   ✦  ·";

    const fontSize = Math.max(10.5, Math.min(14, Math.round(vp.width * 0.025)));
    const y = Math.max(30, vp.horizonY * 0.11) + (1 - eased) * 6;
    const breath = 0.62 + 0.14 * Math.sin(time * 1.2);

    ctx.save();
    ctx.font = `300 ${fontSize}px "Segoe UI", "Inter", system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(255, 220, 148, 0.45)";
    ctx.shadowBlur = 10;

    const totalW = ctx.measureText(text).width;
    let cursorX = (vp.width - totalW) * 0.5;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const charW = ctx.measureText(ch).width;
      const charStart = (i / text.length) * 0.65;
      const charProg = Math.max(0, Math.min(1, (progress - charStart) / 0.35));

      if (ch !== " " && charProg > 0) {
        const isAccent = ch === "✦" || ch === "·";
        const twinkle = isAccent ? 0.72 + 0.28 * Math.sin(time * 2.3 + i) : 1;
        const alpha = charProg * breath * twinkle;
        ctx.fillStyle = isAccent
          ? `rgba(255, 218, 138, ${alpha})`
          : `rgba(244, 238, 224, ${alpha})`;
        ctx.fillText(ch, cursorX, y);
      }
      cursorX += charW;
    }

    ctx.restore();
  }
}
