import { useCallback, useEffect, useRef, useState } from 'react';

export interface UserMediaRigOptions {
  initialCameraEnabled?: boolean;
}

/**
 * Owns live webcam self-view (`video` only, muted) and Web Audio microphone
 * level metering (`echoCancellation`, `noiseSuppression`, `autoGainControl`).
 * Strictly stops every MediaStream track on toggle-off, stop, or unmount.
 */
export function useUserMediaRig(options: UserMediaRigOptions = {}) {
  const { initialCameraEnabled = true } = options;

  const [cameraEnabled, setCameraEnabled] = useState(initialCameraEnabled);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [micLevel, setMicLevel] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const camRequestTokenRef = useRef(0);

  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const meterTokenRef = useRef(0);
  const userAudioLevelRef = useRef(0);
  const lastUiLevelRef = useRef(0);
  const lastUiPushTsRef = useRef(0);
  const mountedRef = useRef(true);

  const stopCamera = useCallback(() => {
    camRequestTokenRef.current += 1;
    if (camStreamRef.current) {
      for (const track of camStreamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      camStreamRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.srcObject = null;
      } catch {
        // ignore
      }
    }
    if (mountedRef.current) {
      setCameraActive(false);
    }
  }, []);

  const startCamera = useCallback(
    async (explicitUserToggle = false): Promise<boolean> => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        if (mountedRef.current && explicitUserToggle) {
          setCameraError('Camera is unavailable in this browser.');
        }
        if (mountedRef.current) setCameraEnabled(false);
        return false;
      }

      stopCamera();
      const token = ++camRequestTokenRef.current;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 320 },
            height: { ideal: 240 },
          },
          audio: false,
        });

        if (!mountedRef.current || camRequestTokenRef.current !== token) {
          for (const track of stream.getTracks()) {
            try {
              track.stop();
            } catch {
              // ignore
            }
          }
          return false;
        }

        camStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
        setCameraError('');
        setCameraActive(true);
        return true;
      } catch (err) {
        if (!mountedRef.current || camRequestTokenRef.current !== token) return false;
        const name = err instanceof Error ? err.name : '';
        const msg =
          name === 'NotAllowedError' || name === 'PermissionDeniedError'
            ? 'Camera permission blocked. You can still continue with voice.'
            : 'No camera detected. You can continue with voice.';
        setCameraActive(false);
        setCameraEnabled(false);
        if (explicitUserToggle) {
          setCameraError(msg);
        }
        return false;
      }
    },
    [stopCamera]
  );

  // Attach existing stream cleanly if <video> mounts after stream arrives
  const bindVideoEl = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
    if (el && camStreamRef.current) {
      el.srcObject = camStreamRef.current;
      void el.play().catch(() => {});
    }
  }, []);

  const toggleCamera = useCallback(() => {
    if (cameraEnabled || cameraActive) {
      setCameraEnabled(false);
      setCameraError('');
      stopCamera();
    } else {
      setCameraEnabled(true);
      setCameraError('');
      void startCamera(true);
    }
  }, [cameraActive, cameraEnabled, startCamera, stopCamera]);

  const stopMicMeter = useCallback(() => {
    meterTokenRef.current += 1;
    if (meterRafRef.current !== null) {
      window.cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (micStreamRef.current) {
      for (const track of micStreamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      void ctx.close().catch(() => {});
    }
    userAudioLevelRef.current = 0;
    lastUiLevelRef.current = 0;
    if (mountedRef.current) {
      setMicLevel(0);
    }
  }, []);

  const startMicMeter = useCallback(async (): Promise<void> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    stopMicMeter();
    const token = ++meterTokenRef.current;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      if (!mountedRef.current || meterTokenRef.current !== token) {
        for (const track of stream.getTracks()) {
          try {
            track.stop();
          } catch {
            // ignore
          }
        }
        return;
      }

      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }

      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      micStreamRef.current = stream;
      audioCtxRef.current = ctx;

      const samples = new Uint8Array(analyser.fftSize);
      const tick = (ts: number) => {
        if (!mountedRef.current || meterTokenRef.current !== token) return;
        meterRafRef.current = window.requestAnimationFrame(tick);

        analyser.getByteTimeDomainData(samples);
        let sumSq = 0;
        for (let i = 0; i < samples.length; i++) {
          const norm = (samples[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / samples.length);
        // Scale human speech RMS cleanly into 0..1 with slight noise gate
        const level = Math.max(0, Math.min(1, (rms - 0.015) * 5.4));
        const smoothed = userAudioLevelRef.current * 0.65 + level * 0.35;
        userAudioLevelRef.current = smoothed;

        if (ts - lastUiPushTsRef.current >= 70 && Math.abs(smoothed - lastUiLevelRef.current) > 0.025) {
          lastUiPushTsRef.current = ts;
          lastUiLevelRef.current = smoothed;
          setMicLevel(smoothed);
        }
      };
      meterRafRef.current = window.requestAnimationFrame(tick);
    } catch {
      // Non-fatal: SpeechRecognition may still work cleanly on its own
    }
  }, [stopMicMeter]);

  // Auto-start camera once if enabled on mount
  useEffect(() => {
    mountedRef.current = true;
    if (initialCameraEnabled) {
      void startCamera(false);
    }
    return () => {
      mountedRef.current = false;
      stopCamera();
      stopMicMeter();
    };
  }, [initialCameraEnabled, startCamera, stopCamera, stopMicMeter]);

  // Stop camera tracks while tab is hidden and restart cleanly on return if enabled
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        stopCamera();
        stopMicMeter();
      } else if (cameraEnabled) {
        void startCamera(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [cameraEnabled, startCamera, stopCamera, stopMicMeter]);

  return {
    cameraEnabled,
    cameraActive,
    cameraError,
    bindVideoEl,
    toggleCamera,
    stopCamera,
    micLevel,
    userAudioLevelRef,
    startMicMeter,
    stopMicMeter,
  };
}
