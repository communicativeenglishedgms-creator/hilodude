import type { SideCharacterId } from '@/src/components/Avatar/SideCharacters';
import type { StudentLevel } from '@/src/types';

export type ScenarioId =
  | 'grocery'
  | 'railway'
  | 'restaurant'
  | 'clinic'
  | 'airport'
  | 'bank'
  | 'hotel'
  | 'bus_stand'
  | 'bookshop'
  | 'post_office'
  | 'library'
  | 'birthday_party'
  | 'shopping_mall'
  | 'classroom'
  | 'police_help'
  | 'college_admission'
  | 'job_interview'
  | 'tourist_info'
  | 'asking_directions'
  | 'meeting_friends';

export interface ScenarioTask {
  id: string;
  label: string;
  keywords: string[];
  hintPhrase: string;
}

export interface ScenarioDef {
  id: ScenarioId;
  title: string;
  subtitle: string;
  npcId: SideCharacterId;
  npcName: string;
  badgeName: string;
  badgeColor: string;
  badgeAccent: string;
  recommendedFor?: StudentLevel[];
  skyTop: string;
  skyBottom: string;
  wallColor: string;
  counterColor: string;
  accentColor: string;
  openingLine: string;
  tasks: ScenarioTask[];
  keyPhrases: string[];
  offlineReplies: {
    priceOrInfo: string[];
    polite: string[];
    clarify: string[];
    closing: string[];
    general: string[];
  };
  usefulPhrases: string[];
  tierLevel?: 1 | 2 | 3 | 4 | 5;
  difficulty?: 'Easy' | 'Medium' | 'Challenging';
  estimatedMinutes?: number;
  skills?: string[];
  locationDescription?: string;
  unexpectedTwist?: string;
  vocabHints?: string[];
}

export const REAL_LIFE_SCENARIOS: ScenarioDef[] = [
  {
    id: 'grocery',
    title: 'Grocery Shop',
    subtitle: 'Buy fresh vegetables politely and ask for the right price.',
    npcId: 'raju_grocer',
    npcName: 'Raju',
    badgeName: 'Market Master',
    badgeColor: '#15803D',
    badgeAccent: '#FDE047',
    recommendedFor: ['junior'],
    skyTop: '#FEF3C7',
    skyBottom: '#FDE68A',
    wallColor: '#FFF7ED',
    counterColor: '#7C4A27',
    accentColor: '#EA580C',
    openingLine: 'Namaste! Welcome to my fresh vegetable stall. What would you like to buy today?',
    tasks: [
      { id: 'ask_price', label: 'Ask the price of tomatoes or onions', keywords: ['price', 'cost', 'how much', 'tomato', 'onion', 'rate', 'rupee'], hintPhrase: 'Excuse me, how much are the tomatoes?' },
      { id: 'bargain', label: 'Negotiate or ask politely for a fair deal', keywords: ['discount', 'less', 'fresh', 'fair', 'half kilo', 'reduce', 'please'], hintPhrase: 'Could you give me a good price for one kilo?' },
      { id: 'ask_bag', label: 'Ask for a paper or cloth bag', keywords: ['bag', 'carry', 'packet', 'pack', 'cloth', 'paper'], hintPhrase: 'Could I please have a cloth bag?' },
      { id: 'pay_thank', label: 'Ask for the total and thank Raju', keywords: ['total', 'bill', 'change', 'pay', 'thank', 'thanks', 'upi', 'cash'], hintPhrase: 'What is the total amount? Thank you!' },
    ],
    keyPhrases: ['How much is one kilo?', 'Are these fresh today?', 'Please pack them neatly.', 'Here is the cash — thank you!'],
    offlineReplies: {
      priceOrInfo: [
        'Today fresh red tomatoes are 40 rupees a kilo, and onions are 35. How much should I weigh for you?',
        'Good choice! Those are farm-fresh this morning. Would you like half a kilo or a full kilo?',
      ],
      polite: [
        'Since you asked so politely, I will pick the best ones and give you 5 rupees off!',
        'Of course! Let me put them safely in a sturdy paper bag for you.',
      ],
      clarify: [
        'Sorry, I missed that with the market noise — which vegetable and how much did you want?',
        'Could you repeat that slowly? Half a kilo or one kilo?',
      ],
      closing: [
        'Your total comes to 75 rupees. Thank you for shopping with a smile — visit again!',
        'Here is your change and receipt. Have a wonderful day!',
      ],
      general: [
        'Anything else on your list — coriander, potatoes, or bananas?',
        'Sure thing! Let me weigh that carefully on the scale right now.',
      ],
    },
    usefulPhrases: ['Excuse me, how much is...?', 'Could you give me a fair price?', 'Do you have a cloth bag?', 'Thank you for your help!'],
  },
  {
    id: 'railway',
    title: 'Railway Station',
    subtitle: 'Book a train ticket, confirm the platform, and ask about timing.',
    npcId: 'sharma_clerk',
    npcName: 'Suresh',
    badgeName: 'Platform Pro',
    badgeColor: '#1D4ED8',
    badgeAccent: '#F59E0B',
    recommendedFor: ['school'],
    skyTop: '#DBEAFE',
    skyBottom: '#93C5FD',
    wallColor: '#E2E8F0',
    counterColor: '#334155',
    accentColor: '#2563EB',
    openingLine: 'Good day! Railway reservation counter. Which station are you travelling to today?',
    tasks: [
      { id: 'ask_ticket', label: 'Ask for a ticket to your destination', keywords: ['ticket', 'book', 'seat', 'express', 'train', 'travel', 'delhi', 'mumbai', 'chennai', 'pune', 'go'], hintPhrase: 'I would like one ticket to Pune, please.' },
      { id: 'ask_time', label: 'Ask the departure time or if on time', keywords: ['time', 'when', 'leave', 'depart', 'late', 'delay', 'schedule', 'hour'], hintPhrase: 'What time does the train depart?' },
      { id: 'ask_platform', label: 'Confirm the platform number', keywords: ['platform', 'track', 'which', 'coach', 'bogie', 'where'], hintPhrase: 'Which platform will it arrive on?' },
      { id: 'confirm_thank', label: 'Confirm seat/fare and thank the clerk', keywords: ['fare', 'price', 'rupee', 'thank', 'confirm', 'pay', 'change'], hintPhrase: 'Thank you for confirming the platform.' },
    ],
    keyPhrases: ['One ticket to..., please.', 'Is the train on time?', 'Which platform number?', 'Thank you, have a nice day!'],
    offlineReplies: {
      priceOrInfo: [
        'The next Express departs at 4:25 PM and arrives on Platform 3. Would you like a window seat if available?',
        'It is running right on schedule! General fare is 180 rupees and reserved chair car is 420 rupees.',
      ],
      polite: [
        'Certainly, here is your printed ticket with coach B2, seat 14 confirmed.',
        'Happy to help! Please reach Platform 3 ten minutes early.',
      ],
      clarify: [
        'Pardon me, the announcement was loud — which city and class did you prefer?',
        'Do you want a one-way ticket or a return ticket?',
      ],
      closing: [
        'All set! Safe journey and thank you for keeping the queue moving smoothly.',
        'Here is your ticket and change. Mind the yellow line on the platform!',
      ],
      general: [
        'Would you like sleeper class or chair car for this journey?',
        'Yes, drinking water stalls and the waiting hall are just left of Platform 2.',
      ],
    },
    usefulPhrases: ['One ticket to..., please.', 'Is the train running on time?', 'Which platform should I go to?', 'Could you repeat the coach number?'],
  },
  {
    id: 'restaurant',
    title: 'Restaurant',
    subtitle: 'Request a table, order politely, ask about ingredients, and pay the bill.',
    npcId: 'meena_waiter',
    npcName: 'Meena',
    badgeName: 'Dining Diplomat',
    badgeColor: '#9F1239',
    badgeAccent: '#FDE68A',
    skyTop: '#451A25',
    skyBottom: '#7C2D36',
    wallColor: '#FFF5EB',
    counterColor: '#5C3A21',
    accentColor: '#D97706',
    openingLine: 'Good evening and welcome! Would you like a table near the window? Here is the menu.',
    tasks: [
      { id: 'order_food', label: 'Order a main dish or starter', keywords: ['order', 'dosa', 'rice', 'paneer', 'pasta', 'soup', 'idli', 'veg', 'would like', 'have'], hintPhrase: 'I would like a masala dosa, please.' },
      { id: 'ask_spice', label: 'Ask about spice level or ingredients', keywords: ['spicy', 'mild', 'allerg', 'nut', 'ingredient', 'sweet', 'water', 'less oil'], hintPhrase: 'Could you make it mildly spiced, please?' },
      { id: 'ask_bill', label: 'Ask politely for the bill', keywords: ['bill', 'check', 'pay', 'total', 'card', 'upi', 'cash'], hintPhrase: 'Excuse me, could we have the bill please?' },
    ],
    keyPhrases: ['Could I see the menu?', 'I would like..., please.', 'Is this very spicy?', 'Could I have the bill, please?'],
    offlineReplies: {
      priceOrInfo: [
        'Great choice! Our vegetable pulao and paneer tikka are fresh today and mildly spiced.',
        'Yes, we can gladly make it mild with less oil. Anything to drink — fresh lime soda or water?',
      ],
      polite: [
        'Thank you for asking so kindly! Your order will arrive hot in about ten minutes.',
        'Certainly! I will bring the bill right away along with warm fennel seeds.',
      ],
      clarify: [
        'Sorry, did you prefer sparkling water or still water with your meal?',
        'Would you like that dish mild, medium, or extra spicy?',
      ],
      closing: [
        'Thank you so much for dining with us! Hope to welcome you back soon.',
        'Your payment is complete — have a lovely evening ahead!',
      ],
      general: [
        'Would you care for a starter while the kitchen prepares your main course?',
        'Right away! Let me note that request carefully for our chef.',
      ],
    },
    usefulPhrases: ['Could I have a table for two?', 'I would like to order...', 'Not too spicy, please.', 'Thank you, the meal was delicious!'],
  },
  {
    id: 'clinic',
    title: 'Doctor’s Clinic',
    subtitle: 'Describe symptoms clearly, understand advice, and confirm medicines.',
    npcId: 'anita_doctor',
    npcName: 'Dr. Anita',
    badgeName: 'Health Communicator',
    badgeColor: '#0F766E',
    badgeAccent: '#99F6E4',
    skyTop: '#CCFBF1',
    skyBottom: '#E0F2FE',
    wallColor: '#F8FAFC',
    counterColor: '#0F766E',
    accentColor: '#0284C7',
    openingLine: 'Hello, please have a seat. What brings you to the clinic today? Take your time explaining.',
    tasks: [
      { id: 'describe_symptom', label: 'Describe how you feel clearly', keywords: ['fever', 'cough', 'cold', 'headache', 'stomach', 'pain', 'tired', 'throat', 'since', 'hurt'], hintPhrase: 'I have had a mild headache and cough since yesterday.' },
      { id: 'ask_medicine', label: 'Ask when or how to take medicine', keywords: ['medicine', 'tablet', 'syrup', 'dose', 'after food', 'before', 'times', 'day'], hintPhrase: 'Should I take this medicine after meals?' },
      { id: 'ask_rest', label: 'Ask about rest, food, or follow-up', keywords: ['rest', 'eat', 'drink', 'warm', 'school', 'follow', 'back', 'thank'], hintPhrase: 'When should I come back if it continues?' },
    ],
    keyPhrases: ['I have had... since yesterday.', 'How many times a day?', 'After food or before?', 'Thank you, doctor.'],
    offlineReplies: {
      priceOrInfo: [
        'I see — thank you for telling me clearly. Drink warm water, rest well, and take the prescribed syrup twice daily after food.',
        'If the fever drops tomorrow you will feel much brighter. Eat light meals like khichdi or soup.',
      ],
      polite: [
        'Good question! Always take this tablet after breakfast and dinner with plain water.',
        'You explained your symptoms very calmly — that really helps a doctor care for you well.',
      ],
      clarify: [
        'When did it first start — yesterday evening or this morning?',
        'Do you have a sore throat or fever along with that?',
      ],
      closing: [
        'Take good rest and come back in three days if it does not improve. Take care!',
        'Wishing you a speedy recovery! Do not hesitate to visit if you need help.',
      ],
      general: [
        'Are you sleeping well and drinking enough fluids during the day?',
        'Please avoid cold drinks for two days while your throat heals.',
      ],
    },
    usefulPhrases: ['Since yesterday morning...', 'Should I take it after meals?', 'What foods should I avoid?', 'Thank you for your advice, doctor.'],
  },
  {
    id: 'airport',
    title: 'Airport Check-In',
    subtitle: 'Check in baggage, ask for a window seat, and confirm boarding gate.',
    npcId: 'priya_airport',
    npcName: 'Priya',
    badgeName: 'Smooth Flyer',
    badgeColor: '#3730A3',
    badgeAccent: '#FDE047',
    recommendedFor: ['college'],
    skyTop: '#BAE6FD',
    skyBottom: '#E0F2FE',
    wallColor: '#F1F5F9',
    counterColor: '#1E3A5F',
    accentColor: '#F59E0B',
    openingLine: 'Good morning! Airport check-in desk. May I see your ticket and photo ID, please?',
    tasks: [
      { id: 'show_id', label: 'Greet and offer ID / booking details', keywords: ['here', 'id', 'passport', 'ticket', 'booking', 'bag', 'luggage', 'check'], hintPhrase: 'Good morning, here is my ticket and ID.' },
      { id: 'ask_seat', label: 'Request a window or aisle seat', keywords: ['window', 'aisle', 'seat', 'front', 'middle', 'preference'], hintPhrase: 'May I have a window seat if one is free?' },
      { id: 'ask_gate', label: 'Ask about boarding gate or time', keywords: ['gate', 'boarding', 'time', 'security', 'delay', 'terminal'], hintPhrase: 'Which gate does boarding start from?' },
    ],
    keyPhrases: ['Here is my ID and ticket.', 'Is a window seat available?', 'What time does boarding begin?', 'Thank you for your help.'],
    offlineReplies: {
      priceOrInfo: [
        'Your bag weighs 14 kg — well within the limit! Boarding starts at 11:20 AM from Gate 7B.',
        'I have reserved window seat 12A for you. Security check is straight ahead to your left.',
      ],
      polite: [
        'Thank you for having your ID ready! Here is your boarding pass with the gate highlighted.',
        'Gladly! I also added a fragile tag onto your cabin bag.',
      ],
      clarify: [
        'Do you have any sharp objects, power banks, or laptops inside the checked bag?',
        'Would you prefer a window seat or an aisle seat today?',
      ],
      closing: [
        'All checked in! Have a smooth, pleasant flight and watch the departure screens.',
        'Enjoy your journey! Boarding closes twenty minutes before departure.',
      ],
      general: [
        'Please place your suitcase on the belt so I can weigh it.',
        'Make sure liquids in your hand bag are under 100 ml each.',
      ],
    },
    usefulPhrases: ['May I request a window seat?', 'Is my luggage within the limit?', 'Which gate should I proceed to?', 'Thank you — have a nice day!'],
  },
  {
    id: 'bank',
    title: 'Bank Counter',
    subtitle: 'Open an account inquiry, verify documents, and understand charges clearly.',
    npcId: 'iyer_bank',
    npcName: 'Arun',
    badgeName: 'Counter Pro',
    badgeColor: '#334155',
    badgeAccent: '#38BDF8',
    recommendedFor: ['college'],
    skyTop: '#CBD5E1',
    skyBottom: '#E2E8F0',
    wallColor: '#F8FAFC',
    counterColor: '#1E293B',
    accentColor: '#0284C7',
    openingLine: 'Good afternoon! Welcome to the student banking counter. How may I assist you today?',
    tasks: [
      { id: 'state_purpose', label: 'State clearly why you visited the bank', keywords: ['account', 'open', 'deposit', 'withdraw', 'card', 'savings', 'student', 'passbook'], hintPhrase: 'I would like to open a student savings account.' },
      { id: 'ask_docs', label: 'Ask which documents are required', keywords: ['document', 'proof', 'id', 'form', 'address', 'photo', 'required', 'need'], hintPhrase: 'Which documents do I need to bring?' },
      { id: 'ask_fee', label: 'Ask about minimum balance or fees', keywords: ['balance', 'fee', 'charge', 'interest', 'minimum', 'time', 'days', 'thank'], hintPhrase: 'Is there any minimum balance requirement?' },
    ],
    keyPhrases: ['I would like to inquire about...', 'Which documents are needed?', 'Is there a minimum balance?', 'Thank you for explaining clearly.'],
    offlineReplies: {
      priceOrInfo: [
        'For a student savings account there is zero minimum balance! You just need a photo ID, address proof, and two passport photos.',
        'Once you submit the form, your account activates within two working days and the passbook is issued right away.',
      ],
      polite: [
        'Of course — I am happy to walk you through every line of the application form.',
        'Very responsible of you to check for hidden charges first! No annual fee applies for students.',
      ],
      clarify: [
        'Are you looking to open a new account or update details on an existing one?',
        'Would you also like mobile banking alerts enabled on your phone?',
      ],
      closing: [
        'Everything looks clear. Please drop the signed form at Counter 2 — thank you for visiting!',
        'Pleasure assisting you! Have a productive day ahead.',
      ],
      general: [
        'Do you have your address proof handy for quick verification?',
        'Please remember never to share your PIN or OTP with anyone over the phone.',
      ],
    },
    usefulPhrases: ['Could you clarify the fee structure?', 'Which documents should I attach?', 'How long will activation take?', 'Thank you for your patience.'],
  },
  {
    id: 'hotel',
    title: 'Hotel Reception',
    subtitle: 'Check into your room, ask about breakfast & Wi-Fi, and request late checkout.',
    npcId: 'fatima_hotel',
    npcName: 'Fatima',
    badgeName: 'Guest Star',
    badgeColor: '#6B21A8',
    badgeAccent: '#FDE047',
    skyTop: '#3B0764',
    skyBottom: '#6B21A8',
    wallColor: '#FAF5FF',
    counterColor: '#4A2C4D',
    accentColor: '#D97706',
    openingLine: 'Welcome to Harmony Inn! Do you have a reservation under your name today?',
    tasks: [
      { id: 'checkin', label: 'Confirm your reservation and check in', keywords: ['reservation', 'book', 'name', 'room', 'check in', 'stay', 'night', 'family'], hintPhrase: 'Yes, I have a reservation under my name.' },
      { id: 'ask_wifi', label: 'Ask about breakfast timing or Wi-Fi', keywords: ['breakfast', 'wifi', 'wi-fi', 'password', 'morning', 'time', 'meal'], hintPhrase: 'What time is breakfast served, and is Wi-Fi included?' },
      { id: 'ask_request', label: 'Ask politely for an extra towel or late checkout', keywords: ['towel', 'checkout', 'late', 'quiet', 'floor', 'lift', 'elevator', 'thank'], hintPhrase: 'Could we request a quiet room or late checkout?' },
    ],
    keyPhrases: ['I have a reservation for...', 'What time is breakfast?', 'Could I get the Wi-Fi password?', 'Thank you for the warm welcome!'],
    offlineReplies: {
      priceOrInfo: [
        'Yes, your room 304 on the quiet third floor is ready! Breakfast is served from 7:30 to 10:00 AM on the ground floor.',
        'Complimentary Wi-Fi is printed inside your keycard folder — no password fees at all.',
      ],
      polite: [
        'Certainly! I will gladly arrange a 1:00 PM late checkout and send extra towels to room 304.',
        'My pleasure! Take the lift on your right; our staff can help with luggage anytime.',
      ],
      clarify: [
        'Could you spell your first name for me so I can pull up the booking quickly?',
        'Would you prefer a room facing the garden or the city skyline?',
      ],
      closing: [
        'Here is your keycard! Have a restful, comfortable stay with us.',
        'Enjoy your evening — dial 0 anytime you need assistance!',
      ],
      general: [
        'Would you like a wake-up call scheduled for tomorrow morning?',
        'Our courtyard garden is lovely for evening tea if you wish to relax.',
      ],
    },
    usefulPhrases: ['I have a booking under...', 'Is breakfast included?', 'Could we have a quiet room?', 'Could I request a late checkout?'],
  },
  {
    id: 'bus_stand',
    title: 'Bus Stand',
    subtitle: 'Ask which bus goes to your stop, buy a ticket, and check travel time.',
    npcId: 'murugan_bus',
    npcName: 'Murugan',
    badgeName: 'Bus Buddy',
    badgeColor: '#D97706',
    badgeAccent: '#FEF08A',
    recommendedFor: ['junior', 'school'],
    skyTop: '#FEF08A',
    skyBottom: '#FDE68A',
    wallColor: '#FFFBEB',
    counterColor: '#78350F',
    accentColor: '#EA580C',
    openingLine: 'Vanakkam! Welcome to the town bus stand. Where do you want to go today?',
    tasks: [
      { id: 'ask_route', label: 'Ask which bus goes to your stop', keywords: ['bus', 'number', 'which', 'stop', 'go', 'chennai', 'madurai', 'town', 'market', 'school'], hintPhrase: 'Excuse me, which bus goes to the main market?' },
      { id: 'buy_ticket', label: 'Ask for a ticket and check the fare', keywords: ['ticket', 'fare', 'price', 'how much', 'rupee', 'one', 'please'], hintPhrase: 'One ticket please. How much is the fare?' },
      { id: 'ask_time', label: 'Ask how long the ride takes', keywords: ['time', 'minutes', 'long', 'when', 'arrive', 'reach', 'seat', 'thank'], hintPhrase: 'How many minutes will it take to reach?' },
    ],
    keyPhrases: ['Which bus goes to...?', 'One ticket please.', 'How long will it take?', 'Thank you, Anna!'],
    offlineReplies: {
      priceOrInfo: [
        'Take Bus 24A from Bay 3 — it goes straight to the market! The ticket is just 15 rupees and takes 20 minutes.',
        'Good timing! The next bus leaves in five minutes. Keep small change ready if you can.',
      ],
      polite: [
        'Sure, here is your ticket with a big smile! Take a seat near the window for the breeze.',
        'Very polite! I will tell you loudly when your stop comes.',
      ],
      clarify: [
        'Haha, the horn was super loud! Which stop did you say again?',
        'Do you want the express bus or the regular stop-by-stop bus?',
      ],
      closing: [
        'Here is your ticket and change! Have a happy and safe bus ride!',
        'All set! Ring the bell before your stop — see you again!',
      ],
      general: [
        'Bay 3 is just behind that yellow pillar on your left.',
        'Yes, the bus stops right outside the central clock tower.',
      ],
    },
    usefulPhrases: ['Which bus stops at...?', 'Could I get one ticket, please?', 'Please tell me when my stop arrives.', 'Thank you for your help!'],
  },
  {
    id: 'bookshop',
    title: 'Local Bookshop',
    subtitle: 'Find a storybook or workbook, ask for suggestions, and pay politely.',
    npcId: 'kavya_books',
    npcName: 'Kavya',
    badgeName: 'Page Turner',
    badgeColor: '#C2410C',
    badgeAccent: '#FDE68A',
    recommendedFor: ['junior', 'school'],
    skyTop: '#FFEDD5',
    skyBottom: '#FED7AA',
    wallColor: '#FFF7ED',
    counterColor: '#7C2D12',
    accentColor: '#F59E0B',
    openingLine: 'Hello reader! Welcome to Sunny Pages Bookshop. Looking for a fun story or a study book?',
    tasks: [
      { id: 'ask_book', label: 'Ask for a story, comic, or English book', keywords: ['book', 'story', 'comic', 'novel', 'english', 'dictionary', 'grammar', 'science', 'find'], hintPhrase: 'Do you have a funny English storybook?' },
      { id: 'ask_recommend', label: 'Ask Kavya to recommend one', keywords: ['recommend', 'suggest', 'best', 'good', 'popular', 'like', 'age', 'level'], hintPhrase: 'Could you recommend a book for my level?' },
      { id: 'ask_price', label: 'Ask the price and thank her', keywords: ['price', 'cost', 'how much', 'discount', 'bill', 'pay', 'thank', 'buy'], hintPhrase: 'How much is this book? Thank you!' },
    ],
    keyPhrases: ['Do you have a storybook?', 'Which one do you recommend?', 'How much does it cost?', 'Thank you, I will take it!'],
    offlineReplies: {
      priceOrInfo: [
        'Yes! Our illustrated adventure tales are on Shelf 2, and they cost 180 rupees with a free bookmark.',
        'That comic grammar book is our bestseller — students laugh while learning tenses!',
      ],
      polite: [
        'What a lovely reader! I am adding a shiny star bookmark inside your bag.',
        'Thank you for asking nicely! You can also browse the reading corner anytime.',
      ],
      clarify: [
        'Do you like mystery stories, funny comics, or animal adventures?',
        'Would you prefer a short picture book or a chapter book?',
      ],
      closing: [
        'Happy reading! Don’t stay up too late finishing the last chapter!',
        'Here is your receipt — come back to swap stories anytime!',
      ],
      general: [
        'We also have colorful notebooks and gel pens near the window.',
        'If a book is out of stock, I can reserve a copy for Friday.',
      ],
    },
    usefulPhrases: ['Could you help me find...?', 'Which book is good for beginners?', 'Is there a student discount?', 'Thank you for the suggestion!'],
  },
  {
    id: 'post_office',
    title: 'Post Office',
    subtitle: 'Send a letter or gift parcel, buy stamps, and ask delivery time.',
    npcId: 'das_post',
    npcName: 'Deepak',
    badgeName: 'Stamp Star',
    badgeColor: '#991B1B',
    badgeAccent: '#FDE047',
    recommendedFor: ['school', 'college'],
    skyTop: '#FEE2E2',
    skyBottom: '#FECACA',
    wallColor: '#FEF2F2',
    counterColor: '#475569',
    accentColor: '#DC2626',
    openingLine: 'Good morning! Speed Post counter. Are you sending a letter or a parcel today?',
    tasks: [
      { id: 'state_mail', label: 'Say whether you are sending a letter or parcel', keywords: ['letter', 'parcel', 'package', 'send', 'post', 'mail', 'card', 'stamp'], hintPhrase: 'I would like to send a small parcel to Madurai.' },
      { id: 'ask_stamp', label: 'Ask about postage cost or stamps', keywords: ['stamp', 'cost', 'price', 'how much', 'charge', 'weight', 'speed'], hintPhrase: 'How much postage stamp do I need?' },
      { id: 'ask_days', label: 'Ask when it will arrive and thank him', keywords: ['when', 'days', 'reach', 'arrive', 'deliver', 'track', 'thank', 'receipt'], hintPhrase: 'How many days will it take to arrive?' },
    ],
    keyPhrases: ['I want to send this parcel.', 'How much is the stamp?', 'How many days to reach?', 'Thank you for the receipt.'],
    offlineReplies: {
      priceOrInfo: [
        'By Speed Post it costs 45 rupees and usually reaches in 2 to 3 working days.',
        'For a regular greeting card, a 5-rupee stamp is enough. Put it on the top-right corner!',
      ],
      polite: [
        'Certainly! Please write the pin code clearly so our postman smiles while reading it.',
        'Thank you for being organized — here is your tracking slip.',
      ],
      clarify: [
        'Is it going inside the same city or to another state?',
        'Would you like normal post or Speed Post with tracking?',
      ],
      closing: [
        'All stamped and ready to travel! Have a wonderful day ahead.',
        'Your parcel is safely checked in — keep the receipt until it arrives.',
      ],
      general: [
        'Please make sure there is a sender address on the back of the envelope.',
        'The red post box is just outside the main door if you have extra letters.',
      ],
    },
    usefulPhrases: ['Could you weigh this parcel?', 'When will it be delivered?', 'Does it include a tracking number?', 'Thank you very much!'],
  },
  {
    id: 'library',
    title: 'Public Library',
    subtitle: 'Borrow a book quietly, check return dates, and request a quiet spot.',
    npcId: 'lakshmi_library',
    npcName: 'Lakshmi',
    badgeName: 'Whisper Champ',
    badgeColor: '#0F766E',
    badgeAccent: '#FCD34D',
    recommendedFor: ['junior', 'school', 'college'],
    skyTop: '#CCFBF1',
    skyBottom: '#99F6E4',
    wallColor: '#F0FDFA',
    counterColor: '#115E59',
    accentColor: '#F59E0B',
    openingLine: 'Hello! Whispering welcome to the library. Which book are you borrowing or returning today?',
    tasks: [
      { id: 'borrow_book', label: 'Ask to borrow or renew a book', keywords: ['borrow', 'issue', 'check out', 'renew', 'return', 'book', 'card', 'library'], hintPhrase: 'May I borrow this science book with my library card?' },
      { id: 'ask_due', label: 'Ask when to return it', keywords: ['return', 'due', 'date', 'days', 'week', 'when', 'late', 'fine'], hintPhrase: 'When is the return date for this book?' },
      { id: 'ask_quiet', label: 'Ask where a topic shelf or quiet table is', keywords: ['where', 'shelf', 'section', 'table', 'quiet', 'seat', 'dictionary', 'thank'], hintPhrase: 'Where can I find the English grammar shelf?' },
    ],
    keyPhrases: ['May I borrow this book?', 'When is the due date?', 'Where is the quiet reading area?', 'Thank you, ma’am.'],
    offlineReplies: {
      priceOrInfo: [
        'You can keep it for 14 days! The return date is stamped inside the back cover.',
        'The English stories and grammar shelves are in Row B, right beside the sunny reading tables.',
      ],
      polite: [
        'Wonderful manners — thank you for speaking softly! Here is your stamped book.',
        'Of course! You can renew it for one more week if nobody else has reserved it.',
      ],
      clarify: [
        'Do you have your library card with you today?',
        'Are you looking for fiction stories or reference books for a project?',
      ],
      closing: [
        'Happy reading! Keep the book clean and dry, and enjoy the quiet corner.',
        'All recorded — see you again in two weeks!',
      ],
      general: [
        'Please leave used books on the wooden trolley so we can shelf them neatly.',
        'Dictionaries and atlases are for reading inside the library only.',
      ],
    },
    usefulPhrases: ['Could I renew this for one more week?', 'Where are the picture books kept?', 'Is there a seat free near the window?', 'Thank you for your help, ma’am.'],
  },
  {
    id: 'birthday_party',
    title: 'Birthday Party',
    subtitle: 'Greet your friend warmly, compliment the party, and join the fun games.',
    npcId: 'arjun_friend',
    npcName: 'Arjun',
    badgeName: 'Party Pal',
    badgeColor: '#7C3AED',
    badgeAccent: '#FDE047',
    recommendedFor: ['junior', 'school'],
    skyTop: '#EDE9FE',
    skyBottom: '#FCE7F3',
    wallColor: '#FFFBEB',
    counterColor: '#6D28D9',
    accentColor: '#F43F5E',
    openingLine: 'Hey! So glad you came to my birthday party! Come in — the balloons and cake are almost ready!',
    tasks: [
      { id: 'wish_friend', label: 'Wish Arjun a happy birthday warmly', keywords: ['happy birthday', 'wish', 'great day', 'many happy', 'gift', 'present', 'congrats'], hintPhrase: 'Happy birthday, Arjun! Here is a small gift for you.' },
      { id: 'compliment', label: 'Say something nice about decorations or food', keywords: ['nice', 'cool', 'awesome', 'love', 'great', 'balloon', 'cake', 'decor', 'music', 'fun'], hintPhrase: 'The decorations and balloons look awesome!' },
      { id: 'join_game', label: 'Ask about games or thank him for inviting you', keywords: ['game', 'play', 'party', 'invite', 'thank', 'thanks', 'slice', 'food'], hintPhrase: 'What games are we playing? Thanks for inviting me!' },
    ],
    keyPhrases: ['Happy birthday, Arjun!', 'Here is a gift for you.', 'The cake looks yummy!', 'Thanks for inviting me!'],
    offlineReplies: {
      priceOrInfo: [
        'We are cutting the chocolate cake in ten minutes, and then playing musical chairs and word charades!',
        'Thanks! My little sister picked all those rainbow balloons herself.',
      ],
      polite: [
        'Aww, thank you so much! You are the best friend — I can’t wait to open the gift after cake!',
        'I’m super happy you came! Save yourself a big slice of pizza and cake.',
      ],
      clarify: [
        'Haha the party music is loud! Did you want juice or lemonade?',
        'Wait — did you say you want to be team captain for charades?',
      ],
      closing: [
        'Thanks for making my birthday awesome! Don’t forget your return gift bag!',
        'See you at school tomorrow — we still have to laugh about those games!',
      ],
      general: [
        'Grab a party hat from the table — the blue ones match the cupcakes!',
        'Introduce yourself to my cousin over there if you want a game partner.',
      ],
    },
    usefulPhrases: ['Happy birthday! Hope you have a super year!', 'That looks delicious!', 'Can I join the next game?', 'Thank you for a wonderful party!'],
  },
  {
    id: 'shopping_mall',
    title: 'Shopping Mall',
    subtitle: 'Find a store, compare sizes or prices, ask for a discount, and pay politely.',
    npcId: 'maya_mall',
    npcName: 'Maya',
    badgeName: 'Mall Navigator',
    badgeColor: '#BE185D',
    badgeAccent: '#FBCFE8',
    recommendedFor: ['school', 'college'],
    skyTop: '#FCE7F3',
    skyBottom: '#F5D0FE',
    wallColor: '#FDF2F8',
    counterColor: '#831843',
    accentColor: '#EC4899',
    openingLine: 'Hi! Welcome to Sunshine Mall help desk. Which store or gift are you searching for today?',
    tasks: [
      { id: 'find_store', label: 'Ask where a store or floor is located', keywords: ['where', 'floor', 'store', 'shop', 'escalator', 'lift', 'gift', 'shoe', 'clothes', 'toy', 'find'], hintPhrase: 'Excuse me, which floor is the gift shop on?' },
      { id: 'ask_size_price', label: 'Ask about price, size, or comparison', keywords: ['price', 'cost', 'how much', 'size', 'medium', 'large', 'small', 'cheaper', 'discount', 'compare', 'better'], hintPhrase: 'Do you have this in medium size, and how much is it?' },
      { id: 'pay_thank', label: 'Ask about billing or thank Maya', keywords: ['bill', 'card', 'upi', 'cash', 'exchange', 'return', 'bag', 'thank', 'thanks'], hintPhrase: 'Can I pay by card? Thank you for your help!' },
    ],
    keyPhrases: ['Which floor is...?', 'Do you have this in medium?', 'Is there a discount?', 'Thank you for helping me!'],
    offlineReplies: {
      priceOrInfo: [
        'Take the escalator to the second floor — the gift and apparel shops are right past the fountain! Most items start around 499 rupees.',
        'Yes, they carry small, medium, and large, and there is a 20% weekend discount on selected styles.',
      ],
      polite: [
        'Of course! Let me check the directory — turn left after the glass elevator and you will spot the bright pink sign.',
        'Happy to help! Keep your receipt for an easy 7-day size exchange.',
      ],
      clarify: [
        'Are you looking for clothes, electronics, books, or a birthday gift?',
        'Would you prefer something budget-friendly or a special gift box?',
      ],
      closing: [
        'Enjoy shopping at Sunshine Mall! Have a sparkling day!',
        'You are all set — let me know anytime if you need directions to the food court!',
      ],
      general: [
        'The food court is on the third floor if you want a quick snack break.',
        'UPI, cards, and cash are accepted at every store counter.',
      ],
    },
    usefulPhrases: ['Where is the nearest escalator?', 'Do you have this in another colour?', 'Is exchange allowed within 7 days?', 'Thank you for pointing me there!'],
    tierLevel: 3,
    difficulty: 'Medium',
    estimatedMinutes: 5,
    skills: ['Asking directions', 'Comparing options', 'Polite shopping'],
    locationDescription: 'A bright multi-floor mall with moving escalators, shop windows, and lively shoppers.',
    unexpectedTwist: 'The size you wanted is sold out on display — ask if they have one in stock or suggest another option!',
    vocabHints: ['escalator', 'exchange', 'receipt', 'discount', 'available'],
  },
  {
    id: 'classroom',
    title: 'School Classroom',
    subtitle: 'Join class politely, ask a thoughtful question, and explain an idea clearly.',
    npcId: 'nair_teacher',
    npcName: 'Venkat',
    badgeName: 'Class Captain',
    badgeColor: '#0F766E',
    badgeAccent: '#FDE047',
    recommendedFor: ['junior', 'school'],
    skyTop: '#E0F2FE',
    skyBottom: '#CCFBF1',
    wallColor: '#F8FAFC',
    counterColor: '#334155',
    accentColor: '#0D9488',
    openingLine: 'Good morning everyone! Welcome to English speaking class. Have you completed today’s short topic?',
    tasks: [
      { id: 'greet_ask', label: 'Greet Venkat and ask permission or share status', keywords: ['good morning', 'sir', 'may i', 'permission', 'ready', 'sorry', 'late', 'homework', 'finished', 'completed'], hintPhrase: 'Good morning sir, I have finished my work.' },
      { id: 'ask_question', label: 'Ask a question to clarify a word or rule', keywords: ['question', 'mean', 'explain', 'example', 'repeat', 'spell', 'understand', 'how', 'why', 'what'], hintPhrase: 'Excuse me sir, could you explain that with an example?' },
      { id: 'share_idea', label: 'Share one short idea or thank the teacher', keywords: ['think', 'idea', 'agree', 'team', 'partner', 'thank', 'thanks', 'learned', 'try'], hintPhrase: 'I think teamwork helps us learn faster. Thank you!' },
    ],
    keyPhrases: ['May I ask a question?', 'Could you give an example?', 'I think that...', 'Thank you, sir!'],
    offlineReplies: {
      priceOrInfo: [
        'Great question! A polite request usually starts with "Could you..." or "May I..." — try using it in a sentence!',
        'Sure! For example, "Could you repeat that slowly?" sounds warm and respectful.',
      ],
      polite: [
        'Wonderful manners! That clear greeting sets a positive tone for the whole class.',
        'Well said — go ahead and share your idea with your partner too!',
      ],
      clarify: [
        'Which part felt tricky — the meaning of the word or how to start the sentence?',
        'Take a calm breath and try sharing it in one short sentence.',
      ],
      closing: [
        'Fantastic participation today! Keep speaking up in class — you are improving fast!',
        'Thank you for being curious and polite! See you in the next session.',
      ],
      general: [
        'Write that new phrase in your notebook so you remember it tomorrow.',
        'Anyone can give an example from home or the playground!',
      ],
    },
    usefulPhrases: ['May I come in, sir?', 'Could you write that on the board?', 'I did not catch the last part.', 'Thank you for explaining!'],
    tierLevel: 2,
    difficulty: 'Easy',
    estimatedMinutes: 4,
    skills: ['Classroom etiquette', 'Asking questions', 'Sharing opinions'],
    locationDescription: 'A cheerful sunlit classroom with a green chalkboard, tidy desks, and an encouraging teacher.',
    unexpectedTwist: 'Venkat asks you to explain the word in your own words to a classmate!',
    vocabHints: ['permission', 'example', 'explain', 'curious', 'participate'],
  },
  {
    id: 'police_help',
    title: 'Police Station Help Desk',
    subtitle: 'Report a lost item calmly, give clear details, and ask for next steps.',
    npcId: 'inspector_ravi',
    npcName: 'Officer Ravi',
    badgeName: 'Calm Reporter',
    badgeColor: '#92400E',
    badgeAccent: '#FDE047',
    recommendedFor: ['school', 'college'],
    skyTop: '#FEF3C7',
    skyBottom: '#E2E8F0',
    wallColor: '#FFFBEB',
    counterColor: '#78350F',
    accentColor: '#D97706',
    openingLine: 'Good day, please have a seat at the public help desk. How can we assist you today?',
    tasks: [
      { id: 'state_issue', label: 'Clearly explain what item was lost or what help is needed', keywords: ['lost', 'missing', 'bag', 'phone', 'wallet', 'cycle', 'bicycle', 'card', 'help', 'report', 'found'], hintPhrase: 'Excuse me sir, I lost my blue backpack near the bus stand.' },
      { id: 'give_details', label: 'Give time, place, or colour details', keywords: ['morning', 'evening', 'yesterday', 'today', 'near', 'blue', 'black', 'red', 'time', 'bus', 'station', 'park', 'name', 'number'], hintPhrase: 'It happened this morning near the central market around 9 AM.' },
      { id: 'ask_followup', label: 'Ask about a reference number or next steps', keywords: ['reference', 'slip', 'contact', 'call', 'next', 'process', 'form', 'complaint', 'thank', 'thanks'], hintPhrase: 'Could I get a reference slip and know the next steps? Thank you.' },
    ],
    keyPhrases: ['I would like to report a lost item.', 'It happened near...', 'Here is my contact detail.', 'Thank you for your help, officer.'],
    offlineReplies: {
      priceOrInfo: [
        'Thank you for staying calm and clear. Please write the place, approximate time, and one unique detail of the item on this slip.',
        'We have logged the description carefully. You will receive a reference number right away so you can check updates.',
      ],
      polite: [
        'Appreciate how clearly you spoke. Clear details help us check lost-and-found reports much faster!',
        'Of course — keep this acknowledgement slip safely, and we will contact you if it is turned in.',
      ],
      clarify: [
        'Could you tell me the colour or where you last remember seeing it?',
        'Roughly what time did you notice it was missing?',
      ],
      closing: [
        'All recorded! Stay calm and keep the slip safe — thank you for reporting responsibly.',
        'Take care and travel safely! Dial the helpline anytime you need public assistance.',
      ],
      general: [
        'Was there any ID card or label with your name inside it?',
        'Please double-check the phone number written on the form.',
      ],
    },
    usefulPhrases: ['I need to report a lost item.', 'I last saw it near...', 'Could I receive a receipt?', 'Thank you for assisting me.'],
    tierLevel: 5,
    difficulty: 'Challenging',
    estimatedMinutes: 6,
    skills: ['Staying calm', 'Clear factual details', 'Public communication'],
    locationDescription: 'A calm community help desk where citizens politely report lost items or ask for public assistance.',
    unexpectedTwist: 'Officer Ravi asks for a quick unique detail (sticker, keychain, or name tag) to distinguish your item!',
    vocabHints: ['report', 'description', 'approximate', 'acknowledgement', 'contact'],
  },
  {
    id: 'college_admission',
    title: 'College Admission Office',
    subtitle: 'Ask about courses, fees, scholarships, deadlines, and documents clearly.',
    npcId: 'dean_kulkarni',
    npcName: 'Kiran',
    badgeName: 'Campus Ready',
    badgeColor: '#1E3A8A',
    badgeAccent: '#F59E0B',
    recommendedFor: ['college'],
    skyTop: '#DBEAFE',
    skyBottom: '#E0E7FF',
    wallColor: '#F8FAFC',
    counterColor: '#1E3A8A',
    accentColor: '#F59E0B',
    openingLine: 'Welcome to the Admissions Office! Congratulations on taking the next step. Which programme are you interested in?',
    tasks: [
      { id: 'state_course', label: 'Introduce yourself and name a course or interest', keywords: ['course', 'degree', 'science', 'computer', 'arts', 'commerce', 'engineering', 'medicine', 'study', 'interested', 'apply', 'admission'], hintPhrase: 'Good morning, I am interested in applying for Computer Science.' },
      { id: 'ask_req', label: 'Ask about eligibility, documents, or deadlines', keywords: ['document', 'marks', 'eligibility', 'deadline', 'date', 'form', 'last', 'entrance', 'exam', 'require', 'need'], hintPhrase: 'What documents and deadlines should I keep in mind?' },
      { id: 'ask_scholarship', label: 'Ask about fees, hostel, or scholarships', keywords: ['fee', 'scholarship', 'hostel', 'financial', 'library', 'campus', 'placement', 'thank', 'thanks'], hintPhrase: 'Are merit scholarships available for first-year students?' },
    ],
    keyPhrases: ['I am interested in...', 'What is the last date to apply?', 'Which documents are needed?', 'Thank you for your guidance!'],
    offlineReplies: {
      priceOrInfo: [
        'That is a strong programme! Applications close on the 30th of this month. You will need your marksheet, ID proof, and two photos.',
        'Yes! Merit scholarships cover up to 50% of tuition fees for eligible first-year students.',
      ],
      polite: [
        'Thank you for preparing thoughtful questions! I am happy to hand you our printed brochure and fee schedule.',
        'I appreciate your clear interest — campus tours run every Wednesday and Friday morning.',
      ],
      clarify: [
        'Are you applying for an undergraduate degree or a diploma course?',
        'Would you also like information about hostel facilities or transport?',
      ],
      closing: [
        'Wishing you every success with your application! We look forward to welcoming you on campus.',
        'Thank you for visiting! Keep checking your email for the counselling date.',
      ],
      general: [
        'Our student clubs and language labs are open to all first-year students.',
        'Be sure to submit self-attested copies with the application form.',
      ],
    },
    usefulPhrases: ['Could you share the eligibility criteria?', 'When do classes begin?', 'How do I apply for a scholarship?', 'Thank you for your time, sir.'],
    tierLevel: 5,
    difficulty: 'Challenging',
    estimatedMinutes: 6,
    skills: ['Formal introductions', 'Asking detailed questions', 'Academic planning'],
    locationDescription: 'A crisp university admissions office with campus banners, brochures, and a helpful dean.',
    unexpectedTwist: 'Kiran asks why you chose this field and what club you hope to join!',
    vocabHints: ['eligibility', 'scholarship', 'deadline', 'marksheet', 'counselling'],
  },
  {
    id: 'job_interview',
    title: 'Job Interview',
    subtitle: 'Introduce yourself smoothly, highlight skills, answer a scenario, and ask smart questions.',
    npcId: 'hr_sonia',
    npcName: 'Sonia',
    badgeName: 'Career Starter',
    badgeColor: '#312E81',
    badgeAccent: '#C4B5FD',
    recommendedFor: ['college'],
    skyTop: '#E0E7FF',
    skyBottom: '#EDE9FE',
    wallColor: '#F5F3FF',
    counterColor: '#312E81',
    accentColor: '#7C3AED',
    openingLine: 'Good afternoon! Thank you for joining us today. Could you start by telling me a little about yourself?',
    tasks: [
      { id: 'intro_self', label: 'Introduce yourself clearly (education / interest)', keywords: ['name', 'hello', 'good afternoon', 'student', 'graduate', 'background', 'interest', 'enjoy', 'passion', 'myself', 'i am'], hintPhrase: 'Good afternoon, I am a final-year student who enjoys solving problems.' },
      { id: 'share_skill', label: 'Share a strength, skill, or teamwork example', keywords: ['skill', 'strength', 'team', 'project', 'learn', 'fast', 'communicate', 'organized', 'help', 'work', 'experience'], hintPhrase: 'My strength is teamwork — during a college project, I organized our presentation.' },
      { id: 'ask_role', label: 'Ask a thoughtful question about the role or team', keywords: ['role', 'team', 'day', 'expect', 'learn', 'grow', 'culture', 'next', 'question', 'thank', 'opportunity'], hintPhrase: 'What skills help someone succeed most in this role? Thank you!' },
    ],
    keyPhrases: ['Let me briefly introduce myself.', 'My strength is...', 'For example, once I...', 'Thank you for this opportunity!'],
    offlineReplies: {
      priceOrInfo: [
        'Great question! In this role you will collaborate with a friendly team of six and learn hands-on skills during your first 90 days.',
        'We value curiosity, clear communication, and reliability more than knowing everything on day one.',
      ],
      polite: [
        'Thank you for sharing a specific example — concrete stories always stand out!',
        'I appreciate your thoughtful question and polite closing. You communicated very clearly.',
      ],
      clarify: [
        'Could you share one real example when you worked with a team or solved a tricky task?',
        'How do you usually stay organized when you have two deadlines close together?',
      ],
      closing: [
        'Thank you so much for interviewing with us today! We will share the next steps within three working days.',
        'Pleasure speaking with you — best wishes for your journey ahead!',
      ],
      general: [
        'Tell me one new skill you would love to learn this year.',
        'How do you handle feedback when someone suggests a change?',
      ],
    },
    usefulPhrases: ['I am eager to learn and contribute.', 'A challenge I handled was...', 'Could you tell me about the team?', 'Thank you for your valuable time.'],
    tierLevel: 5,
    difficulty: 'Challenging',
    estimatedMinutes: 7,
    skills: ['Structured answers', 'Storytelling', 'Professional manners'],
    locationDescription: 'A calm modern interview studio overlooking the city skyline with a warm hiring manager.',
    unexpectedTwist: 'Sonia gives a quick surprise: "What would you do if you disagreed with a teammate’s idea?"',
    vocabHints: ['strength', 'collaborate', 'deadline', 'feedback', 'opportunity'],
  },
  {
    id: 'tourist_info',
    title: 'Tourist Information Centre',
    subtitle: 'Ask about local sights, opening hours, entry tickets, and best routes.',
    npcId: 'guide_karthik',
    npcName: 'Karthik',
    badgeName: 'City Explorer',
    badgeColor: '#047857',
    badgeAccent: '#FDE68A',
    recommendedFor: ['school', 'college'],
    skyTop: '#D1FAE5',
    skyBottom: '#BAE6FD',
    wallColor: '#F0FDF4',
    counterColor: '#065F46',
    accentColor: '#10B981',
    openingLine: 'Welcome to the city! First time visiting? I can help you plan a fun sightseeing day!',
    tasks: [
      { id: 'ask_sight', label: 'Ask for places to visit or recommendations', keywords: ['visit', 'see', 'place', 'museum', 'park', 'temple', 'beach', 'recommend', 'famous', 'best', 'tour'], hintPhrase: 'What are the best places to visit in one day?' },
      { id: 'ask_timing', label: 'Ask about opening hours or ticket cost', keywords: ['open', 'close', 'time', 'ticket', 'entry', 'price', 'cost', 'hour', 'how much'], hintPhrase: 'What time does the museum open, and is there an entry ticket?' },
      { id: 'ask_route', label: 'Ask how to get there and thank Karthik', keywords: ['how', 'reach', 'bus', 'walk', 'map', 'direction', 'far', 'auto', 'metro', 'thank', 'thanks'], hintPhrase: 'Could I have a map and know how to get there? Thank you!' },
    ],
    keyPhrases: ['What do you recommend seeing?', 'What are the opening hours?', 'How far is it from here?', 'Could I get a city map?'],
    offlineReplies: {
      priceOrInfo: [
        'Start at the Heritage Museum at 9:30 AM (student entry is 20 rupees), stroll through the Botanical Park, and catch sunset at the lake!',
        'It is just a 10-minute bus ride or a pleasant 20-minute walk along the shaded avenue.',
      ],
      polite: [
        'Here is a free pocket map with the walking route highlighted in green! Enjoy exploring!',
        'Love the curiosity — try the local filter coffee stall near the park gate!',
      ],
      clarify: [
        'Do you enjoy history museums, nature parks, or lively local food markets?',
        'How many hours do you have to explore today?',
      ],
      closing: [
        'Have an unforgettable trip and snap lots of happy photos!',
        'Enjoy our city — drop by anytime if you need another route!',
      ],
      general: [
        'Monday is a holiday for the museum, so plan gardens or beaches on Mondays.',
        'Carry a water bottle and cap if walking in the afternoon sun.',
      ],
    },
    usefulPhrases: ['Which places are family-friendly?', 'Is photography allowed inside?', 'How long does the visit take?', 'Thank you for the great tips!'],
    tierLevel: 4,
    difficulty: 'Medium',
    estimatedMinutes: 5,
    skills: ['Planning trips', 'Time & ticket inquiries', 'Asking for maps'],
    locationDescription: 'A sunny visitor desk packed with colorful city maps, landmark photos, and travel brochures.',
    unexpectedTwist: 'It might rain this afternoon — ask Karthik for a fun indoor backup place!',
    vocabHints: ['heritage', 'entry fee', 'itinerary', 'landmark', 'map'],
  },
  {
    id: 'asking_directions',
    title: 'Asking Directions',
    subtitle: 'Stop someone politely, understand left/right turns, and confirm landmarks.',
    npcId: 'walker_divya',
    npcName: 'Divya',
    badgeName: 'Compass Champ',
    badgeColor: '#0284C7',
    badgeAccent: '#FEF08A',
    recommendedFor: ['junior', 'school'],
    skyTop: '#BAE6FD',
    skyBottom: '#DCFCE7',
    wallColor: '#F0F9FF',
    counterColor: '#0369A1',
    accentColor: '#FACC15',
    openingLine: 'Oh hi! You look like you’re checking the street signs — are you looking for a place nearby?',
    tasks: [
      { id: 'ask_polite', label: 'Start politely and name your destination', keywords: ['excuse me', 'hello', 'where', 'way', 'find', 'go', 'looking', 'lost', 'park', 'station', 'school', 'hospital', 'pharmacy', 'bakery'], hintPhrase: 'Excuse me, could you tell me the way to the town park?' },
      { id: 'confirm_turns', label: 'Ask about turns, distance, or a landmark', keywords: ['left', 'right', 'straight', 'turn', 'far', 'minutes', 'walk', 'landmark', 'signal', 'bridge', 'repeat'], hintPhrase: 'Should I turn left at the traffic signal? How far is it?' },
      { id: 'thank_close', label: 'Repeat back briefly and thank Divya', keywords: ['got it', 'understand', 'thank', 'thanks', 'helpful', 'nice day', 'bye'], hintPhrase: 'Straight ahead, then left at the bakery — thank you so much!' },
    ],
    keyPhrases: ['Excuse me, am I going the right way?', 'Is it walking distance?', 'Which landmark should I look for?', 'Thank you, that was super clear!'],
    offlineReplies: {
      priceOrInfo: [
        'Walk straight past two traffic lights, then turn right near the bright yellow bakery. You will reach it in about 7 minutes!',
        'Yes, it is very close — just look for the tall clock tower on your left.',
      ],
      polite: [
        'Not a problem at all! I love helping people find their way around this neighbourhood.',
        'Spot on! You repeated the directions perfectly — you won’t miss it!',
      ],
      clarify: [
        'Are you walking or taking an auto?',
        'Did you mean the new park near the library or the old one by the pond?',
      ],
      closing: [
        'You’re welcome! Have a cheerful walk and enjoy the rest of your day!',
        'Happy to help — stay on the shaded sidewalk!',
      ],
      general: [
        'Wait for the green walk signal before crossing the main road.',
        'If you reach the red post office, you went one street too far.',
      ],
    },
    usefulPhrases: ['Could you repeat that turn?', 'Is it on the left or right side?', 'About how many minutes on foot?', 'Thanks a lot for your kindness!'],
    tierLevel: 2,
    difficulty: 'Easy',
    estimatedMinutes: 4,
    skills: ['Polite interruptions', 'Spatial vocabulary', 'Repeating to confirm'],
    locationDescription: 'A breezy tree-lined neighbourhood corner with street signs, shops, and friendly passersby.',
    unexpectedTwist: 'One road is under repair — ask Divya for a safe shortcut!',
    vocabHints: ['straight', 'landmark', 'signal', 'corner', 'opposite'],
  },
  {
    id: 'meeting_friends',
    title: 'Meeting New Friends',
    subtitle: 'Say hi warmly, share hobbies, ask follow-up questions, and swap smiles.',
    npcId: 'arjun_friend',
    npcName: 'Arjun',
    badgeName: 'Friendship Star',
    badgeColor: '#7C3AED',
    badgeAccent: '#A7F3D0',
    recommendedFor: ['junior', 'school', 'college'],
    skyTop: '#EDE9FE',
    skyBottom: '#CCFBF1',
    wallColor: '#F5F3FF',
    counterColor: '#5B21B6',
    accentColor: '#10B981',
    openingLine: 'Hey! I haven’t seen you around before — I’m Arjun! What’s your name and what brings you here today?',
    tasks: [
      { id: 'intro_self', label: 'Say hi, share your name, and greet Arjun', keywords: ['hi', 'hello', 'hey', 'name', 'nice to meet', 'i am', 'call me', 'from'], hintPhrase: 'Hi Arjun! Nice to meet you — my name is...' },
      { id: 'share_hobby', label: 'Share a hobby or favorite movie/sport/food', keywords: ['like', 'love', 'enjoy', 'hobby', 'music', 'cricket', 'football', 'read', 'draw', 'game', 'movie', 'food', 'anime'], hintPhrase: 'I love drawing and playing badminton on weekends!' },
      { id: 'ask_back', label: 'Ask Arjun a friendly question back', keywords: ['you', 'what about', 'favorite', 'favourite', 'do you', 'where', 'weekend', 'fun', 'hang', 'bye', 'see you'], hintPhrase: 'What about you? What do you like doing for fun?' },
    ],
    keyPhrases: ['Nice to meet you!', 'In my free time, I love...', 'What about you?', 'Hope to chat again soon!'],
    offlineReplies: {
      priceOrInfo: [
        'That sounds super cool! I enjoy cricket, comic books, and trying funny riddles. How long have you liked that?',
        'Whoa, awesome taste! We should totally swap recommendations sometime!',
      ],
      polite: [
        'So nice to meet you too! Talking with friendly people always makes the day brighter!',
        'Haha I love chatting with curious folks — thanks for asking about me too!',
      ],
      clarify: [
        'Ooh tell me more! What is your favorite thing about it?',
        'Which game, song, or snack makes you smile fastest?',
      ],
      closing: [
        'Really glad we met today! Catch you around soon — keep smiling!',
        'Awesome chatting with you! Have a fantastic rest of the day!',
      ],
      general: [
        'Do you prefer sunny outdoor games or cozy indoor board games?',
        'If you ever need a buddy to laugh with, you know where to find me!',
      ],
    },
    usefulPhrases: ['It is great to meet you!', 'We have a lot in common!', 'Tell me more about that!', 'Let’s talk again soon!'],
    tierLevel: 1,
    difficulty: 'Easy',
    estimatedMinutes: 4,
    skills: ['Small talk', 'Active listening', 'Asking follow-up questions'],
    locationDescription: 'A cheerful park bench & campus courtyard where making a new friend feels effortless.',
    unexpectedTwist: 'Arjun invites you to play a quick word game — respond enthusiastically or politely suggest another!',
    vocabHints: ['hobby', 'weekend', 'in common', 'recommend', 'catch up'],
  },
];

export function matchScenarioReply(
  scene: ScenarioDef,
  userText: string,
  turnIndex: number
): { reply: string; newlyDoneIds: string[]; usedPolite: boolean } {
  const lower = userText.toLowerCase().trim();
  const newlyDoneIds: string[] = [];
  for (const t of scene.tasks) {
    if (t.keywords.some((kw) => lower.includes(kw))) {
      newlyDoneIds.push(t.id);
    }
  }
  const usedPolite = /\b(please|thank|thanks|excuse me|sorry|could you|may i|would like|namaste|good morning|good evening)\b/i.test(lower);

  if (lower.split(/\s+/).filter(Boolean).length < 3) {
    return {
      reply: scene.offlineReplies.clarify[turnIndex % scene.offlineReplies.clarify.length],
      newlyDoneIds,
      usedPolite,
    };
  }
  if (/\b(thank|thanks|bye|goodbye|total|bill|done|all set)\b/i.test(lower)) {
    return {
      reply: scene.offlineReplies.closing[turnIndex % scene.offlineReplies.closing.length],
      newlyDoneIds,
      usedPolite,
    };
  }
  if (usedPolite) {
    return {
      reply: scene.offlineReplies.polite[turnIndex % scene.offlineReplies.polite.length],
      newlyDoneIds,
      usedPolite,
    };
  }
  if (/\b(price|how much|cost|time|when|where|which|what|document|balance|platform|wifi|breakfast|seat|gate)\b/i.test(lower)) {
    return {
      reply: scene.offlineReplies.priceOrInfo[turnIndex % scene.offlineReplies.priceOrInfo.length],
      newlyDoneIds,
      usedPolite,
    };
  }
  return {
    reply: scene.offlineReplies.general[turnIndex % scene.offlineReplies.general.length],
    newlyDoneIds,
    usedPolite,
  };
}

export const SCENARIO_TIER_MAP: Record<ScenarioId, 1 | 2 | 3 | 4 | 5> = {
  grocery: 1,
  meeting_friends: 1,
  birthday_party: 1,
  bookshop: 1,
  railway: 2,
  bus_stand: 2,
  classroom: 2,
  asking_directions: 2,
  restaurant: 3,
  shopping_mall: 3,
  post_office: 3,
  library: 3,
  clinic: 4,
  airport: 4,
  hotel: 4,
  tourist_info: 4,
  bank: 5,
  police_help: 5,
  college_admission: 5,
  job_interview: 5,
};

export const TIER_REQUIREMENTS: Record<1 | 2 | 3 | 4 | 5, { title: string; minMissions: number; minXp: number }> = {
  1: { title: 'Beginner Explorer', minMissions: 0, minXp: 0 },
  2: { title: 'Confident Speaker', minMissions: 1, minXp: 40 },
  3: { title: 'Daily Communicator', minMissions: 2, minXp: 120 },
  4: { title: 'Independent Speaker', minMissions: 3, minXp: 240 },
  5: { title: 'Confident Communicator', minMissions: 4, minXp: 360 },
};

export function getScenarioTier(scene: ScenarioDef): 1 | 2 | 3 | 4 | 5 {
  return scene.tierLevel ?? SCENARIO_TIER_MAP[scene.id] ?? 1;
}

export interface ScenarioProgressEntry {
  stars?: number;
  bestScore?: number;
  tasksDone?: number;
  tasksTotal?: number;
}

export function getScenarioStars(
  score: number | null | undefined,
  tasksDone = 0,
  tasksTotal = 1
): 0 | 1 | 2 | 3 {
  if (score === null || score === undefined || score <= 0) return 0;
  if (score >= 85 && tasksDone >= tasksTotal && tasksTotal > 0) return 3;
  if (score >= 65) return 2;
  return 1;
}

export function getStoredEntryStars(entry?: ScenarioProgressEntry): 0 | 1 | 2 | 3 {
  if (!entry) return 0;
  if (typeof entry.stars === 'number' && entry.stars >= 0 && entry.stars <= 3) {
    return entry.stars as 0 | 1 | 2 | 3;
  }
  return getScenarioStars(entry.bestScore, entry.tasksDone ?? 0, entry.tasksTotal ?? 1);
}

/** Canonical 1..20 order matching public/real-life-talk/index.html exactly. */
export const SCENARIO_ORDER: ScenarioId[] = [
  'grocery',
  'meeting_friends',
  'birthday_party',
  'bookshop',
  'railway',
  'bus_stand',
  'classroom',
  'asking_directions',
  'restaurant',
  'shopping_mall',
  'post_office',
  'library',
  'clinic',
  'airport',
  'hotel',
  'tourist_info',
  'bank',
  'police_help',
  'college_admission',
  'job_interview',
];

/** Strict 1..20 sequential order (Tier 1 -> Tier 5, matching public/real-life-talk/index.html). */
export function getOrderedScenarios(): ScenarioDef[] {
  return [...REAL_LIFE_SCENARIOS].sort((a, b) => {
    const ia = SCENARIO_ORDER.indexOf(a.id);
    const ib = SCENARIO_ORDER.indexOf(b.id);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });
}

export function getScenarioUnlockStatus(
  scene: ScenarioDef,
  progressMapOrCount: Record<string, ScenarioProgressEntry> | number,
  _userXp: number,
  bypassForAdmin = false
): {
  unlocked: boolean;
  tier: 1 | 2 | 3 | 4 | 5;
  tierTitle: string;
  orderIndex: number;
  totalCount: number;
  prevScenarioTitle: string | null;
  prevStars: 0 | 1 | 2 | 3;
  requiredStars: 2;
  requiredMissions: number;
  requiredXp: number;
  progressPct: number;
  reason: string;
} {
  const tier = getScenarioTier(scene);
  const req = TIER_REQUIREMENTS[tier];
  const ordered = getOrderedScenarios();
  const idx = Math.max(0, ordered.findIndex((s) => s.id === scene.id));
  const prev = idx > 0 ? ordered[idx - 1] : null;
  const prevEntry =
    prev && typeof progressMapOrCount === 'object' && progressMapOrCount !== null
      ? progressMapOrCount[prev.id]
      : undefined;
  const prevStars = getStoredEntryStars(prevEntry);

  if (bypassForAdmin) {
    return {
      unlocked: true,
      tier,
      tierTitle: req.title,
      orderIndex: idx + 1,
      totalCount: ordered.length,
      prevScenarioTitle: prev?.title ?? null,
      prevStars,
      requiredStars: 2,
      requiredMissions: idx,
      requiredXp: 0,
      progressPct: 100,
      reason: 'Unlocked via Admin Only Access',
    };
  }

  if (idx === 0 || (prev && prevStars >= 2)) {
    return {
      unlocked: true,
      tier,
      tierTitle: req.title,
      orderIndex: idx + 1,
      totalCount: ordered.length,
      prevScenarioTitle: prev?.title ?? null,
      prevStars,
      requiredStars: 2,
      requiredMissions: idx,
      requiredXp: 0,
      progressPct: 100,
      reason: 'Unlocked',
    };
  }

  return {
    unlocked: false,
    tier,
    tierTitle: req.title,
    orderIndex: idx + 1,
    totalCount: ordered.length,
    prevScenarioTitle: prev?.title ?? null,
    prevStars,
    requiredStars: 2,
    requiredMissions: idx,
    requiredXp: 0,
    progressPct: Math.round((prevStars / 2) * 100),
    reason: prev
      ? `Earn 2 stars on "${prev.title}" (${prevStars}/2 stars earned)`
      : 'Earn 2 stars on the previous place',
  };
}

export function getScenarioDetails(scene: ScenarioDef) {
  const tier = getScenarioTier(scene);
  return {
    tier,
    tierTitle: TIER_REQUIREMENTS[tier].title,
    difficulty: scene.difficulty ?? (tier <= 2 ? 'Easy' : tier <= 4 ? 'Medium' : 'Challenging'),
    estimatedMinutes: scene.estimatedMinutes ?? (tier <= 2 ? 4 : tier <= 4 ? 5 : 6),
    skills: scene.skills ?? ['Clear speaking', 'Polite requests', 'Listening & reply'],
    locationDescription: scene.locationDescription ?? scene.subtitle,
    unexpectedTwist:
      scene.unexpectedTwist ??
      `During the conversation, ${scene.npcName} may ask a surprise follow-up question — stay calm and answer naturally!`,
    vocabHints:
      scene.vocabHints ??
      scene.tasks
        .flatMap((t) => t.keywords.slice(0, 2))
        .filter((v, i, arr) => arr.indexOf(v) === i)
        .slice(0, 5),
  };
}
