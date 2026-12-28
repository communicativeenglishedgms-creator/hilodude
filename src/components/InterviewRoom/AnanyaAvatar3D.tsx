import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TalkingHead } from '@met4citizen/talkinghead';
import { HeadAudio } from '@met4citizen/headaudio/modules/headaudio.mjs';
import type { AvatarActivity, AvatarEmotion } from '@/src/types';
import {
  ANANYA_3D_ASSETS,
  DEFAULT_ANANYA_3D_CONFIG,
  sanitizeAnanya3DConfig,
  type Ananya3DConfig,
} from '@/src/constants/ananya3d';
import { KokoroTtsService, type KokoroProgressState } from '@/src/services/KokoroTtsService';
import { buildOffice3DProps, type Office3DPropsBundle } from './office3dProps';

interface AnanyaAvatar3DProps {
  firstName?: string;
  activity: AvatarActivity;
  emotion?: AvatarEmotion;
  isSpeaking?: boolean;
  hideNameplate?: boolean;
  reducedMotion?: boolean;
  configOverride?: Partial<Ananya3DConfig> | null;
  savedConfig?: Partial<Ananya3DConfig> | null;
  onStatusChange?: (status: 'loading' | 'ready' | 'fallback', detail?: string) => void;
  className?: string;
}

function detectWebGLSupport(): { ok: boolean; isSoftwareGl: boolean; reason?: string } {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) {
      return { ok: false, isSoftwareGl: false, reason: 'WebGL is unavailable on this device.' };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software|mesa offscreen/i.test(rendererStr);
    const lose = gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    return { ok: true, isSoftwareGl };
  } catch {
    return { ok: false, isSoftwareGl: false, reason: 'Unable to initialize 3D graphics.' };
  }
}

function isWeakDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  // Conservative check: never reject normal integrated-GPU or dual-core laptops
  return typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 1;
}

const VISEME_KEYS = [
  'viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U',
  'viseme_PP', 'viseme_SS', 'viseme_TH', 'viseme_DD', 'viseme_FF',
  'viseme_kk', 'viseme_nn', 'viseme_RR', 'viseme_CH', 'viseme_sil',
];

async function resolveWorkingModelUrl(): Promise<{ url: string; source: 'local' | 'mirror' }> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(ANANYA_3D_ASSETS.modelUrl, { method: 'HEAD', signal: controller.signal });
    window.clearTimeout(timer);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && !ct.includes('text/html')) {
      return { url: ANANYA_3D_ASSETS.modelUrl, source: 'local' };
    }
  } catch {
    // Fall through to verified CC0 mirror
  }
  return { url: ANANYA_3D_ASSETS.modelFallbackUrl, source: 'mirror' };
}

function mapEmotionToMood(emotion: AvatarEmotion | undefined): string {
  switch (emotion) {
    case 'pleased':
    case 'happy':
    case 'encouraging':
      return 'happy';
    case 'concerned':
      return 'sad';
    default:
      return 'neutral';
  }
}

/**
 * Calm seated pose for mpfb.glb so forearms curve gently forward and hands rest above the desk surface.
 */
function buildSeatedDeskPose() {
  return {
    standing: false,
    sitting: true,
    props: {
      'Hips.position': { x: 0, y: 0.94, z: -0.02 },
      'Hips.rotation': { x: 0.0, y: 0, z: 0 },
      'Spine.rotation': { x: -0.04, y: 0, z: 0 },
      'Spine1.rotation': { x: -0.02, y: 0, z: 0 },
      'Spine2.rotation': { x: 0.02, y: 0, z: 0 },
      'Neck.rotation': { x: 0.02, y: 0, z: 0 },
      'Head.rotation': { x: 0.0, y: 0, z: 0 },
      'LeftShoulder.rotation': { x: 1.62, y: -0.06, z: -1.48 },
      'LeftArm.rotation': { x: 0.92, y: 0.28, z: 0.14 },
      'LeftForeArm.rotation': { x: -0.62, y: 0.25, z: 0.96 },
      'LeftHand.rotation': { x: 0.12, y: -0.18, z: 0.08 },
      'RightShoulder.rotation': { x: 1.62, y: 0.06, z: 1.48 },
      'RightArm.rotation': { x: 0.92, y: -0.28, z: -0.14 },
      'RightForeArm.rotation': { x: -0.62, y: -0.25, z: -0.96 },
      'RightHand.rotation': { x: 0.12, y: 0.18, z: -0.08 },
      'LeftUpLeg.rotation': { x: -1.52, y: 0.08, z: -3.02 },
      'LeftLeg.rotation': { x: -1.35, y: 0.05, z: 0 },
      'RightUpLeg.rotation': { x: -1.52, y: -0.08, z: 3.02 },
      'RightLeg.rotation': { x: -1.35, y: -0.05, z: 0 },
    },
  };
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const AnanyaAvatar3D = memo(function AnanyaAvatar3D({
  firstName = 'Ananya',
  activity,
  emotion = 'neutral',
  isSpeaking = false,
  hideNameplate = false,
  reducedMotion = false,
  configOverride = null,
  savedConfig = null,
  onStatusChange,
  className = '',
}: AnanyaAvatar3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [avatarLoadPct, setAvatarLoadPct] = useState(0);
  const [avatarReady, setAvatarReady] = useState(false);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [modelSourceNote, setModelSourceNote] = useState<'local' | 'mirror' | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [forceTry3D, setForceTry3D] = useState(false);
  const [voiceProgress, setVoiceProgress] = useState<KokoroProgressState>(() => KokoroTtsService.getState());

  const onStatusChangeRef = useRef(onStatusChange);
  onStatusChangeRef.current = onStatusChange;

  const cfg = useMemo<Ananya3DConfig>(
    () =>
      sanitizeAnanya3DConfig({
        ...DEFAULT_ANANYA_3D_CONFIG,
        ...(savedConfig || {}),
        ...(configOverride || {}),
      }),
    [savedConfig, configOverride]
  );

  const cfgRef = useRef<Ananya3DConfig>(cfg);
  cfgRef.current = cfg;

  const isSpeakingRef = useRef(isSpeaking);
  isSpeakingRef.current = isSpeaking;
  const activityRef = useRef(activity);
  activityRef.current = activity;

  const sceneRefs = useRef<{
    head: InstanceType<typeof TalkingHead> | null;
    headaudio: InstanceType<typeof HeadAudio> | null;
    audioCtx: AudioContext | null;
    propsBundle: Office3DPropsBundle | null;
    camera: THREE.PerspectiveCamera | null;
    keyLight: THREE.DirectionalLight | null;
    fillLight: THREE.DirectionalLight | null;
    rimLight: THREE.DirectionalLight | null;
    avatarGroup: THREE.Group | null;
  }>({
    head: null,
    headaudio: null,
    audioCtx: null,
    propsBundle: null,
    camera: null,
    keyLight: null,
    fillLight: null,
    rimLight: null,
    avatarGroup: null,
  });

  // Subscribe to Kokoro TTS download progress
  useEffect(() => KokoroTtsService.onProgress(setVoiceProgress), []);

  // Apply live admin slider updates smoothly without recreating the WebGL context
  useEffect(() => {
    const refs = sceneRefs.current;
    if (refs.avatarGroup) {
      refs.avatarGroup.scale.setScalar(cfg.avatarScale);
      refs.avatarGroup.position.y = cfg.avatarY;
    }
    if (refs.propsBundle) {
      refs.propsBundle.setDeskTransform(cfg.deskY, cfg.deskZ);
      refs.propsBundle.setChairY(cfg.avatarY);
    }
    if (refs.keyLight) refs.keyLight.intensity = cfg.keyLightIntensity;
    if (refs.fillLight) refs.fillLight.intensity = cfg.fillLightIntensity;
    if (refs.rimLight) refs.rimLight.intensity = cfg.rimLightIntensity;
    if (refs.camera) {
      refs.camera.fov = cfg.cameraFov;
      refs.camera.position.set(0, cfg.cameraY, cfg.cameraZ);
      refs.camera.lookAt(0, cfg.cameraY - 0.04, 0);
      refs.camera.updateProjectionMatrix();
    }
  }, [cfg]);

  // Mood, eye contact, and subtle nods driven by conversation state
  useEffect(() => {
    const head = sceneRefs.current.head;
    if (!head || !avatarReady) return;
    try {
      head.setMood(mapEmotionToMood(emotion));
      if (activity === 'listening') {
        head.lookAtCamera(1400);
      } else if (activity === 'thinking') {
        head.lookAt(0.18, 0.25, 1100);
      } else if (isSpeaking) {
        head.lookAtCamera(1800);
      }
    } catch {
      // safe no-op during teardown
    }
  }, [avatarReady, activity, emotion, isSpeaking]);

  // Main Three.js + TalkingHead + HeadAudio lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const webgl = detectWebGLSupport();
    if (!webgl.ok) {
      setFallbackReason(webgl.reason || '3D graphics unavailable.');
      onStatusChangeRef.current?.('fallback', webgl.reason);
      return;
    }
    if (!forceTry3D && isWeakDevice()) {
      const msg = 'Using lightweight mode for low-memory devices.';
      setFallbackReason(msg);
      onStatusChangeRef.current?.('fallback', msg);
      return;
    }

    setFallbackReason(null);
    setAvatarReady(false);
    setAvatarLoadPct(0);
    onStatusChangeRef.current?.('loading');
    let disposed = false;
    let rafId = 0;
    let tabHidden = document.hidden;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const dpr = webgl.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !webgl.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = !webgl.isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Subtle interior IBL for glass, metallic laptop, skin, and hair sheen
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(cfgRef.current.cameraFov, width / height, 0.1, 25);

    const computeResponsiveCamera = (w: number, h: number) => {
      const aspect = Math.max(0.45, Math.min(2.6, w / Math.max(1, h)));
      const base = cfgRef.current;
      // Pull back gracefully on narrow portrait phones so head & hands are never cut off
      const portraitPull = aspect < 1.0 ? Math.min(0.95, (1.0 - aspect) * 1.45) : 0;
      const fovBoost = aspect < 0.8 ? (0.8 - aspect) * 16 : 0;
      camera.aspect = aspect;
      camera.fov = Math.min(54, base.cameraFov + fovBoost);
      camera.position.set(0, base.cameraY + portraitPull * 0.05, base.cameraZ + portraitPull);
      camera.lookAt(0, base.cameraY - 0.05, 0);
      camera.updateProjectionMatrix();
    };
    computeResponsiveCamera(width, height);

    // 3-point lighting matching office3d.png (warm sunlit window on the RIGHT, soft fill from LEFT)
    const hemi = new THREE.HemisphereLight(0xfff5e6, 0x6b5340, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff0d4, cfgRef.current.keyLightIntensity);
    keyLight.position.set(3.2, 2.8, 2.4);
    keyLight.castShadow = !webgl.isSoftwareGl;
    if (!webgl.isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 9;
      keyLight.shadow.camera.left = -2.2;
      keyLight.shadow.camera.right = 2.2;
      keyLight.shadow.camera.top = 2.4;
      keyLight.shadow.camera.bottom = -0.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.radius = 3;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdde8f5, cfgRef.current.fillLightIntensity);
    fillLight.position.set(-2.8, 1.9, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffecd0, cfgRef.current.rimLightIntensity);
    rimLight.position.set(1.6, 2.4, -2.6);
    scene.add(rimLight);

    // Office 3D props (walnut desk, chair, closed laptop, papers, glass of water)
    const propsBundle = buildOffice3DProps({
      isSoftwareGl: webgl.isSoftwareGl,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    });
    propsBundle.setDeskTransform(cfgRef.current.deskY, cfgRef.current.deskZ);
    propsBundle.setChairY(cfgRef.current.avatarY);
    scene.add(propsBundle.deskGroup);
    scene.add(propsBundle.chairGroup);

    // Dedicated group for TalkingHead avatar so size/height sliders move the whole avatar cleanly
    const avatarGroup = new THREE.Group();
    avatarGroup.scale.setScalar(cfgRef.current.avatarScale);
    avatarGroup.position.y = cfgRef.current.avatarY;
    scene.add(avatarGroup);

    // Dedicated AudioContext shared by TalkingHead + HeadAudio + Kokoro PCM playback
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    const audioCtx = AudioCtxCtor ? new AudioCtxCtor() : null;

    let head: InstanceType<typeof TalkingHead> | null = null;
    let headaudio: InstanceType<typeof HeadAudio> | null = null;
    let activePcmSource: AudioBufferSourceNode | null = null;
    let delayNode: DelayNode | null = null;

    sceneRefs.current = {
      head: null,
      headaudio: null,
      audioCtx,
      propsBundle,
      camera,
      keyLight,
      fillLight,
      rimLight,
      avatarGroup,
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) {
        setFallbackReason('3D graphics context was interrupted.');
        onStatusChangeRef.current?.('fallback', 'webglcontextlost');
      }
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    const resetMouthVisemes = (th: InstanceType<typeof TalkingHead> | null) => {
      const mt = (th as unknown as { mtAvatar?: Record<string, { newvalue: number; needsUpdate: boolean }> })?.mtAvatar;
      if (!mt) return;
      for (const k of VISEME_KEYS) {
        if (mt[k]) {
          mt[k].newvalue = 0;
          mt[k].needsUpdate = true;
        }
      }
    };

    // Setup HeadAudio lip-sync driven by actual playing audio buffer
    const initHeadAudio = async (th: InstanceType<typeof TalkingHead>) => {
      if (!audioCtx) return;
      try {
        await audioCtx.audioWorklet.addModule(ANANYA_3D_ASSETS.headWorkletUrl);
        const ha = new HeadAudio(audioCtx, {
          visemeMinMs: 95,
          visemeRampMs: 85,
          visemeEasingSharpness: 5,
        });
        await ha.loadModel(ANANYA_3D_ASSETS.headModelUrl);
        ha.onvalue = (key: string, value: number) => {
          const mt = (th as unknown as { mtAvatar?: Record<string, { newvalue: number; needsUpdate: boolean }> }).mtAvatar;
          if (mt && mt[key]) {
            mt[key].newvalue = value;
            mt[key].needsUpdate = true;
          }
        };
        delayNode = audioCtx.createDelay(0.5);
        delayNode.delayTime.value = 0.085;
        delayNode.connect(audioCtx.destination);
        headaudio = ha;
        sceneRefs.current.headaudio = ha;
        ha.start();

        // Register PCM sink so Kokoro TTS routes directly through HeadAudio + delayed speaker output
        KokoroTtsService.setAudioSink(async (pcm, sampleRate, isActive) => {
          if (disposed || !isActive() || !audioCtx) return;
          if (audioCtx.state === 'suspended') {
            await audioCtx.resume().catch(() => {});
          }
          const buffer = audioCtx.createBuffer(1, pcm.length, sampleRate);
          buffer.getChannelData(0).set(pcm);

          await new Promise<void>((resolve) => {
            if (activePcmSource) {
              try {
                activePcmSource.stop();
                activePcmSource.disconnect();
              } catch {
                // ignore
              }
              activePcmSource = null;
            }
            const src = audioCtx.createBufferSource();
            src.buffer = buffer;
            // Drive lip-sync from the real audio stream and play slightly delayed so lips lead sound naturally
            src.connect(ha);
            if (delayNode) src.connect(delayNode);
            else src.connect(audioCtx.destination);
            activePcmSource = src;

            const stopCheck = window.setInterval(() => {
              if (disposed || !isActive()) {
                window.clearInterval(stopCheck);
                try {
                  src.stop();
                  src.disconnect();
                } catch {
                  // ignore
                }
                if (activePcmSource === src) activePcmSource = null;
                ha.resetTimer();
                resetMouthVisemes(th);
                resolve();
              }
            }, 60);

            src.onended = () => {
              window.clearInterval(stopCheck);
              if (activePcmSource === src) activePcmSource = null;
              try {
                src.disconnect();
              } catch {
                // ignore
              }
              resetMouthVisemes(th);
              resolve();
            };
            src.start();
          });
        });
      } catch (err) {
        console.warn('HeadAudio init failed, continuing without viseme analysis:', err);
      }
    };

    const boot = async () => {
      try {
        const th = new TalkingHead(container, {
          avatarOnly: true,
          avatarOnlyScene: avatarGroup,
          avatarOnlyCamera: camera,
          audioCtx: audioCtx || undefined,
          lipsyncModules: [],
          modelMovementFactor: reducedMotion ? 0.25 : 0.75,
          avatarIdleEyeContact: 0.72,
          avatarIdleHeadMove: reducedMotion ? 0.15 : 0.36,
          avatarSpeakingEyeContact: 0.88,
          avatarSpeakingHeadMove: reducedMotion ? 0.2 : 0.45,
          avatarMood: 'neutral',
          update: (dt: number) => {
            if (headaudio) headaudio.update(dt);
          },
        });
        head = th;
        sceneRefs.current.head = th;

        const resolved = await resolveWorkingModelUrl();
        if (disposed) {
          th.dispose();
          return;
        }
        setModelSourceNote(resolved.source);

        const loadProgress = (ev: { lengthComputable?: boolean; loaded?: number; total?: number }) => {
          if (disposed) return;
          if (ev.lengthComputable && ev.total && ev.total > 0) {
            setAvatarLoadPct(Math.min(100, Math.round((ev.loaded! / ev.total) * 100)));
          }
        };

        try {
          await th.showAvatar(
            {
              url: resolved.url,
              body: 'F',
              lipsyncLang: 'en',
              avatarMood: 'neutral',
              avatarIdleEyeContact: 0.72,
              avatarIdleHeadMove: reducedMotion ? 0.15 : 0.36,
              avatarSpeakingEyeContact: 0.88,
              avatarSpeakingHeadMove: reducedMotion ? 0.2 : 0.45,
            },
            loadProgress
          );
        } catch (firstLoadErr) {
          // If local GLB failed to parse/load, attempt the byte-identical CC0 mirror once
          if (resolved.source === 'local' && !disposed) {
            setModelSourceNote('mirror');
            await th.showAvatar(
              {
                url: ANANYA_3D_ASSETS.modelFallbackUrl,
                body: 'F',
                lipsyncLang: 'en',
                avatarMood: 'neutral',
                avatarIdleEyeContact: 0.72,
                avatarIdleHeadMove: reducedMotion ? 0.15 : 0.36,
                avatarSpeakingEyeContact: 0.88,
                avatarSpeakingHeadMove: reducedMotion ? 0.2 : 0.45,
              },
              loadProgress
            );
          } else {
            throw firstLoadErr;
          }
        }

        if (disposed) {
          th.dispose();
          return;
        }

        // Enable gentle shadows on avatar meshes when running on real GPU
        avatarGroup.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = !webgl.isSoftwareGl;
            mesh.receiveShadow = !webgl.isSoftwareGl;
          }
        });

        // Apply calm seated pose behind desk
        try {
          th.setPoseFromTemplate(buildSeatedDeskPose(), 0);
        } catch {
          // keep default standing pose behind desk if template keys differ
        }

        th.start();
        await initHeadAudio(th);

        // Kick off Kokoro TTS download in background immediately after avatar loads
        void KokoroTtsService.ensureLoaded();

        if (!disposed) {
          setAvatarLoadPct(100);
          setAvatarReady(true);
          onStatusChangeRef.current?.('ready');
        }
      } catch (err) {
        if (!disposed) {
          const msg = err instanceof Error ? err.message : 'Unable to load 3D interviewer.';
          setFallbackReason(msg);
          onStatusChangeRef.current?.('fallback', msg);
        }
      }
    };

    void boot();

    // Subtle natural breathing/nod timer without exaggerated movement
    let lastTime = performance.now();
    let nodCooldown = 0;

    const tick = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);
      if (tabHidden) {
        lastTime = now;
        return;
      }
      const dt = Math.min(80, Math.max(1, now - lastTime));
      lastTime = now;

      if (head && head.isRunning) {
        head.animate(dt);
        if (!reducedMotion && activityRef.current === 'listening') {
          nodCooldown -= dt;
          if (nodCooldown <= 0) {
            nodCooldown = 4800 + Math.random() * 2400;
            try {
              head.speakWithHands(0, 0.08);
            } catch {
              // optional subtle cue
            }
          }
        }
      }
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(tick);

    const onVisibility = () => {
      tabHidden = document.hidden;
      if (!tabHidden) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const ro = new ResizeObserver((entries) => {
      if (disposed) return;
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 1 || rect.height < 1) return;
      renderer.setSize(rect.width, rect.height, false);
      computeResponsiveCamera(rect.width, rect.height);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      KokoroTtsService.setAudioSink(null);

      if (activePcmSource) {
        try {
          activePcmSource.stop();
          activePcmSource.disconnect();
        } catch {
          // ignore
        }
        activePcmSource = null;
      }
      if (headaudio) {
        try {
          headaudio.stop();
          headaudio.disconnect();
        } catch {
          // ignore
        }
        headaudio = null;
      }
      if (delayNode) {
        try {
          delayNode.disconnect();
        } catch {
          // ignore
        }
        delayNode = null;
      }
      if (head) {
        try {
          head.dispose();
        } catch {
          // ignore
        }
        head = null;
      }
      propsBundle.dispose();
      envTarget.dispose();
      renderer.dispose();
      renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext();
      renderer.domElement.remove();
      if (audioCtx && audioCtx.state !== 'closed') {
        void audioCtx.close().catch(() => {});
      }
      sceneRefs.current = {
        head: null,
        headaudio: null,
        audioCtx: null,
        propsBundle: null,
        camera: null,
        keyLight: null,
        fillLight: null,
        rimLight: null,
        avatarGroup: null,
      };
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, retryNonce, forceTry3D]);

  const statusLabel = isSpeaking
    ? 'Speaking'
    : activity === 'listening'
      ? 'Listening'
      : activity === 'thinking' || activity === 'writing'
        ? 'Thinking'
        : 'Ready';

  const voiceLoading = voiceProgress.status === 'loading' && voiceProgress.progress < 100;
  const combinedShowProgress = !fallbackReason && (!avatarReady || voiceLoading);

  return (
    <div
      className={`relative w-full h-full overflow-hidden select-none bg-[#231912] ${className}`}
      aria-label={`Interviewer: ${firstName}, ${statusLabel}`}
    >
      {/* Room backdrop image blurred 2px as requested */}
      <img
        src={ANANYA_3D_ASSETS.officeBg}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        style={{ filter: 'blur(2px)', transform: 'scale(1.03)' }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'linear-gradient(to bottom, rgba(20,13,8,0.06), rgba(20,13,8,0.22))' }}
      />

      {/* Still-image fallback when WebGL / low-memory / model load fails */}
      {fallbackReason ? (
        <>
          <img
            src={ANANYA_3D_ASSETS.fallbackImage}
            alt={firstName}
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover object-[50%_26%]"
          />
          <div className="absolute top-3 left-3 z-20 max-w-xs rounded-xl bg-slate-950/90 border border-amber-400/40 px-3.5 py-2.5 text-xs text-amber-100 shadow-lg space-y-2">
            <p className="leading-snug">
              3D view unavailable: <span className="text-white/90">{fallbackReason}</span>
            </p>
            <button
              type="button"
              onClick={() => {
                setForceTry3D(true);
                setRetryNonce((n) => n + 1);
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] cursor-pointer transition-colors"
            >
              Retry 3D
            </button>
          </div>
        </>
      ) : (
        <div
          ref={mountRef}
          className="absolute inset-0 w-full h-full"
          style={{ contain: 'layout paint' }}
        />
      )}

      {/* Subtle download progress card (no pulsating dots, no backdrop-blur over WebGL) */}
      {combinedShowProgress && (
        <div className="pointer-events-none absolute top-3 right-3 z-20 rounded-xl bg-slate-950/90 border border-white/15 px-3.5 py-2.5 text-xs text-white shadow-lg min-w-[216px]">
          {!avatarReady && (
            <div className="mb-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                <span>Loading 3D avatar{modelSourceNote === 'mirror' ? ' (mirror)' : ''}</span>
                <span className="tabular-nums text-amber-300">{avatarLoadPct}%</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-150"
                  style={{ width: `${Math.max(4, avatarLoadPct)}%` }}
                />
              </div>
            </div>
          )}
          {voiceLoading && (
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                <span>Downloading voice</span>
                <span className="tabular-nums text-sky-300">{voiceProgress.progress}%</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all duration-150"
                  style={{ width: `${Math.max(4, voiceProgress.progress)}%` }}
                />
              </div>
              <div className="mt-0.5 text-[10px] text-white/65 tabular-nums">
                {voiceProgress.totalBytes > 0
                  ? `${formatBytes(voiceProgress.loadedBytes)} / ${formatBytes(voiceProgress.totalBytes)}`
                  : `~${ANANYA_3D_ASSETS.kokoroEstimatedMb} MB first time (cached)`}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Compact nameplate anchored bottom-right so it never covers hands or desk */}
      {!hideNameplate && (
        <div className="pointer-events-none absolute bottom-3 right-3 z-20 rounded-xl bg-slate-950/88 border border-white/15 px-3 py-1.5 flex items-center gap-2 text-white shadow-lg">
          <span className="font-display font-bold text-xs sm:text-sm tracking-tight">{firstName}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-300/95">
            {fallbackReason ? 'Still mode' : statusLabel}
          </span>
        </div>
      )}
    </div>
  );
});
