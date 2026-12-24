/**
 * Background noise / ambient hiss has been completely removed per learner comfort.
 * Keeping the same lightweight API surface so existing callers remain type-safe and silent.
 */
class RoomAmbienceService {
  start(): void {
    // Intentionally silent — no room hum, fan noise, ticks, or background hiss.
  }

  startSceneAmbience(_sceneId: string): void {
    // Intentionally silent.
  }

  stopSceneAmbience(): void {
    // No-op.
  }

  setDucked(_ducked: boolean): void {
    // No-op.
  }

  playCue(_cue: 'paper' | 'pen' | 'glass' | 'chair'): void {
    // Intentionally silent — zero distracting background audio cues.
  }

  isMuted(): boolean {
    return true;
  }

  setMuted(_muted: boolean): void {
    // Always silent.
  }

  toggleMute(): boolean {
    return true;
  }

  dispose(): void {
    // No-op.
  }
}

export const AmbienceService = new RoomAmbienceService();
