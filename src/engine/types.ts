export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface FlashState {
  alpha: number;
  x: number;
  y: number;
  color: RGB;
}

export interface Viewport {
  width: number;
  height: number;
  horizonY: number;
  dpr: number;
  isMobile: boolean;
}
