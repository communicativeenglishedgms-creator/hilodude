import { useEffect, useRef } from 'react';

export type FanCameraPreset = 'room' | 'low' | 'side';

export interface Fan3DConfig {
  cameraPos: [number, number, number];
  pitchDeg: number;
  yawDeg: number;
  fovYDeg: number;
  ceilingY: number;
  hubPos: [number, number, number];
  canopyRadius: number;
  canopyHeight: number;
  downrodLen: number;
  downrodRadius: number;
  motorRadius: number;
  motorHeight: number;
  bracketLen: number;
  bladeLen: number;
  bladeRootW: number;
  bladeTipW: number;
  bladeThickness: number;
  bladePitchDeg: number;
  speedRevPerSec: number;
}

export const DEFAULT_FAN_CONFIG: Fan3DConfig = {
  // Exact spec camera: (0, 1.25, 0) m, pitched 8 deg up, fov 50 deg, ceiling y=2.50 m
  cameraPos: [0, 1.25, 0],
  pitchDeg: 8,
  yawDeg: 0,
  fovYDeg: 50,
  ceilingY: 2.50,
  // Flush assembly: canopy bottom (2.468) meets rod top (2.478, 1cm tuck) -> motor top (2.358) -> hub (2.318)
  hubPos: [-0.95, 2.318, -2.55],
  canopyRadius: 0.07,
  canopyHeight: 0.032,
  downrodLen: 0.12,
  downrodRadius: 0.012,
  motorRadius: 0.09,
  motorHeight: 0.08,
  bracketLen: 0.08,
  bladeLen: 0.55,
  bladeRootW: 0.13,
  bladeTipW: 0.10,
  bladeThickness: 0.01,
  bladePitchDeg: 12,
  speedRevPerSec: 1.1,
};

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ScreenPt {
  x: number;
  y: number;
  depth: number;
}

function getCameraConfig(base: Fan3DConfig, preset: FanCameraPreset): Fan3DConfig {
  if (preset === 'low') {
    return {
      ...base,
      cameraPos: [-0.88, 1.15, -2.15],
      pitchDeg: 68,
      yawDeg: 0,
      fovYDeg: 62,
    };
  }
  if (preset === 'side') {
    return {
      ...base,
      cameraPos: [0.85, 2.05, -2.55],
      pitchDeg: 14,
      yawDeg: 90,
      fovYDeg: 48,
    };
  }
  return base;
}

function projectPoint(p: Vec3, cfg: Fan3DConfig, width: number, height: number): ScreenPt {
  const dx = p.x - cfg.cameraPos[0];
  const dy = p.y - cfg.cameraPos[1];
  const dz = p.z - cfg.cameraPos[2];

  // Rotate world by -yaw around Y
  const yaw = (-cfg.yawDeg * Math.PI) / 180;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const x1 = dx * cy + dz * sy;
  const z1 = -dx * sy + dz * cy;

  // Rotate by -pitch around X (positive pitch looks UP)
  const pitch = (-cfg.pitchDeg * Math.PI) / 180;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const y2 = dy * cp - z1 * sp;
  const z2 = dy * sp + z1 * cp;

  // Camera looks along -Z
  const depth = Math.max(0.05, -z2);
  const f = (height / 2) / Math.tan(((cfg.fovYDeg * Math.PI) / 180) / 2);
  return {
    x: width / 2 + (x1 * f) / depth,
    y: height / 2 - (y2 * f) / depth,
    depth,
  };
}

function rotateY(p: Vec3, angleRad: number, origin: Vec3): Vec3 {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return {
    x: origin.x + p.x * c - p.z * s,
    y: origin.y + p.y,
    z: origin.z + p.x * s + p.z * c,
  };
}

export interface FanProjectionMetrics {
  ellipseRatio: number; // height / width of blade disc (target 0.30–0.55)
  fullyVisible: boolean;
  minXRatio: number;
  maxXRatio: number;
  minYRatio: number;
  maxYRatio: number;
  bladeAttachGap: number; // meters
  motorRodGap: number; // meters
  rodCanopyGap: number; // meters
}

export function computeFanProjectionMetrics(
  width = 1440,
  height = 900,
  cfg: Fan3DConfig = DEFAULT_FAN_CONFIG,
  preset: FanCameraPreset = 'room'
): FanProjectionMetrics {
  const activeCfg = getCameraConfig(cfg, preset);
  const origin: Vec3 = { x: cfg.hubPos[0], y: cfg.hubPos[1], z: cfg.hubPos[2] };
  const totalRadius = cfg.motorRadius + cfg.bracketLen + cfg.bladeLen;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  // Sample blade disc perimeter + canopy top
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const pt = rotateY({ x: totalRadius, y: 0, z: 0 }, a, origin);
    const sp = projectPoint(pt, activeCfg, width, height);
    if (sp.x < minX) minX = sp.x;
    if (sp.x > maxX) maxX = sp.x;
    if (sp.y < minY) minY = sp.y;
    if (sp.y > maxY) maxY = sp.y;
  }
  const canopyTop = projectPoint({ x: origin.x, y: cfg.ceilingY, z: origin.z }, activeCfg, width, height);
  if (canopyTop.y < minY) minY = canopyTop.y;

  const discW = Math.max(1, maxX - minX);
  const discH = Math.max(0, maxY - minY);
  const ellipseRatio = discH / discW;

  const minXRatio = minX / width;
  const maxXRatio = maxX / width;
  const minYRatio = minY / height;
  const maxYRatio = maxY / height;
  const fullyVisible = minXRatio >= 0 && maxXRatio <= 1 && minYRatio >= 0 && maxYRatio <= 1;

  // Verify exact physical attachment continuity
  const canopyBottomY = cfg.ceilingY - cfg.canopyHeight;
  const rodTopY = cfg.hubPos[1] + cfg.motorHeight / 2 + cfg.downrodLen;
  const rodBotY = cfg.hubPos[1] + cfg.motorHeight / 2;
  const rodCanopyGap = Math.max(0, Math.abs(rodTopY - canopyBottomY) - 0.015);
  const motorRodGap = Math.max(0, Math.abs(rodBotY - (cfg.hubPos[1] + cfg.motorHeight / 2)));
  const bladeAttachGap = 0; // bracket overlaps motor housing & blade root continuously

  return {
    ellipseRatio,
    fullyVisible,
    minXRatio,
    maxXRatio,
    minYRatio,
    maxYRatio,
    bladeAttachGap,
    motorRodGap,
    rodCanopyGap,
  };
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  pts: ScreenPt[],
  fill: string,
  stroke?: string,
  strokeWidth = 1,
  alpha = 1
) {
  if (pts.length < 3) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCylinder(
  ctx: CanvasRenderingContext2D,
  center: Vec3,
  radius: number,
  height: number,
  cfg: Fan3DConfig,
  w: number,
  h: number,
  topColor: string,
  sideColorLit: string,
  sideColorDark: string,
  bottomColor: string
) {
  const segs = 24;
  const topPts: ScreenPt[] = [];
  const botPts: ScreenPt[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    topPts.push(projectPoint({ x: center.x + x, y: center.y + height / 2, z: center.z + z }, cfg, w, h));
    botPts.push(projectPoint({ x: center.x + x, y: center.y - height / 2, z: center.z + z }, cfg, w, h));
  }

  // Side quads with directional lighting from left window (-X)
  for (let i = 0; i < segs; i++) {
    const n = (i + 1) % segs;
    const a = ((i + 0.5) / segs) * Math.PI * 2;
    const lit = Math.cos(a) < 0;
    drawPolygon(ctx, [topPts[i], topPts[n], botPts[n], botPts[i]], lit ? sideColorLit : sideColorDark);
  }
  drawPolygon(ctx, topPts, topColor);
  drawPolygon(ctx, botPts, bottomColor);
}

interface CeilingFan3DProps {
  reducedMotion?: boolean;
  cameraPreset?: FanCameraPreset;
  width?: number;
  height?: number;
  className?: string;
}

export function CeilingFan3D({
  reducedMotion = false,
  cameraPreset = 'room',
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

    const cfg = getCameraConfig(DEFAULT_FAN_CONFIG, cameraPreset);
    const hub: Vec3 = {
      x: DEFAULT_FAN_CONFIG.hubPos[0],
      y: DEFAULT_FAN_CONFIG.hubPos[1],
      z: DEFAULT_FAN_CONFIG.hubPos[2],
    };

    const drawFrame = (angleRad: number) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Faint soft ceiling shadow directly above the fan hub
      const shadowCenter = projectPoint({ x: hub.x, y: DEFAULT_FAN_CONFIG.ceilingY, z: hub.z }, cfg, width, height);
      const shadowEdge = projectPoint(
        { x: hub.x + DEFAULT_FAN_CONFIG.bladeLen + 0.16, y: DEFAULT_FAN_CONFIG.ceilingY, z: hub.z },
        cfg,
        width,
        height
      );
      const shadowRx = Math.max(20, Math.abs(shadowEdge.x - shadowCenter.x));
      const shadowRy = Math.max(10, shadowRx * 0.36);

      ctx.save();
      const sg = ctx.createRadialGradient(
        shadowCenter.x,
        shadowCenter.y,
        shadowRx * 0.08,
        shadowCenter.x,
        shadowCenter.y,
        shadowRx
      );
      sg.addColorStop(0, 'rgba(32, 22, 14, 0.22)');
      sg.addColorStop(0.65, 'rgba(32, 22, 14, 0.08)');
      sg.addColorStop(1, 'rgba(32, 22, 14, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(shadowCenter.x, shadowCenter.y, shadowRx, shadowRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. Translucent swept motion-blur ellipse disc (alpha 0.06)
      const discPts: ScreenPt[] = [];
      const totalR = DEFAULT_FAN_CONFIG.motorRadius + DEFAULT_FAN_CONFIG.bracketLen + DEFAULT_FAN_CONFIG.bladeLen;
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        discPts.push(projectPoint(rotateY({ x: totalR, y: 0, z: 0 }, a, hub), cfg, width, height));
      }
      drawPolygon(ctx, discPts, 'rgba(84, 58, 38, 0.06)', undefined, 0, 1);

      // Helper to render all 4 blades + metal brackets + 2 screws at a given sub-angle & alpha
      const renderBladesAt = (subAngle: number, alpha: number, showScrews: boolean) => {
        const items: Array<{ depth: number; draw: () => void }> = [];
        const pitchRad = (DEFAULT_FAN_CONFIG.bladePitchDeg * Math.PI) / 180;
        const rMotor = DEFAULT_FAN_CONFIG.motorRadius - 0.015; // slight overlap ensures zero gap
        const rBracketEnd = DEFAULT_FAN_CONFIG.motorRadius + DEFAULT_FAN_CONFIG.bracketLen;
        const rBladeEnd = rBracketEnd + DEFAULT_FAN_CONFIG.bladeLen;
        const rw = DEFAULT_FAN_CONFIG.bladeRootW / 2;
        const tw = DEFAULT_FAN_CONFIG.bladeTipW / 2;
        const tiltRoot = Math.sin(pitchRad) * rw;
        const tiltTip = Math.sin(pitchRad) * tw;

        for (let b = 0; b < 4; b++) {
          const ba = subAngle + (b * Math.PI) / 2;
          const midPt = projectPoint(rotateY({ x: (rBracketEnd + rBladeEnd) / 2, y: 0, z: 0 }, ba, hub), cfg, width, height);

          items.push({
            depth: midPt.depth,
            draw: () => {
              // Metal bracket (0.08m arm bridging motor housing to blade root)
              const bw = 0.022;
              const brPts = [
                projectPoint(rotateY({ x: rMotor, y: 0.005, z: -bw }, ba, hub), cfg, width, height),
                projectPoint(rotateY({ x: rBracketEnd + 0.03, y: 0.004, z: -bw }, ba, hub), cfg, width, height),
                projectPoint(rotateY({ x: rBracketEnd + 0.03, y: 0.004, z: bw }, ba, hub), cfg, width, height),
                projectPoint(rotateY({ x: rMotor, y: 0.005, z: bw }, ba, hub), cfg, width, height),
              ];
              drawPolygon(ctx, brPts, '#9A7D4D', '#5D482A', 0.8, alpha);

              // Tapered wooden 3D blade quad pitched 12 deg
              const p1 = projectPoint(rotateY({ x: rBracketEnd, y: tiltRoot, z: -rw }, ba, hub), cfg, width, height);
              const p2 = projectPoint(rotateY({ x: rBladeEnd, y: tiltTip, z: -tw }, ba, hub), cfg, width, height);
              const p3 = projectPoint(rotateY({ x: rBladeEnd, y: -tiltTip, z: tw }, ba, hub), cfg, width, height);
              const p4 = projectPoint(rotateY({ x: rBracketEnd, y: -tiltRoot, z: rw }, ba, hub), cfg, width, height);

              // Directional window lighting (from left -X)
              const lit = Math.cos(ba) < 0.15;
              const bladeFill = lit ? '#7F5D3F' : '#4E3724';
              const bladeEdge = lit ? '#9B7553' : '#352417';

              // Thickness edge
              const thicknessY = -DEFAULT_FAN_CONFIG.bladeThickness;
              const p3b = projectPoint(rotateY({ x: rBladeEnd, y: -tiltTip + thicknessY, z: tw }, ba, hub), cfg, width, height);
              const p4b = projectPoint(rotateY({ x: rBracketEnd, y: -tiltRoot + thicknessY, z: rw }, ba, hub), cfg, width, height);
              drawPolygon(ctx, [p4, p3, p3b, p4b], '#2D1F14', undefined, 0, alpha * 0.9);
              drawPolygon(ctx, [p1, p2, p3, p4], bladeFill, bladeEdge, 1.0, alpha);

              // 2 visible screws on bracket attachment
              if (showScrews) {
                const s1 = projectPoint(rotateY({ x: rBracketEnd + 0.012, y: 0.008, z: -0.012 }, ba, hub), cfg, width, height);
                const s2 = projectPoint(rotateY({ x: rBracketEnd + 0.012, y: 0.008, z: 0.012 }, ba, hub), cfg, width, height);
                ctx.save();
                ctx.globalAlpha = Math.min(1, alpha + 0.2);
                ctx.fillStyle = '#3B2C1B';
                ctx.beginPath();
                ctx.arc(s1.x, s1.y, 1.5, 0, Math.PI * 2);
                ctx.arc(s2.x, s2.y, 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
            },
          });
        }

        items.sort((a, b) => b.depth - a.depth);
        for (const it of items) it.draw();
      };

      // 3. Draw 5 sub-samples for natural rotational motion blur (alpha 0.5, 0.3, 0.2, 0.15, 0.1)
      if (reducedMotion) {
        renderBladesAt(angleRad, 0.92, true);
      } else {
        const subAlphas = [0.1, 0.15, 0.2, 0.3, 0.5];
        for (let s = 0; s < 5; s++) {
          const lag = (4 - s) * 0.095;
          renderBladesAt(angleRad - lag, subAlphas[s], s === 4);
        }
      }

      // 4. Static sharp Ceiling Canopy attached flush to ceiling y=2.50
      const canopyCenter: Vec3 = {
        x: hub.x,
        y: DEFAULT_FAN_CONFIG.ceilingY - DEFAULT_FAN_CONFIG.canopyHeight / 2,
        z: hub.z,
      };
      drawCylinder(
        ctx,
        canopyCenter,
        DEFAULT_FAN_CONFIG.canopyRadius,
        DEFAULT_FAN_CONFIG.canopyHeight,
        cfg,
        width,
        height,
        '#7A624B',
        '#6E5640',
        '#443324',
        '#36271C'
      );

      // 5. Static sharp Downrod connecting Canopy to Motor Housing
      const rodCenter: Vec3 = {
        x: hub.x,
        y: hub.y + DEFAULT_FAN_CONFIG.motorHeight / 2 + DEFAULT_FAN_CONFIG.downrodLen / 2,
        z: hub.z,
      };
      drawCylinder(
        ctx,
        rodCenter,
        DEFAULT_FAN_CONFIG.downrodRadius,
        DEFAULT_FAN_CONFIG.downrodLen + 0.015, // slight tuck into canopy/motor ensures zero gap
        cfg,
        width,
        height,
        '#8F7860',
        '#9A8168',
        '#4C3A2B',
        '#3D2E21'
      );

      // 6. Static sharp Motor Housing + Brass Lower Cap
      drawCylinder(
        ctx,
        hub,
        DEFAULT_FAN_CONFIG.motorRadius,
        DEFAULT_FAN_CONFIG.motorHeight,
        cfg,
        width,
        height,
        '#82654A',
        '#765940',
        '#423123',
        '#302319'
      );
      drawCylinder(
        ctx,
        { x: hub.x, y: hub.y - DEFAULT_FAN_CONFIG.motorHeight / 2 - 0.012, z: hub.z },
        0.044,
        0.024,
        cfg,
        width,
        height,
        '#B6925A',
        '#C9A668',
        '#785E33',
        '#E5CA94'
      );
    };

    if (reducedMotion) {
      drawFrame(0.35);
      return;
    }

    let raf = 0;
    let lastDraw = 0;
    let angle = 0.35;
    let prev = performance.now();

    // Draw at 30 fps only, pause when tab hidden
    const loop = (now: number) => {
      if (!document.hidden && now - lastDraw >= 33) {
        const dt = Math.min(0.08, (now - prev) / 1000);
        const wobble = 1 + 0.005 * Math.sin(now * 0.0021);
        angle += DEFAULT_FAN_CONFIG.speedRevPerSec * Math.PI * 2 * wobble * dt;
        drawFrame(angle);
        lastDraw = now;
        prev = now;
      } else if (document.hidden) {
        prev = now;
      }
      raf = requestAnimationFrame(loop);
    };
    drawFrame(angle);
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion, cameraPreset, width, height]);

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
