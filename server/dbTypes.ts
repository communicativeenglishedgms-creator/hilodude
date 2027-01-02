// Shared database interface & idempotent schema definitions
// Used identically by Cloudflare Pages (D1), Vercel (Turso/libSQL), and local dev (file:./data/dev.db).
// Uses ONLY Web-standard TypeScript — zero Node-only imports.

export interface DbPreparedStatement {
  bind(...values: unknown[]): DbPreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

export interface DbClient {
  prepare(query: string): DbPreparedStatement;
  batch?(statements: DbPreparedStatement[]): Promise<unknown[]>;
}

export interface ApiEnv {
  DB?: DbClient;
  AUTH_SECRET?: string;
  ADMIN_PASSCODE?: string;
  TURSO_DATABASE_URL?: string;
  TURSO_AUTH_TOKEN?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  AI_PROVIDER?: string;
  AI_API_KEY?: string;
  AI_BASE_URL?: string;
  AI_MODEL?: string;
  TTS_PROVIDER?: string;
  TTS_API_KEY?: string;
  TTS_BASE_URL?: string;
  TTS_REGION?: string;
  FISH_AUDIO_API_KEY?: string;
  FISH_AUDIO_MODEL?: string;
  FISH_VOICE_ANANYA?: string;
  FISH_VOICE_ROHAN?: string;
  FISH_VOICE_NANDHINI?: string;
  FISH_VOICE_KARTHIK?: string;
  FISH_VOICE_MEERA?: string;
  FISH_VOICE_IMRAN?: string;
  FISH_VOICE_PRIYA?: string;
  FISH_VOICE_HARPREET?: string;
  FISH_VOICE_LAKSHMI?: string;
  FISH_VOICE_NPC_WARM?: string;
  FISH_VOICE_NPC_CRISP?: string;
  FISH_VOICES?: Record<string, string | undefined>;
  STT_PROVIDER?: string;
  STT_API_KEY?: string;
  STT_BASE_URL?: string;
}

export const APP_VERSION = '2.0.0';

export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username_key TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL, pin_hash TEXT NOT NULL, pin_salt TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student', level TEXT NOT NULL DEFAULT 'college', goal TEXT NOT NULL DEFAULT 'IIT', buddy_id TEXT NOT NULL DEFAULT 'balu', weekly_goal INTEGER NOT NULL DEFAULT 3, xp INTEGER NOT NULL DEFAULT 0, level_number INTEGER NOT NULL DEFAULT 1, streak INTEGER NOT NULL DEFAULT 0, streak_freeze INTEGER NOT NULL DEFAULT 0, last_active_date TEXT DEFAULT '', active_dates_json TEXT NOT NULL DEFAULT '[]', last_practice_at TEXT DEFAULT '', onboarding_done INTEGER NOT NULL DEFAULT 0, has_seen_tutorial INTEGER NOT NULL DEFAULT 1, is_child_account INTEGER NOT NULL DEFAULT 0, parent_consent_at TEXT DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions_auth (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student', expires_at INTEGER NOT NULL, created_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS interviews (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, user_name TEXT NOT NULL, level TEXT NOT NULL, goal TEXT NOT NULL, topic_type TEXT NOT NULL, subject TEXT DEFAULT '', judge_id TEXT NOT NULL, question_limit INTEGER, current_index INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'in_progress', summary TEXT NOT NULL DEFAULT '', camera_notes_json TEXT NOT NULL DEFAULT '[]', duration_sec INTEGER NOT NULL DEFAULT 0, started_at TEXT NOT NULL, ended_at TEXT DEFAULT '', report_id TEXT DEFAULT '', FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS turns (id TEXT PRIMARY KEY, interview_id TEXT NOT NULL, user_id TEXT NOT NULL, turn_index INTEGER NOT NULL, question_text TEXT NOT NULL, student_answer TEXT NOT NULL DEFAULT '', is_follow_up INTEGER NOT NULL DEFAULT 0, used_hint INTEGER NOT NULL DEFAULT 0, typed_fallback INTEGER NOT NULL DEFAULT 0, skipped INTEGER NOT NULL DEFAULT 0, duration_sec INTEGER NOT NULL DEFAULT 0, wpm INTEGER NOT NULL DEFAULT 0, pause_count INTEGER NOT NULL DEFAULT 0, filler_counts_json TEXT NOT NULL DEFAULT '{}', eval_json TEXT DEFAULT '', created_at TEXT NOT NULL, FOREIGN KEY (interview_id) REFERENCES interviews(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, interview_id TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL, user_name TEXT NOT NULL, level TEXT NOT NULL, goal TEXT NOT NULL, topic_type TEXT NOT NULL, subject TEXT DEFAULT '', overall_score INTEGER NOT NULL DEFAULT 0, scores_json TEXT NOT NULL, mistakes_json TEXT NOT NULL DEFAULT '[]', filler_words_json TEXT NOT NULL DEFAULT '{}', wpm INTEGER NOT NULL DEFAULT 0, pauses INTEGER NOT NULL DEFAULT 0, avg_answer_words INTEGER NOT NULL DEFAULT 0, vocab_variety INTEGER NOT NULL DEFAULT 0, strengths_json TEXT NOT NULL DEFAULT '[]', weaknesses_json TEXT NOT NULL DEFAULT '[]', tips_json TEXT NOT NULL DEFAULT '[]', model_answers_json TEXT NOT NULL DEFAULT '[]', coach_summary TEXT NOT NULL DEFAULT '', web_coach_advice TEXT DEFAULT '', web_coach_sources_json TEXT NOT NULL DEFAULT '[]', next_practice_json TEXT NOT NULL DEFAULT '[]', shared_with_teacher INTEGER NOT NULL DEFAULT 0, previous_score INTEGER, created_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS quizzes (id TEXT PRIMARY KEY, title TEXT NOT NULL, level TEXT NOT NULL DEFAULT 'all', topic TEXT NOT NULL DEFAULT 'Grammar', due_date TEXT DEFAULT '', audience_type TEXT NOT NULL DEFAULT 'all', assigned_ids_json TEXT NOT NULL DEFAULT '[]', questions_json TEXT NOT NULL DEFAULT '[]', status TEXT NOT NULL DEFAULT 'draft', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS quiz_attempts (id TEXT PRIMARY KEY, quiz_id TEXT NOT NULL, quiz_title TEXT NOT NULL, user_id TEXT NOT NULL, user_name TEXT NOT NULL, level TEXT NOT NULL, is_daily INTEGER NOT NULL DEFAULT 0, score INTEGER NOT NULL, total INTEGER NOT NULL, accuracy INTEGER NOT NULL, answers_json TEXT NOT NULL DEFAULT '[]', completed_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS custom_questions (id TEXT PRIMARY KEY, level TEXT NOT NULL DEFAULT 'all', topic_type TEXT NOT NULL DEFAULT 'general', subject TEXT DEFAULT 'General', question TEXT NOT NULL, follow_up TEXT DEFAULT '', ideal_note TEXT DEFAULT '', active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS grammar_progress (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, topic TEXT NOT NULL, fixed_count INTEGER NOT NULL DEFAULT 0, attempt_count INTEGER NOT NULL DEFAULT 0, mastery_pct INTEGER NOT NULL DEFAULT 0, pending_mistakes_json TEXT NOT NULL DEFAULT '[]', next_review_date TEXT DEFAULT '', updated_at TEXT NOT NULL, UNIQUE(user_id, topic), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS grammar_map_progress (user_id TEXT NOT NULL, section_id TEXT NOT NULL, completed INTEGER NOT NULL DEFAULT 0, best_stars INTEGER NOT NULL DEFAULT 0, best_accuracy INTEGER NOT NULL DEFAULT 0, attempts_count INTEGER NOT NULL DEFAULT 0, completed_at TEXT DEFAULT '', updated_at TEXT NOT NULL, PRIMARY KEY (user_id, section_id), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS badges (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, badge_id TEXT NOT NULL, earned_at TEXT NOT NULL, UNIQUE(user_id, badge_id), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, to_user_id TEXT NOT NULL, from_name TEXT NOT NULL, message TEXT NOT NULL, read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value_json TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ai_cache (cache_key TEXT PRIMARY KEY, value_json TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS word_progress (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, date_key TEXT NOT NULL, word TEXT NOT NULL, level TEXT NOT NULL DEFAULT 'school', mini_quiz_done INTEGER NOT NULL DEFAULT 0, learned_at TEXT NOT NULL, UNIQUE(user_id, date_key), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS saved_words (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, word TEXT NOT NULL, level TEXT NOT NULL DEFAULT 'school', saved_at TEXT NOT NULL, UNIQUE(user_id, word), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS medals (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL, period TEXT NOT NULL, kind TEXT NOT NULL, rank INTEGER NOT NULL DEFAULT 1, awarded_at TEXT NOT NULL, UNIQUE(user_id, period, kind), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS user_prefs (user_id TEXT PRIMARY KEY, buddy_accessory TEXT NOT NULL DEFAULT 'none', profile_bg TEXT NOT NULL DEFAULT 'indigo_desk', updated_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS question_history (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, session_id TEXT NOT NULL, question_id TEXT NOT NULL, question_text TEXT NOT NULL, topic TEXT DEFAULT '', asked_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS scenario_sessions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, scenario_id TEXT NOT NULL, score INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT '', tasks_done INTEGER NOT NULL DEFAULT 0, tasks_total INTEGER NOT NULL DEFAULT 0, transcript_json TEXT NOT NULL DEFAULT '[]', badge_name TEXT DEFAULT '', completed_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS daily_quests (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, date_key TEXT NOT NULL, quests_json TEXT NOT NULL DEFAULT '[]', chest_claimed INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, UNIQUE(user_id, date_key), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS mystery_boxes (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, reward_id TEXT NOT NULL, reward_label TEXT NOT NULL, rarity TEXT NOT NULL, opened_date TEXT NOT NULL, created_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS twister_scores (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, twister_id TEXT NOT NULL, best_accuracy INTEGER NOT NULL DEFAULT 0, best_stars INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, UNIQUE(user_id, twister_id), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS stories (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, words_json TEXT NOT NULL DEFAULT '[]', story_text TEXT NOT NULL, used_count INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS boss_runs (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, boss_name TEXT NOT NULL, won INTEGER NOT NULL DEFAULT 0, skepticism_left INTEGER NOT NULL DEFAULT 100, completed_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS duels (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, topic TEXT NOT NULL, side TEXT NOT NULL, score INTEGER NOT NULL DEFAULT 0, won INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS cosmetics (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, value TEXT NOT NULL, unlocked_at TEXT NOT NULL, UNIQUE(user_id, kind, value), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS pin_attempts (attempt_key TEXT PRIMARY KEY, failed_count INTEGER NOT NULL DEFAULT 0, reset_at INTEGER NOT NULL, locked_until INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS hr_users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL, company TEXT NOT NULL DEFAULT '', password_hash TEXT NOT NULL, password_salt TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS hr_invites (id TEXT PRIMARY KEY, hr_user_id TEXT NOT NULL, candidate_user_id TEXT, candidate_name TEXT NOT NULL, candidate_email TEXT NOT NULL DEFAULT '', topic TEXT NOT NULL DEFAULT 'english', question_limit INTEGER NOT NULL DEFAULT 8, status TEXT NOT NULL DEFAULT 'pending', share_consent INTEGER NOT NULL DEFAULT 0, responded_at TEXT DEFAULT '', created_at TEXT NOT NULL, FOREIGN KEY (hr_user_id) REFERENCES hr_users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS hr_notes (id TEXT PRIMARY KEY, hr_user_id TEXT NOT NULL, report_id TEXT NOT NULL, note_text TEXT NOT NULL, created_at TEXT NOT NULL, FOREIGN KEY (hr_user_id) REFERENCES hr_users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS safety_reports (id TEXT PRIMARY KEY, user_id TEXT, context TEXT NOT NULL, message_text TEXT NOT NULL, reason TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS seen_questions (user_id TEXT NOT NULL, bank_id TEXT NOT NULL, question_id TEXT NOT NULL, seen_count INTEGER NOT NULL DEFAULT 1, wrong_count INTEGER NOT NULL DEFAULT 0, last_was_wrong INTEGER NOT NULL DEFAULT 0, last_seen_at TEXT NOT NULL, PRIMARY KEY (user_id, bank_id, question_id), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS practice_state (user_id TEXT PRIMARY KEY, state_json TEXT NOT NULL, updated_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS interview_seen_questions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, track TEXT NOT NULL, question_id TEXT NOT NULL, question_text TEXT NOT NULL, session_id TEXT NOT NULL, asked_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS scene_levels (id TEXT PRIMARY KEY, order_index INTEGER NOT NULL DEFAULT 0, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, source_film TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', difficulty TEXT NOT NULL DEFAULT 'easy', blank_percent INTEGER NOT NULL DEFAULT 30, genre TEXT NOT NULL DEFAULT 'Animation', genres_json TEXT NOT NULL DEFAULT '[]', age_rating TEXT NOT NULL DEFAULT 'all', content_note TEXT NOT NULL DEFAULT '', clip_start REAL NOT NULL DEFAULT 0, clip_end REAL NOT NULL DEFAULT 0, timing_offset_sec REAL NOT NULL DEFAULT 0, peak_time_sec REAL, provider TEXT NOT NULL DEFAULT 'youtube', youtube_video_id TEXT NOT NULL DEFAULT '', video_url TEXT NOT NULL DEFAULT '', embed_status TEXT NOT NULL DEFAULT 'unchecked', embed_note TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'draft', published INTEGER NOT NULL DEFAULT 0, is_original_practice INTEGER NOT NULL DEFAULT 0, unlock_threshold INTEGER NOT NULL DEFAULT 70, duration_sec INTEGER NOT NULL DEFAULT 0, tags_json TEXT NOT NULL DEFAULT '[]', updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS scene_backups (id TEXT PRIMARY KEY, reason TEXT NOT NULL, snapshot_json TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS scene_genres (name TEXT PRIMARY KEY, order_index INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS scene_lines (id TEXT PRIMARY KEY, level_id TEXT NOT NULL, line_index INTEGER NOT NULL, start_sec REAL NOT NULL DEFAULT 0, end_sec REAL NOT NULL DEFAULT 0, speaker TEXT NOT NULL DEFAULT 'Speaker', text TEXT NOT NULL, blank_ratio REAL, blank_indices_json TEXT DEFAULT '[]', expert_blank_indices_json TEXT DEFAULT '[]', translations_json TEXT NOT NULL DEFAULT '{}', hint TEXT DEFAULT '', FOREIGN KEY (level_id) REFERENCES scene_levels(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS scene_progress (user_id TEXT NOT NULL, level_id TEXT NOT NULL, unlocked INTEGER NOT NULL DEFAULT 0, best_accuracy INTEGER NOT NULL DEFAULT 0, best_score INTEGER NOT NULL DEFAULT 0, stars INTEGER NOT NULL DEFAULT 0, expert_best_accuracy INTEGER NOT NULL DEFAULT 0, expert_best_score INTEGER NOT NULL DEFAULT 0, expert_stars INTEGER NOT NULL DEFAULT 0, attempts_count INTEGER NOT NULL DEFAULT 0, last_line_index INTEGER NOT NULL DEFAULT 0, resume_draft_json TEXT NOT NULL DEFAULT '', completed_at TEXT DEFAULT '', updated_at TEXT NOT NULL, PRIMARY KEY (user_id, level_id), FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS scene_attempts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, level_id TEXT NOT NULL, level_title TEXT NOT NULL, mode TEXT NOT NULL DEFAULT 'easy', accuracy INTEGER NOT NULL DEFAULT 0, wpm INTEGER NOT NULL DEFAULT 0, score INTEGER NOT NULL DEFAULT 0, xp_earned INTEGER NOT NULL DEFAULT 0, max_combo INTEGER NOT NULL DEFAULT 0, hints_used INTEGER NOT NULL DEFAULT 0, skipped_count INTEGER NOT NULL DEFAULT 0, total_chars INTEGER NOT NULL DEFAULT 0, wrong_chars INTEGER NOT NULL DEFAULT 0, stars INTEGER NOT NULL DEFAULT 0, missed_words_json TEXT NOT NULL DEFAULT '[]', duration_sec INTEGER NOT NULL DEFAULT 0, completed_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS scene_line_flags (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, level_id TEXT NOT NULL, line_id TEXT NOT NULL, line_index INTEGER NOT NULL DEFAULT 0, line_text TEXT NOT NULL DEFAULT '', flagged_sec REAL NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'open', created_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS admin_audit_log (id TEXT PRIMARY KEY, admin_id TEXT NOT NULL, action TEXT NOT NULL, target_user_id TEXT DEFAULT '', target_username TEXT DEFAULT '', details_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS tts_cache (cache_key TEXT PRIMARY KEY, model TEXT NOT NULL, voice_var TEXT NOT NULL, character_id TEXT NOT NULL DEFAULT '', audio_b64 TEXT NOT NULL, content_type TEXT NOT NULL DEFAULT 'audio/mpeg', hit_count INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS api_usage_daily (date_key TEXT NOT NULL, user_id TEXT NOT NULL DEFAULT '__global__', metric TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY (date_key, user_id, metric))`,
  `CREATE TABLE IF NOT EXISTS fish_tts_logs (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, character_id TEXT NOT NULL DEFAULT '', voice_var TEXT NOT NULL DEFAULT '', model TEXT NOT NULL DEFAULT '', status INTEGER NOT NULL DEFAULT 0, elapsed_ms INTEGER NOT NULL DEFAULT 0, bytes INTEGER NOT NULL DEFAULT 0, cache_status TEXT NOT NULL DEFAULT '', error_reason TEXT NOT NULL DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS idx_interviews_user ON interviews(user_id, started_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_turns_interview ON turns(interview_id, turn_index ASC)`,
  `CREATE INDEX IF NOT EXISTS idx_reports_user ON reports(user_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_attempts_user ON quiz_attempts(user_id, completed_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(to_user_id, read, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_grammar_user ON grammar_progress(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_word_progress_user ON word_progress(user_id, date_key DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_saved_words_user ON saved_words(user_id, saved_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_medals_user ON medals(user_id, awarded_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_question_history_user ON question_history(user_id, asked_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_scenario_sessions_user ON scenario_sessions(user_id, completed_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_hr_invites_hr ON hr_invites(hr_user_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_hr_invites_candidate ON hr_invites(candidate_user_id, status)`,
  `CREATE INDEX IF NOT EXISTS idx_hr_notes_report ON hr_notes(hr_user_id, report_id)`,
  `CREATE INDEX IF NOT EXISTS idx_seen_questions_user_bank ON seen_questions(user_id, bank_id)`,
  `CREATE INDEX IF NOT EXISTS idx_interview_seen_user_track ON interview_seen_questions(user_id, track, asked_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_scene_levels_order ON scene_levels(order_index ASC)`,
  `CREATE INDEX IF NOT EXISTS idx_scene_lines_level ON scene_lines(level_id, line_index ASC)`,
  `CREATE INDEX IF NOT EXISTS idx_scene_progress_user ON scene_progress(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_scene_attempts_user ON scene_attempts(user_id, completed_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_api_usage_date ON api_usage_daily(date_key, metric)`,
];

const SCHEMA_VERSION = '2027-01-01-v1';
const initializedDbs = new WeakSet<DbClient>();

export async function ensureSchema(db: DbClient, force = false): Promise<void> {
  if (initializedDbs.has(db) && !force) return;
  // Fast path: skip 56+ DDL/ALTER round-trips over HTTP when DB is already at current schema version
  if (!force) {
    try {
      const row = await db
        .prepare("SELECT value FROM schema_meta WHERE key = 'schema_version'")
        .first<{ value?: string }>();
      if (row?.value === SCHEMA_VERSION) {
        initializedDbs.add(db);
        return;
      }
    } catch {
      // Table does not exist yet — run full schema setup below
    }
  }
  const stmts = SCHEMA_STATEMENTS.map((sql) => db.prepare(sql));
  if (typeof db.batch === 'function') {
    await db.batch(stmts);
  } else {
    for (const stmt of stmts) {
      await stmt.run();
    }
  }
  const migrations = [
    'ALTER TABLE users ADD COLUMN has_seen_tutorial INTEGER NOT NULL DEFAULT 1',
    'ALTER TABLE users ADD COLUMN is_child_account INTEGER NOT NULL DEFAULT 0',
    "ALTER TABLE users ADD COLUMN parent_consent_at TEXT DEFAULT ''",
    "ALTER TABLE scene_levels ADD COLUMN genre TEXT NOT NULL DEFAULT 'Animation'",
    "ALTER TABLE scene_levels ADD COLUMN genres_json TEXT NOT NULL DEFAULT '[]'",
    "ALTER TABLE scene_levels ADD COLUMN age_rating TEXT NOT NULL DEFAULT 'all'",
    "ALTER TABLE scene_levels ADD COLUMN content_note TEXT NOT NULL DEFAULT ''",
    'ALTER TABLE scene_levels ADD COLUMN clip_start REAL NOT NULL DEFAULT 0',
    'ALTER TABLE scene_levels ADD COLUMN clip_end REAL NOT NULL DEFAULT 0',
    "ALTER TABLE scene_levels ADD COLUMN embed_status TEXT NOT NULL DEFAULT 'unchecked'",
    "ALTER TABLE scene_levels ADD COLUMN embed_note TEXT NOT NULL DEFAULT ''",
    'ALTER TABLE scene_levels ADD COLUMN published INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE users ADD COLUMN disabled INTEGER NOT NULL DEFAULT 0',
    "ALTER TABLE scene_lines ADD COLUMN expert_blank_indices_json TEXT DEFAULT '[]'",
    'ALTER TABLE scene_progress ADD COLUMN expert_best_accuracy INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE scene_progress ADD COLUMN expert_best_score INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE scene_progress ADD COLUMN expert_stars INTEGER NOT NULL DEFAULT 0',
    "ALTER TABLE scene_attempts ADD COLUMN mode TEXT NOT NULL DEFAULT 'easy'",
    'ALTER TABLE scene_attempts ADD COLUMN wpm INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE scene_levels ADD COLUMN timing_offset_sec REAL NOT NULL DEFAULT 0',
    'ALTER TABLE scene_levels ADD COLUMN peak_time_sec REAL',
    'ALTER TABLE reports ADD COLUMN pending_ai_review INTEGER NOT NULL DEFAULT 0',
    "UPDATE users SET buddy_id = 'baby_dragon' WHERE buddy_id = 'dino_dash'",
    "UPDATE users SET buddy_id = 'hoot_owl' WHERE buddy_id IN ('web_wing', 'sorcerer_mia')",
    "UPDATE users SET buddy_id = 'star_kid' WHERE buddy_id IN ('captain_shield', 'shadow_kid', 'rocket_rani')",
    "UPDATE users SET buddy_id = 'robo_buddy' WHERE buddy_id = 'iron_spark'",
    "UPDATE users SET buddy_id = 'balu' WHERE buddy_id = 'turbo_tortoise'",
  ];
  for (const sql of migrations) {
    try {
      await db.prepare(sql).run();
    } catch {
      // Column already exists or update skipped — safe to ignore
    }
  }
  try {
    await db
      .prepare("INSERT OR REPLACE INTO schema_meta (key, value, updated_at) VALUES ('schema_version', ?, ?)")
      .bind(SCHEMA_VERSION, new Date().toISOString())
      .run();
  } catch {
    // Ignore metadata write failure
  }
  initializedDbs.add(db);
}

export async function listTables(db: DbClient): Promise<string[]> {
  const { results } = await db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT LIKE '_litestream_%' ORDER BY name ASC"
    )
    .all<{ name: string }>();
  return results.map((r) => String(r.name));
}
