import { GENRE_PALETTES } from '../mangaStoryMeta';
import type { MangaLessonData } from '../mangaStoryTypes';

const lesson: MangaLessonData = {
  id: 'chainsaw-man',
  series: 'Chainsaw Man',
  title: 'A Quiet Wish for Breakfast',
  scene: 'Denji dreams of bread with jam',
  skill: 'Want and would like',
  genre: 'slice-of-life',
  genreLabel: GENRE_PALETTES['slice-of-life'].label,
  palette: GENRE_PALETTES['slice-of-life'].palette,
  panelCount: 3,
  intro: 'Sometimes a small wish means everything. Compare casual wishes using "want" with polite requests using "would like".',
  panels: [
    {
      id: 'p1',
      caption: 'Morning light slips into a tiny kitchen',
      imageCue: 'Upload a sunlit table or simple breakfast toast image',
      shape: 'wide',
      speaker: 'Denji',
      bubbleText: 'I want to eat warm toasted bread with sweet fruit jam.',
    },
    {
      id: 'p2',
      caption: 'A bright jar rests beside a wooden plate',
      imageCue: 'Upload a jam jar or bakery loaf on a wooden board',
      shape: 'slant-right',
      speaker: 'Denji',
      bubbleText: 'I would like to share a calm breakfast beside a window.',
    },
    {
      id: 'p3',
      caption: 'Steam curls softly from a plain ceramic mug',
      imageCue: 'Upload a peaceful morning window scene with warm light',
      shape: 'slant-left',
      speaker: 'Friend',
      bubbleText: 'Would you like another slice with butter or strawberry jam?',
    },
  ],
  notice: [
    {
      id: 'n1',
      sentence: 'I want to eat warm toasted bread with sweet fruit jam.',
      highlight: 'want to eat',
      ruleTitle: 'Direct wishes with want',
      explanation: 'Use "want" with friends or in your own thoughts for direct wishes. Follow it with a noun ("want bread") or "to + verb" ("want to eat").',
      example: 'I want to learn how to bake soft rolls.',
    },
    {
      id: 'n2',
      sentence: 'I would like to share a calm breakfast beside a window.',
      highlight: 'would like to share',
      ruleTitle: 'Polite wishes with would like',
      explanation: '"Would like" sounds warmer and more polite than "want", especially in shops, cafés, and formal talks.',
      example: 'I would like a glass of fresh juice, please.',
    },
    {
      id: 'n3',
      sentence: 'Would you like another slice with butter or strawberry jam?',
      highlight: 'Would you like',
      ruleTitle: 'Offering politely',
      explanation: 'Start an offer with "Would you like..." followed by a noun or "to + verb". Never add "-s" to "like" after "would".',
      example: 'Would you like to sit near the sunny table?',
    },
  ],
  bubbleDrills: [
    {
      id: 'b1',
      prompt: 'Ask politely in a morning bakery',
      correctWords: ['I', 'would', 'like', 'two', 'slices', 'of', 'bread'],
      distractors: ['likes', 'wanting'],
      hint: 'Use "would like" instead of "likes".',
      ruleNote: 'would like stays the same for every subject.',
    },
    {
      id: 'b2',
      prompt: 'Make a polite offer to a friend',
      correctWords: ['Would', 'you', 'like', 'some', 'jam', 'now'],
      distractors: ['want', 'to'],
      hint: 'Begin the question with "Would you like".',
      ruleNote: 'Use Would you like + noun to offer something politely.',
    },
  ],
  choiceDrills: [
    {
      id: 'c1',
      sentenceBefore: 'Speaking politely to a baker:',
      sentenceAfter: 'one warm loaf, please.',
      options: ['I would like', 'I am wanting', 'I likes'],
      correctIndex: 0,
      explanation: '"I would like" is the natural polite way to order food.',
    },
    {
      id: 'c2',
      sentenceBefore: 'He',
      sentenceAfter: 'to taste homemade peach jam one day.',
      options: ['want', 'wants', 'would likes'],
      correctIndex: 1,
      explanation: 'With "he", "want" adds "-s" ("wants"). "Would like" never adds "-s".',
    },
    {
      id: 'c3',
      sentenceBefore: 'Which offer sounds the most polite?',
      sentenceAfter: '',
      options: [
        'Would you like a cup of warm tea?',
        'Do you wants tea?',
        'You like tea now?',
      ],
      correctIndex: 0,
      explanation: '"Would you like...?" is polite and grammatically complete.',
    },
  ],
  retell: {
    prompt: 'Retell the breakfast wish in 2 to 4 sentences using both "want" and "would like".',
    targetWords: ['want', 'would like', 'bread'],
    grammarCheck: 'would like',
    modelAnswer: 'Denji lives simply and dreams of a warm morning meal. He wants to eat soft bread with sweet jam every day. At a friendly café, he would like to order a fresh plate and enjoy it calmly.',
  },
};

export default lesson;
