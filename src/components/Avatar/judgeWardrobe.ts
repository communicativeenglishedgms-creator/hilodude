import type { JudgeId } from '@/src/types';

export type OutfitStyleKind =
  | 'shirt_tie'
  | 'blazer_open'
  | 'sweater_vest'
  | 'saree_drape'
  | 'bandhgala'
  | 'hr_lanyard'
  | 'turban_blazer'
  | 'cardigan_chain';

export interface JudgeOutfit {
  id: string;
  label: string;
  style: OutfitStyleKind;
  suitBase: string;
  suitMid: string;
  suitDark: string;
  suitHighlight: string;
  shirt: string;
  accent: string;
  accentDark: string;
  metal: string;
  turbanColor?: string;
  accessory:
    | 'pocket_square'
    | 'pocket_pen'
    | 'brooch'
    | 'lanyard'
    | 'spectacle_chain'
    | 'necklace'
    | 'watch';
  collarOverlap: number; // strictly >= 14u so collars wrap neck cleanly
}

export const JUDGE_WARDROBE: Record<JudgeId, JudgeOutfit[]> = {
  judge_male: [
    { id: 'mehta_charcoal', label: 'Charcoal Classic', style: 'shirt_tie', suitBase: '#333942', suitMid: '#262B32', suitDark: '#1A1E24', suitHighlight: '#4C5563', shirt: '#F8FAFC', accent: '#1E3A5F', accentDark: '#142842', metal: '#C9B382', accessory: 'pocket_square', collarOverlap: 14 },
    { id: 'mehta_navy', label: 'Midnight Navy', style: 'shirt_tie', suitBase: '#1E2B42', suitMid: '#162033', suitDark: '#0E1524', suitHighlight: '#33476A', shirt: '#F1F5F9', accent: '#7F1D1D', accentDark: '#5C1414', metal: '#D4AF37', accessory: 'pocket_pen', collarOverlap: 14 },
    { id: 'mehta_slate', label: 'Graphite Slate', style: 'shirt_tie', suitBase: '#3B4248', suitMid: '#2D3237', suitDark: '#1E2226', suitHighlight: '#55606A', shirt: '#EDF4FA', accent: '#0F5C5C', accentDark: '#0A3E3E', metal: '#CBD5E1', accessory: 'pocket_square', collarOverlap: 14 },
    { id: 'mehta_espresso', label: 'Espresso Formal', style: 'shirt_tie', suitBase: '#3B302A', suitMid: '#2C231E', suitDark: '#1E1714', suitHighlight: '#56463D', shirt: '#FAF6F0', accent: '#9A6324', accentDark: '#6E4517', metal: '#D9B87A', accessory: 'watch', collarOverlap: 14 },
    { id: 'mehta_oxford', label: 'Oxford Grey & Teal', style: 'shirt_tie', suitBase: '#474C54', suitMid: '#373B42', suitDark: '#26292E', suitHighlight: '#616874', shirt: '#FFFFFF', accent: '#1E5A74', accentDark: '#123D4F', metal: '#C0C6CE', accessory: 'pocket_square', collarOverlap: 14 },
  ],
  judge_female: [
    { id: 'rao_teal', label: 'Teal Executive', style: 'blazer_open', suitBase: '#1A5F63', suitMid: '#13474A', suitDark: '#0C3133', suitHighlight: '#2B8085', shirt: '#FBF7F0', accent: '#C6A15B', accentDark: '#9A7B3E', metal: '#E0C068', accessory: 'necklace', collarOverlap: 14 },
    { id: 'rao_plum', label: 'Deep Plum Blazer', style: 'blazer_open', suitBase: '#5B2C4A', suitMid: '#452038', suitDark: '#2F1526', suitHighlight: '#7A3E64', shirt: '#FFF8F1', accent: '#D8B478', accentDark: '#A8844A', metal: '#E2C37E', accessory: 'brooch', collarOverlap: 14 },
    { id: 'rao_navy', label: 'Harbour Navy', style: 'blazer_open', suitBase: '#223859', suitMid: '#182A44', suitDark: '#101C2F', suitHighlight: '#36527E', shirt: '#F6F8FB', accent: '#C98A7A', accentDark: '#9E6455', metal: '#E5D1A2', accessory: 'necklace', collarOverlap: 14 },
    { id: 'rao_sage', label: 'Olive Sage', style: 'blazer_open', suitBase: '#3E5B4C', suitMid: '#2F463A', suitDark: '#1F2F27', suitHighlight: '#567B68', shirt: '#FAF6EE', accent: '#D2A663', accentDark: '#A17C44', metal: '#DFC178', accessory: 'pocket_pen', collarOverlap: 14 },
    { id: 'rao_burgundy', label: 'Maroon Tailored', style: 'blazer_open', suitBase: '#6B2430', suitMid: '#511A24', suitDark: '#381118', suitHighlight: '#8C3544', shirt: '#FFFDF8', accent: '#D9B97A', accentDark: '#AA8A4C', metal: '#EAD08B', accessory: 'brooch', collarOverlap: 14 },
  ],
  judge_prof: [
    { id: 'dan_navy_oat', label: 'Navy & Oat Vest', style: 'sweater_vest', suitBase: '#1F304D', suitMid: '#17243A', suitDark: '#0F1827', suitHighlight: '#32486F', shirt: '#EDF2F7', accent: '#B5AFA2', accentDark: '#878072', metal: '#BFC5CE', accessory: 'pocket_pen', collarOverlap: 14 },
    { id: 'dan_tweed_sage', label: 'Charcoal & Sage Vest', style: 'sweater_vest', suitBase: '#3A3E45', suitMid: '#2B2E34', suitDark: '#1D2024', suitHighlight: '#545A63', shirt: '#F4F6F9', accent: '#6F8578', accentDark: '#4D6055', metal: '#C6CBD3', accessory: 'pocket_square', collarOverlap: 14 },
    { id: 'dan_brown_cream', label: 'Walnut & Cream Vest', style: 'sweater_vest', suitBase: '#4A3628', suitMid: '#37281E', suitDark: '#261B14', suitHighlight: '#674D3A', shirt: '#FBF7EE', accent: '#CBBFA6', accentDark: '#998C74', metal: '#D4B67B', accessory: 'watch', collarOverlap: 14 },
    { id: 'dan_slate_wine', label: 'Slate & Wine Vest', style: 'sweater_vest', suitBase: '#323E4F', suitMid: '#242E3B', suitDark: '#171E27', suitHighlight: '#47576E', shirt: '#F1F5F9', accent: '#6D3440', accentDark: '#4D222B', metal: '#C4CAD2', accessory: 'pocket_pen', collarOverlap: 14 },
    { id: 'dan_indigo_camel', label: 'Indigo & Camel Vest', style: 'sweater_vest', suitBase: '#273054', suitMid: '#1C233F', suitDark: '#12172B', suitHighlight: '#3C4878', shirt: '#FFFFFF', accent: '#A8865D', accentDark: '#7C6140', metal: '#D5C39E', accessory: 'pocket_square', collarOverlap: 14 },
  ],
  judge_meera: [
    { id: 'meera_indigo', label: 'Indigo Handloom', style: 'saree_drape', suitBase: '#27406B', suitMid: '#1E3152', suitDark: '#132138', suitHighlight: '#3D5D94', shirt: '#EDE6D8', accent: '#C99B4E', accentDark: '#9A7230', metal: '#E1BE6A', accessory: 'brooch', collarOverlap: 14 },
    { id: 'meera_terracotta', label: 'Kasavu Terracotta', style: 'saree_drape', suitBase: '#8F4632', suitMid: '#6E3424', suitDark: '#4B2217', suitHighlight: '#B05D46', shirt: '#F7EFE0', accent: '#D9AE57', accentDark: '#A88136', metal: '#E8C675', accessory: 'brooch', collarOverlap: 14 },
    { id: 'meera_emerald', label: 'Forest Handloom', style: 'saree_drape', suitBase: '#215B4C', suitMid: '#184439', suitDark: '#0F2E26', suitHighlight: '#327B68', shirt: '#F4EFE4', accent: '#CCA258', accentDark: '#9B7635', metal: '#E3C374', accessory: 'necklace', collarOverlap: 14 },
    { id: 'meera_maroon', label: 'Burgundy Cotton', style: 'saree_drape', suitBase: '#6E2438', suitMid: '#521A29', suitDark: '#38111B', suitHighlight: '#8F364E', shirt: '#FBF4E8', accent: '#D7AE61', accentDark: '#A5813E', metal: '#E5C77E', accessory: 'brooch', collarOverlap: 14 },
    { id: 'meera_mustard', label: 'Saffron & Slate', style: 'saree_drape', suitBase: '#4B5563', suitMid: '#374151', suitDark: '#1F2937', suitHighlight: '#6B7280', shirt: '#F8F1E1', accent: '#C88D32', accentDark: '#97661D', metal: '#E1BC68', accessory: 'brooch', collarOverlap: 14 },
  ],
  judge_imran: [
    { id: 'imran_black', label: 'Classic Black Bandhgala', style: 'bandhgala', suitBase: '#23262B', suitMid: '#191B1F', suitDark: '#101215', suitHighlight: '#3B4048', shirt: '#F4F4F5', accent: '#B89B63', accentDark: '#8E7546', metal: '#D4B77A', accessory: 'pocket_square', collarOverlap: 14 },
    { id: 'imran_ivory', label: 'Deep Navy Bandhgala', style: 'bandhgala', suitBase: '#1C2A44', suitMid: '#141F33', suitDark: '#0D1422', suitHighlight: '#2D4268', shirt: '#F8F5EE', accent: '#D6B97A', accentDark: '#A68A50', metal: '#E0C585', accessory: 'pocket_square', collarOverlap: 14 },
    { id: 'imran_olive', label: 'Sherwani Olive', style: 'bandhgala', suitBase: '#38463B', suitMid: '#29342B', suitDark: '#1B231C', suitHighlight: '#506454', shirt: '#FAF6EC', accent: '#C9A768', accentDark: '#977A45', metal: '#DBBA76', accessory: 'pocket_pen', collarOverlap: 14 },
    { id: 'imran_wine', label: 'Royal Wine Bandhgala', style: 'bandhgala', suitBase: '#4E222E', suitMid: '#3A1822', suitDark: '#260F16', suitHighlight: '#6B3342', shirt: '#FBF8F3', accent: '#D2AE6B', accentDark: '#9D7E45', metal: '#E1C381', accessory: 'pocket_square', collarOverlap: 14 },
    { id: 'imran_steel', label: 'Pewter Bandhgala', style: 'bandhgala', suitBase: '#3E454E', suitMid: '#2E333B', suitDark: '#1E2227', suitHighlight: '#58626E', shirt: '#F3F4F6', accent: '#9DA7B3', accentDark: '#707985', metal: '#D1D5DB', accessory: 'watch', collarOverlap: 14 },
  ],
  judge_priya: [
    { id: 'priya_charcoal', label: 'HR Charcoal & Lanyard', style: 'hr_lanyard', suitBase: '#333A46', suitMid: '#252B34', suitDark: '#181C22', suitHighlight: '#4C5667', shirt: '#FFFFFF', accent: '#2563EB', accentDark: '#1D4ED8', metal: '#CBD5E1', accessory: 'lanyard', collarOverlap: 14 },
    { id: 'priya_cobalt', label: 'Cobalt Executive', style: 'hr_lanyard', suitBase: '#1F4478', suitMid: '#17335B', suitDark: '#0F223E', suitHighlight: '#315FA0', shirt: '#F8FAFC', accent: '#0D9488', accentDark: '#0F766E', metal: '#E2E8F0', accessory: 'lanyard', collarOverlap: 14 },
    { id: 'priya_camel', label: 'Warm Taupe Blazer', style: 'hr_lanyard', suitBase: '#6C5849', suitMid: '#524236', suitDark: '#3A2E25', suitHighlight: '#8B7360', shirt: '#FFFDF8', accent: '#B45309', accentDark: '#92400E', metal: '#E2C382', accessory: 'lanyard', collarOverlap: 14 },
    { id: 'priya_rose', label: 'Muted Berry Blazer', style: 'hr_lanyard', suitBase: '#6D364B', suitMid: '#522737', suitDark: '#381A25', suitHighlight: '#8E4964', shirt: '#FFF9FA', accent: '#475569', accentDark: '#334155', metal: '#E2E8F0', accessory: 'lanyard', collarOverlap: 14 },
    { id: 'priya_pine', label: 'Pine Green Blazer', style: 'hr_lanyard', suitBase: '#274C46', suitMid: '#1C3934', suitDark: '#122623', suitHighlight: '#3B6B63', shirt: '#F8FAF9', accent: '#D97706', accentDark: '#B45309', metal: '#E5D5B2', accessory: 'lanyard', collarOverlap: 14 },
  ],
  judge_harpreet: [
    { id: 'gill_navy', label: 'Navy Turban & Blazer', style: 'turban_blazer', suitBase: '#21314A', suitMid: '#182437', suitDark: '#101826', suitHighlight: '#334A6E', shirt: '#F8FAFC', accent: '#B45309', accentDark: '#7C2D12', metal: '#D4B77A', turbanColor: '#1E3A5F', accessory: 'pocket_square', collarOverlap: 14 },
    { id: 'gill_charcoal', label: 'Charcoal & Maroon', style: 'turban_blazer', suitBase: '#363B42', suitMid: '#282C31', suitDark: '#1A1D21', suitHighlight: '#4E555E', shirt: '#F3F4F6', accent: '#7F1D1D', accentDark: '#5C1414', metal: '#D5C39C', turbanColor: '#6B1F2A', accessory: 'pocket_square', collarOverlap: 14 },
    { id: 'gill_tweed', label: 'Brown & Mustard Turban', style: 'turban_blazer', suitBase: '#4C3B2D', suitMid: '#382B20', suitDark: '#261D15', suitHighlight: '#6B5441', shirt: '#FCF9F2', accent: '#C69236', accentDark: '#966D22', metal: '#E2C37E', turbanColor: '#B88428', accessory: 'pocket_pen', collarOverlap: 14 },
    { id: 'gill_slate', label: 'Slate & Royal Blue', style: 'turban_blazer', suitBase: '#3A4652', suitMid: '#2B343E', suitDark: '#1D242B', suitHighlight: '#536475', shirt: '#FFFFFF', accent: '#1D4ED8', accentDark: '#1E3A8A', metal: '#CBD5E1', turbanColor: '#254C8A', accessory: 'pocket_square', collarOverlap: 14 },
    { id: 'gill_forest', label: 'Forest & Cream', style: 'turban_blazer', suitBase: '#27493B', suitMid: '#1C362B', suitDark: '#12241D', suitHighlight: '#3B6A56', shirt: '#FAF6EE', accent: '#B88E47', accentDark: '#8A672F', metal: '#DDC07B', turbanColor: '#1E4637', accessory: 'watch', collarOverlap: 14 },
  ],
  judge_lakshmi: [
    { id: 'lak_sage', label: 'Sage Cardigan', style: 'cardigan_chain', suitBase: '#4A6B5C', suitMid: '#385246', suitDark: '#263830', suitHighlight: '#648D7A', shirt: '#FFFBF2', accent: '#D6A65A', accentDark: '#A87C39', metal: '#E5C57B', accessory: 'spectacle_chain', collarOverlap: 14 },
    { id: 'lak_lavender', label: 'Dusty Plum Cardigan', style: 'cardigan_chain', suitBase: '#5F4B6B', suitMid: '#493852', suitDark: '#312538', suitHighlight: '#7D648C', shirt: '#FFFDF8', accent: '#D99E82', accentDark: '#AB7459', metal: '#E6CFA0', accessory: 'spectacle_chain', collarOverlap: 14 },
    { id: 'lak_ochre', label: 'Warm Ochre Knit', style: 'cardigan_chain', suitBase: '#8C6239', suitMid: '#6C4A2A', suitDark: '#4B321B', suitHighlight: '#AE7D4E', shirt: '#FFFBF2', accent: '#2E5A68', accentDark: '#1F3F49', metal: '#E5C982', accessory: 'spectacle_chain', collarOverlap: 14 },
    { id: 'lak_navy', label: 'Classic Navy Cardigan', style: 'cardigan_chain', suitBase: '#263C5E', suitMid: '#1B2D47', suitDark: '#111D30', suitHighlight: '#3B5884', shirt: '#F8FAFC', accent: '#C48A6A', accentDark: '#966348', metal: '#DEC27D', accessory: 'spectacle_chain', collarOverlap: 14 },
    { id: 'lak_teal', label: 'Peacock Knit', style: 'cardigan_chain', suitBase: '#1F5C66', suitMid: '#16454C', suitDark: '#0D2E33', suitHighlight: '#307A87', shirt: '#FAF6EE', accent: '#D9AD62', accentDark: '#A67F3C', metal: '#E8CA81', accessory: 'spectacle_chain', collarOverlap: 14 },
  ],
  judge_karthik: [
    { id: 'karthik_charcoal', label: 'Charcoal & Emerald', style: 'shirt_tie', suitBase: '#1F2937', suitMid: '#161E29', suitDark: '#0F151D', suitHighlight: '#334155', shirt: '#F8FAFC', accent: '#047857', accentDark: '#065F46', metal: '#CBD5E1', accessory: 'pocket_square', collarOverlap: 14 },
    { id: 'karthik_navy', label: 'Executive Navy', style: 'shirt_tie', suitBase: '#172554', suitMid: '#111B3E', suitDark: '#0B122A', suitHighlight: '#273D7A', shirt: '#F1F5F9', accent: '#0F766E', accentDark: '#115E59', metal: '#E2E8F0', accessory: 'pocket_pen', collarOverlap: 14 },
    { id: 'karthik_slate', label: 'Steel Slate', style: 'shirt_tie', suitBase: '#334155', suitMid: '#243040', suitDark: '#18202B', suitHighlight: '#475569', shirt: '#FFFFFF', accent: '#1D4ED8', accentDark: '#1E40AF', metal: '#CBD5E1', accessory: 'watch', collarOverlap: 14 },
    { id: 'karthik_graphite', label: 'Graphite Suit', style: 'shirt_tie', suitBase: '#27272A', suitMid: '#1C1C1F', suitDark: '#121214', suitHighlight: '#3F3F46', shirt: '#F8FAFC', accent: '#B45309', accentDark: '#92400E', metal: '#D4D4D8', accessory: 'pocket_square', collarOverlap: 14 },
    { id: 'karthik_forest', label: 'Deep Pine Blazer', style: 'shirt_tie', suitBase: '#1C3530', suitMid: '#142623', suitDark: '#0C1816', suitHighlight: '#2A4F47', shirt: '#F8FAF9', accent: '#64748B', accentDark: '#475569', metal: '#CBD5E1', accessory: 'pocket_pen', collarOverlap: 14 },
  ],
};

export interface WardrobeHistoryEntry {
  judgeId: JudgeId;
  outfitId: string;
  ts: number;
}

const WARDROBE_HISTORY_KEY = 'hilodude_judge_wardrobe_v3';

export function loadWardrobeHistory(): WardrobeHistoryEntry[] {
  try {
    const raw = localStorage.getItem(WARDROBE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WardrobeHistoryEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWardrobeEntry(entry: WardrobeHistoryEntry): void {
  try {
    const prev = loadWardrobeHistory();
    localStorage.setItem(WARDROBE_HISTORY_KEY, JSON.stringify([...prev, entry].slice(-24)));
  } catch {
    // ignore storage errors
  }
}

export function getOutfitById(judgeId: JudgeId, outfitId?: string): JudgeOutfit {
  const list = JUDGE_WARDROBE[judgeId] || JUDGE_WARDROBE.judge_male;
  if (!outfitId) return list[0];
  return list.find((o) => o.id === outfitId) || list[0];
}

/**
 * Picks a judge (never same judge twice in a row) and an outfit for that judge
 * (never repeating within the last 3 sessions for that judge).
 */
export function pickJudgeAndOutfit(
  allJudges: JudgeId[],
  history: WardrobeHistoryEntry[],
  seed = 1
): { judgeId: JudgeId; outfit: JudgeOutfit } {
  const lastJudge = history.length > 0 ? history[history.length - 1].judgeId : null;
  const candidateJudges = allJudges.filter((j) => j !== lastJudge);
  const judgePool = candidateJudges.length > 0 ? candidateJudges : allJudges;
  const judgeId = judgePool[Math.abs(seed) % judgePool.length];

  const outfits = JUDGE_WARDROBE[judgeId];
  const recentOutfitsForJudge = new Set(
    history
      .filter((h) => h.judgeId === judgeId)
      .slice(-3)
      .map((h) => h.outfitId)
  );
  const freshOutfits = outfits.filter((o) => !recentOutfitsForJudge.has(o.id));
  const outfitPool = freshOutfits.length > 0 ? freshOutfits : outfits;
  const outfit = outfitPool[Math.abs(seed * 7 + history.length) % outfitPool.length];

  return { judgeId, outfit };
}
