import type { FlashState, Viewport } from "./types";

export class ForegroundRenderer {
  private drawSilhouettes(
    ctx: CanvasRenderingContext2D,
    time: number,
    isRimPass: boolean,
  ): void {
    // Local coordinate space: 360 × 146, bench seat at y = 112

    // 1. Detailed riverside bench (slatted seat, armrests, iron legs)
    ctx.beginPath();
    ctx.roundRect(22, 110, 316, 7, 2);
    ctx.roundRect(26, 119, 308, 3, 1);
    ctx.rect(50, 122, 8, 24);
    ctx.rect(302, 122, 8, 24);
    ctx.roundRect(24, 96, 6, 16, 2);
    ctx.roundRect(330, 96, 6, 16, 2);
    ctx.fill();

    // 2. Man (left, back-facing, head tilted toward woman with messy hair)
    // Neck & broad shoulders
    ctx.beginPath();
    ctx.moveTo(116, 49);
    ctx.lineTo(133, 49);
    ctx.quadraticCurveTo(136, 58, 148, 61);
    ctx.quadraticCurveTo(161, 65, 160, 86);
    ctx.lineTo(157, 111);
    ctx.lineTo(86, 111);
    ctx.lineTo(84, 86);
    ctx.quadraticCurveTo(84, 65, 99, 60);
    ctx.quadraticCurveTo(113, 57, 116, 49);
    ctx.closePath();
    ctx.fill();

    // Tilted head resting gently against the woman's head
    ctx.save();
    ctx.translate(133, 37);
    ctx.rotate(0.26);

    ctx.beginPath();
    ctx.ellipse(0, 0, 14.8, 16.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Messy, tousled hairstyle (overlapping tufts & windblown strands)
    ctx.beginPath();
    ctx.moveTo(-15, 2);
    ctx.quadraticCurveTo(-19, -5, -14, -10);
    ctx.quadraticCurveTo(-17, -15, -10, -16);
    ctx.quadraticCurveTo(-12, -22, -4, -19);
    ctx.quadraticCurveTo(-2, -25, 3, -20);
    ctx.quadraticCurveTo(9, -24, 10, -17);
    ctx.quadraticCurveTo(17, -18, 14, -11);
    ctx.quadraticCurveTo(20, -9, 15, -3);
    ctx.quadraticCurveTo(18, 2, 13, 5);
    ctx.lineTo(-13, 5);
    ctx.closePath();
    ctx.fill();

    // Extra loose cowlicks/tufts for natural silhouette texture
    ctx.beginPath();
    ctx.moveTo(-8, -17);
    ctx.quadraticCurveTo(-13, -23, -5, -21);
    ctx.moveTo(4, -19);
    ctx.quadraticCurveTo(11, -25, 11, -16);
    ctx.moveTo(-14, -8);
    ctx.quadraticCurveTo(-20, -12, -13, -13);
    ctx.fill();

    ctx.restore();

    // 3. Woman (center-right, head resting gently on his shoulder, long flowing hair)
    ctx.beginPath();
    ctx.moveTo(162, 62);
    ctx.quadraticCurveTo(175, 58, 190, 64);
    ctx.quadraticCurveTo(205, 70, 204, 90);
    ctx.lineTo(201, 111);
    ctx.lineTo(148, 111);
    ctx.lineTo(149, 76);
    ctx.quadraticCurveTo(151, 65, 162, 62);
    ctx.closePath();
    ctx.fill();

    const hairSway = Math.sin(time * 1.1) * 1.5;
    if (!isRimPass) {
      ctx.save();
      ctx.fillStyle = "#14161f";
    }

    // Back of tilted head resting on his shoulder
    ctx.beginPath();
    ctx.ellipse(156, 48, 13.4, 15.0, -0.34, 0, Math.PI * 2);
    ctx.fill();

    // Long flowing hair cascading down her back
    ctx.beginPath();
    ctx.moveTo(144, 42);
    ctx.quadraticCurveTo(152, 29, 167, 36);
    ctx.quadraticCurveTo(182, 46, 192 + hairSway * 0.5, 68);
    ctx.quadraticCurveTo(199 + hairSway, 88, 193 + hairSway, 103);
    ctx.quadraticCurveTo(184 + hairSway * 0.7, 98, 178 + hairSway * 0.5, 105);
    ctx.quadraticCurveTo(169, 99, 162, 104);
    ctx.quadraticCurveTo(152, 92, 150, 74);
    ctx.quadraticCurveTo(146, 58, 144, 42);
    ctx.closePath();
    ctx.fill();

    if (!isRimPass) {
      ctx.restore();
    }

    // 4. Black Cat (sitting closer right beside the woman, back-facing, pointed ears)
    if (!isRimPass) {
      ctx.save();
      ctx.fillStyle = "#020308";
    }
    ctx.beginPath();
    ctx.moveTo(216, 111);
    ctx.quadraticCurveTo(210, 92, 217, 77);
    ctx.quadraticCurveTo(220, 71, 222, 67);
    ctx.lineTo(236, 67);
    ctx.quadraticCurveTo(238, 71, 241, 77);
    ctx.quadraticCurveTo(248, 92, 242, 111);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(229, 59, 11.2, 9.6, 0, 0, Math.PI * 2);
    ctx.fill();

    const twitch = Math.sin(time * 0.9) > 0.96 ? Math.sin(time * 32) * 1.4 : 0;
    ctx.beginPath();
    ctx.moveTo(218, 57);
    ctx.lineTo(217, 41);
    ctx.lineTo(226, 52);
    ctx.closePath();
    ctx.moveTo(240, 57);
    ctx.lineTo(241 + twitch, 41);
    ctx.lineTo(232, 52);
    ctx.closePath();
    ctx.fill();

    // Smoothly wagging S-curved tail
    const sway = Math.sin(time * 2.4) * 11;
    const tipSway = Math.sin(time * 2.4 - 0.75) * 15;
    ctx.beginPath();
    ctx.moveTo(241, 106);
    ctx.bezierCurveTo(
      260 + sway * 0.35,
      107,
      262 + sway,
      83,
      270 + tipSway,
      62 + Math.abs(sway) * 0.45,
    );
    ctx.lineCap = "round";
    ctx.lineWidth = isRimPass ? 6.0 : 5.0;
    ctx.strokeStyle = isRimPass ? ctx.fillStyle : "#020308";
    ctx.stroke();

    if (!isRimPass) {
      ctx.restore();
    }
  }

  public draw(
    ctx: CanvasRenderingContext2D,
    vp: Viewport,
    time: number,
    flash: FlashState,
  ): void {
    const targetW = Math.min(vp.width * 0.92, Math.max(290, vp.width * 0.44));
    const scale = targetW / 360;
    const renderW = 360 * scale;
    const renderH = 146 * scale;
    const originX = (vp.width - renderW) * 0.5;
    const originY = vp.height - renderH;

    ctx.fillStyle = "#03050b";
    ctx.fillRect(
      0,
      originY + 118 * scale,
      vp.width,
      vp.height - (originY + 118 * scale),
    );

    ctx.save();
    ctx.translate(originX, originY);
    ctx.scale(scale, scale);

    // Pass 1: Soft ambient city-glow rim
    ctx.save();
    ctx.translate(0, -1.2);
    ctx.fillStyle = "rgba(130, 165, 220, 0.16)";
    this.drawSilhouettes(ctx, time, true);
    ctx.restore();

    // Pass 2: Dynamic directional firework rim-lighting
    if (flash.alpha > 0.02) {
      const dirX = Math.max(
        -1.6,
        Math.min(1.6, ((flash.x - vp.width * 0.5) / vp.width) * 3.0),
      );
      ctx.save();
      ctx.translate(dirX, -1.8);
      ctx.fillStyle = `rgba(${flash.color.r}, ${flash.color.g}, ${flash.color.b}, ${Math.min(
        0.85,
        flash.alpha * 1.45,
      )})`;
      this.drawSilhouettes(ctx, time, true);
      ctx.restore();
    }

    // Pass 3: Crisp dark silhouettes
    ctx.fillStyle = "#04060e";
    this.drawSilhouettes(ctx, time, false);

    ctx.restore();
  }
}
