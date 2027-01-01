import { GENRE_PALETTES } from '../mangaStoryMeta';
import type { MangaLessonData } from '../mangaStoryTypes';

const lesson: MangaLessonData = {
  id: 'one-punch-man',
  series: 'One Punch Man',
  title: 'Over Before Dinner Begins',
  scene: 'Saitama wins with one punch and feels bored',
  skill: 'Irony',
  genre: 'satire',
  genreLabel: GENRE_PALETTES.satire.label,
  palette: GENRE_PALETTES.satire.palette,
  panelCount: 3,
  intro: 'A hero trains for years to become unbeatable, only to discover that winning immediately makes life surprisingly dull. Notice how irony shows the gap between expectation and reality.',
  panels: [
    {
      id: 'p1',
      caption: 'A dramatic entrance shakes the empty street',
      imageCue: 'Upload a dramatic wide shot of a city street',
      shape: 'wide',
      speaker: 'Narrator',
      bubbleText: 'Everyone expected an hour-long showdown beneath the stadium lights.',
      speedLines: true,
    },
    {
      id: 'p2',
      caption: 'A blank stare checks the corner grocery clock',
      imageCue: 'Upload a plain grocery bag or simple wristwatch scene',
      shape: 'burst',
      speaker: 'Saitama',
      bubbleText: 'Oh great, another unforgettable battle finished in three seconds.',
    },
    {
      id: 'p3',
      caption: 'Quiet walk home before the evening sale ends',
      imageCue: 'Upload a peaceful neighbourhood pavement at dusk',
      shape: 'slant-left',
      speaker: 'Saitama',
      bubbleText: 'I trained so hard to feel thrilled, yet I am mostly worried about cabbage prices.',
    },
  ],
  notice: [
    {
      id: 'n1',
      sentence: 'Oh great, another unforgettable battle finished in three seconds.',
      highlight: 'unforgettable battle',
      ruleTitle: 'Verbal irony',
      explanation: 'Saying the opposite of what you really mean adds dry humour. The battle lasted only three seconds, so calling it "unforgettable" sounds gently sarcastic.',
      example: 'What lovely weather, he said while opening his umbrella in the rain.',
    },
    {
      id: 'n2',
      sentence: 'I trained so hard to feel thrilled, yet I am mostly worried about cabbage prices.',
      highlight: 'yet I am mostly worried',
      ruleTitle: 'Situational irony with yet',
      explanation: 'Situational irony happens when the real outcome flips what you expected. Words like "yet", "but", and "instead" highlight the contrast cleanly.',
      example: 'He saved up all year for the concert, yet he slept through the final song.',
    },
  ],
  bubbleDrills: [
    {
      id: 'b1',
      prompt: 'Show the ironic contrast in his day',
      correctWords: ['He', 'wanted', 'excitement', 'yet', 'felt', 'bored'],
      distractors: ['because', 'exciting'],
      hint: 'Use "yet" to connect the expected feeling with the real outcome.',
      ruleNote: 'Contrast expectation and reality with yet or but.',
    },
    {
      id: 'b2',
      prompt: 'Build a playful ironic comment about a quick match',
      correctWords: ['What', 'a', 'long', 'and', 'tiring', 'match'],
      distractors: ['short', 'easy'],
      hint: 'Pick the word that is the exact opposite of a three-second win.',
      ruleNote: 'Verbal irony states the opposite for gentle humour.',
    },
  ],
  choiceDrills: [
    {
      id: 'c1',
      sentenceBefore: 'Which sentence is the clearest example of irony?',
      sentenceAfter: '',
      options: [
        'A lifeguard forgets how to swim during a sunny picnic.',
        'A chef cooks a warm soup for dinner.',
        'A runner drinks water after a race.',
      ],
      correctIndex: 0,
      explanation: 'Irony happens when the result surprises what we expect from the role or situation.',
    },
    {
      id: 'c2',
      sentenceBefore: 'He hoped for a tough challenge,',
      sentenceAfter: 'the match ended before he took off his gloves.',
      options: ['because', 'yet', 'so'],
      correctIndex: 1,
      explanation: '"Yet" signals the unexpected twist between hope and result.',
    },
    {
      id: 'c3',
      sentenceBefore: 'After winning easily again, he sighed,',
      sentenceAfter: '',
      options: [
        '“That nearly made me break a sweat.”',
        '“That was the hardest work of my life.”',
        '“I finished quickly today.”',
      ],
      correctIndex: 0,
      explanation: 'Saying it "nearly" tired him out when it took zero effort is gentle verbal irony.',
    },
  ],
  retell: {
    prompt: 'Retell the quick victory in 2 to 4 sentences showing the irony between wanting a thrilling fight and feeling bored.',
    targetWords: ['yet', 'expected', 'bored'],
    grammarCheck: 'yet',
    modelAnswer: 'Everyone expected a long dramatic contest in the street. Saitama finished the match in one quick punch, yet he felt bored instead of proud. He shrugged and hurried off to catch the grocery sale.',
  },
};

export default lesson;
