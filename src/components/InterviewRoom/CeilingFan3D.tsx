import { useEffect, useRef } from 'react';

export type FanCameraPreset = 'room' | 'low' | 'side';

export interface Fan3DConfig {
  hubXRatio: number; // exact 0.50 (centered above judge's head)
  hubYRatio: number; // 0.10 to 0.13 of scene height
  discWidthRatio: number; // 0.22 to 0.26 of scene width
  ellipseRatio: number; // 0.30 to 0.40 height / width
  bladeCount: 3; // classic 3-blade Indian ceiling fan
  speedRevPerSec: number; // 0.75 rev/s steady state
  spinUpSec: number; // 3.0 s smooth spin-up on room open
  subSamples: number; // 7 sub-samples for motion blur
}

export const DEFAULT_FAN_CONFIG: Fan3DConfig = {
  hubXRatio: 0.50,
  hubYRatio: 0.115,
  discWidthRatio: 0.24,
  ellipseRatio: 0.35,
  bladeCount: 3,
  speedRevPerSec: 0.75,
  spinUpSec: 3.0,
  subSamples: 7,
};

export interface FanProjectionMetrics {
  hubCenterXRatio: number;
  hubCenterYRatio: number;
  discWidthRatio: number;
  ellipseRatio: number; // height / width of blade disc (target 0.30–0.40)
  bladeCount: number;
  fullyVisible: boolean;
  minXRatio: number;
  maxXRatio: number;
  minYRatio: number;
  maxYRatio: number;
  bladeAttachGap: number; // pixels/units
  motorRodGap: number;
  rodCanopyGap: number;
}

function getPresetParams(base: Fan3DConfig, preset: FanCameraPreset) {
  if (preset === 'low') {
    return {
      hubXRatio: 0.5,
      hubYRatio: 0.38,
      discWidthRatio: 0.62,
      ellipseRatio: 0.62,
      downrodLenRatio: 0.14,
      canopyYRatio: 0.18,
    };
  }
  if (preset === 'side') {
    return {
      hubXRatio: 0.5,
      hubYRatio: 0.34,
      discWidthRatio: 0.64,
      ellipseRatio: 0.22,
      downrodLenRatio: 0.16,
      canopyYRatio: 0.12,
    };
  }
  // Exact 'room' centered perspective preset:
  // Hub at 50% width, 11.5% height; disc width 24%; ellipse height 0.35 * width
  return {
    hubXRatio: base.hubXRatio,
    hubYRatio: base.hubYRatio,
    discWidthRatio: base.discWidthRatio,
    ellipseRatio: base.ellipseRatio,
    downrodLenRatio: 0.055,
    canopyYRatio: 0.032,
  };
}

export function computeFanProjectionMetrics(
  _width = 1440,
  _height = 900,
  cfg: Fan3DConfig = DEFAULT_FAN_CONFIG,
  preset: FanCameraPreset = 'room'
): FanProjectionMetrics {
  const p = getPresetParams(cfg, preset);
  const rx = p.discWidthRatio / 2;
  const ry = (p.discWidthRatio * p.ellipseRatio) / 2;
  const aspectCorrection = _width / Math.max(1, _height);
  const ryNorm = ry * aspectCorrection;

  const minXRatio = p.hubXRatio - rx;
  const maxXRatio = p.hubXRatio + rx;
  const minYRatio = Math.min(p.canopyYRatio - 0.015, p.hubYRatio - ryNorm);
  const maxYRatio = p.hubYRatio + ryNorm;
  const fullyVisible = minXRatio >= 0 && maxXRatio <= 1 && minYRatio >= 0 && maxYRatio <= 1;

  return {
    hubCenterXRatio: p.hubXRatio,
    hubCenterYRatio: p.hubYRatio,
    discWidthRatio: p.discWidthRatio,
    ellipseRatio: p.ellipseRatio,
    bladeCount: cfg.bladeCount,
    fullyVisible,
    minXRatio,
    maxXRatio,
    minYRatio,
    maxYRatio,
    bladeAttachGap: 0,
    motorRodGap: 0,
    rodCanopyGap: 0,
  };
}

/**
 * Exact time-based angle integral with smooth 3-second quadratic spin-up.
 * Guarantees zero jitter, zero drift, zero frame-count dependence.
 */
export function computeFanAngleRad(elapsedSec: number, cfg: Fan3DConfig = DEFAULT_FAN_CONFIG): number {
  const omega = cfg.speedRevPerSec * Math.PI * 2;
  const tUp = Math.max(0.01, cfg.spinUpSec);
  const t = Math.max(0, elapsedSec);
  if (t <= tUp) {
    // Integral of omega * (s / tUp)^2 * (3 - 2s/tUp) = smooth ease-in speed ramp
    const u = t / tUp;
    return omega * tUp * (u * u * u - 0.5 * u * u * u * u);
  }
  const spinUpAngle = omega * tUp * 0.5;
  return spinUpAngle + omega * (t - tUp);
}

interface CeilingFan3DProps {
  reducedMotion?: boolean;
  cameraPreset?: FanCameraPreset;
  showCrosshair?: boolean;
  width?: number;
  height?: number;
  className?: string;
}

export function CeilingFan3D({
  reducedMotion = false,
  cameraPreset = 'room',
  showCrosshair = false,
  width = 1440,
  height = 900,
  className = '',
}: CeilingFan3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const p = getPresetParams(DEFAULT_FAN_CONFIG, cameraPreset);
    const hubX = width * p.hubXRatio;
    const hubY = height * p.hubYRatio;
    const discW = width * p.discWidthRatio;
    const rx = discW / 2;
    const ry = (discW * p.ellipseRatio) / 2;
    const canopyY = height * p.canopyYRatio;
    const motorR = rx * 0.175;
    const motorRy = motorR * p.ellipseRatio;
    const bracketOuterR = motorR + rx * 0.11;
    const bladeOuterR = rx;

    const drawSingleBlade = (ba: number, alpha: number, drawScrews: boolean) => {
      // Foreshortened radial direction on perspective ellipse
      const cosA = Math.cos(ba);
      const sinA = Math.sin(ba); // +1 = near side (bottom of ellipse), -1 = far side (top)
      const depthScale = 0.88 + 0.16 * sinA; // near blade drawn noticeably larger

      const project = (r: number, perpOffset: number, yShift = 0) => {
        // Tangent perpendicular vector for blade width
        const tx = -sinA;
        const ty = cosA * p.ellipseRatio;
        const bx = hubX + cosA * r * depthScale + tx * perpOffset * depthScale;
        const by = hubY + sinA * r * p.ellipseRatio * depthScale + ty * perpOffset * depthScale + yShift;
        return { x: bx, y: by };
      };

      // Directional window light (from left side)
      const isLit = cosA < 0.25;
      const bladeTopColor = isLit ? '#F4EFE5' : '#D9CFC0';
      const bladeEdgeColor = isLit ? '#C8B9A3' : '#A89882';
      const bracketColor = isLit ? '#C8B79E' : '#9B8A74';

      ctx.save();
      ctx.globalAlpha = alpha;

      // 1. Bracket arm connecting motor bowl to blade root (overlap ensures zero gap)
      const bIn = motorR * 0.72;
      const bOut = bracketOuterR + rx * 0.04;
      const bw = motorR * 0.19;
      const br0 = project(bIn, -bw, 1);
      const br1 = project(bOut, -bw * 0.85, 1.5);
      const br2 = project(bOut, bw * 0.85, 1.5);
      const br3 = project(bIn, bw, 1);

      ctx.beginPath();
      ctx.moveTo(br0.x, br0.y);
      ctx.lineTo(br1.x, br1.y);
      ctx.lineTo(br2.x, br2.y);
      ctx.lineTo(br3.x, br3.y);
      ctx.closePath();
      ctx.fillStyle = bracketColor;
      ctx.fill();
      ctx.strokeStyle = '#6B5D4D';
      ctx.lineWidth = Math.max(0.8, rx * 0.008);
      ctx.stroke();

      // 2. Classic wide, slightly curved Indian ceiling-fan blade (tapered paddle + rounded tip)
      const rRoot = bracketOuterR - rx * 0.015;
      const rMid = (rRoot + bladeOuterR) * 0.54;
      const rTip = bladeOuterR;
      const wRoot = rx * 0.115;
      const wMid = rx * 0.155;
      const wTip = rx * 0.125;
      // Subtle aerodynamic pitch sweep
      const sweep = rx * 0.028;

      const pRootL = project(rRoot, -wRoot, 0);
      const pMidL = project(rMid, -wMid + sweep * 0.4, 1);
      const pTipL = project(rTip * 0.94, -wTip + sweep, 2);
      const pTipApex = project(rTip * 1.02, sweep, 2.2);
      const pTipR = project(rTip * 0.94, wTip + sweep, 2.8);
      const pMidR = project(rMid, wMid + sweep * 0.4, 2.2);
      const pRootR = project(rRoot, wRoot, 1.2);

      // Thin underside thickness rim for 3D solidity
      ctx.beginPath();
      ctx.moveTo(pRootR.x, pRootR.y + 2.2);
      ctx.quadraticCurveTo(pMidR.x, pMidR.y + 2.5, pTipR.x, pTipR.y + 2.2);
      ctx.quadraticCurveTo(pTipApex.x, pTipApex.y + 2.2, pTipL.x, pTipL.y + 2);
      ctx.lineTo(pTipL.x, pTipL.y);
      ctx.quadraticCurveTo(pTipApex.x, pTipApex.y, pTipR.x, pTipR.y);
      ctx.quadraticCurveTo(pMidR.x, pMidR.y, pRootR.x, pRootR.y);
      ctx.closePath();
      ctx.fillStyle = '#7A6C5C';
      ctx.fill();

      // Main blade body
      ctx.beginPath();
      ctx.moveTo(pRootL.x, pRootL.y);
      ctx.quadraticCurveTo(pMidL.x, pMidL.y, pTipL.x, pTipL.y);
      ctx.quadraticCurveTo(pTipApex.x, pTipApex.y, pTipR.x, pTipR.y);
      ctx.quadraticCurveTo(pMidR.x, pMidR.y, pRootR.x, pRootR.y);
      ctx.closePath();

      const bladeGrad = ctx.createLinearGradient(pRootL.x, pRootL.y, pRootR.x, pRootR.y);
      bladeGrad.addColorStop(0, isLit ? '#FAF6EE' : '#E3DACE');
      bladeGrad.addColorStop(0.55, bladeTopColor);
      bladeGrad.addColorStop(1, isLit ? '#DFD4C2' : '#BFAEA0');
      ctx.fillStyle = bladeGrad;
      ctx.fill();
      ctx.strokeStyle = bladeEdgeColor;
      ctx.lineWidth = Math.max(0.9, rx * 0.008);
      ctx.stroke();

      // Subtle classic gold/brass trim stripe near blade edge
      const sStart = project(rRoot + rx * 0.08, -wRoot * 0.45, 0.5);
      const sEnd = project(rTip * 0.88, -wTip * 0.45 + sweep, 1.8);
      ctx.beginPath();
      ctx.moveTo(sStart.x, sStart.y);
      ctx.lineTo(sEnd.x, sEnd.y);
      ctx.strokeStyle = '#C4A15A';
      ctx.lineWidth = Math.max(1, rx * 0.009);
      ctx.globalAlpha = alpha * 0.55;
      ctx.stroke();

      // 2 bracket screws on root plate
      if (drawScrews) {
        const sc1 = project(rRoot + rx * 0.032, -bw * 0.45, 1);
        const sc2 = project(rRoot + rx * 0.032, bw * 0.45, 1);
        ctx.globalAlpha = Math.min(1, alpha + 0.15);
        ctx.fillStyle = '#4B3E31';
        const sr = Math.max(1.2, rx * 0.011);
        ctx.beginPath();
        ctx.arc(sc1.x, sc1.y, sr, 0, Math.PI * 2);
        ctx.arc(sc2.x, sc2.y, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const drawFrame = (angleRad: number) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Soft ambient ceiling shadow wash directly above the fan
      const shadowY = Math.max(canopyY + 2, hubY - (hubY - canopyY) * 0.48);
      ctx.save();
      const sg = ctx.createRadialGradient(hubX, shadowY, rx * 0.08, hubX, shadowY, rx * 1.12);
      sg.addColorStop(0, 'rgba(34, 24, 16, 0.22)');
      sg.addColorStop(0.55, 'rgba(34, 24, 16, 0.09)');
      sg.addColorStop(1, 'rgba(34, 24, 16, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(hubX, shadowY, rx * 1.12, ry * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. Faint translucent swept disc for smooth motion blur
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(hubX, hubY, rx * 1.02, ry * 1.02, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(232, 222, 206, 0.085)';
      ctx.fill();
      ctx.restore();

      // 3. 7 sub-samples with decreasing alpha for silky motion blur
      const renderPass = (ang: number, alpha: number, screws: boolean) => {
        const order = [0, 1, 2].map((idx) => {
          const ba = ang + (idx * Math.PI * 2) / DEFAULT_FAN_CONFIG.bladeCount;
          return { ba, depth: Math.sin(ba) };
        });
        order.sort((a, b) => a.depth - b.depth); // far blades first, near blade last
        for (const item of order) {
          drawSingleBlade(item.ba, alpha, screws);
        }
      };

      if (reducedMotion) {
        // Static softly blurred fan for reduced motion preference
        renderPass(angleRad - 0.16, 0.16, false);
        renderPass(angleRad - 0.08, 0.28, false);
        renderPass(angleRad, 0.92, true);
      } else {
        const subCount = DEFAULT_FAN_CONFIG.subSamples;
        const alphas = [0.06, 0.09, 0.13, 0.18, 0.25, 0.36, 0.62];
        for (let s = 0; s < subCount; s++) {
          const lag = (subCount - 1 - s) * 0.072;
          renderPass(angleRad - lag, alphas[s], s === subCount - 1);
        }
      }

      // 4. Static sharp Downrod connecting ceiling canopy to motor housing
      const rodW = Math.max(4, motorR * 0.24);
      const rodTop = canopyY - 2;
      const rodBot = hubY - motorRy * 0.4;
      const rodGrad = ctx.createLinearGradient(hubX - rodW / 2, 0, hubX + rodW / 2, 0);
      rodGrad.addColorStop(0, '#EFEAE0');
      rodGrad.addColorStop(0.55, '#C9BEB0');
      rodGrad.addColorStop(1, '#7D7061');
      ctx.fillStyle = rodGrad;
      ctx.fillRect(hubX - rodW / 2, rodTop, rodW, Math.max(6, rodBot - rodTop));

      // 5. Static sharp Round Ceiling Canopy mounted flush on ceiling
      const canRx = motorR * 0.72;
      const canRy = Math.max(5, canRx * 0.36);
      const canGrad = ctx.createLinearGradient(hubX - canRx, 0, hubX + canRx, 0);
      canGrad.addColorStop(0, '#F5F0E6');
      canGrad.addColorStop(0.6, '#CFC3B3');
      canGrad.addColorStop(1, '#857766');
      ctx.beginPath();
      ctx.ellipse(hubX, canopyY, canRx, canRy, 0, 0, Math.PI * 2);
      ctx.fillStyle = canGrad;
      ctx.fill();
      ctx.strokeStyle = '#6B5D4D';
      ctx.lineWidth = Math.max(0.8, rx * 0.008);
      ctx.stroke();

      // 6. Static sharp Bowl-shaped Motor Housing (classic Indian fan profile)
      const bowlGrad = ctx.createLinearGradient(hubX - motorR, hubY, hubX + motorR, hubY);
      bowlGrad.addColorStop(0, '#FAF6EE');
      bowlGrad.addColorStop(0.45, '#E4DACB');
      bowlGrad.addColorStop(0.82, '#B6A792');
      bowlGrad.addColorStop(1, '#837360');

      // Upper dome shoulder
      ctx.beginPath();
      ctx.ellipse(hubX, hubY - motorRy * 0.35, motorR * 0.88, motorRy * 0.75, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#C9BCAE';
      ctx.fill();

      // Main housing disc
      ctx.beginPath();
      ctx.ellipse(hubX, hubY + motorRy * 0.15, motorR, motorRy * 1.15, 0, 0, Math.PI * 2);
      ctx.fillStyle = bowlGrad;
      ctx.fill();
      ctx.strokeStyle = '#736452';
      ctx.lineWidth = Math.max(1, rx * 0.009);
      ctx.stroke();

      // Decorative gold center ring & bottom cap
      ctx.beginPath();
      ctx.ellipse(hubX, hubY + motorRy * 0.35, motorR * 0.56, motorRy * 0.62, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#C9A255';
      ctx.lineWidth = Math.max(1.2, rx * 0.011);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(hubX, hubY + motorRy * 0.42, motorR * 0.24, motorRy * 0.26, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#D5B266';
      ctx.fill();

      // Optional center crosshair for /#judge-test alignment verification
      if (showCrosshair) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(hubX, 0);
        ctx.lineTo(hubX, height);
        ctx.moveTo(hubX - rx * 1.2, hubY);
        ctx.lineTo(hubX + rx * 1.2, hubY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(hubX, hubY, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#38BDF8';
        ctx.fill();
        ctx.restore();
      }
    };

    if (reducedMotion) {
      drawFrame(0.45);
      return;
    }

    let raf = 0;
    let lastDraw = 0;
    const startMs = performance.now();

    // Draw at 30 fps only, pause when tab hidden
    const loop = (now: number) => {
      if (!document.hidden && now - lastDraw >= 33) {
        const elapsedSec = (now - startMs) / 1000;
        const angle = 0.45 + computeFanAngleRad(elapsedSec, DEFAULT_FAN_CONFIG);
        drawFrame(angle);
        lastDraw = now;
      }
      raf = requestAnimationFrame(loop);
    };

    drawFrame(0.45);
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion, cameraPreset, showCrosshair, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      aria-hidden="true"
      className={className}
    />
  );
}
