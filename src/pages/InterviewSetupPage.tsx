import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ExternalLink,
  Keyboard,
  Lock,
  Mic,
  RefreshCw,
  Store,
  Volume2,
} from 'lucide-react';
import type { InterviewTrack, JudgeId, QuestionLimit } from '@/src/types';
import { INTERVIEW_TRACK_META } from '@/src/constants/interviewBanks';
import type { ScenarioDef } from '@/src/constants/scenarios';
import { loadScenarioProgress, RealLifeTalkHub } from '@/src/components/RealLifeTalk/RealLifeTalkHub';
import { ScenarioPreview } from '@/src/components/RealLifeTalk/ScenarioPreview';
import { VoiceClarityCheck } from '@/src/components/InterviewRoom/VoiceClarityCheck';
import type { ConversationMode } from '@/src/services/RealLifeConversationEngine';
import { JUDGES } from '@/src/constants/config';

const ScenarioSession = lazy(() => import('@/src/components/RealLifeTalk/ScenarioSession'));
import {
  loadWardrobeHistory,
  pickJudgeAndOutfit,
  saveWardrobeEntry,
} from '@/src/components/Avatar/judgeWardrobe';
import { useAppStore } from '@/src/store/useAppStore';
import {
  isInIframe,
  MicVolumeMonitor,
  playTestChime,
  queryPermissionState,
  requestMediaWithFallback,
  stopStream,
} from '@/src/services/CameraService';

const CAPTURE_MODE_KEY = 'hilodude_capture_mode_v3';
type CaptureMode = 'mic' | 'camera_mic';

function loadRememberedMode(): CaptureMode {
  try {
    const saved = localStorage.getItem(CAPTURE_MODE_KEY);
    if (saved === 'camera_mic' || saved === 'mic') return saved;
  } catch {
    // ignore storage errors
  }
  return 'mic';
}

function saveRememberedMode(mode: CaptureMode) {
  try {
    localStorage.setItem(CAPTURE_MODE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

export function InterviewSetupPage() {
  const { user, reports, setActiveSetup, setRoute, pushToast, setInScenario } = useAppStore();
  const [phase, setPhase] = useState<'setup' | 'check' | 'reallife' | 'preview' | 'scenario'>('setup');
  const [activeScenario, setActiveScenario] = useState<ScenarioDef | null>(null);
  const [scenarioMode, setScenarioMode] = useState<ConversationMode>('challenge');
  const [scenarioLowPerf, setScenarioLowPerf] = useState<boolean>(false);
  const [limit, setLimit] = useState<QuestionLimit>(5);
  const [selectedJudgeId, setSelectedJudgeId] = useState<JudgeId>('judge_female');
  const [interviewTrack, setInterviewTrack] = useState<InterviewTrack>(() =>
    user?.level === 'junior' ? 'school' : user?.level === 'school' ? 'school' : 'college'
  );

  useEffect(() => {
    setInScenario(phase === 'scenario');
    return () => setInScenario(false);
  }, [phase, setInScenario]);

  // Two clear capture modes with remembered preference
  const [captureMode, setCaptureMode] = useState<CaptureMode>(() => loadRememberedMode());

  // Permission check state (NEVER calls getUserMedia on mount!)
  const [camPerm, setCamPerm] = useState<string>('unknown');
  const [micPerm, setMicPerm] = useState<string>('unknown');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [hasVideo, setHasVideo] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [iframeBlocked, setIframeBlocked] = useState(false);
  const [checking, setChecking] = useState(false);
  const [micLevel, setMicLevel] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const volRef = useRef<MicVolumeMonitor | null>(null);
  const inFrame = isInIframe();

  useEffect(() => {
    if (phase !== 'check') return;
    void queryPermissionState('camera').then(setCamPerm);
    void queryPermissionState('microphone').then(setMicPerm);
  }, [phase]);

  useEffect(() => {
    const video = videoRef.current;
    if (video && stream) {
      video.srcObject = stream;
      void video.play().catch(() => {});
    }
  }, [stream, hasVideo, captureMode]);

  useEffect(() => {
    return () => {
      volRef.current?.stop();
      stopStream(stream);
    };
  }, [stream]);

  async function requestMicOnlyStream(): Promise<boolean> {
    setChecking(true);
    setErrorMsg('');
    volRef.current?.stop();
    stopStream(stream);
    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      setStream(audioStream);
      setHasVideo(false);
      setHasAudio(true);
      setChecking(false);
      const mon = new MicVolumeMonitor();
      mon.start(audioStream, (lvl) => setMicLevel(lvl));
      volRef.current = mon;
      void queryPermissionState('microphone').then(setMicPerm);
      return true;
    } catch {
      setStream(null);
      setHasVideo(false);
      setHasAudio(false);
      setChecking(false);
      setErrorMsg('Microphone permission was blocked. You can still use Typed Answers or allow your mic in the lock menu.');
      void queryPermissionState('microphone').then(setMicPerm);
      return false;
    }
  }

  async function handleSelectMode(mode: CaptureMode) {
    setCaptureMode(mode);
    saveRememberedMode(mode);
    setErrorMsg('');

    if (mode === 'mic') {
      await requestMicOnlyStream();
      return;
    }

    // Request camera permission ONLY after tapping "Camera + Mic" (real click!)
    setChecking(true);
    volRef.current?.stop();
    stopStream(stream);

    const res = await requestMediaWithFallback();
    setStream(res.stream);
    setHasVideo(res.hasVideo);
    setHasAudio(res.hasAudio);
    setIframeBlocked(res.isIframeBlocked);
    setChecking(false);

    void queryPermissionState('camera').then(setCamPerm);
    void queryPermissionState('microphone').then(setMicPerm);

    if (res.stream && res.hasAudio) {
      const mon = new MicVolumeMonitor();
      mon.start(res.stream, (lvl) => setMicLevel(lvl));
      volRef.current = mon;
    }

    if (!res.hasVideo) {
      // Automatic friendly fallback to Mic only when camera is denied or unavailable
      setCaptureMode('mic');
      saveRememberedMode('mic');
      setErrorMsg(
        res.friendlyMessage || 'Camera unavailable or denied — switched automatically to Mic only so you can continue smoothly.'
      );
      pushToast('Camera unavailable — switched to Mic only.', 'info');
    }
  }

  function enterRoom(mode: 'video' | 'audio' | 'typed') {
    const history = loadWardrobeHistory();
    const { outfit } = pickJudgeAndOutfit(
      [selectedJudgeId],
      history,
      reports.length * 13 + (Date.now() % 97)
    );
    saveWardrobeEntry({ judgeId: selectedJudgeId, outfitId: outfit.id, ts: Date.now() });

    volRef.current?.stop();
    stopStream(stream);
    setStream(null);

    setActiveSetup({
      topicType: 'english',
      interviewTrack,
      subject: undefined,
      questionLimit: limit,
      cameraEnabled: mode === 'video',
      audioOnly: mode === 'audio',
      typedMode: mode === 'typed',
      judgeId: selectedJudgeId,
      outfitId: outfit.id,
    });
    setRoute('interview-live');
  }

  const isKids = user?.level === 'junior';

  if (phase === 'reallife') {
    return (
      <RealLifeTalkHub
        onBack={() => setPhase('setup')}
        onSelectScenario={(scene) => {
          setActiveScenario(scene);
          setPhase('preview');
        }}
      />
    );
  }

  if (phase === 'preview' && activeScenario) {
    const progress = loadScenarioProgress();
    return (
      <ScenarioPreview
        scene={activeScenario}
        completedCount={Object.keys(progress.completed).length}
        progressMap={progress.completed}
        userXp={user?.xp ?? 0}
        bypassLock={user?.role === 'admin'}
        onBack={() => setPhase('reallife')}
        onStart={(mode, lowPerf) => {
          setScenarioMode(mode);
          setScenarioLowPerf(lowPerf);
          setPhase('scenario');
        }}
      />
    );
  }

  if (phase === 'scenario' && activeScenario) {
    return (
      <Suspense
        fallback={
          <div className="max-w-3xl mx-auto p-10 text-center font-display font-bold text-lg text-slate-600 dark:text-slate-300">
            Setting up {activeScenario.title}...
          </div>
        }
      >
        <ScenarioSession
          scene={activeScenario}
          initialMode={scenarioMode}
          lowPerf={scenarioLowPerf}
          onExit={() => setPhase('preview')}
          onPickAnother={() => setPhase('reallife')}
        />
      </Suspense>
    );
  }

  if (phase === 'check') {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="font-display font-bold text-3xl">Choose Your Setup</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Pick Mic only or Camera + Mic. Your preference is remembered for next time.
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
          {/* Iframe warning + Open in New Tab */}
          {inFrame && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="text-sm text-amber-900 dark:text-amber-200">
                <strong className="block">Running inside a preview frame</strong>
                Some browsers block cameras in embedded frames. If permission fails, open in a full tab.
              </div>
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold shrink-0"
              >
                Open in New Tab
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}

          {/* TWO BIG CARDS: Mic only | Camera + Mic */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => void handleSelectMode('mic')}
              disabled={checking}
              className={`p-6 rounded-3xl border-2 text-left transition-all flex flex-col gap-3 ${
                captureMode === 'mic'
                  ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/45 shadow-md'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                  <Mic className="w-6 h-6" />
                </span>
                {captureMode === 'mic' && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    <CheckCircle2 className="w-4 h-4" /> Selected
                  </span>
                )}
              </div>
              <div>
                <h2 className="font-display font-bold text-xl">Mic only</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Focused voice practice with zero camera tile. Body-language weights redistribute fairly.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => void handleSelectMode('camera_mic')}
              disabled={checking}
              className={`p-6 rounded-3xl border-2 text-left transition-all flex flex-col gap-3 ${
                captureMode === 'camera_mic'
                  ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/45 shadow-md'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                  <Camera className="w-6 h-6" />
                </span>
                {captureMode === 'camera_mic' && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" /> Selected
                  </span>
                )}
              </div>
              <div>
                <h2 className="font-display font-bold text-xl">Camera + Mic</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Full mock interview with posture &amp; eye-contact tips. Camera frames are never stored.
                </p>
              </div>
            </button>
          </div>

          {/* Camera Preview when Camera + Mic active */}
          {captureMode === 'camera_mic' && (
            <div className="aspect-video rounded-2xl bg-slate-900 overflow-hidden relative flex items-center justify-center">
              {hasVideo && stream ? (
                <>
                  <video
                    ref={(el) => {
                      videoRef.current = el;
                      if (el && stream && el.srcObject !== stream) {
                        el.srcObject = stream;
                        void el.play().catch(() => {});
                      }
                    }}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover -scale-x-100"
                  />
                  <span className="absolute bottom-2 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/65 text-xs font-semibold text-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Camera on
                  </span>
                </>
              ) : (
                <div className="text-center px-6 space-y-2 text-slate-300">
                  {checking ? (
                    <RefreshCw className="w-10 h-10 mx-auto text-emerald-400 animate-spin" />
                  ) : (
                    <Camera className="w-10 h-10 mx-auto text-slate-500" />
                  )}
                  <p className="text-sm">
                    {checking
                      ? 'Requesting camera & mic access...'
                      : 'Tap Camera + Mic above to preview your camera.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Speaker Test & Retry */}
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              type="button"
              onClick={playTestChime}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold text-sm"
            >
              <Volume2 className="w-4 h-4 text-teal-600" />
              Test speaker sound
            </button>
            {checking && (
              <span className="inline-flex items-center gap-2 px-4 py-3 text-sm text-slate-500">
                <RefreshCw className="w-4 h-4 animate-spin" /> Checking devices...
              </span>
            )}
          </div>

          {/* Live Mic Volume Meter */}
          {hasAudio && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" /> Mic is live — try saying “Good morning”
                </span>
                <span>{Math.round(micLevel * 100)}%</span>
              </div>
              <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-75"
                  style={{ width: `${Math.max(4, Math.min(100, micLevel * 100))}%` }}
                />
              </div>
            </div>
          )}

          {/* Interactive Voice Clarity Check (live RMS, noise floor, clipping & speech clarity) */}
          <VoiceClarityCheck compact />

          {/* Friendly Lock-Icon Fix Guide when blocked */}
          {(errorMsg || (captureMode === 'camera_mic' && camPerm === 'denied') || micPerm === 'denied') && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 p-4 space-y-3 text-sm text-rose-900 dark:text-rose-200">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <p>{errorMsg || 'Permission appears blocked in your browser settings.'}</p>
              </div>
              <div className="flex items-center gap-3 bg-white/80 dark:bg-slate-900/70 rounded-xl p-3 text-xs text-slate-700 dark:text-slate-300">
                <Lock className="w-5 h-5 text-indigo-600 shrink-0" />
                <span>
                  Click the <strong>Lock / Tune icon</strong> beside the address bar → set <strong>Camera</strong> and{' '}
                  <strong>Microphone</strong> to <strong>Allow</strong> → tap your card again.
                </span>
              </div>
              {iframeBlocked && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 underline"
                >
                  Open this page in a new tab <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {/* Enter room options */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3 justify-between">
            <button
              onClick={() => setPhase('setup')}
              className="px-5 py-3 rounded-2xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Back
            </button>

            <div className="flex flex-wrap gap-2.5 justify-end">
              <button
                onClick={() => enterRoom('typed')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Keyboard className="w-4 h-4" />
                Typed Answers
              </button>
              <button
                onClick={() => enterRoom(captureMode === 'camera_mic' && hasVideo ? 'video' : 'audio')}
                className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-white font-bold shadow-md ${
                  captureMode === 'camera_mic' && hasVideo
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {captureMode === 'camera_mic' && hasVideo ? (
                  <>
                    <Camera className="w-5 h-5" />
                    Enter with Camera + Mic
                  </>
                ) : (
                  <>
                    <Mic className="w-5 h-5" />
                    Enter with Mic only
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          Speaking Studio
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight">
          Ready for your conversation?
        </h1>
        <p className="text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
          Choose the formal English Interview Room or practice everyday conversations in 20 Real-Life Talk places.
        </p>
      </div>

      {/* Top-level 2-card choice: Interview Room | Real-Life Talk */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-indigo-700 dark:border-indigo-500 p-6 shadow-[5px_5px_0_#1e1b4b] flex flex-col gap-5">
          <div className="flex items-start gap-3.5">
            <span className="w-12 h-12 rounded-2xl bg-indigo-900 text-amber-300 flex items-center justify-center shrink-0 border-2 border-slate-900">
              <Mic className="w-6 h-6" />
            </span>
            <div>
              <h2 className="font-display font-bold text-2xl">Interview Room</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Speak naturally about your story, goals, and opinions with a live panel judge and result letter.
              </p>
            </div>
          </div>

          {/* Choose Your Interviewer (4 distinct personas) */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Choose your interviewer
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(['judge_female', 'judge_male', 'judge_prof', 'judge_karthik'] as JudgeId[]).map((jid) => {
                const j = JUDGES[jid];
                const active = selectedJudgeId === jid;
                return (
                  <button
                    key={jid}
                    type="button"
                    onClick={() => setSelectedJudgeId(jid)}
                    className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display font-bold text-sm text-slate-900 dark:text-white leading-tight">{j.name}</p>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        {j.pace || 'steady'} · {j.strictness || 'balanced'}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">{j.title}</p>
                    {j.personality && (
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{j.personality}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Choose Interview Track */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Choose your topic track
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['school', 'college', 'job', 'daily_life'] as InterviewTrack[]).map((tid) => {
                const meta = INTERVIEW_TRACK_META[tid];
                const active = interviewTrack === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setInterviewTrack(tid)}
                    className={`p-2.5 rounded-2xl border-2 text-left transition-all ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300'
                    }`}
                  >
                    <p className="font-display font-bold text-xs sm:text-sm text-slate-900 dark:text-white leading-tight">
                      {meta.label}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight line-clamp-2">
                      {meta.shortDesc}
                    </p>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Includes warm-up, picture description, role-play, follow-ups, and an Ask-Me round.
            </p>
          </section>

          {/* Choose Number of Questions */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Choose number of questions
            </h3>
            <div className="grid grid-cols-3 gap-2.5">
              {([5, 8, 12] as QuestionLimit[]).map((val) => {
                const active = limit === val;
                return (
                  <button
                    key={String(val)}
                    onClick={() => setLimit(val)}
                    className={`min-h-[56px] p-3 rounded-2xl border-2 text-center transition-all ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300'
                    }`}
                  >
                    <span className="font-display font-bold text-lg flex items-center justify-center gap-1">
                      {`${val} Qs`}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                      {val === 5 ? '~4 min' : val === 8 ? '~7 min' : '~11 min'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <button
            onClick={() => setPhase('check')}
            className={`mt-auto w-full inline-flex items-center justify-center gap-2.5 rounded-2xl bg-indigo-900 hover:bg-indigo-800 text-amber-200 font-extrabold border-2 border-slate-900 shadow-[3px_3px_0_#0f172a] transition-all active:scale-[0.98] whitespace-nowrap shrink-0 ${
              isKids ? 'px-8 py-4 text-lg' : 'px-7 py-3.5 text-base'
            }`}
          >
            <Mic className="w-5 h-5" />
            Enter Interview Room
          </button>
        </div>

        <div className="rounded-3xl bg-gradient-to-br from-orange-50 to-teal-50 dark:from-orange-950/35 dark:to-teal-950/35 border-2 border-slate-900 dark:border-teal-600 p-6 shadow-[5px_5px_0_#0f766e] flex flex-col gap-5">
          <div className="flex items-start gap-3.5">
            <span className="w-12 h-12 rounded-2xl bg-orange-500 text-white flex items-center justify-center shrink-0 border-2 border-slate-900">
              <Store className="w-6 h-6" />
            </span>
            <div>
              <h2 className="font-display font-bold text-2xl">Real-Life Talk</h2>
              <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5">
                Practice everyday English in 20 animated places: grocery shop, railway station, mall, classroom, airport, job interview, and more.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            <span className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-orange-200 dark:border-orange-800">
              20 Animated Places
            </span>
            <span className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-teal-200 dark:border-teal-800">
              Mission Checklists
            </span>
            <span className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-amber-200 dark:border-amber-800">
              Voice NPC Replies
            </span>
            <span className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-emerald-200 dark:border-emerald-800">
              Unique Scene Badges
            </span>
          </div>

          <button
            onClick={() => setPhase('reallife')}
            className={`mt-auto w-full inline-flex items-center justify-center gap-2.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold border-2 border-slate-900 shadow-[3px_3px_0_#0f172a] transition-all active:scale-[0.98] whitespace-nowrap shrink-0 ${
              isKids ? 'px-8 py-4 text-lg' : 'px-7 py-3.5 text-base'
            }`}
          >
            <Store className="w-5 h-5" />
            Explore Real-Life Talk
          </button>
        </div>
      </div>
    </div>
  );
}
