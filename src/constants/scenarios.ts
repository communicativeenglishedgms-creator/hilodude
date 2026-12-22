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
  | 'birthday_party';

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
}

export const REAL_LIFE_SCENARIOS: ScenarioDef[] = [
  {
    id: 'grocery',
    title: 'Grocery Shop',
    subtitle: 'Buy fresh vegetables politely and ask for the right price.',
    npcId: 'raju_grocer',
    npcName: 'Raju Bhaiya',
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
      { id: 'pay_thank', label: 'Ask for the total and thank Raju Bhaiya', keywords: ['total', 'bill', 'change', 'pay', 'thank', 'thanks', 'upi', 'cash'], hintPhrase: 'What is the total amount? Thank you!' },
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
    npcName: 'Mr. Sharma',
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
    title: "Doctor's Clinic",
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
    title: 'Airport Check-in',
    subtitle: 'Check in baggage, ask for a window seat, and confirm boarding gate.',
    npcId: 'priya_airport',
    npcName: 'Ms. Priya',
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
    npcName: 'Mr. Iyer',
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
    npcName: 'Ms. Fatima',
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
    npcName: 'Murugan Anna',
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
    title: 'Bookshop',
    subtitle: 'Find a storybook or workbook, ask for suggestions, and pay politely.',
    npcId: 'kavya_books',
    npcName: 'Ms. Kavya',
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
      { id: 'ask_recommend', label: 'Ask Ms. Kavya to recommend one', keywords: ['recommend', 'suggest', 'best', 'good', 'popular', 'like', 'age', 'level'], hintPhrase: 'Could you recommend a book for my level?' },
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
    npcName: 'Mr. Das',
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
    title: 'School Library',
    subtitle: 'Borrow a book quietly, check return dates, and request a quiet spot.',
    npcId: 'lakshmi_library',
    npcName: 'Ms. Lakshmi',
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
