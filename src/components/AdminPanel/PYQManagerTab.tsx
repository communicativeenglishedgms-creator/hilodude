import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { ManagedQuestion, QuestionProvenance } from '@/src/types';
import {
  PROVENANCE_META,
  approveQuestionById,
  deleteQuestionById,
  extractReadableTextFromFile,
  isDuplicatePrompt,
  loadQuestionBank,
  parseImportedQuestions,
  saveQuestionBank,
  upsertQuestion,
} from '@/src/services/QuestionBankService';
import { useAppStore } from '@/src/store/useAppStore';

export function PYQManagerTab() {
  const { pushToast } = useAppStore();
  const [questions, setQuestions] = useState<ManagedQuestion[]>(() => loadQuestionBank());
  const [filterProv, setFilterProv] = useState<'all' | QuestionProvenance | 'pending'>('all');

  // Import state
  const [importText, setImportText] = useState('');
  const [importProv, setImportProv] = useState<QuestionProvenance>('verified_pyq');
  const [importExam, setImportExam] = useState('');
  const [importYear, setImportYear] = useState('');
  const [importSource, setImportSource] = useState('');
  const [importNote, setImportNote] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);

  // Manual form state
  const [prompt, setPrompt] = useState('');
  const [opts, setOpts] = useState(['', '', '', '']);
  const [answer, setAnswer] = useState('');
  const [topic, setTopic] = useState('grammar');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [provenance, setProvenance] = useState<QuestionProvenance>('admin_created');
  const [examName, setExamName] = useState('');
  const [year, setYear] = useState('');
  const [explanation, setExplanation] = useState('');
  const [isRepeated, setIsRepeated] = useState(false);

  const duplicateWarning = prompt.trim().length > 8 && isDuplicatePrompt(prompt, questions);

  const visible = questions.filter((q) => {
    if (filterProv === 'all') return true;
    if (filterProv === 'pending') return q.status !== 'approved';
    return q.provenance === filterProv;
  });

  const pendingCount = questions.filter((q) => q.status !== 'approved').length;

  async function handleFileUpload(file: File | null) {
    if (!file) return;
    setImportErrors([]);
    const res = await extractReadableTextFromFile(file);
    if (res.note) setImportNote(res.note);
    if (res.text) setImportText(res.text);
  }

  function handleCommitImport() {
    setImportErrors([]);
    const res = parseImportedQuestions(importText, {
      provenance: importProv,
      exam: importExam.trim() || undefined,
      year: importYear ? Number(importYear) : null,
      source: importSource.trim() || undefined,
      approved: false,
    });
    if (res.errors.length) setImportErrors(res.errors);
    if (res.imported.length > 0) {
      const next = [...res.imported, ...questions];
      saveQuestionBank(next);
      setQuestions(next);
      setImportText('');
      pushToast(
        `Queued ${res.imported.length} question(s) for review${res.skippedDuplicates ? ` (${res.skippedDuplicates} duplicates skipped)` : ''}.`,
        'success',
      );
    } else if (!res.errors.length) {
      pushToast(`No new items added (${res.skippedDuplicates} duplicates skipped).`, 'warning');
    }
  }

  function handleAddManual() {
    const cleanOpts = opts.map((o) => o.trim()).filter(Boolean);
    if (!prompt.trim() || cleanOpts.length < 2 || !answer.trim()) {
      pushToast('Please enter a prompt, at least 2 options, and the exact answer.', 'warning');
      return;
    }
    const optionsTuple: [string, string, string, string] = [
      cleanOpts[0] || '',
      cleanOpts[1] || '',
      cleanOpts[2] || 'None of the above',
      cleanOpts[3] || 'All of the above',
    ];
    const foundIdx = optionsTuple.findIndex((o) => o.toLowerCase() === answer.trim().toLowerCase());
    const item: ManagedQuestion = {
      id: `q_${Date.now()}`,
      prompt: prompt.trim(),
      options: optionsTuple,
      correctIndex: foundIdx >= 0 ? foundIdx : 0,
      explanation: explanation.trim() || 'Review the matching grammar lesson.',
      subject: 'English',
      topic: topic.trim().toLowerCase() || 'grammar',
      grammarConcept: topic.trim() || 'General Grammar',
      exam: examName.trim() || 'Platform Bank',
      year: year ? Number(year) : null,
      source: PROVENANCE_META[provenance].label,
      difficulty,
      repeated: isRepeated,
      provenance,
      status: 'approved',
      createdAt: new Date().toISOString(),
    };
    const res = upsertQuestion(item);
    setQuestions(res.list);
    setPrompt('');
    setOpts(['', '', '', '']);
    setAnswer('');
    setExplanation('');
    setExamName('');
    setYear('');
    setIsRepeated(false);
    pushToast(res.duplicate ? 'Saved (note: similar prompt already existed).' : 'Question added!', 'success');
  }

  return (
    <div className="space-y-6">
      {/* Honesty Notice */}
      <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-blue-700 dark:text-sky-300 shrink-0 mt-0.5" />
        <div className="text-sm text-slate-700 dark:text-slate-200">
          <p className="font-extrabold text-slate-900 dark:text-white">
            Strict Question Provenance Policy
          </p>
          <p className="mt-0.5">
            Only genuine, admin-verified exam questions should be tagged{' '}
            <strong>Verified Previous-Year</strong>. Imported items enter the pending review queue first so you can inspect duplicates and approve them before students see them.
          </p>
        </div>
      </div>

      {/* Bulk Upload / Import */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-xl flex items-center gap-2">
              <FileUp className="w-5 h-5 text-indigo-600" /> Import Questions (JSON / CSV / TXT / PDF text)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Automatic duplicate detection keeps your bank clean.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
            <FileUp className="w-4 h-4" /> Choose File
            <input
              type="file"
              accept=".json,.csv,.txt,.pdf"
              className="hidden"
              onChange={(e) => void handleFileUpload(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={importProv}
            onChange={(e) => setImportProv(e.target.value as QuestionProvenance)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
          >
            <option value="verified_pyq">Verified Previous-Year</option>
            <option value="admin_created">Administrator-Created</option>
            <option value="ai_practice">AI-Generated Practice</option>
          </select>
          <input
            value={importExam}
            onChange={(e) => setImportExam(e.target.value)}
            placeholder="Exam name (e.g. Board Exam)"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          <input
            value={importYear}
            onChange={(e) => setImportYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="Year (e.g. 2024)"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          <input
            value={importSource}
            onChange={(e) => setImportSource(e.target.value)}
            placeholder="Source citation / reference"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
        </div>

        <textarea
          rows={4}
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder={`Paste JSON array, CSV rows (prompt,opt1,opt2,opt3,opt4,answer,topic,explanation), or pipe lines (Q: ... | A | B | C | D | Ans: ...)`}
          className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
        />

        {importNote && (
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">{importNote}</p>
        )}
        {importErrors.length > 0 && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 p-3 text-xs text-rose-700 dark:text-rose-200 space-y-1">
            {importErrors.slice(0, 5).map((err, i) => (
              <p key={i}>{err}</p>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={handleCommitImport}
          disabled={!importText.trim()}
          className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-bold"
        >
          Parse & Queue for Approval
        </button>
      </section>

      {/* Manual Question Builder */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h3 className="font-display font-bold text-xl flex items-center gap-2">
          <Plus className="w-5 h-5 text-emerald-600" /> Add Single Question
        </h3>

        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Question prompt..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
        />

        {duplicateWarning && (
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4" /> Warning: A question with this exact wording already exists.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {opts.map((o, i) => (
            <input
              key={i}
              value={o}
              onChange={(e) => setOpts((prev) => prev.map((v, idx) => (idx === i ? e.target.value : v)))}
              placeholder={`Option ${i + 1}`}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Exact correct option text"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:col-span-2"
          />
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic (e.g. tenses)"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={provenance}
            onChange={(e) => setProvenance(e.target.value as QuestionProvenance)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
          >
            <option value="admin_created">Administrator-Created</option>
            <option value="verified_pyq">Verified Previous-Year</option>
            <option value="ai_practice">AI-Generated Practice</option>
          </select>
          <input
            value={examName}
            onChange={(e) => setExamName(e.target.value)}
            placeholder="Exam (optional)"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          <input
            value={year}
            onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="Year (optional)"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Short explanation for students..."
            className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={isRepeated}
              onChange={(e) => setIsRepeated(e.target.checked)}
              className="w-4 h-4"
            />
            Frequently Repeated
          </label>
          <button
            type="button"
            onClick={handleAddManual}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            Add Question
          </button>
        </div>
      </section>

      {/* Bank Queue / List */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-bold text-xl">
            Question Bank ({questions.length})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All'],
                ['pending', `Pending (${pendingCount})`],
                ['verified_pyq', 'Verified PYQ'],
                ['ai_practice', 'AI Practice'],
                ['admin_created', 'Admin Created'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilterProv(id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  filterProv === id
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {visible.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No questions match this filter yet.
            </p>
          ) : (
            visible.map((q) => {
              const pMeta = PROVENANCE_META[q.provenance];
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-start justify-between gap-3"
                >
                  <div className="space-y-1.5 flex-1 min-w-[220px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${pMeta.badgeClass}`}>
                        {pMeta.label}
                      </span>
                      {q.status !== 'approved' && (
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-400">
                          Pending Review
                        </span>
                      )}
                      {q.repeated && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800">
                          Repeated
                        </span>
                      )}
                      <span className="text-[10px] font-bold text-slate-500">
                        {q.topic} · {q.difficulty}
                        {q.exam ? ` · ${q.exam}` : ''}
                        {q.year ? ` (${q.year})` : ''}
                      </span>
                    </div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white">{q.prompt}</p>
                    <p className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                      Answer: {q.options[q.correctIndex]}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {q.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuestions(approveQuestionById(q.id));
                          pushToast('Question approved and live in Practice!', 'success');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Delete question"
                      onClick={() => {
                        setQuestions(deleteQuestionById(q.id));
                        pushToast('Question removed.', 'info');
                      }}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
