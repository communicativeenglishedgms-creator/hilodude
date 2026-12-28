declare module '@met4citizen/talkinghead' {
  export class TalkingHead {
    isRunning: boolean;
    mtAvatar?: Record<string, { newvalue: number; needsUpdate: boolean }>;
    constructor(node: HTMLElement | null, opt?: Record<string, unknown>);
    showAvatar(
      avatar: Record<string, unknown>,
      onprogress?: (ev: { lengthComputable?: boolean; loaded?: number; total?: number }) => void,
      onpreprocess?: (gltf: unknown) => void
    ): Promise<void>;
    setPoseFromTemplate(template: Record<string, unknown>, ms?: number): void;
    setMood(mood: string): void;
    lookAtCamera(ms: number): void;
    lookAt(x: number, y: number, ms: number): void;
    speakWithHands(delay?: number, prob?: number): void;
    start(): void;
    stop(): void;
    animate(dt: number): void;
    dispose(): void;
  }
}

declare module '@met4citizen/headaudio/modules/headaudio.mjs' {
  export class HeadAudio extends AudioWorkletNode {
    onvalue: ((key: string, value: number) => void) | null;
    constructor(audioCtx: BaseAudioContext, options?: Record<string, unknown>);
    loadModel(url: string, reset?: boolean): Promise<void>;
    update(dt: number): void;
    start(): void;
    stop(): void;
    resetTimer(): void;
  }
}
