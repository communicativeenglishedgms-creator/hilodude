import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clapperboard,
  Download,
  Eye,
  EyeOff,
  Flag,
  Link2,
  Play,
  Plus,
  RefreshCw,
  Save,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  DEFAULT_SCENE_GENRES,
  type SceneAgeRating,
  type SceneDifficulty,
  type SceneEmbedCheckResult,
  type SceneHealthIssue,
  type SceneLevel,
  type SceneLine,
  type SceneTranscriptUploadResult,
} from '@/src/types/sceneTyping';
import {
  mergeTranscriptFragments,
  parseSrtOrVtt,
  parseYouTubeVideoId,
  tokenizeLineForBlanks,
} from '@/src/utils/sceneTypingLogic';
import { DataService } from '@/src/services/DataService';
import { useAppStore } from '@/src/store/useAppStore';
import {
  loadYouTubeIframeApi,
  type YouTubePlayerLike,
} from '@/src/services/VideoPlayerAdapter';
import { SceneTypingStage } from '@/src/components/SceneTyping/SceneTypingStage';

const WIZARD_STEPS = [
  'Link & Check',
  'Details',
  'Segment (50–120s)',
  'Lines & Timing',
  'Blanks',
  'Preview',
  'Publish',
] as const;

export function SceneLevelEditorTab() {
  const { pushToast } = useAppStore();
  const [levels, setLevels] = useState<SceneLevel[]>([]);
  const [genres, setGenres] = useState<string[]>([...DEFAULT_SCENE_GENRES]);
  const [newGenreName, setNewGenreName] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [draft, setDraft] = useState<SceneLevel | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);

  const [srtText, setSrtText] = useState('');
  const [plainPasteText, setPlainPasteText] = useState('');
  const [lineInputMode, setLineInputMode] = useState<'srt' | 'paste' | 'tap'>('srt');
  const [health, setHealth] = useState<{ passing: number; total: number; results: SceneHealthIssue[] } | null>(null);
  const [embedResult, setEmbedResult] = useState<SceneEmbedCheckResult | null>(null);
  const [checkingEmbed, setCheckingEmbed] = useState(false);

  const [replaceModalLevel, setReplaceModalLevel] = useState<SceneLevel | null>(null);
  const [replaceUrl, setReplaceUrl] = useState('');
  const [replacingLink, setReplacingLink] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SceneLevel | null>(null);
  const [showStudentPreview, setShowStudentPreview] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [parsedCues, setParsedCues] = useState<Array<Omit<SceneLine, 'id'>>>([]);
  const [segFirstIdx, setSegFirstIdx] = useState<number>(0);
  const [segLastIdx, setSegLastIdx] = useState<number>(0);
  const previewStopAtRef = useRef<number | null>(null);

  // Embedded wizard preview player for Set Start / Set End, Paste Transcript & Tap-to-Time
  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YouTubePlayerLike | null>(null);
  const [playerReady, setPlayerReady] = useState(false);
  const [currentPlayerSec, setCurrentPlayerSec] = useState(0);
  const [tapActiveIdx, setTapActiveIdx] = useState<number>(0);

  // Bulk upload transcripts & student-flagged mistimed lines (Part 2)
  const [uploadingBulk, setUploadingBulk] = useState(false);
  const [bulkResults, setBulkResults] = useState<SceneTranscriptUploadResult[] | null>(null);
  const [flaggedLines, setFlaggedLines] = useState<
    Array<{
      id: string;
      levelId: string;
      levelTitle: string;
      lineId: string;
      lineIndex: number;
      lineText: string;
      flaggedSec: number;
      userName: string;
      createdAt: string;
    }>
  >([]);
  const [healthError, setHealthError] = useState<string>('');

  const loadLevels = useCallback(async () => {
    setLoading(true);
    try {
      const res = await DataService.getAdminSceneLevels();
      const loadedLevels = res.levels || [];
      setLevels(loadedLevels);
      if (res.genres?.length) setGenres(res.genres);
      if (loadedLevels.length && !selectedId) {
        setSelectedId(loadedLevels[0].id);
        setDraft(JSON.parse(JSON.stringify(loadedLevels[0])) as SceneLevel);
      } else if (selectedId) {
        const match = loadedLevels.find((l) => l.id === selectedId);
        if (match) setDraft(JSON.parse(JSON.stringify(match)) as SceneLevel);
      }
    } catch {
      pushToast('Could not load Scene Typing levels.', 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast, selectedId]);

  const loadFlags = useCallback(async () => {
    try {
      const res = await DataService.getAdminSceneFlags();
      setFlaggedLines(res.flags || []);
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    void loadLevels();
    void loadFlags();
  }, [loadFlags, loadLevels]);

  // Mount YouTube player inside Step 2 (Segment) or Step 3 (Lines & Timing)
  const shouldMountPlayer =
    wizardOpen &&
    (wizardStep === 2 || wizardStep === 3) &&
    draft?.provider === 'youtube' &&
    Boolean(parseYouTubeVideoId(draft.youtubeVideoId || draft.videoUrl));

  useEffect(() => {
    if (!shouldMountPlayer || !draft) {
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
      setPlayerReady(false);
      return;
    }
    const vid = parseYouTubeVideoId(draft.youtubeVideoId || draft.videoUrl);
    if (!vid) return;
    let disposed = false;
    setPlayerReady(false);

    void loadYouTubeIframeApi().then((ok) => {
      if (disposed || !ok || !window.YT?.Player || !playerHostRef.current) return;
      playerHostRef.current.innerHTML = '';
      const mount = document.createElement('div');
      playerHostRef.current.appendChild(mount);
      ytPlayerRef.current = new window.YT.Player(mount, {
        videoId: vid,
        playerVars: {
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
        },
        events: {
          onReady: () => {
            if (!disposed) setPlayerReady(true);
          },
        },
      });
    });

    const poll = window.setInterval(() => {
      try {
        if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
          const t = ytPlayerRef.current.getCurrentTime() || 0;
          setCurrentPlayerSec(Math.round(t * 10) / 10);
          if (previewStopAtRef.current !== null && t >= previewStopAtRef.current - 0.05) {
            previewStopAtRef.current = null;
            ytPlayerRef.current.pauseVideo();
          }
        }
      } catch {
        // ignore
      }
    }, 80);

    return () => {
      disposed = true;
      window.clearInterval(poll);
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldMountPlayer, draft?.youtubeVideoId, wizardStep, lineInputMode]);

  function selectLevel(lvl: SceneLevel, openInWizard = false) {
    setSelectedId(lvl.id);
    setDraft(JSON.parse(JSON.stringify(lvl)) as SceneLevel);
    setEmbedResult(null);
    setSrtText('');
    setPlainPasteText('');
    setParsedCues([]);
    setSegFirstIdx(0);
    setSegLastIdx(0);
    if (openInWizard) {
      setWizardOpen(true);
      setWizardStep(0);
    }
  }

  function startNewWizard() {
    const nextOrder = levels.filter((l) => !l.isOriginalPractice).length + 1;
    const blank: SceneLevel = {
      id: `scene-custom-${Date.now()}`,
      orderIndex: nextOrder,
      slug: `custom-scene-${Date.now()}`,
      title: '',
      sourceFilm: '',
      description: '',
      difficulty: 'easy',
      blankPercent: 40,
      genre: genres.find((g) => g !== 'Hilo Practice') || 'Animation',
      genres: [genres.find((g) => g !== 'Hilo Practice') || 'Animation'],
      ageRating: 'all',
      contentNote: '',
      clipStart: 0,
      clipEnd: 60,
      timingOffsetSec: 0,
      provider: 'youtube',
      youtubeVideoId: '',
      videoUrl: '',
      embedStatus: 'unchecked',
      embedNote: '',
      status: 'draft',
      published: false,
      isOriginalPractice: false,
      unlockThreshold: 70,
      durationSec: 60,
      tags: [],
      lines: [],
    };
    setSelectedId(blank.id);
    setDraft(blank);
    setEmbedResult(null);
    setSrtText('');
    setPlainPasteText('');
    setWizardStep(0);
    setWizardOpen(true);
  }

  async function runEmbedCheck() {
    if (!draft) return;
    const raw = draft.youtubeVideoId || draft.videoUrl;
    const parsedId = parseYouTubeVideoId(raw);
    if (!parsedId) {
      pushToast('Paste a valid YouTube link or 11-character video ID first.', 'warning');
      return;
    }
    setCheckingEmbed(true);
    try {
      const res = await DataService.checkSceneEmbed({ url: raw });
      setEmbedResult(res);
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              youtubeVideoId: res.videoId || parsedId,
              videoUrl: res.videoId ? `https://www.youtube.com/watch?v=${res.videoId}` : prev.videoUrl,
              embedStatus: res.status,
              embedNote: res.note,
              title: prev.title || (res.title ? res.title.slice(0, 80) : ''),
              sourceFilm: prev.sourceFilm || (res.title ? res.title.slice(0, 80) : ''),
            }
          : prev
      );
      pushToast(res.ok ? 'YouTube video is embeddable!' : res.note, res.ok ? 'success' : 'error');
    } catch {
      pushToast('Could not check YouTube link right now.', 'error');
    } finally {
      setCheckingEmbed(false);
    }
  }

  async function handleAddGenre() {
    const trimmed = newGenreName.trim();
    if (trimmed.length < 2) return;
    try {
      const res = await DataService.addAdminSceneGenre(trimmed);
      setGenres(res.genres);
      setNewGenreName('');
      if (draft) {
        setDraft({
          ...draft,
          genre: res.genre,
          genres: draft.genres.includes(res.genre) ? draft.genres : [res.genre, ...draft.genres],
        });
      }
      pushToast(`Added genre "${res.genre}".`, 'success');
    } catch {
      pushToast('Could not add genre.', 'error');
    }
  }

  async function saveDraft(publish = false) {
    if (!draft) return;
    if (!draft.title.trim()) {
      pushToast('Add a scene title before saving.', 'warning');
      setWizardStep(1);
      return;
    }
    setSaving(true);
    try {
      const normalizedYt =
        draft.provider === 'youtube' ? parseYouTubeVideoId(draft.youtubeVideoId || draft.videoUrl) : '';
      const res = await DataService.saveAdminSceneLevel({
        ...draft,
        youtubeVideoId: normalizedYt,
        videoUrl: normalizedYt ? `https://www.youtube.com/watch?v=${normalizedYt}` : draft.videoUrl,
        durationSec:
          draft.clipEnd > draft.clipStart ? Math.round(draft.clipEnd - draft.clipStart) : draft.durationSec,
        published: publish ? true : draft.published,
      });
      setDraft(res.level);
      if (publish && res.publishBlocked) {
        pushToast(res.issues?.[0] || 'Saved as draft — fix requirements before publishing.', 'warning');
      } else {
        pushToast(
          publish ? `Published "${res.level.title}"!` : `Saved "${res.level.title}" (${res.level.published ? 'Published' : 'Draft'}).`,
          'success'
        );
      }
      await loadLevels();
    } catch {
      pushToast('Failed to save scene level.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(lvl: SceneLevel) {
    try {
      const res = await DataService.publishAdminSceneLevel(lvl.id, !lvl.published);
      pushToast(
        res.level.published ? `Published "${lvl.title}".` : `Moved "${lvl.title}" back to draft.`,
        'success'
      );
      await loadLevels();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Not ready to publish yet.';
      pushToast(msg, 'warning');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await DataService.deleteAdminSceneLevel(deleteTarget.id);
      pushToast(`Deleted "${deleteTarget.title}".`, 'success');
      if (selectedId === deleteTarget.id) {
        setSelectedId('');
        setDraft(null);
        setWizardOpen(false);
      }
      setDeleteTarget(null);
      await loadLevels();
    } catch {
      pushToast('Could not delete scene level.', 'error');
    }
  }

  async function submitReplaceLink() {
    if (!replaceModalLevel || !replaceUrl.trim()) return;
    setReplacingLink(true);
    try {
      const res = await DataService.replaceSceneLink(replaceModalLevel.id, replaceUrl.trim());
      pushToast(
        res.embed.ok
          ? `Link updated — student progress preserved!`
          : `Link saved, but embed check failed: ${res.embed.note}`,
        res.embed.ok ? 'success' : 'warning'
      );
      setReplaceModalLevel(null);
      setReplaceUrl('');
      await loadLevels();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid YouTube link.';
      pushToast(msg, 'error');
    } finally {
      setReplacingLink(false);
    }
  }

  async function moveLevelOrder(lvl: SceneLevel, dir: -1 | 1) {
    const movies = levels.filter((l) => !l.isOriginalPractice).sort((a, b) => a.orderIndex - b.orderIndex);
    const idx = movies.findIndex((m) => m.id === lvl.id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= movies.length) return;
    const reordered = [...movies];
    const [item] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, item);
    try {
      await DataService.reorderAdminSceneLevels(reordered.map((r) => r.id));
      await loadLevels();
    } catch {
      pushToast('Could not reorder scenes.', 'error');
    }
  }

  function parseTranscriptPreview() {
    if (!draft || !srtText.trim()) return;
    const parsed = parseSrtOrVtt(srtText, draft.id);
    if (!parsed.length) {
      pushToast('No timestamps found. Paste YouTube "Show transcript", SRT, or VTT text.', 'error');
      return;
    }
    setParsedCues(parsed);
    setSegFirstIdx(0);
    // Auto-select roughly 50–90s segment as convenient default
    const startSec = parsed[0].startSec;
    let endIdx = parsed.length - 1;
    for (let i = 0; i < parsed.length; i++) {
      if (parsed[i].endSec - startSec >= 60) {
        endIdx = i;
        break;
      }
    }
    setSegLastIdx(endIdx);
    pushToast(`Parsed ${parsed.length} cues — pick First & Last line of a 50–120s segment.`, 'success');
  }

  function applySelectedTranscriptRange(mergeShort: boolean) {
    if (!draft || !parsedCues.length) return;
    const lo = Math.max(0, Math.min(segFirstIdx, segLastIdx));
    const hi = Math.min(parsedCues.length - 1, Math.max(segFirstIdx, segLastIdx));
    const sliced = parsedCues.slice(lo, hi + 1);
    const processed = mergeShort ? mergeTranscriptFragments(sliced, draft.id, 14) : sliced;
    const nextLines: SceneLine[] = processed.map((ln, idx) => ({
      ...ln,
      id: `sl-${Date.now()}-${idx}`,
      lineIndex: idx,
    }));
    const first = nextLines[0]?.startSec ?? 0;
    const last = nextLines[nextLines.length - 1]?.endSec ?? first;
    setDraft({
      ...draft,
      lines: nextLines,
      clipStart: first,
      clipEnd: last,
    });
    pushToast(
      `Loaded ${nextLines.length} ${mergeShort ? 'merged ' : ''}lines (${Math.round(last - first)}s segment).`,
      'success'
    );
  }

  function playLinePreview(startSec: number, endSec: number) {
    if (!ytPlayerRef.current || !playerReady) {
      pushToast('Video player is still loading.', 'info');
      return;
    }
    previewStopAtRef.current = Math.max(startSec + 0.3, endSec);
    try {
      ytPlayerRef.current.seekTo(Math.max(0, startSec), true);
      ytPlayerRef.current.playVideo();
    } catch {
      // ignore
    }
  }

  function nudgeLineTime(idx: number, field: 'startSec' | 'endSec', delta: number) {
    if (!draft) return;
    const next = draft.lines.map((x, i) => {
      if (i !== idx) return x;
      const val = Math.max(0, Math.round((x[field] + delta) * 10) / 10);
      if (field === 'startSec') return { ...x, startSec: Math.min(val, Math.max(0, x.endSec - 0.2)) };
      return { ...x, endSec: Math.max(x.startSec + 0.2, val) };
    });
    setDraft({ ...draft, lines: next });
  }

  function applyPlainTextPaste() {
    if (!draft || !plainPasteText.trim()) return;
    const rawLines = plainPasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!rawLines.length) return;
    const startBase = draft.clipStart || 0;
    const span = draft.clipEnd > draft.clipStart ? draft.clipEnd - draft.clipStart : rawLines.length * 4;
    const step = Math.max(2, Math.round((span / rawLines.length) * 10) / 10);
    const nextLines: SceneLine[] = rawLines.map((text, idx) => ({
      id: `sl-${Date.now()}-${idx}`,
      levelId: draft.id,
      lineIndex: idx,
      startSec: Math.round((startBase + idx * step) * 10) / 10,
      endSec: Math.round((startBase + (idx + 1) * step) * 10) / 10,
      speaker: 'Speaker',
      text,
      translations: {},
    }));
    setDraft({ ...draft, lines: nextLines });
    setPlainPasteText('');
    setLineInputMode('tap');
    setTapActiveIdx(0);
    pushToast(`Added ${nextLines.length} lines — refine start/end with Tap-to-Time while watching!`, 'info');
  }

  function stampLineTime(kind: 'start' | 'end') {
    if (!draft || !draft.lines[tapActiveIdx]) return;
    const sec = currentPlayerSec;
    const nextLines = draft.lines.map((l, i) => {
      if (i !== tapActiveIdx) return l;
      if (kind === 'start') return { ...l, startSec: sec };
      return { ...l, endSec: Math.max(sec, l.startSec + 0.5) };
    });
    setDraft({ ...draft, lines: nextLines });
    if (kind === 'end' && tapActiveIdx + 1 < draft.lines.length) {
      setTapActiveIdx((i) => i + 1);
    }
  }

  function toggleBlankWord(lineIdx: number, wordIdx: number) {
    if (!draft) return;
    const line = draft.lines[lineIdx];
    if (!line) return;
    const current = Array.isArray(line.blankWordIndices) && line.blankWordIndices.length
      ? [...line.blankWordIndices]
      : tokenizeLineForBlanks(line, draft.blankPercent)
          .filter((t) => t.isBlank)
          .map((t) => t.wordIndex);
    const nextSet = new Set(current);
    if (nextSet.has(wordIdx)) nextSet.delete(wordIdx);
    else nextSet.add(wordIdx);
    const nextIndices = Array.from(nextSet).sort((a, b) => a - b);
    const nextLines = draft.lines.map((l, i) =>
      i === lineIdx ? { ...l, blankWordIndices: nextIndices } : l
    );
    setDraft({ ...draft, lines: nextLines });
  }

  function setLineTimeToCurrent(idx: number, field: 'startSec' | 'endSec') {
    if (!draft) return;
    const sec = Math.max(0, Math.round(currentPlayerSec * 10) / 10);
    const next = draft.lines.map((x, i) => {
      if (i !== idx) return x;
      if (field === 'startSec') return { ...x, startSec: sec, endSec: Math.max(x.endSec, sec + 0.5) };
      return { ...x, endSec: Math.max(x.startSec + 0.3, sec) };
    });
    setDraft({ ...draft, lines: next });
  }

  function splitLineAtMidpoint(idx: number) {
    if (!draft) return;
    const ln = draft.lines[idx];
    if (!ln) return;
    const words = ln.text.trim().split(/\s+/).filter(Boolean);
    if (words.length < 2) {
      pushToast('Need at least 2 words to split a line.', 'info');
      return;
    }
    const midWord = Math.floor(words.length / 2);
    const midSec = Math.round(((ln.startSec + ln.endSec) / 2) * 10) / 10;
    const first: SceneLine = {
      ...ln,
      endSec: midSec,
      text: words.slice(0, midWord).join(' '),
      blankWordIndices: [],
      expertBlankWordIndices: [],
    };
    const second: SceneLine = {
      ...ln,
      id: `sl-${Date.now()}-${idx}-b`,
      startSec: midSec,
      text: words.slice(midWord).join(' '),
      blankWordIndices: [],
      expertBlankWordIndices: [],
    };
    const next = [...draft.lines.slice(0, idx), first, second, ...draft.lines.slice(idx + 1)].map((l, i) => ({
      ...l,
      lineIndex: i,
    }));
    setDraft({ ...draft, lines: next });
  }

  function mergeLineWithNext(idx: number) {
    if (!draft || idx + 1 >= draft.lines.length) return;
    const a = draft.lines[idx];
    const b = draft.lines[idx + 1];
    const merged: SceneLine = {
      ...a,
      endSec: Math.max(a.endSec, b.endSec),
      text: `${a.text.trim()} ${b.text.trim()}`.trim(),
      blankWordIndices: [],
      expertBlankWordIndices: [],
    };
    const next = [...draft.lines.slice(0, idx), merged, ...draft.lines.slice(idx + 2)].map((l, i) => ({
      ...l,
      lineIndex: i,
    }));
    setDraft({ ...draft, lines: next });
  }

  async function handleBulkTranscriptUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setUploadingBulk(true);
    try {
      const files = await Promise.all(
        Array.from(fileList).map(async (file) => ({
          fileName: file.name,
          content: await file.text(),
        }))
      );
      const res = await DataService.uploadSceneTranscripts(files);
      setBulkResults(res.results || []);
      const pubCount = (res.results || []).filter((r) => r.status === 'published').length;
      const draftCount = (res.results || []).filter((r) => r.status === 'draft').length;
      pushToast(`Processed ${files.length} file(s): ${pubCount} published, ${draftCount} saved as draft.`, pubCount > 0 ? 'success' : 'info');
      await loadLevels();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Transcript upload failed.', 'error');
    } finally {
      setUploadingBulk(false);
    }
  }

  async function handleResolveFlag(flagId: string) {
    try {
      await DataService.resolveAdminSceneFlag(flagId);
      setFlaggedLines((prev) => prev.filter((f) => f.id !== flagId));
      pushToast('Flag marked resolved.', 'success');
    } catch {
      pushToast('Could not resolve flag.', 'error');
    }
  }

  async function exportBackupJson() {
    try {
      const backup = await DataService.exportAdminSceneLevels();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      a.href = url;
      a.download = `hilo-scenes-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      pushToast(`Backup downloaded (${backup.levels.length} scenes).`, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not export scene backup.', 'error');
    }
  }

  async function unpublishFanUploads() {
    try {
      const res = await DataService.unpublishFlaggedScenes();
      pushToast(
        res.unpublishedCount > 0
          ? `Unpublished ${res.unpublishedCount} possible fan upload(s).`
          : 'No published fan-upload scenes found.',
        res.unpublishedCount > 0 ? 'success' : 'info'
      );
      await loadLevels();
    } catch {
      pushToast('Could not unpublish flagged scenes.', 'error');
    }
  }

  async function runHealthCheck() {
    setHealthError('');
    try {
      const res = await DataService.testAllSceneLevels();
      setHealth({ passing: res.passing, total: res.total, results: res.results });
      pushToast(`Health check: ${res.passing}/${res.total} levels valid.`, res.passing > 0 ? 'success' : 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Server returned an unexpected error.';
      setHealthError(msg);
      pushToast(`Health check failed: ${msg}`, 'error');
    }
  }

  function readSegmentLength(lvl: SceneLevel | null): number {
    if (!lvl) return 0;
    return Math.max(0, Math.round((lvl.clipEnd - lvl.clipStart) * 10) / 10);
  }

  const segLen = readSegmentLength(draft);
  const segValid = Boolean(draft && (draft.isOriginalPractice || (segLen >= 50 && segLen <= 120)));

  return (
    <div className="space-y-6">
      {/* Header & Top Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <div>
          <h3 className="font-display font-bold text-xl flex items-center gap-2">
            <Clapperboard className="w-5 h-5 text-amber-500" />
            Scene Typing Manager
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Scenes stay hidden drafts until the YouTube link checks OK, the segment is 50–120s, and real timed lines are attached.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void exportBackupJson()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm font-bold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Backup JSON
          </button>
          {levels.some(
            (l) =>
              l.published &&
              (l.tags?.includes('fan-upload-check') ||
                (l.embedNote || '').toLowerCase().includes('fan upload'))
          ) && (
            <button
              type="button"
              onClick={() => void unpublishFanUploads()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-bold cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4" />
              Unpublish fan uploads
            </button>
          )}
          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-bold cursor-pointer">
            <Upload className="w-4 h-4" />
            {uploadingBulk ? 'Uploading…' : 'Upload transcripts'}
            <input
              type="file"
              multiple
              accept=".txt,.srt,.vtt"
              disabled={uploadingBulk}
              className="sr-only"
              onChange={(e) => {
                void handleBulkTranscriptUpload(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => void runHealthCheck()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            Test all
          </button>
          <button
            type="button"
            onClick={startNewWizard}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            Add scene
          </button>
        </div>
      </div>

      {/* Bulk Upload Results */}
      {bulkResults && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800 p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="font-bold text-sm">Transcript upload results ({bulkResults.length})</p>
            <button type="button" onClick={() => setBulkResults(null)} className="text-xs text-slate-500 hover:underline cursor-pointer">
              Dismiss
            </button>
          </div>
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {bulkResults.map((r, i) => (
              <div
                key={`${r.fileName}-${i}`}
                className={`rounded-xl border px-3 py-2 text-xs ${
                  r.status === 'published'
                    ? 'border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800'
                    : r.status === 'draft'
                      ? 'border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800'
                      : 'border-rose-200 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800'
                }`}
              >
                <p className="font-bold">
                  {r.fileName} {r.matchedTitle ? `→ ${r.matchedTitle}` : ''} · <span className="uppercase">{r.status}</span>
                  {r.lineCount > 0 ? ` · ${r.lineCount} lines (${Math.round(r.clipStart)}s–${Math.round(r.clipEnd)}s)` : ''}
                </p>
                {r.reasons.length > 0 && (
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{r.reasons.join(' ')}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Health Check Error Banner */}
      {healthError && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
          <span><strong>Health check error:</strong> {healthError}</span>
          <button type="button" onClick={() => setHealthError('')} className="underline cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* Student-Flagged Mistimed Lines */}
      {flaggedLines.length > 0 && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 p-5 space-y-2.5">
          <p className="font-bold text-sm flex items-center gap-1.5">
            <Flag className="w-4 h-4 text-amber-500" />
            Flagged mistimed lines ({flaggedLines.length})
          </p>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {flaggedLines.map((f) => (
              <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 px-3 py-2 text-xs">
                <div className="min-w-0 flex-1">
                  <span className="font-bold">{f.levelTitle}</span> · Line {f.lineIndex + 1} ({Math.round(f.flaggedSec * 10) / 10}s) · “{f.lineText}”
                  <span className="text-slate-500"> — {f.userName}</span>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const target = levels.find((l) => l.id === f.levelId);
                      if (target) {
                        selectLevel(target, true);
                        setWizardStep(3);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer"
                  >
                    Open line
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleResolveFlag(f.id)}
                    className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 font-bold cursor-pointer"
                  >
                    Resolve
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Custom Genre Manager */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">Genres:</span>
          {genres.map((g) => (
            <span
              key={g}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              {g}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            value={newGenreName}
            onChange={(e) => setNewGenreName(e.target.value)}
            placeholder="New genre (e.g. Comedy)"
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          <button
            type="button"
            onClick={() => void handleAddGenre()}
            className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
      </div>

      {/* Health Check Summary */}
      {health && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <p className="font-bold text-sm">
              Health Check: {health.passing} of {health.total} scenes ready to publish
            </p>
            <button type="button" onClick={() => setHealth(null)} className="text-xs text-slate-500 hover:underline cursor-pointer">
              Dismiss
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-1">
            {health.results.map((r) => (
              <div
                key={r.levelId}
                className={`rounded-xl border p-3 text-xs ${
                  r.ok
                    ? 'border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800'
                    : 'border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800'
                }`}
              >
                <p className="font-bold flex items-center gap-1.5">
                  {r.ok ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
                  {r.title}
                </p>
                <p className="text-slate-600 dark:text-slate-300 mt-1">
                  {r.published ? 'Published' : 'Draft'} · {r.lineCount} lines · {r.ok ? 'Valid' : r.issues.join(' ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Guided Add / Edit Scene Wizard */}
      {wizardOpen && draft && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-indigo-500/40 p-5 sm:p-6 space-y-5 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Scene Wizard · Step {wizardStep + 1} of {WIZARD_STEPS.length}
              </p>
              <h4 className="font-display font-bold text-lg">
                {draft.title || 'New Movie Scene'}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setWizardOpen(false)}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Close wizard"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Stepper */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {WIZARD_STEPS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => setWizardStep(idx)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                  wizardStep === idx
                    ? 'bg-indigo-600 text-white'
                    : idx < wizardStep
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {idx + 1}. {label}
              </button>
            ))}
          </div>

          {/* Step 0: Paste YouTube link + Embed Check */}
          {wizardStep === 0 && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-[180px_1fr] gap-3">
                <label className="space-y-1 text-xs font-semibold">
                  <span>Source Type</span>
                  <select
                    value={draft.provider}
                    onChange={(e) => setDraft({ ...draft, provider: e.target.value as SceneLevel['provider'] })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  >
                    <option value="youtube">YouTube Link</option>
                    <option value="html5">Direct MP4/WebM</option>
                    <option value="speech">Original Audio</option>
                  </select>
                </label>

                {draft.provider === 'youtube' && (
                  <label className="space-y-1 text-xs font-semibold">
                    <span>Paste YouTube Link</span>
                    <div className="flex gap-2">
                      <input
                        value={draft.videoUrl || draft.youtubeVideoId}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            videoUrl: e.target.value,
                            youtubeVideoId: parseYouTubeVideoId(e.target.value) || e.target.value,
                            embedStatus: 'unchecked',
                          })
                        }
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono"
                      />
                      <button
                        type="button"
                        disabled={checkingEmbed}
                        onClick={() => void runEmbedCheck()}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${checkingEmbed ? 'animate-spin' : ''}`} />
                        Check embed
                      </button>
                    </div>
                  </label>
                )}

                {draft.provider === 'html5' && (
                  <label className="space-y-1 text-xs font-semibold">
                    <span>Direct MP4 / WebM URL</span>
                    <input
                      value={draft.videoUrl}
                      onChange={(e) => setDraft({ ...draft, videoUrl: e.target.value })}
                      placeholder="https://.../scene.mp4"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono"
                    />
                  </label>
                )}
              </div>

              {(embedResult || draft.embedNote) && (
                <div
                  className={`rounded-2xl border p-4 flex flex-wrap items-center gap-4 text-sm ${
                    draft.embedStatus === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-200'
                  }`}
                >
                  {embedResult?.thumbnailUrl && (
                    <img src={embedResult.thumbnailUrl} alt="" className="w-28 h-16 object-cover rounded-lg border border-black/10" />
                  )}
                  <div className="space-y-0.5 flex-1 min-w-[200px]">
                    <p className="font-bold">
                      {draft.embedStatus === 'ok' ? 'Embed Check Passed' : draft.embedStatus === 'failed' ? 'Embed Check Failed' : 'Not Checked Yet'}
                    </p>
                    <p className="text-xs opacity-90">{embedResult?.note || draft.embedNote}</p>
                    <p className="text-[11px] opacity-75">
                      Note: oEmbed confirms public metadata, not region locks in every browser. Always preview in Step 6.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 1: Metadata */}
          {wizardStep === 1 && (
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="space-y-1 text-xs font-semibold">
                <span>Scene Title</span>
                <input
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value, sourceFilm: draft.sourceFilm || e.target.value })}
                  placeholder="e.g. Toy Story — First Meeting"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold">
                <span>Movie / Source Name</span>
                <input
                  value={draft.sourceFilm}
                  onChange={(e) => setDraft({ ...draft, sourceFilm: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold">
                <span>Primary Genre</span>
                <select
                  value={draft.genre}
                  onChange={(e) => {
                    const g = e.target.value;
                    setDraft({
                      ...draft,
                      genre: g,
                      genres: draft.genres.includes(g) ? draft.genres : [g, ...draft.genres],
                    });
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  {genres.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-semibold">
                <span>Age Rating</span>
                <select
                  value={draft.ageRating}
                  onChange={(e) => setDraft({ ...draft, ageRating: e.target.value as SceneAgeRating })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="all">All ages</option>
                  <option value="13+">13+</option>
                  <option value="16+">16+ (hidden from Junior &amp; School)</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-semibold">
                <span>Difficulty</span>
                <select
                  value={draft.difficulty}
                  onChange={(e) => setDraft({ ...draft, difficulty: e.target.value as SceneDifficulty })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-semibold">
                <span>Default Blanks ({draft.blankPercent}%)</span>
                <input
                  type="range"
                  min={25}
                  max={100}
                  step={5}
                  value={draft.blankPercent}
                  onChange={(e) => setDraft({ ...draft, blankPercent: Number(e.target.value) })}
                  className="w-full mt-2"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold sm:col-span-2">
                <span>Content Note (shown to eligible viewers for 13+ / 16+ / Horror)</span>
                <input
                  value={draft.contentNote || ''}
                  onChange={(e) => setDraft({ ...draft, contentNote: e.target.value })}
                  placeholder="Optional short note (e.g. Mild suspense, ages 16+)"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </label>
            </div>
          )}

          {/* Step 2: Segment Picker (50–120s) */}
          {wizardStep === 2 && (
            <div className="space-y-4">
              {draft.provider === 'youtube' && parseYouTubeVideoId(draft.youtubeVideoId || draft.videoUrl) ? (
                <div className="aspect-video max-h-[340px] w-full rounded-2xl overflow-hidden bg-black">
                  <div ref={playerHostRef} className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full" />
                </div>
              ) : (
                <p className="text-sm text-amber-600">Attach a valid YouTube link in Step 1 to pick segment times visually.</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={!playerReady}
                    onClick={() => setDraft({ ...draft, clipStart: currentPlayerSec })}
                    className="px-4 py-2 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                  >
                    Set Start ({currentPlayerSec}s)
                  </button>
                  <button
                    type="button"
                    disabled={!playerReady}
                    onClick={() => setDraft({ ...draft, clipEnd: currentPlayerSec })}
                    className="px-4 py-2 rounded-xl bg-indigo-600 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                  >
                    Set End ({currentPlayerSec}s)
                  </button>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span>Start:</span>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={draft.clipStart}
                    onChange={(e) => setDraft({ ...draft, clipStart: Math.max(0, Number(e.target.value)) })}
                    className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono"
                  />
                  <span>End:</span>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={draft.clipEnd}
                    onChange={(e) => setDraft({ ...draft, clipEnd: Math.max(0, Number(e.target.value)) })}
                    className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4">
                <div>
                  <p className="text-xs font-bold">Timing offset (seconds)</p>
                  <p className="text-[11px] text-slate-500">
                    Shift all lines earlier (-) or later (+) if the video voice feels slightly off.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={-2}
                    max={2}
                    step={0.1}
                    value={Number(draft.timingOffsetSec || 0)}
                    onChange={(e) => setDraft({ ...draft, timingOffsetSec: Math.round(Number(e.target.value) * 10) / 10 })}
                    className="w-32"
                    aria-label="Timing offset slider"
                  />
                  <input
                    type="number"
                    min={-2}
                    max={2}
                    step={0.1}
                    value={Number(draft.timingOffsetSec || 0)}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        timingOffsetSec: Math.max(-2, Math.min(2, Math.round(Number(e.target.value || 0) * 10) / 10)),
                      })
                    }
                    className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono"
                    aria-label="Timing offset seconds"
                  />
                  <span className="text-xs font-mono text-slate-500">s</span>
                </div>
              </div>

              <p className={`text-xs font-bold ${segValid ? 'text-emerald-600' : 'text-rose-600'}`}>
                Segment length: {segLen}s {segValid ? '— Valid (50–120s)' : '— Must be between 50 and 120 seconds before publishing.'}
              </p>
            </div>
          )}

          {/* Step 3: Paste transcript side-by-side with video + ±0.1s nudges & Play line */}
          {wizardStep === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {(['srt', 'paste', 'tap'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setLineInputMode(m)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                        lineInputMode === m ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {m === 'srt' ? 'Paste transcript (YouTube / SRT / VTT)' : m === 'paste' ? 'Plain text' : 'Tap-to-Time'}
                    </button>
                  ))}
                </div>
                {draft.lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const merged = mergeTranscriptFragments(draft.lines, draft.id, 14).map((ln, idx) => ({
                        ...ln,
                        id: `sl-${Date.now()}-${idx}`,
                        lineIndex: idx,
                      }));
                      setDraft({ ...draft, lines: merged });
                      pushToast(`Merged into ${merged.length} crisp sentences.`, 'success');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/40 text-xs font-bold cursor-pointer"
                  >
                    Merge fragments
                  </button>
                )}
              </div>

              {/* Video Player side-by-side with Paste Transcript / Controls */}
              <div className="grid lg:grid-cols-[1.05fr_1fr] gap-4 items-start">
                <div className="space-y-2">
                  {draft.provider === 'youtube' && parseYouTubeVideoId(draft.youtubeVideoId || draft.videoUrl) ? (
                    <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black">
                      <div ref={playerHostRef} className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full" />
                    </div>
                  ) : (
                    <div className="aspect-video w-full rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs text-slate-500 p-4 text-center">
                      Attach a valid YouTube link in Step 1 to preview lines beside the transcript.
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1">
                    <span>Player time: <strong className="font-mono text-slate-800 dark:text-slate-200">{currentPlayerSec}s</strong></span>
                    {lineInputMode === 'tap' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!draft.lines[tapActiveIdx]}
                          onClick={() => stampLineTime('start')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Stamp Start #{tapActiveIdx + 1}
                        </button>
                        <button
                          type="button"
                          disabled={!draft.lines[tapActiveIdx]}
                          onClick={() => stampLineTime('end')}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Stamp End &amp; Next
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-3.5">
                  {lineInputMode === 'srt' && (
                    <>
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold">Paste transcript</span>
                        <label className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" /> File
                          <input
                            type="file"
                            accept=".srt,.vtt,.txt"
                            className="sr-only"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              setSrtText(await f.text());
                            }}
                          />
                        </label>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Open YouTube → <strong>Show transcript</strong> → copy &amp; paste below (or paste SRT / VTT). No automatic scraping is used.
                      </p>
                      <textarea
                        rows={4}
                        value={srtText}
                        onChange={(e) => setSrtText(e.target.value)}
                        placeholder={'0:08\nFirst spoken line...\n0:12\nSecond line...'}
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs font-mono"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={!srtText.trim()}
                          onClick={parseTranscriptPreview}
                          className="px-3.5 py-1.5 rounded-xl bg-indigo-600 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                        >
                          Parse transcript
                        </button>
                      </div>

                      {parsedCues.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold">
                              Selected #{Math.min(segFirstIdx, segLastIdx) + 1}–#{Math.max(segFirstIdx, segLastIdx) + 1} (
                              {Math.round(
                                (parsedCues[Math.max(segFirstIdx, segLastIdx)]?.endSec || 0) -
                                  (parsedCues[Math.min(segFirstIdx, segLastIdx)]?.startSec || 0)
                              )}
                              s)
                            </span>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => applySelectedTranscriptRange(false)}
                                className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 font-bold cursor-pointer"
                              >
                                Use range
                              </button>
                              <button
                                type="button"
                                onClick={() => applySelectedTranscriptRange(true)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                              >
                                Merge &amp; use
                              </button>
                            </div>
                          </div>
                          <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                            {parsedCues.map((cue, idx) => {
                              const lo = Math.min(segFirstIdx, segLastIdx);
                              const hi = Math.max(segFirstIdx, segLastIdx);
                              const inRange = idx >= lo && idx <= hi;
                              return (
                                <div
                                  key={idx}
                                  className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] border ${
                                    inRange
                                      ? 'border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/40'
                                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                                  }`}
                                >
                                  <span className="font-mono text-slate-500 shrink-0 w-10">{cue.startSec}s</span>
                                  <span className="flex-1 truncate">{cue.text}</span>
                                  <button
                                    type="button"
                                    onClick={() => setSegFirstIdx(idx)}
                                    className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold cursor-pointer"
                                  >
                                    1st
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSegLastIdx(idx)}
                                    className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 font-bold cursor-pointer"
                                  >
                                    Last
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {lineInputMode === 'paste' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-500">Paste one spoken sentence per line, then refine timings using Tap-to-Time.</p>
                      <textarea
                        rows={5}
                        value={plainPasteText}
                        onChange={(e) => setPlainPasteText(e.target.value)}
                        placeholder="First spoken sentence...&#10;Second spoken sentence..."
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs"
                      />
                      <button
                        type="button"
                        disabled={!plainPasteText.trim()}
                        onClick={applyPlainTextPaste}
                        className="px-4 py-2 rounded-xl bg-indigo-600 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                      >
                        Create Draft Lines
                      </button>
                    </div>
                  )}

                  {lineInputMode === 'tap' && (
                    <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                      <p className="font-bold">Tap-to-Time fallback</p>
                      <p>Play the video on the left. Click a line below, then press <strong>Stamp Start</strong> when the actor starts speaking and <strong>Stamp End &amp; Next</strong> when they finish.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Editable line table with Play line + ±0.1s nudges */}
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {draft.lines.map((ln, idx) => (
                  <div
                    key={ln.id || idx}
                    onClick={() => setTapActiveIdx(idx)}
                    className={`flex flex-wrap sm:flex-nowrap items-center gap-2 p-2 rounded-xl border ${
                      tapActiveIdx === idx && lineInputMode === 'tap'
                        ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playLinePreview(ln.startSec, ln.endSec);
                      }}
                      title="Play line"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-slate-950" />
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          nudgeLineTime(idx, 'startSec', -0.1);
                        }}
                        className="px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-bold cursor-pointer"
                        title="Start -0.1s"
                      >
                        -0.1
                      </button>
                      <input
                        type="number"
                        step="0.1"
                        value={ln.startSec}
                        onChange={(e) => {
                          const next = draft.lines.map((x, i) => (i === idx ? { ...x, startSec: Number(e.target.value) } : x));
                          setDraft({ ...draft, lines: next });
                        }}
                        className="w-14 px-1.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-mono text-center"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          nudgeLineTime(idx, 'startSec', 0.1);
                        }}
                        className="px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-bold cursor-pointer"
                        title="Start +0.1s"
                      >
                        +0.1
                      </button>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          nudgeLineTime(idx, 'endSec', -0.1);
                        }}
                        className="px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-bold cursor-pointer"
                        title="End -0.1s"
                      >
                        -0.1
                      </button>
                      <input
                        type="number"
                        step="0.1"
                        value={ln.endSec}
                        onChange={(e) => {
                          const next = draft.lines.map((x, i) => (i === idx ? { ...x, endSec: Number(e.target.value) } : x));
                          setDraft({ ...draft, lines: next });
                        }}
                        className="w-14 px-1.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-mono text-center"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          nudgeLineTime(idx, 'endSec', 0.1);
                        }}
                        className="px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-bold cursor-pointer"
                        title="End +0.1s"
                      >
                        +0.1
                      </button>
                    </div>

                    <input
                      value={ln.text}
                      onChange={(e) => {
                        const next = draft.lines.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x));
                        setDraft({ ...draft, lines: next });
                      }}
                      placeholder="Exact spoken dialogue"
                      className="flex-1 min-w-[140px] px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLineTimeToCurrent(idx, 'startSec');
                        }}
                        title="Set start here"
                        className="px-1.5 py-1 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-bold cursor-pointer"
                      >
                        S=Now
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLineTimeToCurrent(idx, 'endSec');
                        }}
                        title="Set end here"
                        className="px-1.5 py-1 rounded bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 text-[10px] font-bold cursor-pointer"
                      >
                        E=Now
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          splitLineAtMidpoint(idx);
                        }}
                        title="Split line"
                        aria-label="Split line"
                        className="p-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <Scissors className="w-3 h-3" />
                      </button>
                      {idx + 1 < draft.lines.length && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            mergeLineWithNext(idx);
                          }}
                          title="Merge with next line"
                          className="px-1.5 py-1 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold cursor-pointer"
                        >
                          Merge
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDraft({ ...draft, lines: draft.lines.filter((_, i) => i !== idx) });
                        }}
                        className="p-1 text-rose-500 cursor-pointer shrink-0"
                        aria-label="Remove line"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 4: Editable auto-suggested blank word chips */}
          {wizardStep === 4 && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Click any word below to toggle it as a blank (highlighted) or visible word. Defaults are auto-suggested using {draft.blankPercent}% density.
              </p>
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {draft.lines.length === 0 ? (
                  <p className="text-sm text-amber-600">Add dialogue lines in Step 4 first.</p>
                ) : (
                  draft.lines.map((ln, lIdx) => {
                    const tokens = tokenizeLineForBlanks(ln, draft.blankPercent);
                    return (
                      <div key={ln.id || lIdx} className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3 space-y-2">
                        <p className="text-[11px] font-bold text-slate-500">
                          Line {lIdx + 1} · {ln.startSec}s → {ln.endSec}s
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {tokens.map((tok) => (
                            <button
                              key={tok.wordIndex}
                              type="button"
                              onClick={() => toggleBlankWord(lIdx, tok.wordIndex)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                tok.isBlank
                                  ? 'bg-amber-400/25 border-amber-500 text-amber-900 dark:text-amber-200'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {tok.raw}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Step 5: Preview as student */}
          {wizardStep === 5 && (
            <div className="space-y-3">
              {draft.lines.length > 0 ? (
                showStudentPreview ? (
                  <SceneTypingStage
                    level={draft}
                    previewMode
                    onExit={() => setShowStudentPreview(false)}
                    onSaveResume={() => {}}
                    onComplete={() => {
                      setShowStudentPreview(false);
                      pushToast('Preview completed!', 'success');
                    }}
                  />
                ) : (
                  <div className="rounded-2xl bg-slate-950 text-white p-8 text-center space-y-3">
                    <p className="text-sm text-slate-300">Launch the real student player with your current draft settings.</p>
                    <button
                      type="button"
                      onClick={() => setShowStudentPreview(true)}
                      className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4" /> Preview as Student
                    </button>
                  </div>
                )
              ) : (
                <p className="text-sm text-amber-600">Add at least one dialogue line in Step 4 to preview.</p>
              )}
            </div>
          )}

          {/* Step 6: Publish checklist */}
          {wizardStep === 6 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-2 text-sm">
                {[
                  { label: 'Embed check passed (or Original Audio)', ok: draft.provider !== 'youtube' || draft.embedStatus === 'ok' },
                  { label: 'Scene title provided', ok: Boolean(draft.title.trim()) },
                  { label: `Clip segment 50–120s (currently ${segLen}s)`, ok: segValid },
                  { label: `Timed dialogue lines added (${draft.lines.length})`, ok: draft.lines.length > 0 },
                ].map((row) => (
                  <p key={row.label} className={`flex items-center gap-2 font-semibold ${row.ok ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {row.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                    {row.label}
                  </p>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveDraft(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Save as Draft
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveDraft(true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" /> Publish to Students
                </button>
              </div>
            </div>
          )}

          {/* Wizard footer nav */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={wizardStep === 0}
              onClick={() => setWizardStep((s) => Math.max(0, s - 1))}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              Back
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveDraft(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                Save Draft
              </button>
              {wizardStep < WIZARD_STEPS.length - 1 && (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1))}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                >
                  Next Step
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Scene Table / List */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading scenes...</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {levels.map((lvl, idx) => (
              <div key={lvl.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm truncate">{lvl.title}</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {lvl.genre}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300">
                      {lvl.ageRating}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                        lvl.published
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {lvl.published ? 'Published' : 'Draft'}
                    </span>
                    {lvl.embedStatus === 'failed' && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                        Embed failed
                      </span>
                    )}
                    {lvl.tags?.includes('fan-upload-check') && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        Possible fan upload
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {lvl.lines.length} lines · {lvl.clipEnd > lvl.clipStart ? `${Math.round(lvl.clipEnd - lvl.clipStart)}s clip` : 'No segment yet'}
                    {lvl.timingOffsetSec ? ` · Offset ${lvl.timingOffsetSec > 0 ? '+' : ''}${lvl.timingOffsetSec}s` : ''}
                    {lvl.embedNote ? ` · ${lvl.embedNote}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {!lvl.isOriginalPractice && (
                    <>
                      <button
                        type="button"
                        onClick={() => void moveLevelOrder(lvl, -1)}
                        disabled={idx <= 0}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void moveLevelOrder(lvl, 1)}
                        disabled={idx >= levels.length - 1}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => selectLevel(lvl, true)}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold cursor-pointer"
                  >
                    Edit
                  </button>
                  {lvl.provider === 'youtube' && (
                    <button
                      type="button"
                      onClick={() => {
                        setReplaceModalLevel(lvl);
                        setReplaceUrl(lvl.videoUrl || '');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Link2 className="w-3 h-3" /> Replace link
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void togglePublish(lvl)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {lvl.published ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    {lvl.published ? 'Unpublish' : 'Publish'}
                  </button>
                  {!lvl.isOriginalPractice && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(lvl)}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      aria-label={`Delete ${lvl.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Replace Dead Link Modal (preserves student progress) */}
      {replaceModalLevel && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h4 className="font-display font-bold text-lg">Replace Link — {replaceModalLevel.title}</h4>
            <p className="text-xs text-slate-500">
              Updates only the YouTube link and embed status. All dialogue lines and student progress are preserved.
            </p>
            <input
              value={replaceUrl}
              onChange={(e) => setReplaceUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplaceModalLevel(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={replacingLink || !replaceUrl.trim()}
                onClick={() => void submitReplaceLink()}
                className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
              >
                {replacingLink ? 'Checking...' : 'Check & Replace'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-app Delete Confirmation Modal (zero window.confirm) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h4 className="font-display font-bold text-lg">Delete scene?</h4>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              This will remove <strong>{deleteTarget.title}</strong> and its dialogue lines.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Keep it
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
