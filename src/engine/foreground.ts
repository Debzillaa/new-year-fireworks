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

    // 2. Man (left, back-facing, natural head/neck/shoulders)
    ctx.beginPath();
    ctx.ellipse(122, 36, 15.2, 17.2, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(121, 25, 14.2, 8.2, -0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(114, 49);
    ctx.lineTo(130, 49);
    ctx.quadraticCurveTo(133, 58, 146, 61);
    ctx.quadraticCurveTo(161, 65, 160, 86);
    ctx.lineTo(157, 111);
    ctx.lineTo(86, 111);
    ctx.lineTo(84, 86);
    ctx.quadraticCurveTo(84, 65, 99, 60);
    ctx.quadraticCurveTo(112, 57, 114, 49);
    ctx.closePath();
    ctx.fill();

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
      // Deep jet-black with subtle contrast against the #04060e silhouette & night river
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

    // 4. Black Cat (right side of bench, back-facing, pointed ears, seated posture)
    if (!isRimPass) {
      ctx.save();
      ctx.fillStyle = "#020308";
    }
    ctx.beginPath();
    ctx.moveTo(240, 111);
    ctx.quadraticCurveTo(234, 92, 241, 77);
    ctx.quadraticCurveTo(244, 71, 246, 67);
    ctx.lineTo(260, 67);
    ctx.quadraticCurveTo(262, 71, 265, 77);
    ctx.quadraticCurveTo(272, 92, 266, 111);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(253, 59, 11.2, 9.6, 0, 0, Math.PI * 2);
    ctx.fill();

    const twitch = Math.sin(time * 0.9) > 0.96 ? Math.sin(time * 32) * 1.4 : 0;
    ctx.beginPath();
    ctx.moveTo(242, 57);
    ctx.lineTo(241, 41);
    ctx.lineTo(250, 52);
    ctx.closePath();
    ctx.moveTo(264, 57);
    ctx.lineTo(265 + twitch, 41);
    ctx.lineTo(256, 52);
    ctx.closePath();
    ctx.fill();

    // Smoothly wagging S-curved tail
    const sway = Math.sin(time * 2.4) * 11;
    const tipSway = Math.sin(time * 2.4 - 0.75) * 15;
    ctx.beginPath();
    ctx.moveTo(265, 106);
    ctx.bezierCurveTo(
      284 + sway * 0.35,
      107,
      286 + sway,
      83,
      294 + tipSway,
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
