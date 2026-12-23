import type { BuddyId } from '@/src/types';

export type VoiceLanguageMix = 'en';

export interface VoiceProfile {
  id: string;
  label: string;
  description: string;
  preferredLang: 'en-IN' | 'ta-IN' | 'en-GB';
  genderHint: 'male' | 'female' | 'neutral';
  preferredVoiceNames: string[];
  pitch: number;
  rate: number;
  volume: number;
  sampleEn: string;
  buddyId?: BuddyId;
}

/**
 * 12 Original friendly voice archetypes Friendly English voice archetypes.
 * Zero celebrity imitation or copyrighted audio — uses device Web Speech voices.
 */
export const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'cool_anna',
    label: 'Cool Anna',
    description: 'Relaxed, warm, mid-low tone with easy friendly pacing.',
    preferredLang: 'en-IN',
    genderHint: 'male',
    preferredVoiceNames: ['rishi', 'prabhat', 'daniel', 'en-in', 'male'],
    pitch: 0.9,
    rate: 0.98,
    volume: 1,
    sampleEn: 'Hey friend! Take a breath, smile, and tell me about yourself naturally.',
    buddyId: 'balu',
  },
  {
    id: 'sweet_akka',
    label: 'Sweet Akka',
    description: 'Kind, encouraging, gentle medium pitch that feels reassuring.',
    preferredLang: 'en-IN',
    genderHint: 'female',
    preferredVoiceNames: ['veena', 'heera', 'lekha', 'samantha', 'female'],
    pitch: 1.12,
    rate: 0.95,
    volume: 1,
    sampleEn: 'You are doing wonderfully! Let us try that sentence one more time together.',
    buddyId: 'luna_fox',
  },
  {
    id: 'wise_thatha',
    label: 'Wise Thatha',
    description: 'Slow, calm, deep, and thoughtful storyteller voice.',
    preferredLang: 'en-IN',
    genderHint: 'male',
    preferredVoiceNames: ['rishi', 'david', 'george', 'en-in', 'male'],
    pitch: 0.78,
    rate: 0.82,
    volume: 1,
    sampleEn: 'Speak slowly and clearly, my dear. Every great speaker started with one simple line.',
    buddyId: 'turbo_tortoise',
  },
  {
    id: 'little_chellam',
    label: 'Little Chellam',
    description: 'Cheerful, bouncy higher pitch for fun younger-learner practice.',
    preferredLang: 'en-IN',
    genderHint: 'female',
    preferredVoiceNames: ['veena', 'zira', 'heera', 'female'],
    pitch: 1.32,
    rate: 1.06,
    volume: 1,
    sampleEn: 'Yay! Ready for a fun speaking game? Let us win three stars today!',
    buddyId: 'sorcerer_mia',
  },
  {
    id: 'hero_thambi',
    label: 'Hero Thambi',
    description: 'Energetic, confident young voice that boosts energy.',
    preferredLang: 'en-IN',
    genderHint: 'male',
    preferredVoiceNames: ['prabhat', 'rishi', 'guy', 'en-in', 'male'],
    pitch: 1.02,
    rate: 1.08,
    volume: 1,
    sampleEn: 'Let us go! Sit straight, speak loud enough, and show your best confidence.',
    buddyId: 'web_wing',
  },
  {
    id: 'teacher_madam',
    label: 'Teacher Madam',
    description: 'Clear, patient, measured classroom articulation (best for interviews).',
    preferredLang: 'en-IN',
    genderHint: 'female',
    preferredVoiceNames: ['heera', 'veena', 'aria', 'en-in', 'female'],
    pitch: 1.04,
    rate: 0.92,
    volume: 1,
    sampleEn: 'Good morning. Please introduce yourself in two or three clear sentences.',
    buddyId: 'captain_shield',
  },
  {
    id: 'fun_mama',
    label: 'Fun Mama',
    description: 'Playful, friendly tone with lighthearted expression.',
    preferredLang: 'en-IN',
    genderHint: 'male',
    preferredVoiceNames: ['rishi', 'daniel', 'mark', 'male'],
    pitch: 0.94,
    rate: 1.03,
    volume: 1,
    sampleEn: 'No tension! Even I forgot my lines once, and I still smiled like a champion.',
    buddyId: 'shadow_kid',
  },
  {
    id: 'robo_voice',
    label: 'Robo Voice',
    description: 'Crisp, even, playful robot rhythm for kids and grammar drills.',
    preferredLang: 'en-IN',
    genderHint: 'neutral',
    preferredVoiceNames: ['david', 'microsoft', 'en-in', 'en-us'],
    pitch: 1.08,
    rate: 0.94,
    volume: 1,
    sampleEn: 'Grammar check complete. Your sentence power is rising smoothly.',
    buddyId: 'robo_buddy',
  },
  {
    id: 'dino_rumble',
    label: 'Dino Rumble',
    description: 'Deep, playful cartoon voice with big enthusiasm.',
    preferredLang: 'en-IN',
    genderHint: 'male',
    preferredVoiceNames: ['rishi', 'george', 'david', 'male'],
    pitch: 0.72,
    rate: 0.92,
    volume: 1,
    sampleEn: 'Roar! That was a strong answer! Keep speaking with that courage.',
    buddyId: 'dino_dash',
  },
  {
    id: 'sleepy_tortoise',
    label: 'Sleepy Tortoise',
    description: 'Extra-slow, gentle pacing — ideal for beginners and listening practice.',
    preferredLang: 'en-IN',
    genderHint: 'neutral',
    preferredVoiceNames: ['veena', 'rishi', 'en-in', 'en-gb'],
    pitch: 0.88,
    rate: 0.78,
    volume: 0.95,
    sampleEn: 'Slow and steady wins. Listen carefully to each word before you answer.',
    buddyId: 'iron_spark',
  },
  {
    id: 'rocket_rani',
    label: 'Rocket Rani',
    description: 'Bright, fast-paced, excited voice for rapid confidence drills.',
    preferredLang: 'en-IN',
    genderHint: 'female',
    preferredVoiceNames: ['veena', 'heera', 'samantha', 'female'],
    pitch: 1.2,
    rate: 1.15,
    volume: 1,
    sampleEn: 'Ready for liftoff? Let us finish this round with crystal-clear English!',
    buddyId: 'rocket_rani',
  },
  {
    id: 'panda_pal',
    label: 'Panda Pal',
    description: 'Soft, calm, comforting tone that reduces interview nervousness.',
    preferredLang: 'en-IN',
    genderHint: 'neutral',
    preferredVoiceNames: ['heera', 'lekha', 'veena', 'female'],
    pitch: 1.0,
    rate: 0.9,
    volume: 0.96,
    sampleEn: 'Take a gentle breath. I am right beside you through every question.',
    buddyId: 'pixel_panda',
  },
];

export const VOICE_PREFS_STORAGE_KEY = 'hilodude_voice_prefs_v4';

export interface SavedVoicePrefs {
  profileId: string;
  languageMix: VoiceLanguageMix;
  customVoiceURI: string;
  customRate: number;
  customPitch: number;
}

export const DEFAULT_VOICE_PREFS: SavedVoicePrefs = {
  profileId: 'teacher_madam',
  languageMix: 'en',
  customVoiceURI: '',
  customRate: 0.96,
  customPitch: 1.0,
};

export function loadVoicePrefs(): SavedVoicePrefs {
  try {
    const raw = localStorage.getItem(VOICE_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_VOICE_PREFS;
    const parsed = JSON.parse(raw) as Partial<SavedVoicePrefs>;
    return {
      profileId: parsed.profileId || DEFAULT_VOICE_PREFS.profileId,
      languageMix:
        'en',
      customVoiceURI: typeof parsed.customVoiceURI === 'string' ? parsed.customVoiceURI : '',
      customRate:
        typeof parsed.customRate === 'number' ? Math.max(0.65, Math.min(1.4, parsed.customRate)) : 0.96,
      customPitch:
        typeof parsed.customPitch === 'number' ? Math.max(0.6, Math.min(1.5, parsed.customPitch)) : 1.0,
    };
  } catch {
    return DEFAULT_VOICE_PREFS;
  }
}

export function saveVoicePrefs(prefs: SavedVoicePrefs): void {
  try {
    localStorage.setItem(VOICE_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function getVoiceProfileById(id?: string): VoiceProfile {
  return VOICE_PROFILES.find((p) => p.id === id) || VOICE_PROFILES[5]; // Teacher Madam default
}
