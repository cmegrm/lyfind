'use strict';

// One short reveal per tab. Skip it when this tab has already opened LyFind, or when motion is reduced.
(function () {
  let play = false;
  try {
    const reduce = reducedMotion();
    const seen = sessionStorage.getItem('lyfind-opened') === '1';
    play = !reduce && !seen;
    if (play) sessionStorage.setItem('lyfind-opened', '1');
  } catch (err) { /* private mode */ }
  document.documentElement.setAttribute('data-open', play ? 'play' : 'skip');
})();

// One icon set: 24px grid, 2px round line, currentColor. Sizes come from CSS (16 inline, 20 nav and buttons, 24 cards, 32 empty states).
const ICONS = {
  accessibility: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="7" r="1"/><path d="m6.5 10 5.5 1 5.5-1M12 11v3m0 0-2.5 4m2.5-4 2.5 4"/>',
  home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>',
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  lostReport: '<path d="M10 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h7l4 4v2M12 3v4h4M7 11h3"/><circle cx="15.5" cy="15.5" r="3.5"/><path d="m18 18 3 3"/>',
  foundBox: '<path d="m3 10 9-3 9 3-9 4-9-4Zm2 1v7l7 3 7-3v-7M12 14v7M8 6l1-3m7 3-1-3"/>',
  claimCheck: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5Zm0 0v5h5M8 11h8m-8 5 2-2 2 2h4"/>',
  adminAccess: '<path d="M3 9 12 3l9 6v2H3V9Zm2 2v7m5-7v7m4-7v7m5-7v7M3 18h18v3H3z"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2m-8 3h2"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  returnItem: '<path d="M9 7H4m0 0 3-3M4 7l3 3m-1 9h9a6 6 0 0 0 0-12h-3"/>',
  handover: '<path d="M3 14h4l3-3h4a2 2 0 0 1 0 4h-3m-4-1 7 5 7-6M3 12v8h4v-6"/><rect x="11" y="3" width="8" height="6" rx="1"/><path d="M15 3v3"/>',
  flag: '<path d="M5 21V4m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
  messageQuestion: '<path d="M21 11a8 8 0 0 1-8 8H4l1.5-4A8 8 0 1 1 21 11Z"/><path d="M10 8.5a2 2 0 1 1 3.2 1.6c-.8.6-1.2 1-1.2 1.9m0 3h.01"/>',
  unlink: '<path d="M9 15l-2 2a3 3 0 0 1-4-4l3-3m9-1 2-2a3 3 0 0 1 4 4l-3 3M3 3l18 18"/>',
  circleStop: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
  tasks: '<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="m9 13 2 2 4-4"/>',
  match: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  looking: '<path d="M15.9 17.6a10 10 0 0 1-3.9.9c-5.9 0-9.9-6.5-9.9-6.5S6.1 5.5 12 5.5s9.9 6.5 9.9 6.5a17 17 0 0 1-2.4 2.9"/><circle cx="11.8" cy="11.9" r="3.3"/><path d="m14.3 14.4 5.9 5.9"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  inventory: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8"/><path d="M10 12h4"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3z"/><path d="m9 12 2 2 4-4"/>',
  settings: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
  lightTheme: '<path d="M3 18h18M5 21h14M7 18a5 5 0 0 1 10 0M12 5v3M4.5 9.5l2 2m13-2-2 2"/>',
  darkTheme: '<path d="M19 15.5A8 8 0 0 1 8.5 5a8.5 8.5 0 1 0 10.5 10.5ZM17.5 3v5M15 5.5h5"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 7 7 0 1 0 20 14.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.8"/><path d="M12 17.2h.01"/>',
  notices: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
  logout: '<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3"/><path d="m16 8 4 4-4 4M20 12H9"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  warning: '<path d="M10.3 4.3 2.9 17.5A2 2 0 0 0 4.6 20.5h14.8a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z"/><path d="M12 10v4M12 17h.01"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5M12 16h.01"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="m3 3 18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  documents: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.5 1.7-2 3-2s2.5.5 3 2M15 10h3M15 14h3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  pencil: '<path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/><path d="m15 5 4 4"/>',
  bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 22h4"/>',
  bag: '<path d="M6 8h12l1 12H5z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.3-9.3M17 6l3 3M14 9l2 2"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  electronics: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
  clothing: '<path d="M20.4 3.5 16 2a4 4 0 0 1-8 0L3.6 3.5a2 2 0 0 0-1.3 2.2l.6 3.5a1 1 0 0 0 1 .8H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.1a1 1 0 0 0 1-.8l.6-3.5a2 2 0 0 0-1.3-2.2z"/>',
  accessories: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M11 3 8 9l4 12 4-12-3-6M2 9h20"/>'
};
// Older names still used by a few lists; they point at the same drawings.
ICONS.audit = ICONS.documents;
ICONS.overview = ICONS.home;
ICONS.cross = ICONS.close;
const OFFICE = {
  name: 'Center for Student Affairs (CSA)',
  place: 'East Building, ground floor, LPU Cavite campus, Governor’s Drive, Brgy. Manggahan, General Trias',
  hours: 'Mon to Fri, 8:00 AM to 5:00 PM',
  email: 'cav-csa@lpu.edu.ph',
  phone: '(046) 481-1414',
  phoneNote: 'Campus directory. Trunk (046) 481-1400 loc. 490. The CSA page also lists (046) 481-1490.'
};
const LOGO = '<img class="logo-img" src="/lyfind-logo.svg?v=229" alt="" width="40" height="40">';
const THEME_KEY = 'lyfind-theme';
function readTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch (err) { /* private mode */ }
  return 'light';
}
function updateQuickThemeButton(btn, theme = readTheme()) {
  if (!btn) return;
  const dark = theme === 'dark';
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
  btn.setAttribute('aria-label', label);
  btn.setAttribute('title', label);
  btn.setAttribute('aria-pressed', String(dark));
  btn.innerHTML = svg(dark ? 'lightTheme' : 'darkTheme');
}
function applyTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = next === 'dark' ? '#141414' : '#f5f5f5';
  try { localStorage.setItem(THEME_KEY, next); } catch (err) { /* private mode */ }
  document.querySelectorAll('[data-action="set-theme"]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.theme === next));
  });
  updateQuickThemeButton(document.querySelector('#quick-tools [data-action="toggle-theme"]'), next);
}
// The only icon helper. Decorative by default (aria-hidden). Size is set by CSS for each place it is used.
function svg(name) {
  return `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ICONS.inventory}</svg>`;
}
const CATEGORY_GROUPS = [
  ['Everyday', [
    ['id', 'School ID'], ['phone', 'Phone'], ['wallets', 'Wallets'], ['keys', 'Keys'],
    ['cards', 'Cards'], ['cash', 'Cash'], ['watch', 'Watch'], ['glasses', 'Glasses'], ['jewelry', 'Jewelry']
  ]],
  ['Bags and clothes', [
    ['bags', 'Bags'], ['clothing', 'Clothing'], ['shoes', 'Shoes'], ['uniform', 'Uniform'], ['accessories', 'Accessories']
  ]],
  ['Devices', [
    ['laptop', 'Laptop'], ['earphones', 'Earphones'], ['charger', 'Charger or cable'],
    ['usb', 'USB drive'], ['calculator', 'Calculator'], ['electronics', 'Electronics']
  ]],
  ['School and other', [
    ['books', 'Books or notebooks'], ['documents', 'Documents'], ['umbrella', 'Umbrella'],
    ['bottle', 'Bottle or tumbler'], ['sports', 'Sports gear'], ['medicine', 'Medicine'], ['other', 'Other']
  ]]
];
const CATEGORIES = CATEGORY_GROUPS.flatMap(group => group[1]);
const PLACE_GROUPS = [
  ['Buildings', [
    'Jose P. Laurel (JPL) Building', 'Sotero H. Laurel (SHL) Building', 'East Building', 'West Building',
    'Academic Resource Center (Library)', 'COECSA Building', 'Laboratory Building (beside COECSA)'
  ]],
  ['Inside COECSA', [
    'COECSA lobby', 'COECSA canteen, ground floor', 'CEA faculty, COECSA 2nd floor',
    'CCS rooms and faculty, COECSA 6th floor', 'COECSA Student Lounge, 10th floor'
  ]],
  ['Around campus', [
    'Chapel of the Sacred Heart of Jesus', 'University Auditorium', 'Student Center (East Building)',
    'Bookstore (East Building)', 'Le Café (SHL, ground floor)', 'Lemongrass (West Building)',
    'JPL rooftop canteen', 'Coffee shop (Academic Resource Center)', 'Gymnasium', 'Covered court',
    'Freedom Park', 'Gate 1', 'Gate 2', 'CSA Office', 'Campus parking', 'Other'
  ]]
];
const PLACES = PLACE_GROUPS.flatMap(group => group[1]);
const TIMES = ['Morning', 'Lunch time', 'Afternoon', 'Evening', 'Not sure'];
const WHERE_NOW = [['with_me', 'I have it with me'], ['security', 'I handed it to a campus guard'], ['left', 'I left it where I found it']];
// One example and one "what makes it yours" hint per kind of item. The form swaps them in when the kind changes.
const CATEGORY_TIPS = {
  id: ['a school ID in a clear case', 'The photo, a sticker, or a crack. Do not type the ID number.'],
  phone: ['a black phone with a cracked corner and a clear case', 'Stickers, cracks, or the lock-screen picture. Do not type a password.'],
  wallets: ['a brown leather wallet with a zipper', 'The lining color or the kinds of cards inside. Do not type card numbers.'],
  keys: ['three keys on a ring with a yellow tag', 'How many keys, the keychain, or any labels.'],
  cards: ['a campus card in a plastic sleeve', 'The color of the sleeve. Do not type the card number.'],
  cash: ['a folded bill inside a small envelope', 'The envelope or a clip. Do not write the amount here if you would rather tell CSA in person.'],
  watch: ['a silver watch with a black strap', 'Engraving, the face, or a scratch.'],
  glasses: ['black eyeglasses in a hard case', 'The case, a missing nose pad, or a crack.'],
  jewelry: ['a thin gold necklace with a small pendant', 'The pendant shape or a clasp mark.'],
  bags: ['a dark green backpack with a front pocket', 'A keychain, patches, a name tag, or what is inside.'],
  clothing: ['a gray hoodie with a white logo', 'Size, tags, stains, or initials.'],
  shoes: ['black rubber shoes with a white sole', 'The size, wear on the sole, or a name inside.'],
  uniform: ['a white school polo with a name tape', 'The tape, a stain, or the size. Do not type the full name if it is private.'],
  accessories: ['a maroon hair clip with a small bow', 'The color, a chip, or what it was attached to.'],
  laptop: ['a silver laptop with a sticker on the lid', 'The sticker, a dent, or the desktop picture. Do not type a password.'],
  earphones: ['white wired earphones in a small pouch', 'The pouch, a bent wire, or one missing tip.'],
  charger: ['a white charging cable with a frayed end', 'The plug type, a knot, or a mark on the brick.'],
  usb: ['a black USB drive on a key ring', 'The cap, a label, or the key ring.'],
  calculator: ['a black scientific calculator', 'A name written inside the cover, or a missing key.'],
  electronics: ['a black power bank with a worn corner', 'Stickers, cracks, or a label.'],
  books: ['a blue notebook with a torn cover', 'Writing on the cover, or a bookmark. Do not type homework answers.'],
  documents: ['a blue folder with printed forms', 'The type of document. Do not type ID numbers here.'],
  umbrella: ['a black umbrella with a wooden handle', 'A broken rib, a tag, or the handle color.'],
  bottle: ['a green tumbler with a straw lid', 'Stickers, a dent, or a name on the bottom.'],
  sports: ['a badminton racket in a black cover', 'The grip tape, a string, or a mark on the frame.'],
  medicine: ['a small labeled medicine pouch', 'The pouch color. Do not type the medicine name if it is private.'],
  other: ['a black umbrella with a wooden handle', 'Anything that makes it different from the same item.']
};
const COLORS = ['Black', 'Blue', 'Brown', 'Gray', 'Green', 'Orange', 'Pink', 'Purple', 'Red', 'White', 'Yellow', 'Gold', 'Silver', 'Multicolor'];
const CATEGORY_ICON = {
  electronics: 'electronics', bags: 'bag', wallets: 'wallet', keys: 'key', documents: 'documents', clothing: 'clothing', accessories: 'accessories', other: 'inventory',
  id: 'id', phone: 'phone', laptop: 'electronics', charger: 'electronics', earphones: 'electronics', usb: 'electronics', calculator: 'electronics',
  umbrella: 'inventory', bottle: 'inventory', books: 'documents', glasses: 'accessories', jewelry: 'accessories', shoes: 'clothing', watch: 'clock',
  cash: 'wallet', cards: 'id', uniform: 'clothing', sports: 'inventory', medicine: 'inventory'
};
const FALLBACK_LABELS = {
  available: 'In the office', under_verification: 'Being checked', released: 'Handed back', unclaimed: 'Holding period ended',
  step1_pending: 'Under review', information_required: 'More information needed', canceled: 'Canceled', step2_pending: 'Office visit next', verified: 'Ready to approve',
  approved: 'Ready to hand over', rejected: 'Not approved', awaiting_turn_in: 'Bring it to the office', received: 'Received at the office',
  suggested: 'Needs a decision', confirmed: 'Waiting for the owner', dismissed: 'Not a match', open: 'Still looking', closed: 'Closed',
  active: 'Active', inactive: 'Inactive'
};
const TONE = {
  released: 'good', closed: 'good', received: 'plain', active: 'good', available: 'plain',
  verified: 'ready', approved: 'ready', confirmed: 'ready',
  rejected: 'bad', dismissed: 'bad', unclaimed: 'bad', inactive: 'bad',
  information_required: 'wait', review_required: 'wait', suggested: 'wait'
};
const STAGES = ['Reported', 'Matched', 'Verified', 'Released'];
const STAGE_ICONS = ['documents', 'match', 'id', 'logout'];
const PAGE_SIZE = 6;

const state = {
  config: {}, user: null, data: {}, view: 'home', screen: 'welcome', authMode: 'signin', signupKind: 'lpu', csrf: '',
  query: '', category: '', page: {}, tab: { items: 'office', office: 'staff', reports: 'lost', claims: 'needs', matches: 'review', lost: 'need', mine: 'open', myclaims: 'invites' },
  intent: null, quick: null, taskKey: null, focusId: null, authBusy: false, pending: null
};
const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const mobileLayout = window.matchMedia('(max-width: 960px)');
let toastTimer, searchTimer, progressTimer, modalReturnFocus, modalClosing = false;
const fileUrls = new Set();
let uploadedFiles = new WeakMap();
const selectedPhotos = new WeakMap();
const draftFiles = new Map();
const draftMemory = new Map();
const DRAFT_PREFIX = 'lyfind-draft-v1:';
const DRAFT_FORMS = new Set(['lost', 'guest-lost', 'found', 'receive', 'claim', 'feedback', 'account']);
const DRAFT_FIELDS = new Set(['category', 'description', 'place', 'place_other', 'date_lost', 'date_found', 'time_lost', 'color', 'brand_choice', 'brand', 'where_now', 'turn_in_deadline', 'unclaimed_after_days', 'guest_email', 'message', 'first_name', 'middle_name', 'last_name', 'suffix', 'phone', 'student_number']);
const PRIVATE_DRAFT_FIELDS = new Set(['private_details', 'identifying_marks', 'details']);

function draftKey(form) {
  if (!state.user?.id || !DRAFT_FORMS.has(form.dataset.form)) return '';
  return DRAFT_PREFIX + JSON.stringify([state.user.id, form.dataset.form, form.dataset.context || '']);
}
function readDraft(key) {
  if (!key) return null;
  let record = draftMemory.get(key);
  try { record ||= JSON.parse(sessionStorage.getItem(key) || 'null'); } catch { /* Tab memory still works. */ }
  if (!record || Date.now() - record.savedAt > 2 * 60 * 60 * 1000) {
    draftMemory.delete(key); draftFiles.delete(key);
    try { sessionStorage.removeItem(key); } catch { /* Storage may be unavailable. */ }
    return null;
  }
  return record;
}
function discardDraft(form) {
  const key = draftKey(form);
  draftMemory.delete(key); draftFiles.delete(key);
  try { sessionStorage.removeItem(key); } catch { /* Storage may be unavailable. */ }
  delete form.dataset.draftPending;
  delete form.dataset.draftDirty;
  form.querySelector('.draft-notice')?.remove();
}
function clearSessionDrafts() {
  draftMemory.clear(); draftFiles.clear();
  try {
    Object.keys(sessionStorage).filter(key => key.startsWith(DRAFT_PREFIX)).forEach(key => sessionStorage.removeItem(key));
  } catch { /* Storage may be unavailable. */ }
}
function draftNotice(form, pending, text) {
  let notice = form.querySelector('.draft-notice');
  if (!notice) {
    notice = document.createElement('div'); notice.className = 'draft-notice';
    (form.querySelector('.modal-body') || form).prepend(notice);
  }
  notice.innerHTML = `<div><strong>${pending ? 'Continue your unfinished form?' : 'Draft kept in this tab'}</strong><p>${esc(text)}</p></div><div class="draft-actions">${pending ? '<button type="button" class="btn secondary sm" data-draft-action="restore">Restore draft</button>' : ''}<button type="button" class="btn secondary sm" data-draft-action="discard">Discard draft</button></div>`;
}
function saveDraft(form) {
  const key = draftKey(form);
  if (!key || !form.dataset.draftDirty || form.dataset.draftRestoring || form.dataset.draftPending || form.dataset.draftSaved === 'true') return;
  const values = {}, privateValues = {}, photos = {};
  for (const input of form.querySelectorAll('input,select,textarea')) {
    if (input.disabled || !input.name || ['password', 'checkbox', 'radio', 'hidden'].includes(input.type)) continue;
    if (DRAFT_FIELDS.has(input.name)) values[input.name] = input.value;
    if (PRIVATE_DRAFT_FIELDS.has(input.name)) privateValues[input.name] = input.value;
    if (input.type === 'file' && input.files?.length) photos[input.name] = [...input.files];
  }
  const record = { savedAt: Date.now(), values, photoNames: Object.values(photos).flat().map(file => file.name) };
  draftMemory.set(key, { ...record, privateValues, submissionId: form.dataset.submissionId });
  draftFiles.set(key, photos);
  let persisted = true;
  try { sessionStorage.setItem(key, JSON.stringify(record)); } catch { persisted = false; }
  draftNotice(form, false, persisted ? 'Text can be recovered for up to two hours. Private ownership details and selected photos stay in memory until this page is refreshed.' : 'Your entries stay available while this page remains open.');
}
function prepareDraft(form) {
  if (!draftKey(form) || form.dataset.draftReady) return;
  form.dataset.draftReady = 'true';
  if (readDraft(draftKey(form))) {
    form.dataset.draftPending = 'true';
    draftNotice(form, true, 'A draft is available for this account. Restore it or start with the fields shown below. After a refresh, reselect photos and private ownership details.');
  }
}
function restoreDraft(form) {
  const key = draftKey(form), record = readDraft(key);
  if (!record) { discardDraft(form); return; }
  form.dataset.draftRestoring = 'true';
  try {
    for (const [name, value] of Object.entries({ ...record.values, ...record.privateValues })) {
      const input = form.elements.namedItem(name);
      if (!input || !('value' in input) || input.type === 'password' || input.type === 'file') continue;
      input.value = value;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    for (const [name, files] of Object.entries(draftFiles.get(key) || {})) {
      const input = form.elements.namedItem(name);
      if (!input || input.type !== 'file') continue;
      const transfer = new DataTransfer(); files.forEach(file => transfer.items.add(file));
      input.files = transfer.files; previewFile(input);
    }
    clearFieldErrors(form);
    if (record.submissionId) form.dataset.submissionId = record.submissionId;
    const missingPhotos = record.photoNames?.length && !Object.keys(draftFiles.get(key) || {}).length;
    draftNotice(form, false, missingPhotos ? 'Text restored. Select your photos again and check dates and details before submitting.' : 'Draft restored. Check dates, photos, and details before submitting.');
  } finally { delete form.dataset.draftRestoring; delete form.dataset.draftPending; form.dataset.draftDirty = 'true'; }
}
document.addEventListener('click', event => {
  const button = event.target.closest?.('[data-draft-action]');
  if (!button) return;
  const form = button.closest('form');
  if (button.dataset.draftAction === 'restore') restoreDraft(form);
  else { discardDraft(form); toast('Draft discarded. The fields shown in this form are unchanged.'); }
});
for (const name of ['input', 'change']) document.addEventListener(name, event => {
  const form = event.target.form;
  if (!form || form.dataset.draftRestoring || !draftKey(form)) return;
  delete form.dataset.draftPending;
  form.dataset.draftDirty = 'true';
  saveDraft(form);
});
window.addEventListener('pagehide', () => document.querySelectorAll('form[data-form]').forEach(saveDraft));

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const arr = key => Array.isArray(state.data[key]) ? state.data[key] : [];
const hasPermission = permission => state.user?.permissions?.includes(permission) === true;
const operational = () => hasPermission('view_inventory');
const administrator = () => hasPermission('manage_staff');
const catName = value => CATEGORIES.find(([key]) => key === value)?.[1] || 'Item';
const catIcon = value => svg(CATEGORY_ICON[value] || 'inventory');
const firstName = name => String(name || 'the owner').trim().split(/\s+/)[0];
const today = () => new Date().toLocaleDateString('en-CA');
function earliestReportDay() {
  const now = new Date();
  const monthIndex = now.getMonth() - 1;
  const probe = new Date(now.getFullYear(), monthIndex, 1);
  const last = new Date(probe.getFullYear(), probe.getMonth() + 1, 0).getDate();
  return new Date(probe.getFullYear(), probe.getMonth(), Math.min(now.getDate(), last)).toLocaleDateString('en-CA');
}
function dateProblem(value) {
  if (!value) return 'Choose a date.';
  if (value > today()) return 'That date is still in the future. Choose today or an earlier day.';
  if (value < earliestReportDay()) return 'That date is more than 1 month ago. Choose a more recent day.';
  return '';
}
const REPORT_DATE_HINT = 'Choose a date from the past month, including today.';
function parseDay(value) {
  if (!value) return null;
  const raw = String(value);
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(...raw.split('-').map((part, index) => Number(part) - (index === 1 ? 1 : 0)))
    : new Date(raw.includes('T') ? raw : raw.replace(' ', 'T') + 'Z');
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
function dayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function dateInfo(value) {
  const parsed = parseDay(value);
  if (!parsed) return null;
  const now = new Date();
  const key = dayKey(parsed);
  const relative = key === dayKey(now) ? 'Today' : key === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)) ? 'Yesterday' : '';
  const weekday = parsed.toLocaleDateString('en-US', { weekday: 'short' });
  const shortDate = parsed.toLocaleDateString('en-US', parsed.getFullYear() === now.getFullYear()
    ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
  return { relative, weekday, shortDate };
}
function dateText(value) {
  const info = dateInfo(value);
  if (!info) return '';
  const core = `${info.weekday}, ${info.shortDate}`;
  return info.relative ? `${info.relative} · ${core}` : core;
}
function dateLine(value, kind, tag = 'p') {
  const info = dateInfo(value);
  if (!info) return `<${tag} class="date-line"><span class="date-kind">${esc(kind)}</span><span class="date-when">Date not set</span></${tag}>`;
  const rel = info.relative ? `<span class="date-rel">${esc(info.relative)}</span>` : '';
  return `<${tag} class="date-line"><span class="date-kind">${esc(kind)}</span>${rel}<span class="date-when">${esc(info.weekday)}, ${esc(info.shortDate)}</span></${tag}>`;
}
function statusMarkup(message, kind) {
  const icon = kind === 'error' ? 'cross' : kind === 'wait' ? 'clock' : 'check';
  return `<span class="status-icon" aria-hidden="true">${svg(icon)}</span><span class="status-text">${esc(message)}</span>`;
}
function toast(message, tone) {
  const el = document.querySelector('#toast');
  const kind = tone === true || tone === 'error' ? 'error' : tone === 'wait' ? 'wait' : 'ok';
  el.innerHTML = `${statusMarkup(message, kind)}<button type="button" class="feedback-dismiss" aria-label="Dismiss notification">${svg('close')}</button>`;
  el.className = `toast visible ${kind}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  clearTimeout(toastTimer);
  const dismiss = () => { clearTimeout(toastTimer); el.classList.remove('visible'); };
  const schedule = () => { clearTimeout(toastTimer); if (kind !== 'error') toastTimer = setTimeout(dismiss, message.length > 80 ? 9000 : 6000); };
  el.querySelector('.feedback-dismiss').onclick = dismiss;
  el.onmouseenter = el.onfocusin = () => clearTimeout(toastTimer);
  el.onmouseleave = () => { if (!el.contains(document.activeElement)) schedule(); };
  el.onfocusout = event => { if (!el.contains(event.relatedTarget) && !el.matches(':hover')) schedule(); };
  schedule();
}
let pending = 0;
function newSubmissionId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
}

function sendUploadRequest(path, options, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    const cleanup = () => options.signal.removeEventListener('abort', abort);
    xhr.open(options.method, path);
    Object.entries(options.headers).forEach(([name, value]) => xhr.setRequestHeader(name, value));
    xhr.upload.onprogress = event => { if (event.lengthComputable) onProgress(Math.round(event.loaded / event.total * 100)); };
    xhr.onload = () => { cleanup(); resolve(new Response(xhr.responseText, { status: xhr.status })); };
    xhr.onerror = () => { cleanup(); reject(new Error('Upload connection interrupted')); };
    xhr.onabort = () => { cleanup(); reject(new Error('Upload cancelled')); };
    options.signal.addEventListener('abort', abort, { once: true });
    if (options.signal.aborted) { cleanup(); reject(new Error('Upload cancelled')); return; }
    xhr.send(options.body);
  });
}
async function api(path, data, onProgress) {
  const requestCsrf = state.csrf;
  const controller = new AbortController();
  const options = { credentials: 'same-origin', headers: {}, signal: controller.signal };
  if (data !== undefined) {
    options.method = 'POST';
    options.headers['Content-Type'] = 'application/json';
    options.headers['X-CSRF-Token'] = requestCsrf;
    options.body = JSON.stringify(data);
  }
  const timeout = setTimeout(() => controller.abort(), data === undefined ? 30000 : 180000);
  pending += 1;
  document.body.classList.add('network-busy');
  document.body.setAttribute('aria-busy', 'true');
  try {
    let response;
    let result;
    try {
      response = onProgress ? await sendUploadRequest(path, options, onProgress) : await fetch(path, options);
      result = await response.json();
    } catch (error) {
      const problem = controller.signal.aborted ? 'The server took too long to respond.'
        : error instanceof SyntaxError ? 'The server sent an unexpected reply.'
        : 'The connection to LyFind was interrupted.';
      const next = data === undefined ? ' Try again.'
        : data.submission_id ? ' Try submitting this form again without changing its details.'
        : ' The outcome is unknown. Check the latest status before submitting again.';
      throw new Error(problem + next, { cause: error });
    }
    if (response.status === 401 && state.user && requestCsrf === state.csrf && !path.startsWith('/api/auth/')) {
      if (modal.open) closeModal();
      resetSession();
      state.screen = 'auth';
      render();
      queueMicrotask(() => boot());
      toast('Your session ended. Sign in to continue.', 'error');
    }
    if (!response.ok || result?.ok !== true || !Object.hasOwn(result, 'data')) {
      const failure = new Error(typeof result?.error === 'string' ? result.error : 'The server could not complete the request.');
      failure.fields = result?.fields || null;
      failure.status = response.status;
      throw failure;
    }
    return result.data;
  } finally {
    clearTimeout(timeout);
    pending -= 1;
    if (pending === 0) {
      document.body.classList.remove('network-busy');
      document.body.classList.add('network-done');
      document.body.setAttribute('aria-busy', 'false');
      clearTimeout(progressTimer);
      progressTimer = setTimeout(() => document.body.classList.remove('network-done'), 400);
    }
  }
}

async function load() {
  const dashboard = await api('/api/dashboard');
  state.data = dashboard;
  document.querySelector('#refresh-error').hidden = true;
  if (state.data.user) state.user = state.data.user;
  render();
  const scan = new URLSearchParams(location.search).get('inventory');
  if (scan) {
    history.replaceState(null, '', location.pathname);
    if (!operational()) toast('CSA staff access is required for inventory records.', 'error');
    else {
      state.view = 'items';
      render();
      showItem(arr('items').find(item => String(item.id) === scan));
    }
  }
  if (state.intent && !operational()) {
    const intent = state.intent;
    state.intent = null;
    if (intent === 'lost') lostForm();
    else if (intent === 'found' && state.user.role !== 'guest') foundForm();
    else if (intent === 'claims') { state.view = 'claims'; render(); }
  }
}
function showStartupError(error, title = 'LyFind did not open') {
  app.innerHTML = `<div class="loading-screen"><h1>${esc(title)}</h1><p role="alert">${esc(error.message)}</p><button class="btn primary" type="button" data-action="reload">Try again</button></div>`;
}

async function refreshDashboard(message) {
  const banner = document.querySelector('#refresh-error');
  try {
    await load();
    return true;
  } catch (error) {
    if (!state.user) return false;
    if (message || banner.hidden) {
      banner.querySelector('p').textContent = `${message ? message + ' ' : ''}The dashboard could not refresh. ${error.message}`;
    }
    banner.hidden = false;
    return false;
  }
}

async function boot() {
  applyTheme(readTheme());
  try {
    state.config = await api('/api/config');
    syncQuickTools();
    state.csrf = state.config.csrf_token || '';
    const session = await api('/api/session');
    state.csrf = session.csrf_token || state.csrf;
    state.user = session.user;
    if (state.user) await load();
    else {
      if (new URLSearchParams(location.search).has('inventory')) state.screen = 'auth';
      render();
    }
  } catch (error) {
    showStartupError(error);
  }
}

function navGroups() {
  const notes = ['updates', 'Notifications', 'notices'];
  const personal = [['account', 'Account', 'user'], ['accessibility', 'Accessibility', 'accessibility']];
  if (operational()) return [
    ['', [['today', 'Dashboard', 'dashboard'], ['lost', 'Lost reports', 'lostReport'], ['items', 'Found items', 'foundBox'], ['matches', 'Matches', 'match'], ['claims', 'Claims', 'claimCheck'], notes, ...(administrator() ? [['office', 'Administration', 'adminAccess']] : [])]],
    ['', personal]
  ];
  return [
    ['', [['home', 'Dashboard', 'dashboard'], ['reports', 'My reports', 'lostReport'], ['claims', 'My claims', 'claimCheck'], notes]],
    ['', personal]
  ];
}
function navItems() {
  return navGroups().flatMap(group => group[1]);
}
function navOn(key) {
  return state.view === key;
}
function navCounts() {
  const read = operational() ? null : readNoticeIds();
  const notes = read ? arr('notifications').filter(note => !read.has(String(note.id))).length : staffInbox().length;
  if (!operational()) {
    const mine = arr('claims').filter(claim => !['released', 'rejected', 'canceled'].includes(claim.status)).length;
    const reports = arr('reports').filter(report => report.status === 'open' && !report.hidden).length;
    return { reports, claims: mine + claimableInvites().filter(match => match.can_claim !== false).length, updates: notes };
  }
  const desk = deskCounts();
  return { lost: desk.need, items: desk.arriving, matches: desk.review, claims: desk.claims, updates: notes };
}
function deskCounts() {
  const need = arr('reports').filter(report => lostWork(report) === 'need').length;
  const arriving = arr('found_reports').filter(report => report.status === 'awaiting_turn_in' && !report.hidden).length;
  const review = arr('matches').filter(primarySuggestion).length;
  const claims = waitingClaims().length;
  return { need, arriving, review, claims, total: need + arriving + review + claims };
}
function deskSteps(active) {
  const n = deskCounts();
  const step = (view, icon, title, count, text) => `<button class="queue-line desk-step${active === view ? ' on' : ''}" type="button" data-nav="${view}" ${active === view ? 'aria-current="step"' : ''}><span class="step-no" aria-hidden="true">${svg(icon)}</span><span class="grow"><strong>${title}</strong><span>${count ? `${count} ${text}` : 'Nothing waiting'}</span></span></button>`;
  const steps = step('lost', 'lostReport', 'Lost reports', n.need, 'awaiting action') + step('items', 'foundBox', 'Found items', n.arriving, 'awaiting arrival') + step('matches', 'match', 'Matches', n.review, 'awaiting review') + step('claims', 'claimCheck', 'Claims', n.claims, 'awaiting review');
  return `<div class="desk-rail"><nav class="desk-steps" aria-label="Desk pages">${steps}</nav><div class="desk-dots" hidden aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>`;
}
// Most urgent first: claims closest to finished, then the ones that have waited longest.
const URGENCY = { approved: 0, verified: 1, step2_pending: 2, step1_pending: 3, information_required: 4 };
function waitingClaims() {
  return arr('claims').filter(claim => claim.status in URGENCY).sort((a, b) => URGENCY[a.status] - URGENCY[b.status] || Number(a.id) - Number(b.id));
}
function doneThisWeek() {
  return arr('claims').filter(claim => claim.status === 'released' && daysAgo(claim.released_at) <= 7).sort((a, b) => String(b.released_at).localeCompare(String(a.released_at)));
}
const QUICK = {
  waiting: { view: 'claims', title: 'Waiting claims', text: 'Claims that still need a check. The ones closest to pickup are listed first.' },
  matches: { view: 'matches', title: 'Matches to review', text: 'Strongest matches first. Approve one to invite the owner.' },
  office: { view: 'items', title: 'In the office', text: 'Items at the CSA office, oldest first.' },
  done: { view: 'claims', title: 'Done this week', text: 'Items handed back in the last 7 days.' }
};
function filterChip(label, count, noun) {
  return `<div class="filter-row"><span class="chip">${svg('check')}<span>Showing: <b>${esc(label)}</b></span><button class="chip-clear" type="button" data-action="clear-quick" aria-label="Clear filter: ${esc(label)}">${svg('close')}<span>Clear</span></button></span><span class="meta">${count} ${noun}${count === 1 ? '' : 's'}</span></div>`;
}
function openQuick(kind) {
  const quick = QUICK[kind];
  if (!quick) return;
  state.view = quick.view;
  state.quick = kind;
  state.query = '';
  state.page = {};
  state.filter = kind === 'office' ? 'available' : '';
  state.category = '';
  if (kind === 'office') state.tab.items = 'office';
  if (kind === 'matches') state.tab.matches = 'review';
  if (kind === 'waiting') state.tab.claims = 'needs';
  closeMenu(false);
  render();
  window.scrollTo(0, 0);
  document.querySelector('.main h1')?.focus();
}
function clearQuick() {
  const was = state.quick;
  state.quick = null;
  state.page = {};
  if (state.view === 'items' || was === 'office') state.filter = '';
  if (was === 'waiting') state.tab.claims = 'needs';
  if (was === 'done') state.tab.claims = 'finished';
  if (was === 'matches') state.tab.matches = 'review';
  render();
  document.querySelector('.main h1')?.focus();
}
function roleLabel(role) {
  return { guest: 'Guest', student: 'Student', professor: 'Professor', staff: 'CSA staff', admin: 'Administrator' }[role] || '';
}
const STATUS_ICONS = {
  review_required: 'alert', hidden_report: 'lock', available: 'inventory', received: 'inventory', under_verification: 'shield', released: 'logout',
  step1_pending: 'documents', information_required: 'messageQuestion', step2_pending: 'pin',
  awaiting_turn_in: 'foundBox', unclaimed: 'clock', approved: 'bag', verified: 'id',
  open: 'looking', suggested: 'match', confirmed: 'mail', closed: 'lock',
  rejected: 'warning', dismissed: 'unlink', canceled: 'circleStop',
  active: 'user', inactive: 'circleStop', pending: 'clock'
};
function recordHeading(title, status) {
  return `<div class="record-heading"><h3>${esc(title)}</h3><span class="record-status">${status}</span></div>`;
}
function badge(row, compact = false) {
  const text = row.status_label || FALLBACK_LABELS[row.status] || 'Update';
  const tone = TONE[row.status] || 'plain';
  const defaultIcon = tone === 'bad' ? 'warning' : tone === 'good' || tone === 'ready' ? 'check' : 'clock';
  const icon = STATUS_ICONS[row.status] || defaultIcon;
  if (compact) {
    return `<span class="status-corner status-visible"><span class="badge ${tone}">${svg(icon)}<span>${esc(text)}</span></span></span>`;
  }
  return `<span class="badge ${tone}">${svg(icon)}<span>${esc(text)}</span></span>`;
}
function trackerModel(source) {
  const claim = source.claim;
  if (claim?.status === 'information_required') return { states: ['done', 'done', 'now', 'later'], line: 'CSA asked for more information. Open your claim to respond.' };
  if (claim?.status === 'canceled') return { states: ['done', 'done', 'stopped', 'later'], line: 'This claim was canceled.' };
  if (claim?.status === 'rejected') {
    return { states: ['done', 'done', 'stopped', 'later'], line: claim.reason ? `Not approved. ${claim.reason}` : 'Not approved. Read the reason, then ask CSA if you can try again.' };
  }
  if (claim?.status === 'released') {
    const when = dateText(claim.released_at);
    return { states: ['done', 'done', 'done', 'done'], line: `Done. This item was handed back${when ? ` on ${when}` : ''}.` };
  }
  let now = 0;
  let line = 'Press Report lost to start.';
  if (claim) {
    if (claim.status === 'approved') { now = 3; line = 'Approved. Bring your ID to the CSA office to pick it up.'; }
    else if (claim.status === 'verified') { now = 3; line = 'Both checks passed. CSA will approve the handover.'; }
    else if (claim.status === 'step2_pending') { now = 2; line = 'Bring your ID to the CSA office.'; }
    else { now = 2; line = 'CSA is reading the answers.'; }
  } else if (source.invite) {
    now = 1;
    line = source.invite.can_claim === false ? (source.invite.eligibility_note || 'This invitation is not open right now.') : 'CSA invited you. Answer a few questions.';
  } else if (source.report) {
    now = source.report.status === 'closed' ? 4 : 1;
    line = source.report.status === 'closed' ? 'This report is closed.' : 'CSA is looking for a match. We will notify you.';
  }
  const states = STAGES.map((_, index) => (index < now ? 'done' : index === now ? 'now' : 'later'));
  return { states, line };
}
function tracker(source, compact, fit) {
  const model = trackerModel(source);
  const items = STAGES.map((stage, index) => {
    const name = index === 1 && source.report?.status === 'open' && !source.invite && !source.claim ? 'Searching' : stage;
    const mode = model.states[index];
    const mark = svg(mode === 'done' ? 'check' : mode === 'stopped' ? 'alert' : name === 'Searching' ? 'looking' : STAGE_ICONS[index]);
    return `<li class="${mode}"${mode === 'now' ? ' aria-current="step"' : ''}><span class="step-name"><span class="mark" aria-hidden="true">${mark}</span><span>${name}</span></span></li>`;
  }).join('');
  return `<ol class="tracker${compact ? ' compact' : ''}${fit ? ' fit' : ''}" tabindex="0" aria-label="Where this item is in the process">${items}</ol>${compact ? '' : nextNote(model.line)}`;
}
function journey() {
  const claims = arr('claims');
  const active = claims.find(claim => !['released', 'rejected', 'canceled'].includes(claim.status));
  if (active) return { claim: active, report: { description: active.report_description || active.item_description, status: 'open' } };
  const invite = arr('matches').find(match => match.status === 'confirmed');
  if (invite) return { invite, report: { description: invite.report_description, status: 'open' } };
  const open = arr('reports').find(report => report.status === 'open');
  if (open) return { report: open };
  const done = claims.find(claim => claim.status === 'released');
  if (done) return { claim: done, report: { description: done.report_description || done.item_description, status: 'closed' } };
  const any = arr('reports')[0];
  return any ? { report: any } : {};
}
function journeyTitle(source) {
  return source.report?.description || source.claim?.report_description || source.invite?.report_description || '';
}
function sourceForReport(report) {
  const related = arr('claims').filter(claim => String(claim.report_id) === String(report.id));
  const invites = arr('matches').filter(match => String(match.report_id) === String(report.id) && match.status === 'confirmed');
  const invite = invites.find(match => match.can_claim !== false) || invites[0];
  const currentClaim = related.find(item => !['rejected', 'canceled'].includes(item.status));
  const claim = currentClaim || (invite && invite.can_claim !== false ? null : related[0]);
  return { report, claim, invite };
}
function button(label, action, id, kind) {
  return `<button class="btn ${kind || ''}" type="button" data-action="${esc(action)}" data-id="${esc(id || '')}">${label}</button>`;
}
function disabledButton(label, why) {
  return `<span class="action-lock"><button class="btn" type="button" disabled title="${esc(why)}">${label}</button><span class="why">${esc(why)}</span></span>`;
}
const ACTIVE_CLAIM = ['step1_pending', 'information_required', 'step2_pending', 'verified', 'approved'];
const CLAIM_EVIDENCE = [
  ['item_photo_id', 'Item photo'],
  ['claimant_photo', 'Claimant photograph'],
  ['id_photo', 'Identification document'],
  ['signature', 'Signature']
];
const STAFF_STEPS = ['Report', 'Match', 'Verify', 'Hand over', 'Done'];
function moreMenu(entries, label = '') {
  const summary = label
    ? `<summary class="btn secondary sm" title="${esc(label)}">${esc(label)}${svg('chevronDown')}</summary>`
    : `<summary class="btn secondary sm icon-only" title="More actions" aria-label="More actions">${svg('more')}</summary>`;
  return `<details class="more${label ? ' named-actions' : ''}">${summary}<div class="more-menu" popover="manual">${entries.map(([label, action, id, danger]) => `<button class="menu-item${danger ? ' danger' : ''}" type="button" data-action="${esc(action)}" data-id="${esc(id || '')}">${label}</button>`).join('')}</div></details>`;
}
function placeMoreMenu(menu) {
  const panel = menu.querySelector('.more-menu');
  const button = menu.querySelector('summary');
  if (!panel || !button) return;
  if (!menu.open) { panel.hidePopover?.(); panel.style.cssText = ''; return; }
  const rail = menu.closest('.card-rail, .table-wrap, .desk-scroll');
  const rect = button.getBoundingClientRect();
  if (rail) {
    const box = rail.getBoundingClientRect();
    if (rect.bottom < box.top + 4 || rect.top > box.bottom - 4) { menu.open = false; return; }
  }
  panel.style.cssText = 'position:fixed;right:auto;bottom:auto;margin:0;visibility:hidden;display:grid;min-width:0;max-width:calc(100vw - 16px);max-height:calc(100dvh - 16px);overflow-y:auto;box-sizing:border-box;';
  panel.showPopover?.();
  const gap = 6;
  const edge = 8;
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  const card = menu.closest('article');
  const next = card?.nextElementSibling;
  const nextTop = next ? next.getBoundingClientRect().top : window.innerHeight;
  const fitsBelow = rect.bottom + gap + height <= Math.min(window.innerHeight - edge, nextTop - gap);
  const top = fitsBelow
    ? rect.bottom + gap
    : Math.max(edge, rect.top - gap - height);
  let left = rect.left;
  if (left + width > window.innerWidth - edge) left = rect.right - width;
  left = Math.max(edge, Math.min(left, window.innerWidth - edge - width));
  panel.style.top = `${top}px`;
  panel.style.left = `${left}px`;
  panel.style.zIndex = '80';
  panel.style.visibility = 'visible';
}
function staffSteps(stage, compact) {
  const items = STAFF_STEPS.map((name, index) => {
    const mode = stage.done || index < stage.index ? 'done' : index === stage.index ? (stage.stopped ? 'stopped' : 'now') : 'later';
    const mark = svg(mode === 'done' ? 'check' : mode === 'stopped' ? 'alert' : index === STAFF_STEPS.length - 1 ? 'flag' : STAGE_ICONS[index]);
    return `<li class="${mode}"${mode === 'now' || mode === 'stopped' ? ' aria-current="step"' : ''}><span class="step-name"><span class="mark" aria-hidden="true">${mark}</span><span>${name}</span></span></li>`;
  }).join('');
  const where = stage.done ? 'All steps done' : `Step ${stage.index + 1} of 5: ${STAFF_STEPS[stage.index]}${stage.stopped ? ' (stopped)' : ''}`;
  return `<ol class="tracker five${compact ? ' compact' : ''}" tabindex="0" aria-label="${where}">${items}</ol>`;
}
function claimStage(claim) {
  if (claim.status === 'released') return { index: 4, done: true };
  if (['rejected', 'canceled'].includes(claim.status)) return { index: 2, stopped: true };
  if (claim.status === 'verified' || claim.status === 'approved') return { index: 3 };
  return { index: 2 };
}
function matchesFor(key, id) {
  return arr('matches').filter(match => String(match[key]) === String(id));
}
function reportStage(report) {
  if (report.status === 'closed') return { index: 4, done: true };
  const claim = arr('claims').find(item => String(item.report_id) === String(report.id) && !['rejected', 'canceled'].includes(item.status));
  if (claim) return claimStage(claim);
  const found = matchesFor('report_id', report.id);
  if (found.some(match => match.status === 'confirmed')) return { index: 2 };
  if (found.some(match => match.status === 'suggested')) return { index: 1 };
  return { index: 0 };
}
function itemStage(item) {
  if (item.status === 'released') return { index: 4, done: true };
  const claim = arr('claims').find(entry => String(entry.item_id) === String(item.id) && ACTIVE_CLAIM.includes(entry.status));
  if (claim) return claimStage(claim);
  const found = matchesFor('item_id', item.id);
  if (found.some(match => match.status === 'confirmed')) return { index: 2 };
  if (found.some(match => match.status === 'suggested')) return { index: 1 };
  return { index: 0 };
}
function stepText(stage) {
  return stage.done ? 'Done' : `Step ${stage.index + 1} of 5: ${STAFF_STEPS[stage.index]}`;
}
function nextForClaim(claim) {
  const consented = Boolean(claim.consent_at || claim.in_person_consent);
  return {
    step1_pending: 'Read the answers and compare them with the private details. Then pass the online check, or reject the claim.',
    information_required: 'Waiting for the claimant to respond.',
    canceled: 'Canceled. Do not hand over the item.',
    step2_pending: consented ? 'Check the owner’s ID and answers in person. Then pass the office check, or reject the claim.' : 'When the owner is at the office, press Start office check.',
    verified: 'Add the three photos, then press Approve handover.',
    approved: 'Give the item to the owner, then press Hand over item.',
    released: 'Done. The report is closed.',
    rejected: 'Rejected. The owner can read the reason.'
  }[claim.status] || '';
}
function staffClaimActions(claim) {
  const more = [];
  let primary = '';
  if (claim.status === 'step1_pending') { primary = button('Pass online check', 'online-pass', claim.id, 'primary'); more.push(['Ask for more information', 'request-claim-info', claim.id], ['Reject', 'online-reject', claim.id, true]); }
  else if (claim.status === 'step2_pending') {
    const consented = Boolean(claim.consent_at || claim.in_person_consent);
    primary = consented ? button('Pass office check', 'inperson-pass', claim.id, 'primary') : button('Start office check', 'consent', claim.id, 'primary');
    more.push(['Reject', 'inperson-reject', claim.id, true]);
  } else if (claim.status === 'verified') primary = button('Approve handover', 'approve', claim.id, 'primary');
  else if (claim.status === 'approved') primary = button('Hand over item', 'release', claim.id, 'primary');
  if (claim.status === 'information_required') more.push(['Reject', 'online-reject', claim.id, true]);
  if (ACTIVE_CLAIM.includes(claim.status)) more.push(['Cancel claim', 'cancel-claim', claim.id, true]);
  more.push(['View item', 'view-item', claim.item_id]);
  return primary + moreMenu(more);
}
function answersText(claim) {
  if (claim.answers && typeof claim.answers === 'object') {
    return Object.entries(claim.answers).map(([key, value]) =>
      key === 'details' ? String(value) : `${key.replaceAll('_', ' ')}: ${value}`).join('\n') || 'No answers yet.';
  }
  return claim.answers || 'No answers yet.';
}
function claimTitle(claim) {
  return operational() ? (claim.item_description || 'Item at the office') : (claim.report_description || claim.item_description || 'Your item');
}
function claimCard(claim) {
  const title = claimTitle(claim);
  const staff = operational();
  const photo = staff && claim.item_photo_id
    ? `<img class="thumb" alt="Photo of the item, visible to staff only" src="/api/files/${encodeURIComponent(claim.item_photo_id)}">`
    : `<span class="item-icon" aria-hidden="true">${catIcon(claim.item_category)}</span>`;
  const reach = staff && claim.claimant_phone ? `<span class="meta">Phone ${esc(claim.claimant_phone)}</span>` : '';
  const who = staff ? `${esc(claim.claimant_name || 'Owner')}${claim.claimant_student_number ? ` (${esc(claim.claimant_student_number)})` : ''} · ${esc(catName(claim.item_category))}` : esc(catName(claim.item_category));
  const focused = state.taskKey === `claim:${claim.id}` ? ' is-focus' : '';
  const evidence = staff ? CLAIM_EVIDENCE.filter(([field]) => claim[field]) : [];
  const requests = (claim.information_requests || []).map(request =>
    `<div class="private-box"><p class="kicker">Additional information requested ${esc(dateText(request.requested_at))}</p><p>${esc(request.prompt)}</p>
    ${request.response ? `<p><strong>Response</strong> ${esc(request.response)}</p>` : ''}</div>`).join('');
  const ownerActions = (claim.status === 'information_required' ? button('Respond to CSA', 'respond-claim-info', claim.id, 'primary') : '')
    + (ACTIVE_CLAIM.includes(claim.status) && claim.status !== 'approved' ? button('Cancel claim', 'cancel-claim', claim.id, 'secondary') : '');
  return `<article class="claim${staff ? ' staff-claim' : ''}${focused}" data-claim="${esc(claim.id)}" id="claim-${esc(claim.id)}">
    <div class="claim-main">${photo}<div class="report-copy">
      ${recordHeading(title, badge(claim))}
      <dl class="claim-summary-facts"><div><dt>Claimant</dt><dd>${esc(claim.claimant_name || 'Not provided')}</dd></div><div><dt>Category</dt><dd>${esc(catName(claim.item_category))}</dd></div><div><dt>Claim reference</dt><dd>${esc(claim.reference || 'Not assigned')}</dd></div></dl>${staff ? reach : ''}
    </div></div>
    ${staff ? nextNote(nextForClaim(claim)) : ''}
    <div class="claim-progress">${staff ? staffSteps(claimStage(claim), true) : tracker({ claim })}</div>
    ${claim.reason ? `<div class="private-box"><span class="kicker">What happened</span><p>${esc(claim.reason)}</p></div>` : ''}
    ${staff ? `<details class="fold claim-evidence"><summary>Private verification evidence</summary>
      <div class="claim-evidence-copy">
        <div><p class="kicker">Ownership answers</p><p class="answers">${esc(answersText(claim))}</p></div>
        ${claim.private_details ? `<div><p class="kicker">Details recorded by CSA</p><p>${esc(claim.private_details)}</p></div>` : ''}
      </div>
      ${evidence.length ? `<div class="claim-evidence-files">${evidence.map(([field, label]) => `<button class="btn secondary" type="button" data-action="view-claim-evidence" data-id="${esc(claim.id)}" data-evidence="${field}" aria-haspopup="dialog">${svg('eye')} View ${label.toLowerCase()}</button>`).join('')}</div>` : ''}
    </details>` : ''}
    ${requests}
    ${claim.consent_at ? `<div class="claim-office-check">${svg('calendar')}<div><span>Office check started</span><time datetime="${esc(claim.consent_at)}">${esc(dateText(claim.consent_at))}</time></div></div>` : ''}
    ${staff ? `<div class="claim-actions">${staffClaimActions(claim)}</div>` : ownerActions ? `<div class="claim-actions">${ownerActions}</div>` : ''}
  </article>`;
}
function srHeading(text) {
  return `<h2 class="sr-only">${esc(text)}</h2>`;
}
function pageHead(title, text, actions) {
  return `<header class="page-head"><div class="page-copy"><h1 tabindex="-1">${title}</h1>${text ? `<p>${text}</p>` : ''}</div><div class="page-actions">${actions || ''}</div></header>`;
}
function empty(title, text, icon, actions, showHelp = true) {
  return `<div class="empty"><span class="empty-icon" aria-hidden="true">${svg(icon || 'inventory')}</span><h3>${title}</h3><p class="muted">${text}</p>${actions ? `<div class="empty-actions">${actions}</div>` : ''}${showHelp ? '<p class="empty-help">Not sure what to do? <button class="link-button" type="button" data-action="go-help">Open Help</button></p>' : ''}</div>`;
}
function navButton(label, view, kind, navTab) {
  const tab = navTab ? ` data-nav-tab="${esc(navTab)}"` : '';
  return `<button class="btn ${kind || 'secondary'}" type="button" data-nav="${view}"${tab}>${label}</button>`;
}
function daysAgo(value) {
  if (!value) return Infinity;
  const raw = String(value);
  const parsed = new Date(raw.includes('T') ? raw : raw.replace(' ', 'T') + 'Z');
  return Number.isNaN(parsed.getTime()) ? Infinity : (Date.now() - parsed.getTime()) / 86400000;
}
function officeInfo() {
  const row = (icon, label, value) => `<li><span class="icon-tile sm">${svg(icon)}</span><div><span class="lbl">${label}</span><span class="val">${value}</span></div></li>`;
  return `<ul class="info-list">${row('pin', 'Where', esc(`${OFFICE.name}, ${OFFICE.place}`))}${row('clock', 'Hours', esc(OFFICE.hours))}${row('mail', 'CSA email', `<a href="mailto:${esc(OFFICE.email)}">${esc(OFFICE.email)}</a>`)}${row('phone', 'CSA phone', `<a href="tel:${esc(OFFICE.phone.replace(/[^\d+]/g, ''))}">${esc(OFFICE.phone)}</a><span class="val-note">${esc(OFFICE.phoneNote)}</span>`)}</ul>`;
}
function tabs(group, items) {
  return `<div class="tabs" role="tablist" aria-label="Filter ${esc(group === 'myclaims' ? 'my claims' : group)}">${items.map(([key, label, count]) => {
    const on = state.tab[group] === key;
    const n = Number(count);
    const badge = Number.isFinite(n) ? `<span class="tab-count">${n}</span>` : '';
    return `<button class="tab" type="button" role="tab" data-tab-group="${group}" data-tab-value="${key}" aria-selected="${on}" tabindex="${on ? 0 : -1}">${label}${badge}</button>`;
  }).join('')}</div>`;
}
function categoryOptions(selected, blank) {
  const current = selected || '';
  const head = `<option value="" ${current ? '' : 'selected'}>${esc(blank)}</option>`;
  const groups = CATEGORY_GROUPS.map(([name, items]) => `<optgroup label="${esc(name)}">${items.map(([key, text]) => `<option value="${esc(key)}" ${key === current ? 'selected' : ''}>${esc(text)}</option>`).join('')}</optgroup>`).join('');
  return head + groups;
}
function categorySelect() {
  return `<label class="search-box">Category<select data-list-filter="category" aria-label="Filter by category">${categoryOptions(state.category, 'All categories')}</select></label>`;
}
function inCategory(row) {
  return !state.category || row.category === state.category;
}
function listSummary(text) {
  return `<p class="list-summary">${text}</p>`;
}
function newestFirst(list) {
  return [...list].sort((a, b) => Number(b.id) - Number(a.id));
}
function searchBox(label, placeholder) {
  return `<label class="search-box">${label}<input class="search-input" value="${esc(state.query)}" placeholder="${esc(placeholder)}" aria-label="${esc(label)}"></label>`;
}
function pageOf(list, key, size) {
  size = size || PAGE_SIZE;
  const pages = Math.max(1, Math.ceil(list.length / size));
  const page = Math.min(state.page[key] || 1, pages);
  state.page[key] = page;
  const start = (page - 1) * size;
  return { rows: list.slice(start, start + size), page, pages, total: list.length, size, from: list.length ? start + 1 : 0, to: Math.min(start + size, list.length) };
}
function pager(key, info) {
  if (info.total <= (info.size || PAGE_SIZE)) return '';
  const atStart = info.page <= 1;
  const atEnd = info.page >= info.pages;
  return `<nav class="pager" aria-label="Pages"><button class="btn" type="button" data-page-key="${key}" data-dir="-1" ${atStart ? 'disabled title="You are on the first page"' : ''}>Previous</button><span>Showing ${info.from}–${info.to} of ${info.total}</span><button class="btn" type="button" data-page-key="${key}" data-dir="1" ${atEnd ? 'disabled title="You are on the last page"' : ''}>Next</button></nav>`;
}
function hit(parts) {
  if (!state.query) return true;
  return parts.join(' ').toLowerCase().includes(state.query.toLowerCase());
}

function aiStatus() {
  const action = arguments[0];
  const info = state.data.matching_status || {};
  const on = Boolean(info.ready);
  const line = on
    ? 'Matching runs on this computer with DINOv2 and CLIP. Photos never leave the server.'
    : `No model is loaded. Matches use color, brand, place, date, and owner-only marks. ${esc(info.reason || '')}`.trim();
  return `<section class="ai-card ${on ? 'on' : 'off'}" aria-label="AI matching status"><span class="icon-tile sm" aria-hidden="true">${svg('spark')}</span><div><p class="kicker">AI-assisted matching</p><h2 class="h3-size">AI is ${on ? 'on' : 'off'}</h2><p class="meta">${line}</p></div>${action || ''}</section>`;
}
function personLine() {
  const user = state.user || {};
  const name = String(user.name || 'there').trim();
  const number = String(user.student_number || '').trim();
  const role = administrator() ? 'Administrator' : operational() ? 'CSA staff' : user.role === 'professor' ? 'Professor' : user.role === 'guest' ? 'Guest' : 'Student';
  return { name, meta: user.role === 'professor' ? role : number || role };
}
function dayGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return ['Good morning', 'sun'];
  if (hour < 18) return ['Good afternoon', 'sun'];
  return ['Good evening', 'moon'];
}
function greetCard() {
  const [hello] = dayGreeting();
  const { name } = personLine();
  const givenName = name.replace(/^(?:(?:prof|dr|mr|mrs|ms)\.?\s+)+/i, '').split(/\s+/)[0].replace(/[.!?]+$/, '');
  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  return `<section class="greet desk-head owner-welcome" aria-label="${esc(hello)}"><div class="greet-copy"><h1 class="greet-hello">${hello}, ${esc(givenName)}.</h1><p class="welcome-caption">Lost something or found an item? Start a report here.</p></div><div class="greet-side"><p class="greet-date">${esc(date)}</p><span class="welcome-office">${svg('pin')} CSA office: East Building, ground floor</span></div></section>`;
}
function kpi(view, icon, label, count, hint, navTab) {
  const tab = navTab ? ` data-nav-tab="${esc(navTab)}"` : '';
  return `<button class="stat stat-link${count ? '' : ' is-zero'}" type="button" data-nav="${view}"${tab}><span class="stat-icon" aria-hidden="true">${svg(icon)}</span><div><span>${label}</span><strong>${count}</strong><small>${hint}</small></div><span class="stat-arrow" aria-hidden="true">${svg('arrow')}</span></button>`;
}
function staffSearchHits() {
  const rows = [];
  const push = (title, meta, view, id) => rows.push({ title, meta, view, id });
  arr('reports').forEach(report => {
    if (hit([report.description, report.owner_name, report.place, report.category, catName(report.category)])) push(report.description, `${report.owner_name || 'Owner'} · Lost report · ${report.place || ''}`, 'lost', report.id);
  });
  arr('items').forEach(item => {
    if (hit([item.description, item.place, item.color, item.brand, item.finder_name, catName(item.category)])) push(item.description, `${item.place || 'Office'} · Found item`, 'items', item.id);
  });
  arr('matches').forEach(match => {
    if (hit([match.item_description, match.report_description, match.owner_name, catName(match.category)])) push(match.item_description || 'Match', `${match.owner_name || 'Owner'} · Match`, 'matches', match.id);
  });
  arr('claims').forEach(claim => {
    if (hit([claim.item_description, claim.report_description, claim.claimant_name, claim.claimant_student_number, claim.reference])) push(claimTitle(claim), `${claim.claimant_name || 'Owner'} · Claim`, 'claims', claim.id);
  });
  return rows.slice(0, 12);
}
function searchOpen(label, row) {
  return `<button class="btn secondary sm" type="button" data-action="search-open" data-kind="${esc(row.view)}" data-id="${esc(row.id)}" aria-label="${esc(label + ': ' + row.title)}">${esc(label)}</button>`;
}
function cardSlide(grid, extra) {
  return `<div class="card-slide"><div class="card-rail">${grid}</div>${extra || ''}</div>`;
}
function deskRecord(icon, title, meta, action, id, status = '', detail = '') {
  return `<div class="desk-record${status ? ' has-status' : ''}"><button class="list-row desk-row" type="button" data-action="${esc(action)}" data-id="${esc(id)}"><span class="icon-tile sm" aria-hidden="true">${icon}</span><span class="grow"><strong>${esc(title)}</strong><span class="meta">${esc(meta)}</span>${detail}</span></button>${status}</div>`;
}
function deskColumn(id, title, rows, view, count, opts) {
  opts = opts || {};
  const n = Number(count) || 0;
  const mark = n ? `<span class="tab-count">${n}</span>` : '';
  const icon = opts.icon ? `<span class="icon-tile sm" aria-hidden="true">${svg(opts.icon)}</span>` : '';
  const content = rows.length ? `<div class="list">${rows.join('')}</div>` : empty(...(opts.empty || ['Nothing waiting', 'New items for this queue will appear here.', 'inventory']));
  const body = `<div class="desk-list-window"><div class="desk-scroll" id="${id}-scroll" role="region" aria-labelledby="${id}" tabindex="0">${content}</div><div class="queue-scroll-controls" aria-label="Scroll ${esc(title)}"><button type="button" data-action="queue-scroll-up" aria-controls="${id}-scroll" aria-label="Scroll ${esc(title)} up">${svg('chevronDown')}</button><span class="desk-scroll-track" aria-hidden="true"><i></i></span><button type="button" data-action="queue-scroll-down" aria-controls="${id}-scroll" aria-label="Scroll ${esc(title)} down">${svg('chevronDown')}</button></div></div>`;
  const all = rows.length ? (opts.viewAll != null ? opts.viewAll : navButton('View all', view, 'secondary sm')) : '';
  return `<section class="card desk-col${rows.length ? '' : ' is-empty'}" aria-labelledby="${id}"><div class="card-head"><h2 id="${id}">${icon}${title}${mark}</h2>${all}</div>${body}</section>`;
}
function deskLead(desk) {
  return desk.total ? '' : '<p class="greet-lead">Nothing is waiting.</p>';
}
function pageFor(list, id) {
  return Math.floor(Math.max(0, list.findIndex(row => String(row.id) === String(id))) / PAGE_SIZE) + 1;
}
function openLostRow(id) {
  state.view = 'lost';
  state.tab.lost = 'need';
  state.query = '';
  state.category = '';
  state.quick = null;
  state.filter = '';
  state.page = {};
  state.page.lost = pageFor(sortLost(arr('reports').filter(report => lostWork(report) === 'need')), id);
  state.focusId = `lost-${id}`;
  closeMenu(false);
  render();
}
function openFoundRow(id) {
  state.view = 'items';
  state.tab.items = 'waiting';
  state.query = '';
  state.category = '';
  state.quick = null;
  state.filter = '';
  state.page = {};
  state.page.items = pageFor(newestFirst(arr('found_reports').filter(report => report.status === 'awaiting_turn_in')), id);
  state.focusId = `found-${id}`;
  closeMenu(false);
  render();
}
function openMatchRow(id) {
  state.view = 'matches';
  const lower = arr('matches').find(match => String(match.id) === String(id))?.level === 'lower';
  state.tab.matches = lower ? 'lower' : 'review';
  state.query = '';
  state.category = '';
  state.quick = null;
  state.filter = '';
  state.page = {};
  const pool = arr('matches').filter(match => match.status === 'suggested' && (match.level === 'lower') === lower).sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0) || Number(b.id) - Number(a.id));
  state.page.matches = pageFor(pool, id);
  state.focusId = `match-${id}`;
  closeMenu(false);
  render();
}
const ACTIVITY_RANGES = {
  days: { label: 'Last 7 days', buckets: 7 },
  weeks: { label: 'Last 4 weeks', buckets: 4 },
  months: { label: 'Last 6 months', buckets: 6 },
  years: { label: 'Last 5 years', buckets: 5 }
};

function activityPeriods(now, range) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  const starts = Array.from({ length: ACTIVITY_RANGES[range].buckets }, (_, index) => {
    const offset = index - ACTIVITY_RANGES[range].buckets + 1;
    if (range === 'years') return new Date(year + offset, 0, 1);
    if (range === 'months') return new Date(year, month + offset, 1);
    return new Date(year, month, day + (range === 'weeks' ? offset * 7 - 6 : offset));
  });
  const short = (date, options) => date.toLocaleDateString('en-US', options);
  return starts.map((start, index) => {
    const end = starts[index + 1] || new Date(year, month, day + 1);
    const last = new Date(end.getTime() - 1);
    const stamp = date => short(date, { month: 'short', day: 'numeric', year: 'numeric' });
    const numericDate = date => `${date.getMonth() + 1}/${date.getDate()}`;
    const labels = {
      days: [short(start, { weekday: 'short' }), numericDate(start)],
      weeks: [numericDate(start), numericDate(last)],
      months: [short(start, { month: 'short' }), start.getFullYear()],
      years: [start.getFullYear()]
    };
    const label = range === 'days' ? stamp(start) : `${stamp(start)} – ${stamp(last)}`;
    return { start, end, label, labels: labels[range], counts: [0, 0, 0] };
  });
}

function deskActivity() {
  const series = [
    ['reports', 'created_at', 'Lost reports'],
    ['items', 'received_at', 'Items received'],
    ['claims', 'released_at', 'Items returned']
  ];
  const range = state.activityRange || 'days';
  const periods = activityPeriods(new Date(), range);
  series.forEach(([collection, field], index) => {
    arr(collection).forEach(record => {
      const date = parseDay(record[field]);
      const period = date && periods.find(({ start, end }) => date >= start && date < end);
      if (period) period.counts[index] += 1;
    });
  });
  const totals = periods.map(period => period.counts.reduce((sum, count) => sum + count, 0));
  const rawPeak = Math.max(5, ...totals);
  const magnitude = 10 ** Math.floor(Math.log10(rawPeak));
  const tick = Math.max(1, Math.ceil(rawPeak / 5 / magnitude) * magnitude);
  const peak = tick * 5;
  const selected = totals.findLastIndex(total => total > 0);
  const initialDay = selected < 0 ? periods.length - 1 : selected;
  const summaries = periods.map(({ counts, label }) =>
    `${label} · ${series.map(([, , name], index) => `${name} ${counts[index]}`).join(' · ')}`);
  const columns = periods.map(({ labels, counts }, index) => {
    const bars = counts.map((count, seriesIndex) => count
      ? `<span class="activity-segment activity-series-${seriesIndex}" style="flex-grow:${count}"></span>` : '').join('');
    return `<button type="button" class="activity-day" data-action="activity-day" data-summary="${esc(summaries[index])}" data-counts="${counts.join(',')}" aria-label="${esc(summaries[index])}" title="${esc(summaries[index])}" aria-pressed="${index === initialDay}">
      <span class="activity-track" aria-hidden="true">${bars ? `<span class="activity-bar" style="height:${totals[index] / peak * 100}%">${bars}</span>` : '<span class="activity-zero"></span>'}</span>
      <span class="activity-day-label" aria-hidden="true">${labels.map(label => `<span>${label}</span>`).join('')}</span>
    </button>`;
  }).join('');
  const options = Object.entries(ACTIVITY_RANGES).map(([key, { label }]) =>
    `<option value="${key}"${key === range ? ' selected' : ''}>${label}</option>`).join('');
  const legend = series.map(([, , label], index) => `<li><span class="activity-key activity-series-${index}" aria-hidden="true"></span><span>${label}</span><strong data-activity-count>${periods[initialDay].counts[index]}</strong></li>`).join('');
  const wavePaths = series.map(([, , label], seriesIndex) => {
    const points = periods.map((period, i) => [20 + i * 560 / Math.max(1, periods.length - 1), 150 - period.counts[seriesIndex] / peak * 136]);
    let path = `M ${points[0].join(' ')}`;
    points.slice(1).forEach(([x, y], i) => {
      const [px, py] = points[i];
      const middle = (px + x) / 2;
      path += ` C ${middle} ${py}, ${middle} ${y}, ${x} ${y}`;
    });
    return `<path class="wave-line wave-${seriesIndex}" d="${path}" fill="none" stroke-width="3" vector-effect="non-scaling-stroke"><title>${label}</title></path>${points.map(([x,y]) => `<circle class="wave-dot wave-${seriesIndex}" cx="${x}" cy="${y}" r="3"/>`).join('')}`;
  }).join('');
  const wave = `<svg class="activity-wave" viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label="Activity trends. Choose a date below to read its exact counts.">${Array.from({length:6},(_,i)=>14+i*136/5).map(y => `<path d="M 20 ${y} H 580" class="wave-grid"/>`).join('')}${wavePaths}</svg>`;
  return `<section class="card desk-col desk-activity" aria-labelledby="desk-activity-title">
    <div class="activity-head"><h2 id="desk-activity-title">Desk activity</h2><span class="activity-range-wrap"><select class="activity-range" id="activity-range" aria-label="Desk activity date range">${options}</select><span class="activity-range-chevron" aria-hidden="true">${svg('chevronDown')}</span></span></div>
    <div class="activity-plot"><div class="activity-axis" aria-hidden="true">${[5,4,3,2,1,0].map(n => `<span>${n * tick}</span>`).join('')}</div><div class="wave-content">${wave}<div class="activity-columns" style="--activity-columns:${periods.length}" role="group" aria-label="Activity by period">${columns}</div></div></div>
    <p class="sr-only" data-activity-summary aria-live="polite">${esc(summaries[initialDay])}</p>
    <ul class="activity-legend">${legend}</ul>
  </section>`;
}
const STAFF_WIDGETS = [['summary', 'At a glance'], ['activity', 'Desk activity'], ['lost', 'Lost reports to review'], ['received', 'Recently received items'], ['matches', 'Matches to review'], ['claims', 'Claims to review'], ['arrival', 'Items awaiting arrival'], ['pickup', 'Ready for pickup'], ['returned', 'Recently returned'], ['responses', 'Claimant replies']];
const OWNER_WIDGETS = [['summary', 'Overview numbers'], ['progress', 'Latest report progress'], ['reports', 'Your reports'], ['claims', 'Your claims']];
function widgetCatalog() { return operational() ? STAFF_WIDGETS : OWNER_WIDGETS; }
function widgetStorageKey() { return `lyfind-widgets-v1:${state.user.id || state.user.email}:${state.user.role}`; }
function widgetPreferences() {
  if (!operational()) return OWNER_WIDGETS.map(([id]) => ({ id, visible: true }));
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(widgetStorageKey()) || '[]'); } catch (_) {}
  if (!Array.isArray(saved)) saved = [];
  const catalog = widgetCatalog();
  // Older saved layouts predate the summary widget; introduce it above the queues.
  if (operational() && saved.length && !saved.some(row => row?.id === 'summary')) saved.unshift({ id: 'summary', visible: true });
  const seen = new Set();
  return [...saved, ...catalog.map(([id]) => ({ id, visible: true }))].filter(row => {
    if (!row || !catalog.some(([id]) => id === row.id) || seen.has(row.id)) return false;
    seen.add(row.id); return true;
  }).map(row => ({ id: row.id, visible: row.visible !== false }));
}
function dashboardWidgets(content) {
  const visible = widgetPreferences().filter(row => row.visible && content[row.id]);
  if (!visible.length) return `<section class="card"><h2>Your dashboard, your way</h2><p class="muted">No widgets are showing. Choose the sections you want to see.</p>${button('Add widgets', 'customize-widgets', '', 'secondary')}</section>`;
  return `<div class="${operational() ? 'desk-board' : 'grid-2 owner-widget-layout'}">${visible.map(row => content[row.id]).join('')}</div>`;
}
function customizeWidgets() {
  if (!operational()) return;
  const rows = widgetPreferences();
  openModal(`<div class="modal-head"><div><h2 id="modal-title">Customize widgets</h2><p>Show or hide cards with the switches. Use the arrows to change their order. Changes apply immediately and save for your account on this browser.</p></div><button class="icon-button" data-action="close-modal" aria-label="Close">${svg('close')}</button></div><div class="widget-settings modal-body" tabindex="-1">${rows.map((row, i) => `<div class="widget-setting"><button class="widget-visibility" data-action="widget-toggle" data-id="${row.id}" role="switch" aria-checked="${row.visible}"><span class="widget-check" aria-hidden="true">${row.visible ? svg('check') : ''}</span>${esc(widgetCatalog().find(([id]) => id === row.id)[1])}</button><div class="widget-move"><button class="btn secondary sm" data-action="widget-up" data-id="${row.id}" aria-label="Move ${esc(widgetCatalog().find(([id]) => id === row.id)[1])} up" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn secondary sm" data-action="widget-down" data-id="${row.id}" aria-label="Move ${esc(widgetCatalog().find(([id]) => id === row.id)[1])} down" ${i === rows.length - 1 ? 'disabled' : ''}>↓</button></div></div>`).join('')}</div><div class="modal-actions"><button class="btn secondary" data-action="widget-reset">Restore default</button><button class="btn primary" data-action="close-modal">Done</button></div>`);
}
function renderToday() {
  if (state.query.trim()) {
    const hits = staffSearchHits();
    const labels = { lost: 'Open report', items: 'Open item', matches: 'Open match', claims: 'Open claim' };
    const list = hits.map(row => `<div class="list-row"><div class="grow"><strong>${esc(row.title)}</strong><p class="meta">${esc(row.meta)}</p></div>${searchOpen(labels[row.view], row)}</div>`).join('');
    return `<div class="page-stack">${pageHead('Search', `Results for “${esc(state.query.trim())}” across lost reports, found items, matches, and claims.`)}<section class="card">${list || empty('No results', 'Try the item name, the owner’s name, or the place.', 'search')}</section></div>`;
  }
  const desk = deskCounts();
  const waiting = waitingClaims();
  const pickups = waiting.filter(claim => claim.status === 'approved');
  const checks = waiting.filter(claim => !['approved', 'information_required'].includes(claim.status));
  const responses = waiting.filter(claim => claim.status === 'information_required');
  const received = newestFirst(arr('items').filter(item =>
    ['available', 'under_verification'].includes(item.status) && daysAgo(item.received_at) <= 7));
  const suggestions = arr('matches').filter(primarySuggestion);
  const needed = sortLost(arr('reports').filter(report => lostWork(report) === 'need'));
  const arriving = arr('found_reports').filter(report => report.status === 'awaiting_turn_in' && !report.hidden);
  const visibleStatus = row => `<span class="desk-status-visible">${badge(row)}</span>`;
  const lostRows = needed.map(report => deskRecord(catIcon(report.category), report.description, `${report.owner_name || 'Owner'} · ${report.place || 'Campus'}`, 'open-lost', report.id,
    report.flagged ? visibleStatus({ status: 'review_required', status_label: 'Needs a check' }) : staffReportBadge(report, true)));
  const foundRows = arriving.map(report => deskRecord(catIcon(report.category), report.description, report.place || 'Campus', 'open-found', report.id, badge(report, true)));
  const matchRows = suggestions.map(match => deskRecord(catIcon(match.category), match.item_description || 'Item', `${match.owner_name || 'Owner'} · ${matchLabel(match)}`, 'open-match', match.id, visibleStatus({ status: 'suggested' })));
  const claimRow = claim => deskRecord(catIcon(claim.item_category), claimTitle(claim), claim.claimant_name || 'Owner', 'open-claim', claim.id,
    claim.status === 'information_required' ? badge(claim, true) : visibleStatus(claim));
  const receivedRows = received.map(item => deskRecord(catIcon(item.category), item.description, dateText(item.received_at), 'open-item', item.id, badge(item, true)));
  const returned = doneThisWeek();
  const returnedRows = returned.map(claim => deskRecord(catIcon(claim.item_category), claimTitle(claim), `${claim.claimant_name || 'Owner'} · ${dateText(claim.released_at)}`, 'open-claim', claim.id, badge(claim, true)));
  const returnedCard = deskColumn('ret-h', 'Items returned in the last 7 days', returnedRows, '', returned.length, {
    empty: ['No items returned', 'Items returned in the last 7 days appear here.', 'returnItem'],
    viewAll: returned.length ? '<button class="btn secondary sm" type="button" data-quick="done">View all</button>' : ''
  });
  const actions = `<div class="desk-queue-actions">${button('Receive item', 'receive', '', 'primary')}${button('File a guest report', 'guest-lost', '', 'secondary')}</div>`;
  const queues = [
    deskColumn('lost-h', 'Lost reports to review', lostRows, 'lost', desk.need, { empty: ['No reports to review', 'Lost reports that need staff action will appear here.', 'lostReport'] }),
    deskColumn('received-h', 'Recently received items', receivedRows, 'items', received.length, {
      empty: ['No items received this week', 'New items received by CSA will appear here.', 'inventory'],
      viewAll: navButton('View inventory', 'items', 'secondary sm', 'items:office')
    }),
    deskColumn('match-h', 'Matches to review', matchRows, 'matches', suggestions.length, { empty: ['No matches to review', 'Suggestions that need a decision will appear here.', 'match'] }),
    deskColumn('todo-h', 'Claims to review', checks.map(claimRow), 'claims', checks.length, { empty: ['No claims to review', 'New ownership claims will appear here.', 'claimCheck'] }),
    deskColumn('item-h', 'Items awaiting arrival', foundRows, 'items', desk.arriving, {
      empty: ['No items awaiting arrival', 'Found reports appear here until the item reaches CSA.', 'foundBox'],
      viewAll: navButton('View all', 'items', 'secondary sm', 'items:waiting')
    }),
    deskColumn('pickup-h', 'Ready for pickup', pickups.map(claimRow), 'claims', pickups.length, { empty: ['No pickups waiting', 'Items approved for handover at the CSA office will appear here.', 'id'] }),
    returnedCard,
    ...(responses.length ? [deskColumn('response-h', 'Waiting for a claimant reply', responses.map(claimRow), 'claims', responses.length)] : [])
  ];
  const widgets = { activity: deskActivity() };
  STAFF_WIDGETS.slice(2).forEach(([id], index) => { widgets[id] = queues[index] || ''; });
  widgets.summary = `<div class="stats desk-overview" role="group" aria-label="Work at a glance">${kpi('lost', 'lostReport', 'Reports to review', desk.need, 'Awaiting staff review', 'lost:need')}${kpi('matches', 'match', 'Matches to review', suggestions.length, 'Ready for a decision')}${kpi('claims', 'claimCheck', 'Claims to review', checks.length, 'Ownership checks')}${kpi('claims', 'bag', 'Ready for pickup', pickups.length, 'Approved for handover')}</div>`;
  return `<div class="page-stack desk-home"><div class="workspace-heading"><div><h1>Dashboard</h1><p class="muted">Review reports, manage items, and keep returns moving.</p></div><div class="desk-queue-actions">${button('Receive item', 'receive', '', 'primary')}${button('File a guest report', 'guest-lost', '', 'secondary')}</div></div>${deskLead(desk)}${dashboardWidgets(widgets)}<div class="dashboard-layout-tools">${button(svg('dashboard') + ' Customize widgets', 'customize-widgets', '', 'secondary sm')}</div></div>`;
}
function actionText(action) {
  const text = String(action || '').replaceAll('_', ' ').toLowerCase();
  const words = { 'step1 passed': 'Online check approved', 'step2 passed': 'Office check approved', 'in person consent recorded': 'Office check started', 'item released': 'Item handed over', 'matching run': 'Matches found', 'ai unavailable': 'AI was off, typed details used', 'user blocked': 'Account blocked', 'user unblocked': 'Account unblocked', 'report hidden': 'Report hidden', 'report restored': 'Report shown again', 'report checked': 'Guest report checked', 'roster added': 'Allowed email added', 'roster on': 'Allowed email switched on', 'roster off': 'Allowed email switched off', 'roster removed': 'Allowed email removed', 'roster imported': 'Allowed emails imported', 'password changed': 'Password changed', 'password set': 'Password changed by an administrator', 'profile updated': 'Profile updated', 'account profile updated': 'Account profile corrected', 'account sessions ended': 'Account signed out on all devices' };
  return words[text] || text.replace(/^./, ch => ch.toUpperCase()).replace(/^Ai /, 'AI ');
}
function claimableInvites() {
  const claims = arr('claims');
  return arr('matches').filter(match => match.status === 'confirmed' && !claims.some(claim => String(claim.item_id) === String(match.item_id) && String(claim.report_id) === String(match.report_id) && !['rejected', 'canceled'].includes(claim.status)));
}
function renderHome() {
  const source = journey();
  const title = journeyTitle(source);
  const guest = state.user.role === 'guest';
  const reports = arr('reports');
  const claims = arr('claims');
  const invites = arr('matches').filter(match => match.status === 'confirmed').length;
  const openCount = reports.filter(report => report.status === 'open').length;
  const waitingInvites = claimableInvites().length;
  const inProgress = claims.filter(claim => !['released', 'rejected', 'canceled'].includes(claim.status)).length;
  const returnedCount = claims.filter(claim => claim.status === 'released').length;
  const tiles = `<div class="stats" role="group" aria-label="Your summary">${kpi('reports', 'documents', 'Open reports', openCount, openCount ? 'Being looked for' : 'None open')}${kpi('claims', 'match', 'Invitations', waitingInvites, waitingInvites ? 'Answer questions to claim' : 'None yet', 'myclaims:invites')}${kpi('claims', 'claimCheck', 'Claims', inProgress, inProgress ? 'Bring your ID when asked' : 'None in progress', 'myclaims:progress')}${kpi('claims', 'check', 'Returned', returnedCount, returnedCount ? 'Already handed back' : 'None handed back', 'myclaims:returned')}</div>`;
  const hello = `${greetCard()}<div class="desk-queue-head"><h2 class="desk-section-title">Overview</h2><div class="desk-queue-actions">${button("Report lost", "lost", "", "primary")}${button("Report found", "found", "", "secondary")}</div></div>`;
  const actionNeeded = claims.find(claim => claim.status === 'information_required')
    || claims.find(claim => claim.status === 'approved');
  const invitation = claimableInvites().find(match => match.can_claim !== false);
  const nextLine = actionNeeded?.status === 'information_required' ? 'CSA requested more information.'
    : actionNeeded?.status === 'approved' ? 'Your item is ready for pickup.' : 'CSA found a possible match.';
  const attention = (actionNeeded || invitation) ? `<section class="home-attention" aria-label="Action needed"><div><strong>${nextLine}</strong><p>${esc(actionNeeded ? claimTitle(actionNeeded) : invitation.report_description)}</p></div>${actionNeeded ? button(actionNeeded.status === 'information_required' ? 'Respond to CSA' : 'View pickup details', 'owner-claim', actionNeeded.id, 'primary') : button('Review invitation', 'claim', invitation.id, 'primary')}</section>` : '';
  const current = title ? `<section class="card current-item" aria-labelledby="cur-h"><p class="kicker">Latest report progress</p><h2 id="cur-h">${esc(title)}</h2>${tracker(source, false, true)}</section>` : '';
  const reportRows = reports.slice(0, 2).map(report => deskRecord(catIcon(report.category), report.description, report.place, 'open-lost', report.id, ownerReportBadge(report, sourceForReport(report), true), dateLine(report.date_lost, 'Date lost', 'span'))).join('');
  const reportsCard = `<section class="card" aria-labelledby="rep-h"><div class="card-head"><h2 id="rep-h">Your reports</h2>${reports.length ? `<button class="btn secondary sm" type="button" data-nav="reports">View all</button>` : ''}</div>`
    + (reports.length ? `<div class="list">${reportRows}</div>` : empty('No reports yet', 'Lost and found reports appear here after you submit them.', 'documents')) + '</section>';
  const claimRows = claims.slice(0, 2).map(claim => deskRecord(catIcon(claim.item_category), claimTitle(claim), catName(claim.item_category), 'owner-claim', claim.id, badge(claim, true))).join('');
  const claimsTab = inProgress ? 'myclaims:progress' : waitingInvites ? 'myclaims:invites' : 'myclaims:returned';
  const claimsCard = `<section class="card" aria-labelledby="clm-h"><div class="card-head"><h2 id="clm-h">Your claims</h2>${claims.length || invites ? navButton('View all', 'claims', 'secondary sm', claimsTab) : ''}</div>`
    + (claims.length || invites ? `${claimRows ? `<div class="list">${claimRows}</div>` : `<div class="list-row"><span class="icon-tile sm" aria-hidden="true">${svg('shield')}</span><div class="grow"><strong>You have an invitation</strong><p class="meta">Answer a few questions to claim your item.</p></div>${navButton('Claim item', 'claims', 'primary sm', 'myclaims:invites')}</div>`}` : empty('No claims yet', 'When CSA confirms a match, your invitation shows up here.', 'claimCheck')) + '</section>';
  const guestNote = guest ? '<p class="note" role="note">CSA checks every guest lost report before it moves forward. You can send up to 3 lost and 3 found reports a day.</p>' : '';
  return `<div class="page-stack student-home">${hello}${attention}${guestNote}${dashboardWidgets({ summary: tiles, progress: current, reports: reportsCard, claims: claimsCard })}<p class="greet-lead">Office hours, what each status means, and common questions are in <button class="link-button" type="button" data-action="go-help">Help</button>.</p></div>`;
}
function canBrowseFound() {
  return false;
}
function renderBrowse() {
  const items = arr('recent_found').filter(row => row.status === 'available' && inCategory(row));
  return pageHead('Browse found items', 'Browse recently received items by category and date. File a lost report so CSA can contact you about a possible match.', button('Report lost', 'lost', '', 'primary'))
    + `<div class="toolbar">${categorySelect()}</div><p class="meta">CSA keeps photos, exact locations and identifying details private.</p>`
    + (items.length ? `<ul class="browse-list">${items.map(item => `<li class="card"><span class="icon-tile" aria-hidden="true">${catIcon(item.category)}</span><div><strong>${esc(catName(item.category))}</strong>${dateLine(item.date_found, 'Date found')}</div></li>`).join('')}</ul>` : empty('No items in this view', 'Try another category or check back later.', 'inventory'));
}
function ownerReportBadge(report, source = sourceForReport(report), compact = false) {
  if (report.status === 'closed') return badge(report, compact);
  if (source.claim) return badge(source.claim, compact);
  if (source.invite) return badge({ status: 'confirmed', status_label: 'Match invited' }, compact);
  return badge({ ...report, status_label: 'Searching' }, compact);
}
function ownerReportAction(source) {
  if (source.invite && !source.claim) return navButton('View invitation', 'claims', 'secondary sm', 'myclaims:invites');
  if (source.claim) return button('Open claim', 'owner-claim', source.claim.id, 'secondary sm');
  return '';
}
function reportCard(report) {
  const source = sourceForReport(report);
  return `<article class="report-card" data-sheet="lost" data-id="${esc(report.id)}"><div class="report-top"><span class="item-icon" aria-hidden="true">${catIcon(report.category)}</span><div class="report-copy">${recordHeading(report.description, ownerReportBadge(report, source))}<p class="meta">${esc(report.place)}</p>${dateLine(report.date_lost, 'Date lost')}${timeLine(report.time_lost)}${tracker(source, true)}</div></div>${nextNote(trackerModel(source).line)}<div class="row-actions">${button('View report', 'open-lost', report.id, 'secondary sm')}${ownerReportAction(source)}</div></article>`;
}
function renderReports() {
  const guest = state.user.role === 'guest';
  const lostAll = arr('reports');
  const foundAll = arr('found_reports');
  const total = lostAll.length + foundAll.length;
  const lost = state.tab.reports !== 'found';
  const source = lost ? lostAll : foundAll;
  const list = newestFirst(source.filter(row =>
    inCategory(row) && hit([row.description, row.place, row.status_label, row.category, catName(row.category)])));
  const open = list.filter(row => lost ? row.status !== 'closed' : row.status === 'awaiting_turn_in');
  const done = list.filter(row => lost ? row.status === 'closed' : row.status !== 'awaiting_turn_in');
  const showKindTabs = total > 0;
  const showStatusTabs = source.length >= 3;
  if (!showStatusTabs) state.tab.mine = 'open';
  const view = state.query.trim() ? list : (showStatusTabs && state.tab.mine === 'done' ? done : showStatusTabs ? open : list);
  const info = pageOf(view, 'mine');
  const cards = info.rows.map(row => lost ? reportCard(row) : foundCard(row)).join('');
  const looking = !showStatusTabs || state.tab.mine !== 'done';
  const none = state.query.trim()
    ? ['No reports match', 'Try a different word, or clear the search.']
    : !source.length
    ? (lost
      ? ['No reports yet', 'Lost or found something? Use the button above.']
      : ['No found reports yet', 'Found something? Report it, then bring it to the CSA office.'])
    : lost
      ? [looking ? 'No open reports' : 'No closed reports', looking ? 'Nothing matches this filter.' : 'Closed reports stay here so you can look back.']
      : [looking ? 'Nothing on the way to CSA' : 'Nothing received yet', looking ? 'Nothing matches this filter.' : 'Items CSA already received are listed here.'];
  const actions = total === 0
    ? button('Report lost', 'lost', '', 'primary') + button('Report found', 'found', '', 'secondary')
    : (lost ? button('Report lost', 'lost', '', 'primary') : button('Report found', 'found', '', 'primary'));
  const blurb = total === 0
    ? 'Report a lost or found item. CSA looks for a match and keeps you on the same four steps.'
    : (lost ? 'Items you reported as lost. Follow each one from Reported to Released.' : 'Items you found. Bring each one to the CSA office if you still have it.');
  return pageHead('My reports', blurb, actions)
    + (showKindTabs ? tabs('reports', [['lost', 'Lost', lostAll.length], ['found', 'Found', foundAll.length]]) : '')
    + (showStatusTabs ? tabs('mine', [['open', 'Open', open.length], ['done', 'Done', done.length]]) : '')
    + (source.length ? `<div class="toolbar">${searchBox('Search', 'Search your reports')}${categorySelect()}</div>` : '')
    + (source.length ? `<div class="result-count" role="status"><span>${lost ? 'Lost reports' : 'Found reports'}</span><span class="result-count-dot" aria-label="${info.total} reports matching your filters">${info.total}</span></div>` : '')
    + srHeading(lost ? 'Your lost reports' : 'Your found reports')
    + (cards ? `<div class="cards">${cards}</div>${pager('mine', info)}` : empty(none[0], none[1], lost ? 'documents' : 'inventory'));
}
const WHERE_TEXT = { with_me: ['Finder has it', 'You have it'], security: ['With a campus guard', 'With a campus guard'], left: ['Left where it was found', 'Left where you found it'] };
function timeLine(value) {
  return value && value !== 'Not sure' ? `<p class="meta">About ${esc(String(value).toLowerCase())}</p>` : '';
}
function foundCard(report) {
  const staff = operational();
  const desk = staff ? foundDesk(report) : null;
  const now = report.where_now || 'with_me';
  const noteText = { with_me: 'Bring this item to the CSA office. It cannot be claimed until then.', security: 'CSA will collect this from campus security. It cannot be claimed until it reaches the office.', left: 'CSA may check the place you named. It cannot be claimed until it reaches the office.' }[now];
  const note = !staff && report.status === 'awaiting_turn_in' ? nextNote(noteText) : '';
  const who = staff ? whoLine('Reported by', report.finder_name || 'a finder', report.finder_role, '', '', '') : '';
  const next = staff ? nextNote(desk.next) : '';
  const hidden = report.hidden ? '<span class="tag">Hidden</span>' : '';
  const tools = staff ? `${desk.primary}${desk.hide}` : '';
  const looks = [catName(report.category), report.color, report.brand && report.brand !== 'Unbranded' ? report.brand : ''].filter(Boolean).map(esc).join(' · ');
  const photo = report.photo_id ? `<img class="thumb" alt="Photo from the finder, visible to staff and the finder only" src="/api/files/${encodeURIComponent(report.photo_id)}">` : `<span class="item-icon" aria-hidden="true">${catIcon(report.category)}</span>`;
  const when = `${dateLine(report.date_found, 'Date found')}${timeLine(report.time_found)}${report.status === 'awaiting_turn_in' && now === 'with_me' ? dateLine(report.turn_in_deadline, 'Bring in by') : ''}${report.status !== 'awaiting_turn_in' ? dateLine(report.received_at || report.date_found, 'Received') : ''}`;
  const facts = `<div class="card-facts">${when}${hidden ? `<div class="pills">${hidden}</div>` : ''}</div>`;
  return `<article class="record" id="found-${esc(report.id)}" data-sheet="found" data-id="${esc(report.id)}"><div class="report-top">${photo}<div class="report-copy">${recordHeading(report.description, badge(report))}<p class="meta">${esc(report.place)}</p>${looks ? `<p class="meta">${looks}</p>` : ''}${who}${report.status === 'awaiting_turn_in' ? `<p class="meta">${WHERE_TEXT[now][staff ? 0 : 1]}</p>` : ''}${facts}</div></div>${note}${next}<div class="row-actions">${tools}</div></article>`;
}
function activeClaimFor(key, id) {
  return arr('claims').find(claim => String(claim[key]) === String(id) && ACTIVE_CLAIM.includes(claim.status));
}
function itemCard(item) {
  const claim = activeClaimFor('item_id', item.id);
  const primary = claim ? button('Review claim', 'open-claim', claim.id, 'primary') : button('View item', 'view-item', item.id, 'primary');
  const more = claim ? moreMenu([['View item', 'view-item', item.id]]) : '';
  const photo = item.photo_id ? `<img class="thumb" alt="Photo of the item, visible to staff only" src="/api/files/${encodeURIComponent(item.photo_id)}">` : `<span class="item-icon" aria-hidden="true">${catIcon(item.category)}</span>`;
  const details = [catName(item.category), item.color, item.place].filter(Boolean).map(esc).join(' · ');
  const facts = `<div class="card-facts">${dateLine(item.date_found, 'Date found')}${item.received_at ? dateLine(item.received_at, 'Received') : ''}</div>`;
  return `<article class="record inventory-record" data-sheet="item" data-id="${esc(item.id)}"><div class="report-top">${photo}<div class="report-copy"><div class="record-heading"><h3>${esc(item.description)}</h3><span class="record-status">${badge(item)}</span></div><p class="meta">${details}</p>${facts}</div></div><div class="row-actions">${primary}${more}</div></article>`;
}
const INVENTORY_DATE_PRESETS = [['', 'Any time'], ['1', 'Today'], ['7', 'Last 7 days'], ['30', 'Last 30 days']];

function inventoryCalendar() {
  const day = parseDay(state.inventoryDateCursor) || new Date();
  const year = day.getFullYear();
  const month = day.getMonth();
  const first = new Date(year, month, 1);
  const title = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const length = new Date(year, month + 1, 0).getDate();
  const blanks = '<span aria-hidden="true"></span>'.repeat(first.getDay());
  const days = Array.from({ length }, (_, index) => {
    const date = new Date(year, month, index + 1);
    const key = dayKey(date);
    const start = state.inventoryDateStart || state.foundFrom;
    const end = state.inventoryDateStart ? '' : state.foundTo;
    const selected = key === start || key === end;
    const inside = start && end && key > start && key < end;
    const label = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    return `<button class="inventory-day${inside ? ' in-range' : ''}" type="button" data-action="inventory-date-day"
      data-id="${key}" aria-label="${esc(label)}" aria-pressed="${selected}" tabindex="${index + 1 === day.getDate() ? '0' : '-1'}"
      ${key === dayKey(new Date()) ? 'aria-current="date"' : ''}>${index + 1}</button>`;
  }).join('');
  const prompt = state.inventoryDateStart
    ? `Start: ${dateInfo(state.inventoryDateStart).shortDate}. Choose the other date.`
    : 'Choose the first date, then the last.';
  return `<div class="inventory-calendar" role="group" aria-label="Custom date range">
    <p class="meta" role="status">${esc(prompt)}</p>
    <div class="inventory-calendar-head">
      <button class="btn secondary" type="button" data-action="inventory-date-month" data-id="-1" aria-label="Previous month">‹</button>
      <strong aria-live="polite">${esc(title)}</strong>
      <button class="btn secondary" type="button" data-action="inventory-date-month" data-id="1" aria-label="Next month">›</button>
    </div>
    <div class="inventory-calendar-grid" role="group" aria-label="${esc(title)} dates">
      ${['Su','Mo','Tu','We','Th','Fr','Sa'].map(label => `<span class="meta" aria-hidden="true">${label}</span>`).join('')}${blanks}${days}
    </div></div>`;
}

function applyInventoryDates(from, through, preset) {
  state.foundFrom = from;
  state.foundTo = through;
  state.inventoryDatePreset = preset;
  state.inventoryDateStart = '';
  state.inventoryDateCursor = '';
  state.inventoryDateCustom = false;
  state.inventoryDatesOpen = false;
  state.page = {};
  render();
  document.querySelector('.inventory-date-toggle')?.focus({ preventScroll: true });
}

function renderItems() {
  const office = state.tab.items !== 'waiting';
  const waiting = arr('found_reports').filter(report => report.status === 'awaiting_turn_in');
  let items = office ? arr('items') : waiting;
  items = items.filter(item => inCategory(item) && hit([item.description, item.category, item.place, item.color, item.brand, item.finder_name, item.status_label]));
  if (state.foundFrom) items = items.filter(item => String(item.date_found || '') >= state.foundFrom);
  if (state.foundTo) items = items.filter(item => item.date_found && item.date_found <= state.foundTo);
  if (office && state.filter) items = items.filter(item => item.status === state.filter);
  items = office && state.filter === 'available'
    ? [...items].sort((a, b) => (b.active_claims ? 1 : 0) - (a.active_claims ? 1 : 0) || Number(b.id) - Number(a.id))
    : newestFirst(items);
  const info = pageOf(items, 'items');
  const body = office
    ? (info.rows.length ? cardSlide(`<div class="cards desk-list">${info.rows.map(itemCard).join('')}</div>`) : empty('No items in this view', 'Try another filter, or receive an item.', 'inventory', button('Receive item', 'receive', '', 'primary')))
    : (info.rows.length ? cardSlide(`<div class="cards desk-list">${info.rows.map(foundCard).join('')}</div>`) : empty('Nothing is awaiting arrival', 'When someone reports a found item, it shows here until it reaches the office.', 'inventory'));
  const filter = office ? `<label class="search-box">Status<select id="item-filter" aria-label="Filter by status"><option value="">All statuses</option>${[['available', 'In the office'], ['under_verification', 'Being checked'], ['released', 'Handed back'], ['unclaimed', 'Not claimed']].map(([value, label]) => `<option value="${value}" ${state.filter === value ? 'selected' : ''}>${label}</option>`).join('')}</select></label>` : '';
  const from = dateInfo(state.foundFrom)?.shortDate;
  const through = dateInfo(state.foundTo)?.shortDate;
  const dateSummary = from && through ? (state.foundFrom === state.foundTo ? from : `${from} – ${through}`) : from ? `From ${from}` : through ? `Through ${through}` : '';
  const datesOpen = Boolean(state.inventoryDatesOpen);
  const dates = `<div class="search-box inventory-date-control"><span id="inventory-date-label">Date found</span>
    <button class="btn secondary inventory-date-toggle" type="button" data-action="inventory-dates" aria-labelledby="inventory-date-label inventory-date-value" aria-expanded="${datesOpen}" aria-controls="inventory-dates">
      ${svg('calendar')}<span id="inventory-date-value">${esc(dateSummary || 'Any time')}</span>${svg('chevronDown')}
    </button></div>`;
  const preset = state.inventoryDatePreset || '';
  const dateFields = `<div class="inventory-date-fields" id="inventory-dates"${datesOpen ? '' : ' hidden'}>
    <div class="date-filter-heading"><div><strong>Date found</strong><p>Choose a preset or a custom date range.</p></div><button class="icon-button" type="button" data-action="inventory-dates" aria-label="Close date filter">${svg('close')}</button></div>
    <div class="inventory-date-presets" role="group" aria-label="Date ranges">
      ${INVENTORY_DATE_PRESETS.map(([value, label]) => `<button type="button" class="btn secondary sm" data-action="inventory-date-preset"
        data-id="${value}" aria-pressed="${preset === value && !state.inventoryDateCustom}">${label}</button>`).join('')}
      <button type="button" class="btn secondary sm" data-action="inventory-date-custom"
        aria-pressed="${Boolean(state.inventoryDateCustom || preset === 'custom')}">Custom range</button>
    </div>${state.inventoryDateCustom ? inventoryCalendar() : '<p class="date-filter-hint">Filter items by when they were found, rather than when CSA received them.</p>'}
  </div>`;
  const actions = button('Receive item', 'receive', '', 'primary')
    + (office ? button('Export CSV', 'export-inventory', '', 'secondary') : '')
    + (office && !administrator() && cleanupCandidates().length ? button('Review overdue items', 'expire', '', 'secondary') : '');
  const quick = state.quick === 'office' && office ? QUICK.office : null;
  const hasFilters = state.query || state.category || state.filter || state.foundFrom || state.foundTo;
  const toolbarStatus = hasFilters ? `<div class="inventory-filter-status">${button('Clear filters', 'inventory-clear', '', 'secondary sm')}</div>` : '';
  const filterLabel = office && state.filter ? ({ available: 'In the office', under_verification: 'Being checked', released: 'Handed back', unclaimed: 'Not claimed' }[state.filter] || state.filter) : '';
  return pageHead(quick ? quick.title : 'Found items', quick ? quick.text : office ? 'Items already at the CSA office. Use the status filter to see items being checked or already handed back.' : 'Found reports that have not reached the office yet. Nobody can claim these until you receive the item.', actions)
    + deskSteps('items')
    + tabs('items', [['office', 'In the office', arr('items').length], ['waiting', 'Awaiting arrival', waiting.length]])
    + (filterLabel ? filterChip(filterLabel, info.total, 'item') : '')
    + `<div class="toolbar inventory-toolbar"><div class="inventory-filter-bar">${searchBox('Search', 'Search by name or place')}${categorySelect()}${filter}${dates}</div>${dateFields}</div>${toolbarStatus}`
    + srHeading(office ? 'Items in the office' : 'Items on the way') + body + pager('items', info);
}
function bestMatch(matches, status) {
  return matches.filter(match => match.status === status).sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0))[0];
}
function staffReportBadge(report, compact = false, desk = null) {
  if (report.hidden) return badge({ status: 'hidden_report', status_label: 'Hidden' }, compact);
  if (report.flagged) return badge({ status: 'review_required', status_label: 'Needs a check' }, compact);
  if (report.status !== 'closed' && desk?.suggested && !desk.claim) return badge({ status: 'suggested' }, compact);
  return badge(report, compact);
}
function reportTags(report, showGuest = true) {
  const tags = [
    showGuest && report.owner_role === 'guest' ? '<span class="tag">Guest</span>' : '',
    report.possible_duplicates ? '<span class="tag warn">Possible duplicate</span>' : ''
  ].filter(Boolean);
  return tags.length ? `<div class="pills">${tags.join('')}</div>` : '';
}
function whoLine(prefix, name, role, email, phone, number) {
  const facts = [[prefix, name || 'Unknown'], ['Account type', role ? roleLabel(role) : ''], ['Account number', number], ['Email', email], ['Phone', phone]].filter(([,value]) => value);
  return `<dl class="reporter-facts">${facts.map(([label,value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}
function lostDesk(report) {
  const claim = arr('claims').find(item => String(item.report_id) === String(report.id) && !['rejected', 'canceled'].includes(item.status));
  const related = matchesFor('report_id', report.id);
  const suggested = bestMatch(related, 'suggested');
  let primary = '';
  let wait = '';
  let next = 'No match yet. New items are compared automatically.';
  if (report.hidden) { primary = button('Show again', 'unhide-report', report.id, 'primary'); next = 'Hidden. The owner and matching do not see it. The record is kept.'; }
  else if (report.flagged) { primary = button('Check report', 'check-report', report.id, 'primary'); next = 'Check the report before matching starts. Hide it if it looks like spam.'; }
  else if (report.status === 'closed') next = 'Done. The item was handed back.';
  else if (claim && claim.status !== 'released') { primary = button('Review claim', 'open-claim', claim.id, 'primary'); next = nextForClaim(claim); }
  else if (suggested) { primary = button('Review match', 'open-match', suggested.id, 'primary'); next = 'Compare the evidence before inviting the owner or rejecting the suggestion.'; }
  else if (related.some(match => match.status === 'confirmed')) { wait = '<span class="waiting-tag">Waiting for the owner</span>'; next = 'The owner was invited. Their answers will show in Claims.'; }
  const hide = report.hidden ? '' : button('Hide report', 'hide-report', report.id, 'secondary');
  return { primary, hide, wait, next, related, claim, suggested };
}
function foundDesk(report) {
  const now = report.where_now || 'with_me';
  const arriving = { with_me: 'When the item reaches the office, press Receive item.', security: 'Collect it from campus security, then press Receive item.', left: 'Check the place the finder named. When you have the item, press Receive item.' };
  let primary = '';
  let next = 'Received at the office. It can be matched with a lost report.';
  if (report.hidden) { primary = button('Show again', 'unhide-found', report.id, 'primary'); next = 'Hidden. The finder and the office list do not see it. The record is kept.'; }
  else if (report.status === 'awaiting_turn_in') { primary = button('Receive item', 'receive-found', report.id, 'primary'); next = arriving[now] || arriving.with_me; }
  const hide = report.hidden ? '' : button('Hide report', 'hide-found', report.id, 'secondary');
  return { primary, hide, next, now };
}
function itemDesk(item) {
  const claim = activeClaimFor('item_id', item.id);
  const related = matchesFor('item_id', item.id);
  const suggested = bestMatch(related, 'suggested');
  const primary = claim ? button('Review claim', 'open-claim', claim.id, 'primary') : suggested ? button('Review match', 'open-match', suggested.id, 'primary') : '';
  const next = claim ? nextForClaim(claim) : suggested ? 'A match is waiting. Approve it to invite the owner, or reject it.' : item.status === 'released' ? 'Handed back.' : item.status === 'unclaimed' ? 'The keep time ended. It was marked Not claimed.' : item.status === 'under_verification' ? 'Someone is checking this item.' : 'In the office. It can be matched with a lost report.';
  return { primary, next, related, claim };
}
function matchSummary(matches, side) {
  const live = matches.filter(match => match.status !== 'dismissed');
  if (!live.length) return '';
  const lines = live.map(match => {
    const title = side === 'item' ? (match.report_description || 'Lost report') : (match.item_description || 'Item in the office');
    const tone = match.level === 'strong' ? 'strong' : 'possible';
    const status = match.status === 'confirmed' ? badge({ status: 'confirmed', status_label: 'Owner invited' }) : badge({ status: 'suggested' });
    return `<li><span class="related-match-title">${esc(title)}</span><div class="related-match-badges"><span class="score-pill ${tone}">${esc(matchLabel(match))}</span>${status}</div></li>`;
  }).join('');
  return `<div class="detail-related"><span class="kicker">Matches</span><ul>${lines}</ul></div>`;
}
function lostCard(report) {
  const desk = lostDesk(report);
  const facts = `<div class="card-facts">${dateLine(report.date_lost, 'Date lost')}${timeLine(report.time_lost)}${reportTags(report)}</div>`;
  const photo = report.photo_id ? `<img class="thumb" alt="Photo from the owner's report, visible to staff only" src="/api/files/${encodeURIComponent(report.photo_id)}">` : `<span class="item-icon" aria-hidden="true">${catIcon(report.category)}</span>`;
  const looks = [catName(report.category), report.color, report.brand && report.brand !== 'Unbranded' ? report.brand : ''].filter(Boolean).map(esc).join(' · ');
  return `<article class="record" id="lost-${esc(report.id)}" data-sheet="lost" data-id="${esc(report.id)}"><div class="report-top">${photo}<div class="report-copy">${recordHeading(report.description, staffReportBadge(report, false, desk))}<p class="meta">${esc(report.owner_name || 'Owner')} · ${esc(report.place)}</p>${looks ? `<p class="meta">${looks}</p>` : ''}${facts}</div></div>${nextNote(desk.next)}<div class="row-actions">${desk.wait}${desk.primary}${desk.hide}</div></article>`;
}
function lostWork(report) {
  if (report.hidden) return 'hidden';
  if (report.status === 'closed') return 'done';
  const claim = arr('claims').find(item => String(item.report_id) === String(report.id) && !['rejected', 'canceled'].includes(item.status));
  if (claim && claim.status !== 'released') return 'waiting';
  if (matchesFor('report_id', report.id).some(match => match.status === 'confirmed')) return 'waiting';
  return 'need';
}
function sortLost(reports) {
  return [...reports].sort((a, b) => {
    const flag = Number(Boolean(b.flagged && !b.hidden)) - Number(Boolean(a.flagged && !a.hidden));
    if (flag) return flag;
    const match = Number(matchesFor('report_id', b.id).some(row => row.status === 'suggested')) - Number(matchesFor('report_id', a.id).some(row => row.status === 'suggested'));
    if (match) return match;
    return Number(b.id) - Number(a.id);
  });
}
function renderLost() {
  const all = arr('reports');
  const bucket = ['need', 'waiting', 'done'].includes(state.tab.lost) ? state.tab.lost : 'need';
  const scoped = all.filter(inCategory);
  const counts = { need: 0, waiting: 0, done: 0 };
  // Hidden reports sit with the closed ones, tagged Hidden, with a Show again button.
  const group = report => { const work = lostWork(report); return work === 'hidden' ? 'done' : work; };
  scoped.forEach(report => { counts[group(report)] += 1; });
  let reports = state.query.trim() ? scoped : scoped.filter(report => group(report) === bucket);
  reports = sortLost(reports.filter(report => hit([report.description, report.owner_name, report.place, report.status_label, report.category, catName(report.category)])));
  const info = pageOf(reports, 'lost');
  const none = state.query.trim()
    ? ['No reports match', 'Try a different word, or clear the search.']
    : bucket === 'need' ? ['Nothing needs you', 'New reports, guest checks, and unmatched items show here.']
    : bucket === 'waiting' ? ['Nobody is waiting', 'Invited owners and open claims show here.']
    : ['No closed reports yet', 'Handed-back and hidden reports stay here.'];
  const body = info.rows.length ? cardSlide(`<div class="cards desk-list">${info.rows.map(lostCard).join('')}</div>`, pager('lost', info)) : empty(none[0], none[1], 'documents');
  return pageHead('Lost reports', 'Reports of items people lost. Open Action needed first. Check a guest report before it can be matched.')
    + deskSteps('lost')
    + tabs('lost', [['need', 'Action needed', counts.need], ['waiting', 'In progress', counts.waiting], ['done', 'Closed', counts.done]])
    + `<div class="toolbar">${searchBox('Search', 'Search by item, owner, or place')}${categorySelect()}</div>`
    + srHeading('Lost reports') + body;
}
function renderClaims() {
  if (!operational()) return renderMyClaims();
  const quick = state.quick === 'waiting' || state.quick === 'done' ? state.quick : null;
  const mode = quick === 'done' ? 'finished' : quick === 'waiting' ? 'needs' : ['needs', 'finished', 'all'].includes(state.tab.claims) ? state.tab.claims : 'needs';
  const finished = arr('claims').filter(claim => ['released', 'rejected', 'canceled'].includes(claim.status));
  const pool = quick === 'done' ? doneThisWeek() : mode === 'finished' ? finished : mode === 'all' ? [...waitingClaims(), ...finished] : waitingClaims();
  const claims = pool.filter(claim => inCategory({ category: claim.item_category }) && hit([claim.item_description, claim.report_description, claim.claimant_name, claim.claimant_student_number, claim.reference, claim.status_label, claim.item_category]));
  const info = pageOf(claims, 'claims');
  const none = quick === 'done' ? ['No items returned', 'Items returned in the last 7 days appear here.']
    : mode === 'finished' ? ['Nothing finished yet', 'Handed back and rejected claims are listed here.']
    : mode === 'all' ? ['No claims yet', 'Claims show up here after an owner answers the questions.']
    : ['Nothing is waiting', 'New claims show up here after an owner answers the questions. You can also look at matches.'];
  const body = info.rows.length
    ? cardSlide(`<div class="cards desk-list">${info.rows.map(claimCard).join('')}</div>`, pager('claims', info))
    : empty(none[0], none[1], 'claimCheck', mode === 'needs' ? navButton('View matches', 'matches', 'primary') : '');
  const head = quick ? pageHead(QUICK[quick].title, QUICK[quick].text) : pageHead('Claims', 'Owners who already answered the questions. Check the answers and a valid ID before you hand the item over. Claims closest to pickup are listed first.');
  return head + deskSteps('claims')
    + (quick ? filterChip(QUICK[quick].title, claims.length, 'claim') : tabs('claims', [['needs', 'Pending', waitingClaims().length], ['finished', 'Completed', finished.length]]))
    + `<div class="toolbar">${searchBox('Search', 'Search by item, person, or claim reference')}${categorySelect()}</div>`
    + srHeading(mode === 'finished' ? 'Finished claims' : 'Claims to review') + body;
}
function renderMyClaims() {
  const invites = claimableInvites();
  const claims = arr('claims');
  const progress = claims.filter(claim => !['released', 'rejected', 'canceled'].includes(claim.status));
  const returned = claims.filter(claim => claim.status === 'released');
  const rejected = claims.filter(claim => ['rejected', 'canceled'].includes(claim.status));
  const allowed = ['invites', 'progress', 'returned'].concat(rejected.length ? ['rejected'] : []);
  const mode = allowed.includes(state.tab.myclaims) ? state.tab.myclaims : 'invites';
  state.tab.myclaims = mode;
  const heads = {
    invites: ['Invitations', 'Matches CSA confirmed. Answer the questions on a card to claim your item, then bring a valid ID to the office.'],
    progress: ['Claims in progress', 'Claims you already sent. They stay here until CSA hands the item back. Bring your ID when the office asks.'],
    returned: ['Returned', 'Items CSA already handed back to you.'],
    rejected: ['Closed claims', 'Rejected and canceled claims appear here.']
  };
  const [title, blurb] = heads[mode];
  const tabItems = [['invites', 'Invitations', invites.length], ['progress', 'In progress', progress.length], ['returned', 'Returned', returned.length]];
  if (rejected.length) tabItems.push(['rejected', 'Closed', rejected.length]);
  const inviteHtml = invites.map(match => {
    const open = match.can_claim !== false;
    const action = open ? button('Claim item', 'claim', match.id, 'primary') : disabledButton('Claim item', match.eligibility_note || 'This invitation is not open right now.');
    return `<article class="claim"><div class="claim-main"><span class="item-icon" aria-hidden="true">${catIcon(match.category)}</span><div class="report-copy"><h3>${esc(match.report_description || 'Your report')}</h3><p class="meta">${esc(catName(match.category))} at the CSA office</p><p class="meta">An invitation gives you a chance to answer ownership questions.</p>${tracker({ invite: match })}</div></div><div class="claim-actions">${action}</div></article>`;
  }).join('');
  const rows = { invites: inviteHtml, progress: progress.map(claimCard).join(''), returned: returned.map(claimCard).join(''), rejected: rejected.map(claimCard).join('') };
  const emptyCopy = {
    invites: ['No invitations yet', 'When CSA confirms a match, answer the questions here to claim it.', 'match', navButton('My reports', 'reports')],
    progress: ['No claims in progress', 'After you answer the questions, the claim stays here until pickup.', 'claimCheck', ''],
    returned: ['Nothing handed back yet', 'Items you already picked up are listed here.', 'check', ''],
    rejected: ['No declined claims', 'Claims that are not approved show up here.', 'claimCheck', '']
  };
  const none = emptyCopy[mode];
  const body = rows[mode] || empty(none[0], none[1], none[2], none[3]);
  return pageHead(title, blurb)
    + '<p class="note" role="note">To get an item back, answer the ownership questions correctly and show a valid ID at the CSA office. Photos and the exact place of found items stay private.</p>'
    + tabs('myclaims', tabItems)
    + srHeading(title)
    + `<div class="cards">${body}</div>`;
}
function primarySuggestion(match) {
  return match.status === 'suggested' && match.level !== 'lower';
}
const MATCH_GUIDANCE = 'AI matching results are suggestions and require independent verification by authorized CSA personnel.';
function matchLabel(match) {
  const tier = match.level === 'lower' ? 'Lower score' : match.level === 'strong' ? 'Strong' : 'Possible';
  return match.score != null && match.score !== '' && Number.isFinite(Number(match.score))
    ? `${tier} · ${Math.round(Number(match.score))}/100` : 'Ranking score unavailable';
}
function matchEvidenceSummary(match) {
  const reasons = match.score_details?.reasons || [];
  const groups = [['good', 'Agrees'], ['partial', 'Partly agrees'], ['bad', 'Differs'], ['unknown', 'Not available']];
  const counts = groups.map(([state, label]) => {
    const count = reasons.filter(reason => reason.state === state).length;
    return count ? `<li class="tag">${label} ${count}</li>` : '';
  }).filter(Boolean);
  return counts.length ? `<ul class="signal-summary" aria-label="Evidence summary">${counts.join('')}</ul>` : '';
}
function matchWhy(match) {
  const details = match.score_details || {};
  let list = '';
  const rich = Array.isArray(details.reasons) && details.reasons.length && details.reasons[0].key;
  if (rich) {
    list = `<ul class="why-signals">${details.reasons.map(reason => {
      const max = Number(reason.max) || 0;
      const points = Number(reason.points) || 0;
      const width = max ? Math.max(0, Math.min(100, Math.round(100 * points / max))) : 0;
      const used = reason.state !== 'unknown' && Number.isFinite(reason.points) && Number.isFinite(reason.max);
      const num = value => Number.isInteger(value) ? String(value) : value.toFixed(1);
      const score = used ? `${num(points)}/${num(max)}` : 'Unavailable';
      const explain = reason.text ? `<small>${esc(reason.text)}</small>` : '';
      const stateLabel = ({ good: 'Agrees', partial: 'Partly agrees', bad: 'Differs', unknown: 'Not available' })[reason.state] || 'Not available';
      return `<li class="sig ${esc(reason.state || '')}"><span class="sig-name">${esc(reason.label)}</span><span class="sig-bar" aria-hidden="true"><i style="width:${width}%"></i></span><span class="sig-points"><span class="sr-only">${stateLabel}: </span>${score}</span>${explain}<span class="sig-state">${stateLabel}</span></li>`;
    }).join('')}</ul>`;
  } else if (Array.isArray(details.reasons) && details.reasons.length) {
    list = `<ul class="why-list">${details.reasons.map(reason => `<li class="${reason.ok ? 'ok' : 'no'}">${svg(reason.ok ? 'check' : 'cross')}<span>${esc(reason.text)}</span></li>`).join('')}</ul>`;
  } else {
    list = '<p class="meta">Press Find matches to see the reasons for this pair.</p>';
  }
  const caps = Array.isArray(details.caps) && details.caps.length ? `<div class="why-caps"><strong>Why the score is not higher</strong><ul>${details.caps.map(text => `<li>${esc(text)}</li>`).join('')}</ul></div>` : '';
  const extra = details.note ? `<p class="meta">${esc(details.note)}</p>` : '';
  const coverage = details.version >= 3 && Number.isFinite(details.coverage) ? `<p class="meta">Evidence coverage ${Math.round(details.coverage * 100)}%. Components show points before limits or ranking adjustments.</p>` : '';
  const clip = details.similarity?.clip_image_to_image;
  const photoModel = ['dino_ai', 'dino_clip_ai'].includes(match.method) ? 'DINOv2' : 'CLIP';
  const diagnostic = [
    ...(match.method && match.method !== 'typed_details' ? [[`${photoModel} photo-to-photo`, details.similarity?.photo]] : []),
    ['CLIP photo-to-photo (reference only)', clip],
    ['CLIP owner description to CSA photo', details.similarity?.owner_words_vs_item_photo],
    ['CLIP CSA description to owner photo', details.similarity?.item_words_vs_owner_photo]
  ].filter(([, value]) => Number.isFinite(value));
  const diagnostics = diagnostic.length ? `<section class="model-similarity" aria-label="Model similarity">
    <p class="model-similarity-title">Model similarity</p>
    <p class="meta">Cosine similarity compares patterns the model detected in two photos, or in a description and a photo. It ranges from −1 to 1. Closer to 1 means the patterns are more alike. These values are separate from the ranking score and ownership checks.</p>
    <dl class="signal-details">${diagnostic.map(([label, value]) =>
      `<div><dt>${label}</dt><dd>${value.toFixed(2)}</dd></div>`).join('')}</dl></section>` : '';
  const additional = Object.entries(details.similarity || {}).filter(([key, value]) =>
    key.startsWith('additional_') && Number.isFinite(value));
  const extraDiagnostics = additional.length ? `<p class="meta">Additional view comparisons: ${additional.map(([key, value]) =>
    `${key.includes('_owner_') ? 'Owner' : 'Office'} ${esc(key.split('_').at(-1))}: ${value.toFixed(2)}`).join(', ')}.</p>` : '';
  const support = details.similarity?.multi_view_corroboration;
  const agreement = Number.isFinite(support) ? `<p class="meta">Two distinct photo pairs agree (similarity of ${support.toFixed(2)} or higher). ${details.multi_photo_used ? 'This contributed a limited increase to the photo component.' : 'Shown for review.'}</p>` : '';
  const model = details.metadata?.models === 'compatible' ? '<p class="meta">The stated iPhone model numbers are compatible.</p>' : '';
  const technical = diagnostics || extraDiagnostics || agreement
    ? `<details class="model-details"><summary><span>Technical comparison details</span><span class="model-chevron" aria-hidden="true">${svg('chevronDown')}</span></summary><div class="model-details-body">${diagnostics}${extraDiagnostics}${agreement}</div></details>` : '';
  return `<details class="fold match-breakdown"><summary>Why this match?</summary><div class="match-evidence-panel"><h3>Evidence comparison</h3>${coverage}${list}${caps}${extra}${model}${technical}<p class="evidence-footnote">These points help compare candidates. CSA must verify ownership separately.</p></div></details>`;
}
const MATCH_JUDGMENTS = [['same', 'Same physical item'], ['different', 'Different physical item'], ['uncertain', 'Uncertain']];
function judgmentSummary(match) {
  const saved = MATCH_JUDGMENTS.find(([key]) => key === match.staff_feedback?.judgment);
  const label = saved ? `Your judgment: ${saved[1]}` : 'Record matching judgment';
  return button(label, 'match-feedback', match.id, 'secondary sm');
}
function ownerExtraPhotos(ids) {
  return (ids || []).map((id, index) => recordPhoto(id, `Additional owner view ${index + 1}`)).join('');
}
function extraItemPhotos(record) {
  return (record.extra_photo_ids || []).map((id, index) =>
    recordPhoto(id, `Additional office view ${index + 1}`)).join('');
}
function matchPhoto(id, label, showMissing = false) {
  if (!id) return showMissing ? `<figure class="photo-box photo-missing"><div class="photo-placeholder"><span aria-hidden="true">${svg('camera')}</span><p>Photo unavailable</p></div><figcaption>${esc(label)}</figcaption></figure>` : '';
  return `<figure class="photo-box"><button class="match-photo-button" type="button" data-action="enlarge-match-photo" aria-haspopup="dialog" aria-label="Enlarge ${esc(label)}"><img src="/api/files/${encodeURIComponent(id)}" alt="${esc(label)}"><span class="match-photo-zoom">${svg('eye')}</span></button><figcaption>${esc(label)}</figcaption></figure>`;
}

function enlargeMatchPhoto(button) {
  const photo = button.querySelector('img');
  if (!photo || document.querySelector('.match-photo-viewer')) return;
  const viewer = document.createElement('dialog');
  viewer.className = 'match-photo-viewer';
  viewer.setAttribute('aria-labelledby', 'match-photo-title');
  viewer.innerHTML = `<header class="modal-head"><h2 id="match-photo-title">${esc(photo.alt)}</h2><form method="dialog"><button class="icon-button" type="submit" aria-label="Close photo" autofocus>${svg('close')}</button></form></header><div class="modal-body"><img alt="${esc(photo.alt)}"><p role="status" hidden>The photo could not load. Close this preview and try again.</p></div>`;
  const image = viewer.querySelector('img');
  image.addEventListener('error', () => {
    image.hidden = true;
    image.nextElementSibling.hidden = false;
  }, { once: true });
  image.src = photo.src;
  viewer.addEventListener('keydown', event => {
    if (event.key === 'Escape') event.stopPropagation();
  });
  viewer.addEventListener('close', () => {
    viewer.remove();
    if (button.isConnected) button.focus({ preventScroll: true });
  }, { once: true });
  document.body.append(viewer);
  viewer.showModal();
}

function matchCard(match) {
  const ai = match.method && match.method !== 'typed_details';
  const photos = match.report_photo_id || match.item_photo_id ? `<div class="photo-pair">${matchPhoto(match.report_photo_id, 'Owner’s photo')}${matchPhoto(match.item_photo_id, 'Item in the office')}</div>` : '';
  let actions = '';
  let next = '';
  const needsCheck = match.status === 'suggested' && match.report_flagged;
  const guestTag = match.owner_role === 'guest' ? ' <span class="tag">Guest</span>' : '';
  if (match.status === 'suggested') {
    actions = button('Review candidate', 'view-match', match.id, 'primary');
    next = needsCheck ? 'Review the guest report before sending an invitation.' : 'Compare the evidence before inviting the owner.';
  } else {
    actions = '<span class="waiting-tag">Waiting for the owner</span>' + button('View evidence', 'view-match', match.id, 'secondary');
    next = 'The owner can answer the ownership questions.';
  }
  return `<article class="record match-card${state.taskKey === `match:${match.id}` ? ' is-focus' : ''}" id="match-${esc(match.id)}"><div class="match-head"><div>${recordHeading(match.item_description || 'Item', badge(match))}<dl class="match-owner-facts match-card-facts"><div class="full"><dt>Owner</dt><dd>${esc(match.owner_name || 'Owner')}${guestTag}</dd></div><div class="full"><dt>Lost report</dt><dd>${esc(match.report_description || 'Not provided')}</dd></div></dl></div><div class="match-score"><span class="score-pill ${match.level === 'strong' ? 'strong' : 'possible'}">${matchLabel(match)}</span><span class="badge ${ai ? 'ai' : 'good'}">${svg(ai ? 'spark' : 'check')}<span>${ai ? 'AI-assisted' : 'Typed details'}</span></span></div></div>${photos}${ownerExtraPhotos(match.owner_extra_photo_ids)}${extraItemPhotos(match)}${matchWhy(match)}${nextNote(next)}<div class="row-actions">${actions}</div></article>`;
}
function renderMatches() {
  const quick = state.quick === 'matches';
  const mode = quick ? 'review' : ['review', 'lower', 'invited'].includes(state.tab.matches) ? state.tab.matches : 'review';
  const pool = arr('matches').filter(inCategory);
  const lower = match => match.status === 'suggested' && match.level === 'lower';
  const invited = match => match.status === 'confirmed';
  const select = mode === 'lower' ? lower : mode === 'invited' ? invited : primarySuggestion;
  const matches = pool.filter(match => select(match) && hit([match.item_description, match.report_description, match.owner_name, match.category]))
    .sort((a, b) => Number(b.score) - Number(a.score) || Number(b.id) - Number(a.id));
  const reviewCount = pool.filter(primarySuggestion).length;
  const lowerCount = pool.filter(lower).length;
  const invitedCount = pool.filter(invited).length;
  const info = pageOf(matches, 'matches');
  const body = info.rows.length
    ? cardSlide(`<div class="cards desk-list">${info.rows.map(matchCard).join('')}</div>`, pager('matches', info))
    : empty(mode === 'invited' ? 'Nobody is waiting' : mode === 'lower' ? 'No lower-score candidates' : 'Nothing needs a decision', mode === 'invited' ? 'Approved matches stay here until the owner answers.' : 'Select Find matches after receiving an item or updating a report.', 'match', mode === 'invited' ? '' : button('Find matches', 'run-matching', '', 'primary'));
  const head = quick ? pageHead(QUICK.matches.title, QUICK.matches.text, button('Find matches', 'run-matching', '', 'secondary'))
    : pageHead('Matches', 'Review ranked suggestions before inviting an owner. Open a candidate to compare the evidence.', button('Find matches', 'run-matching', '', 'primary'));
  const aiOff = state.data.matching_status?.ready ? '' : aiStatus();
  const runs = arr('matching_runs');
  const history = runs.length ? `<details class="fold matching-history">
    <summary>Matching history</summary>
    <ul class="matching-history-list">${runs.map(run => {
      const { model, lower_min, lower_top_k } = run.configuration || {};
      const count = run.candidates;
      const time = new Date(run.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const lower = Number.isFinite(lower_min) && Number.isFinite(lower_top_k)
        ? `<span>Lower scores from ${lower_min}/100, up to ${lower_top_k} per report</span>` : '';
      return `<li><div class="matching-history-row"><span>${esc(dateText(run.created_at))} · ${esc(time)}</span>
        <strong>${esc(count)} ${count === 1 ? 'candidate' : 'candidates'}</strong></div>
        <div class="matching-history-meta meta"><span>${esc(model || 'Typed details')}</span>${lower}</div></li>`;
    }).join('')}</ul></details>` : '';
  return head + deskSteps('matches') + aiOff
    + (quick ? filterChip(QUICK.matches.title, matches.length, 'match') : tabs('matches', [['review', 'Needs a decision', reviewCount], ['lower', 'Lower scores', lowerCount], ['invited', 'Waiting for the owner', invitedCount]]))
    + `<div class="toolbar">${searchBox('Search', 'Search by item or owner')}${categorySelect()}</div>`
    + srHeading(mode === 'invited' ? 'Waiting for the owner' : 'Needs a decision') + body + history;
}
function cleanupCandidates() {
  return arr('items').filter(item => item.status === 'available' && !item.active_claims && daysAgo(item.received_at) >= Number(item.unclaimed_after_days || 30));
}
const OFFICE_USERS = [['staff', 'Staff roles'], ['roster', 'Allowed emails'], ['people', 'Accounts']];
const OFFICE_RECORDS = [['activity', 'Audit logs'], ['cleanup', 'Item retention'], ['feedback', 'Feedback']];
function officeSection(tab) {
  return OFFICE_RECORDS.some(([key]) => key === tab) ? 'records' : 'staff';
}
function officeOuter(tab) {
  const current = officeSection(tab);
  const items = [['staff', 'User management'], ['records', 'Records']];
  return `<div class="tabs" role="tablist" aria-label="Administration sections">${items.map(([key, label]) => {
    const on = current === key;
    return `<button class="tab" type="button" role="tab" data-action="office-tab" data-id="${key}" aria-selected="${on}" tabindex="${on ? 0 : -1}">${label}</button>`;
  }).join('')}</div>`;
}
function officeLists(tab) {
  const section = officeSection(tab);
  const records = section === 'records';
  const items = records ? OFFICE_RECORDS : OFFICE_USERS;
  return `<div class="office-switch" role="group" aria-label="${records ? 'Records' : 'User management'}">${items.map(([key, label]) => {
    const on = tab === key;
    return `<button class="btn ${on ? 'primary' : 'secondary'} sm" type="button" data-action="office-list" data-id="${key}" aria-pressed="${on}">${label}</button>`;
  }).join('')}</div>`;
}
function officePulse() {
  const staffN = arr('staff').filter(person => person.active && !person.blocked).length;
  const allowed = arr('roster').filter(row => row.active).length;
  const blocked = arr('people').filter(person => person.blocked).length;
  const old = cleanupCandidates().length;
  const item = (action, id, icon, label, count) => `<button class="stat stat-link${count ? '' : ' is-zero'}" type="button" data-action="${action}" data-id="${id}"><span class="stat-icon" aria-hidden="true">${svg(icon)}</span><span class="office-stat-label">${label}</span><strong>${count}</strong></button>`;
  return `<div class="office-pulse" role="group" aria-label="Administration shortcuts">${item('office-tab', 'staff', 'user', 'Active staff', staffN)}${item('office-list', 'roster', 'mail', 'Allowed emails', allowed)}${item('office-list', 'people', 'shield', 'Blocked accounts', blocked)}${item('office-list', 'cleanup', 'clock', 'Items past hold time', old)}</div>`;
}
function renderOffice() {
  const tab = ['staff', 'roster', 'people', 'activity', 'feedback', 'cleanup'].includes(state.tab.office) ? state.tab.office : 'staff';
  const heads = { staff: button('Add staff', 'add-staff', '', 'primary'), roster: `${button('Import CSV', 'import-roster', '', 'secondary')}${button('Add email', 'add-roster', '', 'primary')}` };
  const blurbs = {
    staff: 'Manage CSA staff and administrator access.',
    roster: 'School emails that may sign in, and whether each person is a student or a professor.',
    people: 'Student, faculty, and guest accounts. Block someone who sends spam. Their reports stay, and the block is written in the log.',
    cleanup: 'Items past their keep time, with nobody checking them. Clean up marks them Not claimed.',
    feedback: 'The latest 250 suggestions and problem reports from LyFind users.',
    activity: 'Sign-ins, checks, and handovers. This log cannot be edited.'
  };
  const head = pageHead('Administration', blurbs[tab] || blurbs.staff, heads[tab] || '');
  const pulse = officePulse();
  const nav = officeOuter(tab);
  const lists = officeLists(tab);
  const top = head + nav + lists + (tab === 'staff' ? pulse : '');
  if (tab === 'feedback') {
    const source = arr('feedback');
    const info = pageOf(source, 'feedback', 10);
    const cards = info.rows.map(row => `<article class="card"><h3>${esc(row.name)}</h3><p class="meta">${esc(row.email)} · <time datetime="${esc(row.created_at)}">${esc(dateText(row.created_at))}</time></p><p class="feedback-message">${esc(row.message)}</p></article>`);
    return top + (cards.length ? `<div class="cards">${cards.join('')}</div>${pager('feedback', info)}`
      : empty('No feedback yet', 'Feedback from signed-in users will appear here.', 'mail'));
  }
  if (tab === 'staff') {
    const rows = arr('staff').map(person => {
      const you = String(person.email || '').toLowerCase() === String(state.user.email || '').toLowerCase() ? ' <span class="tag">You</span>' : '';
      return `<tr><td><strong>${esc(person.name)}</strong>${you}</td><td>${esc(person.email)}<br><span class="meta">${esc(person.student_number || 'Account number missing')}</span></td><td>${roleLabel(person.role)}</td><td>${badge({ status: person.active ? 'active' : 'inactive', status_label: person.active ? 'Active' : 'Inactive' })}</td><td><div class="row-actions">${button('Edit', 'edit-staff', person.id, 'secondary sm')}${button('Change password', 'set-person-password', person.id, 'secondary sm')}</div></td></tr>`;
    }).join('');
    return top + srHeading('Staff accounts') + (rows ? `<div class="table-wrap people-table staff-table" role="region" aria-label="Staff accounts"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Access</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>` : empty('No staff yet', 'Add a CSA account to share the desk.', 'audit', button('Add staff', 'add-staff', '', 'primary')));
  }
  if (tab === 'roster') {
    const all = arr('roster');
    const domains = (state.config.school_domains || []).map(d => `@${d}`).join(', ') || 'the school domain';
    const rule = state.config.demo_mode
      ? `In demo mode, eligible school emails can use a sign-in code even if they aren’t listed. Add an email to assign the Student or Professor role. In live mode, adding entries limits school email codes to enabled addresses on this list.`
      : all.length
      ? `Only enabled addresses on this list can use a school email code. Each entry assigns the Student or Professor role. Use Switch off to disable code access for an address.`
      : `While the list is empty, eligible addresses on ${esc(domains)} can use a school email code as students. Add entries to limit code access to enabled addresses on this list.`;
    const list = all.filter(row => hit([row.email, row.name, row.student_number, row.role]));
    const info = pageOf(list, 'roster', 10);
    const rows = info.rows.map(row => `<tr><td><strong>${esc(row.email)}</strong></td><td>${esc(row.name || '—')}</td><td class="account-number-cell">${esc(row.student_number || 'Missing')}</td><td>${row.role === 'professor' ? 'Professor' : 'Student'}</td><td>${badge({ status: row.active ? 'active' : 'inactive', status_label: row.active ? 'Allowed' : 'Switched off' })}</td><td><div class="row-actions">${button(row.active ? 'Switch off' : 'Switch on', 'toggle-roster', row.id, 'secondary sm')}${button('Remove', 'remove-roster', row.id, 'secondary sm')}</div></td></tr>`).join('');
    return top + `<div class="note" role="note"><p>${rule}</p></div><div class="toolbar">${searchBox('Search', 'Search by email, name, or number')}</div>${srHeading('Allowed school emails')}`
      + (rows ? `<div class="table-wrap people-table roster-table" role="region" aria-label="Allowed school emails"><table><thead><tr><th>Email</th><th>Name</th><th>Account number</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>${pager('roster', info)}` : empty(all.length ? 'No match' : 'No allowed emails yet', all.length ? 'Try a different search.' : 'Add emails one by one, or import a CSV file.', 'audit', all.length ? '' : button('Add email', 'add-roster', '', 'primary')));
  }
  if (tab === 'people') {
    const list = arr('people').filter(person => hit([person.name, person.email, person.phone, person.student_number, person.role]));
    const info = pageOf(list, 'people', 10);
    const roleName = { student: 'Student', professor: 'Professor', guest: 'Guest', staff: 'CSA staff', admin: 'Administrator' };
    const rows = info.rows.map(person => {
      const status = person.blocked ? badge({ status: 'inactive', status_label: 'Blocked' }) : person.email_verified === 0 ? badge({ status: 'pending', status_label: 'Not confirmed' }) : badge({ status: 'active', status_label: 'Active' });
      const actions = moreMenu([
        ['View account details', 'view-member', person.id], ['Edit profile', 'edit-member', person.id],
        ['Change password', 'set-person-password', person.id], ['Sign out all devices', 'end-member-sessions', person.id],
        [person.blocked ? 'Unblock account' : 'Block account', person.blocked ? 'unblock-user' : 'block-user', person.id, !person.blocked]
      ], 'Manage account');
      return `<tr><td><strong>${esc(person.name)}</strong><br><span class="meta">${esc(person.email)}${person.student_number ? ` · ${esc(person.student_number)}` : ''}${person.phone ? ` · ${esc(person.phone)}` : ''}</span></td><td>${roleName[person.role] || esc(person.role)}</td><td>${Number(person.reports || 0)}</td><td>${Number(person.claims || 0)}</td><td>${status}${person.blocked_reason ? `<br><span class="meta">${esc(person.blocked_reason)}</span>` : ''}</td><td>${actions}</td></tr>`;
    }).join('');
    return top + `<p class="note" role="note">Verify the account holder’s ID before changing their password. Blocking signs the person out, keeps their records and adds an audit entry.</p><div class="toolbar">${searchBox('Search', 'Search by name or email')}</div>${srHeading('People')}`
      + (rows ? `<div class="table-wrap people-table account-table" role="region" aria-label="Account records"><table><thead><tr><th>Person</th><th>Role</th><th>Reports</th><th>Claims</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>${pager('people', info)}` : empty('No people found', 'Try a different search.', 'audit'));
  }
  if (tab === 'cleanup') {
    const old = cleanupCandidates();
    const rows = old.map(item => `<div class="list-row"><span class="icon-tile sm" aria-hidden="true">${catIcon(item.category)}</span><div class="grow"><strong>${esc(item.description)}</strong><p class="meta">${esc(item.place)} · Kept ${Math.floor(daysAgo(item.received_at))} days · Keep time ${esc(item.unclaimed_after_days || 30)} days</p>${dateLine(item.date_found, 'Date found')}${dateLine(item.received_at, 'Received')}</div>${button('View item', 'open-item', item.id, 'secondary sm')}</div>`).join('');
    return top + srHeading('Clean up old items') + `<section class="card" aria-labelledby="clean-h"><div class="card-head"><h2 id="clean-h">Items eligible for review</h2>${old.length ? button('Clean up', 'expire', '', 'primary') : ''}</div><p class="muted">Review each item first. Clean up changes eligible items to Not claimed and keeps the inventory and audit records.</p>${rows ? `<div class="list">${rows}</div>` : empty('Nothing to clean up', 'No item is past its keep time yet.', 'check')}</section>`;
  }
  const logs = arr('audit').filter(entry => hit([entry.action, entry.detail, entry.actor_name, entry.details]));
  const info = pageOf(logs, 'office');
  const rows = info.rows.map(entry => `<tr><td>${esc(dateText(entry.created_at || entry.timestamp))}</td><td>${esc(entry.actor_name || 'System')}</td><td>${esc(actionText(entry.action))}</td><td>${esc(entry.detail || entry.details || '')}</td></tr>`).join('');
  return top + `<p class="note" role="note">Search by name, action or detail. Each entry shows who made the change and when.</p><div class="toolbar">${searchBox('Search', 'Search the log')}</div>${srHeading('Logs')}`
    + (rows ? `<div class="table-wrap people-table audit-scroll" role="region" aria-label="Audit log entries" tabindex="0"><table><thead><tr><th>When</th><th>Who</th><th>What</th><th>Detail</th></tr></thead><tbody>${rows}</tbody></table></div>${pager('office', info)}` : empty('No activity yet', 'Sign-ins, checks, and handovers will be listed here.', 'activity'));
}
function staffInbox() {
  const rows = [];
  arr('reports').filter(report => report.flagged && !report.hidden).forEach(report => {
    rows.push({ tone: 'wait', word: 'Needs you', title: report.description, text: `${report.owner_name || 'A guest'} sent this report. Check it before matching starts.`, action: 'open-lost', record: report.id, label: 'Open report', at: report.created_at });
  });
  waitingClaims().forEach(claim => {
    const ready = claim.status === 'approved' || claim.status === 'verified';
    rows.push({ tone: ready ? 'good' : 'wait', word: claim.status === 'information_required' ? 'Waiting for reply' : ready ? 'Ready' : 'Needs action', title: claimTitle(claim), text: `${claim.claimant_name || 'Owner'}. ${nextForClaim(claim)}`, action: 'open-claim', record: claim.id, label: 'Open claim', at: claim.created_at });
  });
  arr('matches').filter(primarySuggestion).forEach(match => {
    rows.push({ tone: 'wait', word: 'Needs you', title: match.item_description || 'Item', text: `${match.owner_name || 'Owner'} may own this. ${matchLabel(match)}. Review the evidence before inviting the owner.`, action: 'open-match', record: match.id, label: 'Review match', at: match.created_at });
  });
  return rows;
}
function noteTone(message) {
  const text = String(message || '').toLowerCase();
  if (text.includes('not approved')) return 'bad';
  if (text.includes('handed back') || text.includes('approved') || text.includes('passed') || text.includes('checked') || text.includes('received')) return 'good';
  return 'wait';
}
function noteTitle(message) {
  const text = String(message || '').toLowerCase();
  if (text.includes('not approved')) return 'Not approved';
  if (text.includes('handed back')) return 'Item handed back';
  if (text.includes('approved')) return 'Ready to pick up';
  if (text.includes('both checks')) return 'Checks passed';
  if (text.includes('online check')) return 'Bring your ID';
  if (text.includes('possible match')) return 'You may have a match';
  if (text.includes('checked your lost report')) return 'Report checked';
  if (text.includes('received the item')) return 'Item received';
  if (text.includes('saved a lost report')) return 'Report saved at the desk';
  return 'Update';
}
function noteTarget(note) {
  if (note.claim_id) return ['claims', 'Open claim'];
  if (note.report_id) return ['reports', 'Open report'];
  return ['home', 'Dashboard'];
}
function noticeStamp(value) {
  const info = dateInfo(value);
  return info ? `${info.weekday}, ${info.shortDate}` : '';
}
function noticeBucket(value) {
  const parsed = parseDay(value);
  if (!parsed) return { key: 'none', label: 'No date', order: -1 };
  const now = new Date();
  const start = date => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const todayStart = start(now);
  const day = start(parsed);
  const days = Math.round((todayStart - day) / 86400000);
  const monday = date => { const copy = start(date); copy.setDate(copy.getDate() - ((copy.getDay() + 6) % 7)); return copy; };
  if (days <= 0) return { key: 'd:' + dayKey(day), label: 'Today', order: day.getTime() };
  if (days === 1) return { key: 'd:' + dayKey(day), label: 'Yesterday', order: day.getTime() };
  if (day >= monday(now)) return { key: 'd:' + dayKey(day), label: noticeStamp(value), order: day.getTime() };
  const week = monday(day);
  const ageWeeks = Math.round((monday(now) - week) / (7 * 86400000));
  if (ageWeeks > 0 && ageWeeks <= 4) {
    const end = new Date(week); end.setDate(week.getDate() + 6);
    const span = week.getMonth() === end.getMonth()
      ? `${week.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}–${end.getDate()}`
      : `${week.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}–${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    return { key: 'w:' + dayKey(week), label: `Week of ${week.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`, hint: span, order: week.getTime() };
  }
  if (day.getFullYear() === now.getFullYear()) {
    const month = new Date(day.getFullYear(), day.getMonth(), 1);
    return { key: 'm:' + dayKey(month), label: month.toLocaleDateString('en-US', { month: 'long' }), order: month.getTime() };
  }
  return { key: 'y:' + day.getFullYear(), label: String(day.getFullYear()), order: new Date(day.getFullYear(), 0, 1).getTime() };
}
function noticeList(rows) {
  rows = rows.filter(row => noticeMatchesFilter(row));
  if (!rows.length) return empty('No updates in this view', 'Choose All updates to see your other notifications.', 'notices');
  const sorted = [...rows].sort((a, b) => (parseDay(b.at)?.getTime() || 0) - (parseDay(a.at)?.getTime() || 0));
  const groups = new Map();
  sorted.forEach(row => {
    const bucket = noticeBucket(row.at);
    if (!groups.has(bucket.key)) groups.set(bucket.key, { ...bucket, rows: [] });
    groups.get(bucket.key).rows.push(row);
  });
  return [...groups.values()].sort((a, b) => b.order - a.order).map(group => `<section class="notice-group" aria-label="${esc(group.label)}"><h3 class="notice-group-title">${esc(group.label)}${group.hint ? `<span class="notice-span">${esc(group.hint)}</span>` : ''}<span class="tag">${group.rows.length}</span></h3>${group.rows.map(row => noticeCard({ ...row, when: noticeStamp(row.at) })).join('')}</section>`).join('');
}
function noticeCard(row) {
  const go = row.action ? button(row.label, row.action, row.record, 'secondary sm')
    : row.claim ? button(row.label, 'owner-claim', row.claim, 'secondary sm')
    : row.report ? button(row.label, 'open-lost', row.report, 'secondary sm')
    : row.view ? navButton(row.label, row.view, 'secondary sm', row.tab) : '';
  const when = row.when ? `<time class="notice-when">${esc(row.when)}</time>` : '';
  const icon = row.tone === 'bad' ? 'alert' : row.action === 'open-lost' ? 'lostReport' : row.action === 'open-claim' || row.claim ? 'claimCheck' : row.action === 'open-match' ? 'match' : row.tone === 'good' ? 'check' : 'notices';
  const word = row.word ? `<span class="notice-mark">${esc(row.word)}</span>` : '';
  const unread = row.unread ? '<span class="notice-unread">Unread</span>' : '<span class="notice-read-label">Read</span>';
  const mark = row.unread ? button('Mark as read', 'notice-read', row.id, 'secondary sm notice-read') : '';
  return `<article class="notice ${row.tone || 'wait'}${row.unread ? ' is-unread' : ''}" ${row.id != null ? `data-notice="${esc(row.id)}"` : ''}><span class="notice-icon" aria-hidden="true">${svg(icon)}</span><div class="notice-copy"><h3 tabindex="-1">${esc(row.title || 'Update')}</h3>${row.text ? `<p class="notice-text">${esc(row.text)}</p>` : ''}<div class="notice-meta">${when}${word}${unread}</div></div><div class="notice-actions">${go}${mark}</div></article>`;
}
function renderAccount() {
  const person = state.user;
  const fromEmail = person.role === 'student' ? studentNumberFrom(person.email) : '';
  const numberField = person.role === 'guest' ? '' : accountNumberField(fromEmail || person.student_number, Boolean(fromEmail));
  const saved = state.flash?.view === 'account' ? `<p class="save-banner" role="status">${statusMarkup(state.flash.text, 'ok')}</p>` : '';
  const role = roleLabel(person.role);
  const phoneField = field('phone', 'Phone', 'tel', { maxlength: 20, value: person.phone || '', placeholder: '0917 123 4567', autocomplete: 'tel', inputmode: 'tel', hint: 'CSA uses this to reach you about your item.' });
  return `<div class="page-stack account-page">${pageHead('Account', 'Manage your profile, sign-in security, and current session.')}
    <section class="card profile-card" aria-label="Your profile"><span class="greet-avatar" aria-hidden="true">${esc(initials())}</span><div class="profile-identity"><div class="profile-title"><h2>${esc(headerName(person))}</h2><span class="tag">${esc(role)}</span></div><p class="meta"><span class="sr-only">Sign-in email </span>${esc(person.email)}</p><p class="account-email-note">${svg('lock')} Your sign-in email is managed by your account provider or CSA.</p></div></section>
    <div class="account-columns"><section class="card account-details" aria-labelledby="acc-h"><h2 id="acc-h">Profile details</h2>
      <form data-form="account" novalidate>
        <div class="form-error" hidden role="alert" tabindex="-1"></div>
        <fieldset class="account-field-group"><legend>Name</legend>${nameFields(person)}</fieldset>
        <fieldset class="account-field-group"><legend>${numberField ? 'Contact and LPU number' : 'Contact'}</legend>
          <div class="account-contact">${phoneField}${numberField}</div>
        </fieldset>
        <div class="account-save">${saved}<p class="account-edit-status" role="status" aria-live="polite">Your changes are saved when you select Save changes.</p><div><button class="btn secondary" type="reset">Discard changes</button><button class="btn primary" type="submit">${svg('check')} Save changes</button></div></div>
      </form>
    </section>
    <div class="account-tools"><section class="card account-security" aria-labelledby="acc-pw"><div class="account-tool-copy"><h2 id="acc-pw">Password</h2>
      <p class="muted">Use your current password to set a new one. Use the new password the next time you sign in.</p></div>
      <div class="password-choices account-tool-actions"><button class="btn secondary" type="button" data-action="forgot-password" aria-controls="forgot-note" aria-expanded="false">${svg('help')} Password help</button><button class="btn primary" type="button" data-action="show-password" aria-controls="password-form" aria-expanded="false">${svg('key')} Change password</button></div>
      <form id="password-form" data-form="set-password" novalidate hidden>
        <div class="form-error" hidden role="alert" tabindex="-1"></div>
        ${passwordInput('current_password', 'Current password', 'current-password', 'Enter your current password')}
        ${passwordSet(PW_MIN, true)}
        <button class="btn primary" type="submit">Set new password</button>
      </form>
      <div class="note" role="note" id="forgot-note" hidden>${administrator() ? '<p>You are still signed in, so you do not need the old password. Open Staff and choose Change password next to your name.</p>' + button('Open Staff', 'open-staff', '', 'secondary sm') : '<p>Visit the CSA office with a valid ID. An administrator can set a new password. LyFind cannot email one.</p>'}</div>
    </section>
    ${operational() ? '' : `<section class="card account-session" aria-labelledby="acc-feedback"><div class="account-tool-copy"><h2 id="acc-feedback">Website feedback</h2><p class="muted">Send a suggestion or report a website issue to the LyFind administrators.</p></div><div class="account-tool-actions">${button(svg('mail') + ' Send feedback', 'send-feedback', '', 'primary')}</div></section>`}
    <section class="card account-session" aria-labelledby="acc-out"><div class="account-tool-copy"><h2 id="acc-out">Current session</h2><p class="muted">Signed in as ${esc(role)}. Switch to another account or sign out on this device.</p></div><div class="account-tool-actions">${button(svg('user') + ' Switch account', 'switch-account', '', 'secondary')}${button(svg('logout') + ' Sign out', 'logout', '', 'secondary')}</div></section>
    </div></div>
  </div>`;
}
function accountHasChanges(form) {
  return Array.from(form.elements).some(input =>
    input.name && !input.disabled && 'defaultValue' in input &&
    String(input.value).trim() !== String(input.defaultValue).trim());
}
document.addEventListener('reset', event => {
  if (!event.target.matches('form[data-form="account"]')) return;
  const form = event.target;
  discardDraft(form);
  form.querySelectorAll('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
  form.querySelectorAll('[data-error-for]').forEach(error => { error.hidden = true; error.textContent = ''; });
  const error = form.querySelector('.form-error');
  if (error) error.hidden = true;
  const status = form.querySelector('.account-edit-status');
  if (status) status.textContent = 'Your profile is up to date.';
  toast('Changes discarded. Your saved profile is shown.', 'ok');
});
document.addEventListener('input', event => {
  const form = event.target.closest('form[data-form="account"]');
  const status = form?.querySelector('.account-edit-status');
  if (status) {
    const changed = accountHasChanges(form);
    status.textContent = changed ? 'You have unsaved changes.' : 'Your profile is up to date.';
  }
});
function reducedMotion() {
  return document.documentElement.dataset.motion === 'reduce' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const APP_SHORTCUTS = [
  ['D', 'Dashboard', 'dashboard'],
  ['N', 'Notifications', 'updates'],
  ['S', 'Search', 'search'],
  ['H', 'Help', 'help']
];

function useAppShortcut(event) {
  if (document.documentElement.dataset.shortcuts === 'off' || !state.user || modal.open || document.querySelector('dialog[open]') || event.defaultPrevented || event.repeat
    || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey
    || event.target.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
  const shortcut = APP_SHORTCUTS.find(([key]) => event.code === `Key${key}`);
  if (!shortcut) return;
  event.preventDefault();
  const [, , destination] = shortcut;
  if (destination === 'search') {
    if (mobileLayout.matches && !drawer()?.classList.contains('open')) toggleMenu();
    if (!mobileLayout.matches && sidebarCompact) setSidebarCompact(false, false);
    document.querySelector('.side-search-input')?.focus();
    return;
  }
  const view = destination === 'dashboard' ? (operational() ? 'today' : 'home') : destination;
  document.querySelector(`.sidebar [data-nav="${view}"]`)?.click();
  const heading = document.querySelector('.main h1');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus();
  }
}

function renderAccessibility() {
  const settings = document.documentElement.dataset;
  const group = (label, action, attribute, current, options) =>
    `<div class="theme-switch" role="group" aria-label="${label}">${options.map(([value, text, icon]) =>
      `<button type="button" data-action="${action}" data-${attribute}="${value}" aria-pressed="${current === value}">${icon ? svg(icon) : ''}${text}</button>`
    ).join('')}</div>`;
  const theme = group('Appearance', 'set-theme', 'theme', readTheme(), [['light', 'Light', 'lightTheme'], ['dark', 'Dark', 'darkTheme']]);
  const currentSize = settings.textSize || 'standard';
  const text = `<div class="reading-size-control" role="group" aria-label="Adjust text size">
    <button class="btn secondary" type="button" data-action="text-size-step" data-direction="-1" aria-label="Make text smaller" ${currentSize === 'small' ? 'disabled' : ''}><span aria-hidden="true">A−</span></button>
    <output class="reading-size-value" data-text-size-status aria-live="polite" aria-atomic="true">${textSizeLabel(currentSize)}</output>
    <button class="btn secondary" type="button" data-action="text-size-step" data-direction="1" aria-label="Make text larger" ${currentSize === 'largest' ? 'disabled' : ''}><span aria-hidden="true">A+</span></button>
  </div><button class="reading-size-reset" type="button" data-action="set-text-size" data-value="standard" ${currentSize === 'standard' ? 'disabled' : ''}>Use default size</button>`;
  const motion = group('Motion', 'set-motion', 'value', settings.motion || 'system', [['system', 'Use device setting'], ['reduce', 'Reduce motion']]);
  const focus = group('Keyboard focus', 'set-focus-ring', 'value', settings.focusRing || 'standard', [['standard', 'Standard'], ['strong', 'Stronger outline']]);
  return `<div class="page-stack accessibility-page">${pageHead('Accessibility', 'Make LyFind comfortable for you. These settings work across all account types.', button('Reset to defaults', 'reset-accessibility', '', 'secondary sm'))}<div class="accessibility-intro">${svg('accessibility')}<div><strong>Your reading and navigation preferences</strong><p>Changes apply immediately on this device, including login and forms. Browser zoom still works alongside these settings.</p><p role="status" aria-live="polite" data-preference-status>Preferences are saved in this browser.</p></div></div>
    <section class="card accessibility-setting" aria-labelledby="appearance-h">
      <div><h2 id="appearance-h">Appearance</h2><p class="meta">Choose a light or dark theme.</p></div>${theme}
    </section>
    <section class="card accessibility-setting" aria-labelledby="text-size-h">
      <div><h2 id="text-size-h">Text size</h2><p class="meta">Use A− or A+ until the text feels comfortable. The whole website updates as you adjust it.</p></div>${text}
    </section>
    <section class="card accessibility-setting" aria-labelledby="motion-h">
      <div><h2 id="motion-h">Motion</h2><p class="meta">Reduce movement in menus, tabs, and other controls.</p></div>${motion}
    </section>
    <section class="card accessibility-setting keyboard-setting" aria-labelledby="keyboard-focus-h">
      <div><h2 id="keyboard-focus-h">Keyboard focus</h2><p class="meta">Focus is the control your keyboard is currently on. Its outline tells you where typing, Enter, or Space will act. A stronger outline makes it easier to follow.</p></div>${focus}
    </section>
    <section class="card accessibility-setting keyboard-setting" aria-labelledby="keyboard-shortcuts-h">
      <div><h2 id="keyboard-shortcuts-h">Keyboard shortcuts</h2>
      <p class="meta">Jump directly to a page without opening the sidebar. Hold Alt (Option on Mac) + Shift, then press a letter. Click outside text fields first; shortcuts pause while typing or using a dialog.</p></div>
      ${group('App shortcuts', 'set-shortcuts', 'value', settings.shortcuts || 'on', [['on', 'Enabled'], ['off', 'Disabled']])}
      <dl class="accessibility-shortcuts">${APP_SHORTCUTS.map(([key, label]) =>
        `<div><dt>${label}</dt><dd><kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>${key}</kbd></dd></div>`
      ).join('')}</dl>
      <div class="accessibility-preview"><h3>Everyday keyboard controls</h3><dl class="accessibility-shortcuts"><div><dt>Next control</dt><dd><kbd>Tab</kbd></dd></div><div><dt>Previous control</dt><dd><kbd>Shift</kbd> + <kbd>Tab</kbd></dd></div><div><dt>Activate a button</dt><dd><kbd>Enter</kbd> or <kbd>Space</kbd></dd></div><div><dt>Close a menu or dialog</dt><dd><kbd>Esc</kbd></dd></div><div><dt>Choose a dropdown option</dt><dd><kbd>↑</kbd> <kbd>↓</kbd>, then <kbd>Enter</kbd></dd></div></dl><p class="meta">These standard controls still work when app shortcuts are disabled. Some browser or operating-system shortcuts can take priority.</p></div>
    </section>
  </div>`;
}

const ACCESSIBILITY_OPTIONS = {
  shortcuts: ['on', 'off'],
  'text-size': ['standard', 'small', 'large', 'extra-large', 'largest'],
  motion: ['system', 'reduce'],
  'focus-ring': ['standard', 'strong']
};

function setAccessibilityPreference(key, value) {
  if (!ACCESSIBILITY_OPTIONS[key]?.includes(value)) return false;
  document.documentElement.setAttribute(`data-${key}`, value);
  if (key === 'text-size') updateTextSizeControls(value);
  if (key === 'text-size') document.querySelectorAll('[data-action="text-size-step"]').forEach(control => {
    control.disabled = Number(control.dataset.direction) < 0 ? value === 'small' : value === 'largest';
  });
  document.querySelectorAll(`[data-action="set-${key}"]`).forEach(option => {
    option.setAttribute('aria-pressed', String(option.dataset.value === value));
  });
  try {
    localStorage.setItem(`lyfind-${key}`, value);
    const status = document.querySelector('[data-preference-status]');
    if (status) status.textContent = 'Preference applied and saved.';
    return true;
  } catch {
    return false;
  }
}
function textSizeLabel(value) {
  return ({ small: 'Smaller', standard: 'Default', large: 'Larger', 'extra-large': 'Extra large', largest: 'Largest' })[value] || 'Default';
}
function updateTextSizeControls(value) {
  const output = document.querySelector('[data-text-size-status]');
  if (output) output.textContent = textSizeLabel(value);
  const reset = document.querySelector('.reading-size-reset');
  if (reset) reset.disabled = value === 'standard';
}

function readNoticeIds() {
  try { return new Set(JSON.parse(localStorage.getItem(`lyfind-notices-${state.user?.id}`) || '[]')); }
  catch { return new Set(); }
}
function markNoticesRead(ids) {
  const read = readNoticeIds();
  ids.forEach(id => read.add(String(id)));
  try { localStorage.setItem(`lyfind-notices-${state.user?.id}`, JSON.stringify([...read].filter(id => arr('notifications').some(row => String(row.id) === id)))); }
  catch { toast('This browser could not save the read state.', 'error'); return; }
  render();
  const notice = ids.length === 1 ? document.querySelector(`[data-notice="${CSS.escape(String(ids[0]))}"] h3`) : null;
  (notice || document.querySelector('.page-head h1'))?.focus();
  toast(ids.length > 1 ? 'Notifications marked as read.' : 'Notification marked as read.');
}
function noticeNeedsAction(row) {
  return Boolean(row.actionable || (row.action && row.word !== 'Waiting for reply'));
}
function noticeMatchesFilter(row) {
  return !state.tab.updates || state.tab.updates === 'all' || (state.tab.updates === 'action' ? noticeNeedsAction(row) : !noticeNeedsAction(row));
}
function noticeFilters(rows) {
  return `<div class="tabs notice-filters" role="tablist" aria-label="Notification filters">${[['all','All updates',rows.length],['action','Needs attention',rows.filter(noticeNeedsAction).length],['other','Other updates',rows.filter(row=>!noticeNeedsAction(row)).length]].map(([key,label,count])=>`<button class="tab" type="button" role="tab" aria-selected="${(state.tab.updates || 'all') === key}" data-action="notice-filter" data-id="${key}">${label}<span class="tab-count">${count}</span></button>`).join('')}</div>`;
}
function renderUpdates() {
  if (!operational()) {
    const read = readNoticeIds();
    const rows = arr('notifications').map(note => {
      const [view, label] = noteTarget(note);
      const text = note.message || note.body || '';
      const tone = noteTone(text);
      const report = arr('reports').find(row => String(row.id) === String(note.report_id));
      const claim = arr('claims').find(row => String(row.id) === String(note.claim_id));
      const invite = report && claimableInvites().find(row => String(row.report_id) === String(report.id) && row.can_claim !== false);
      const needsReply = claim?.status === 'information_required';
      const unread = !read.has(String(note.id));
      const pickup = claim?.status === 'approved';
      const actionable = needsReply || pickup || Boolean(invite && !claim);
      return { id: note.id, unread, actionable, tone,
        word: needsReply ? 'Reply needed' : pickup ? 'Pickup ready' : actionable ? 'Invitation' : '', title: noteTitle(text), text, at: note.created_at,
        view: invite && !claim ? 'claims' : view, tab: invite && !claim ? 'myclaims:invites' : '',
        label: needsReply ? 'Open reply request' : pickup ? 'View pickup details' : invite && !claim ? 'View invitation' : label,
        report: claim || invite ? null : report?.id, claim: claim?.id };
    });
    const unread = rows.filter(row => row.unread);
    const section = (id, title, entries) => entries.some(noticeMatchesFilter) ? `<section aria-labelledby="${id}"><h2 id="${id}">${title}</h2>${noticeList(entries)}</section>` : '';
    const list = rows.length ? [
      section('notice-priority', 'Needs your attention', rows.filter(row => row.actionable)),
      section('notice-unread', 'Unread updates', unread.filter(row => !row.actionable)),
      section('notice-history', 'Earlier updates', rows.filter(row => !row.actionable && !row.unread))
    ].join('') : empty('No notifications', 'Updates about your reports and claims will appear here.', 'notices', navButton('Dashboard', 'home'));
    const markAll = unread.length ? button('Mark all as read', 'notices-read-all', '', 'secondary') : '';
    return `<div class="page-stack notifications-page">${pageHead('Notifications', 'Your report updates, invitations, and pickup information.', markAll)}${noticeFilters(rows)}${list || empty('No updates in this view', 'Choose All updates to see your other notifications.', 'notices')}<p class="notice-storage-note">Read status is saved for your account in this browser.</p></div>`;
  }
  const rows = staffInbox();
  const list = rows.length
    ? noticeList(rows)
    : empty('Nothing needs you', 'Lost reports, found items, matches, and claims show up here when they need a decision.', 'check', navButton('Dashboard', 'today'));
  return `<div class="page-stack notifications-page">${pageHead('Notifications', 'Review the latest reports, ownership checks, and handovers.')} ${noticeFilters(rows)}<section class="panel" aria-labelledby="upd-msgs"><h2 id="upd-msgs" class="sr-only">Desk notifications</h2>${list}</section><p class="notice-storage-note">Work updates stay here until the related task is resolved.</p></div>`;
}
function renderView() {
  if (state.view === 'help') return helpContent();
  if (state.view === 'account') return renderAccount();
  if (state.view === 'accessibility') return renderAccessibility();
  if (operational()) {
    if (state.view === 'matches') return renderMatches();
    if (state.view === 'lost') return renderLost();
    if (state.view === 'items') return renderItems();
    if (state.view === 'claims') return renderClaims();
    if (state.view === 'office' && administrator()) return renderOffice();
    if (state.view === 'updates') return renderUpdates();
    return renderToday();
  }
  if (state.view === 'browse' && canBrowseFound()) return renderBrowse();
  if (state.view === 'reports') return renderReports();
  if (state.view === 'claims') return renderMyClaims();
  if (state.view === 'updates') return renderUpdates();
  return renderHome();
}
const SIDEBAR_KEY = 'lyfind-sidebar-compact';
let sidebarCompact = false;
try { sidebarCompact = localStorage.getItem(SIDEBAR_KEY) === '1'; } catch (err) { /* private mode */ }

function setSidebarCompact(compact, remember) {
  sidebarCompact = compact;
  document.querySelector('.app')?.classList.toggle('sidebar-compact', compact);
  const toggle = document.querySelector('.sidebar-toggle');
  if (toggle) {
    toggle.setAttribute('aria-pressed', String(compact));
    toggle.title = compact ? 'Expand sidebar' : 'Show icons only';
  }
  if (remember) {
    try { localStorage.setItem(SIDEBAR_KEY, compact ? '1' : '0'); } catch (err) { /* private mode */ }
  }
}

function headerName(user) {
  const first = String(user.first_name || '').trim();
  const last = String(user.last_name || '').trim();
  return first && last ? `${first} ${last}` : (user.name || 'Account');
}

function sidebarBranch(key, label, icon, link) {
  const branches = operational() ? {
    lost: [['need', 'Action needed'], ['waiting', 'In progress'], ['done', 'Closed']],
    claims: [['needs', 'Pending'], ['finished', 'Completed']],
    updates: [['all', 'All updates'], ['action', 'Needs attention'], ['other', 'Other updates']],
    items: [['office', 'In the office'], ['waiting', 'Awaiting arrival']],
    matches: [['review', 'Needs a decision'], ['lower', 'Lower scores'], ['invited', 'Waiting for the owner']],
    office: [...OFFICE_USERS, ...OFFICE_RECORDS]
  } : {
    updates: [['all', 'All updates'], ['action', 'Needs attention'], ['other', 'Other updates']],
    reports: [['lost', 'Lost reports'], ['found', 'Found reports']],
    claims: [['invites', 'Invitations'], ['progress', 'In progress'], ['returned', 'Returned']]
  };
  const children = branches[key];
  if (!children) return link(key, label, icon);
  const tabGroup = !operational() && key === 'claims' ? 'myclaims' : key;
  const open = navOn(key);
  return `<div class="nav-branch">${link(key, label, icon, open)}
    <div class="nav-branch-content" id="nav-branch-${key}"${open ? '' : ' inert'}><ul class="nav-sublist">${children.map(([tab, name]) => `<li><button class="nav-subitem" type="button" data-nav="${key}" data-nav-tab="${tabGroup}:${tab}"${open && state.tab[tabGroup] === tab ? ' aria-current="page"' : ''}>${name}</button></li>`).join('')}</ul></div></div>`;
}

const sidebarBranchTimers = new WeakMap();
function clearSidebarBranchTimer(toggle) {
  clearTimeout(sidebarBranchTimers.get(toggle));
  sidebarBranchTimers.delete(toggle);
}
function setSidebarBranch(toggle, open, hovered = false) {
  clearSidebarBranchTimer(toggle);
  toggle.toggleAttribute('data-hover-open', open && hovered);
  toggle.setAttribute('aria-expanded', String(open));
  document.getElementById(toggle.getAttribute('aria-controls')).inert = !open;
}

function shell() {
  const items = navItems();
  if (!items.some(([key]) => key === state.view) && state.view !== 'help') state.view = items[0][0];
  const current = state.view === 'help' ? 'Help' : items.find(([key]) => key === state.view)?.[1] || 'Dashboard';
  const counts = navCounts();
  const link = (key, label, icon, open = null) => `<button class="nav-item${open === null ? '' : ' nav-branch-toggle'} ${navOn(key) ? 'active' : ''}" type="button" data-nav="${key}" title="${label}" ${open === null ? '' : `aria-controls="nav-branch-${key}" aria-expanded="${open}"`} ${navOn(key) ? 'aria-current="page"' : ''}><span aria-hidden="true">${svg(icon)}</span><span class="nav-text">${label}</span>${counts[key] ? `<span class="nav-count"><span class="sr-only">${counts[key]} waiting</span><span aria-hidden="true">${counts[key]}</span></span>` : ''}${open === null ? '' : `<span class="nav-chevron" aria-hidden="true">${svg('chevronDown')}</span>`}</button>`;
  const groups = navGroups();
  const nav = groups.map(([label, group], index) => {
    const gap = index ? '<span class="nav-gap" aria-hidden="true"></span>' : '';
    const heading = `<p class="nav-label" title="${index ? 'Profile, display preferences, and support' : 'Reports, items, and work updates'}">${esc(label || (index ? 'Account & help' : 'Workspace'))}</p>`;
    const items = group.map(([key, name, icon]) => sidebarBranch(key, name, icon, link)).join('');
    const help = index === groups.length - 1 ? link('help', 'Help', 'help') : '';
    return `${gap}${heading}${items}${help}`;
  }).join('');
  const role = administrator() ? 'Administrator' : operational() ? 'CSA staff' : (state.user.role === 'professor' ? 'Professor' : state.user.role === 'guest' ? 'Guest' : 'Student');
  const name = headerName(state.user);
  const onHome = state.view === 'home' || state.view === 'today';
  const sidebarToggle = `<button class="icon-button sidebar-toggle" type="button" data-action="toggle-sidebar" aria-label="Icons-only sidebar" aria-controls="sidebar" aria-pressed="${sidebarCompact}" title="${sidebarCompact ? 'Expand sidebar' : 'Show icons only'}">${svg('sidebar')}</button>`;
  const topbar = `<header class="topbar"><button class="menu-button" type="button" data-action="menu" aria-label="Open menu" title="Open menu" aria-controls="sidebar" aria-expanded="false">${svg('menu')}</button><button class="wordmark top-wordmark" type="button" data-action="home" aria-label="LyFind home"><span class="logo-mark">${LOGO}</span>LyFind</button><p class="topbar-title" ${onHome ? 'hidden' : ''}>${esc(current)}</p><div class="topbar-actions"><details class="account-menu"><summary class="who" title="${esc(name)}"><span class="sr-only">Account menu for </span><span class="who-copy"><span class="who-name">${esc(name)}</span><span class="who-meta">${esc(roleLabel(state.user.role))}</span></span><span class="avatar who-avatar" aria-hidden="true">${esc(initials())}</span><span class="account-menu-chevron" aria-hidden="true">${svg('chevronDown')}</span></summary><div class="more-menu"><button class="menu-item" type="button" data-nav="account">${svg('user')} Account</button><button class="menu-item" type="button" data-action="switch-account">${svg('user')} Switch account</button><button class="menu-item" type="button" data-action="logout">${svg('logout')} Sign out</button></div></details></div></header>`;
  const side = `<aside class="sidebar" id="sidebar"><div class="drawer-head"><button class="wordmark" type="button" data-action="home" aria-label="LyFind home"><span class="logo-mark">${LOGO}</span>LyFind</button><button class="icon-button drawer-close" type="button" data-action="menu-close" aria-label="Close menu" title="Close menu">${svg('close')}</button></div><div class="sidebar-tools"><label class="side-search"><span class="sr-only">Search</span><input class="search-input side-search-input" value="${esc(state.query)}" placeholder="Search" aria-label="Search name, item, or place" autocomplete="off"><span class="side-search-icon" aria-hidden="true">${svg('search')}</span></label>${sidebarToggle}<button class="icon-button compact-search" type="button" data-action="expand-sidebar-search" aria-label="Search" title="Search">${svg('search')}</button></div><nav class="nav-list" aria-label="Main">${nav}</nav><div class="profile"><button class="profile-link" type="button" data-nav="account" aria-label="${esc(headerName(state.user))}, ${role}" title="${esc(headerName(state.user))}"><span class="avatar" aria-hidden="true">${esc(initials())}</span><span class="profile-details"><span class="profile-name">${esc(headerName(state.user))}</span><span class="profile-role">${role}</span></span></button><button class="icon-button sidebar-signout" type="button" data-action="logout" aria-label="Sign out" title="Sign out">${svg('logout')}</button></div></aside>`;
  return `<div class="app${sidebarCompact ? ' sidebar-compact' : ''}" data-account="${esc(state.user.role)}:${esc(state.user.id)}">${side}<button class="nav-overlay" type="button" data-action="menu-close" aria-label="Close menu" title="Close menu" hidden></button><div class="main-col">${topbar}<main class="main" id="main" tabindex="-1"><div class="content">${pageBody()}</div></main></div></div>`;
}
function pageBody() {
  const banner = state.user.blocked ? '<p class="account-banner">Your account is blocked from new claims. Contact the CSA office.</p>' : '';
  return `${banner}${renderView()}<footer class="footer">LyFind · Campus lost and found</footer>`;
}
function paintChrome() {
  const items = navItems();
  if (!items.some(([key]) => key === state.view) && state.view !== 'help') state.view = items[0][0];
  const current = state.view === 'help' ? 'Help' : items.find(([key]) => key === state.view)?.[1] || 'Dashboard';
  const title = document.querySelector('.topbar-title');
  if (title) { title.textContent = current; title.hidden = state.view === 'home' || state.view === 'today'; }
  const line = state.user ? personLine() : null;
  const whoName = document.querySelector('.who-name');
  const whoMeta = document.querySelector('.who-meta');
  if (line && whoName) {
    const name = headerName(state.user);
    whoName.textContent = name;
    whoName.closest('.who').title = name;
    document.querySelector('.who-avatar').textContent = initials();
    const profile = document.querySelector('.profile-link');
    profile.title = name;
    profile.setAttribute('aria-label', `${name}, ${roleLabel(state.user.role)}`);
    profile.querySelector('.profile-name').textContent = name;
    profile.querySelector('.avatar').textContent = initials();
  }
  if (line && whoMeta) whoMeta.textContent = roleLabel(state.user.role);
  const sideSearch = document.querySelector('.side-search-input');
  if (sideSearch && document.activeElement !== sideSearch) sideSearch.value = state.query;
  const counts = navCounts();
  document.querySelectorAll('.sidebar .nav-subitem').forEach(button => {
    const [key, tab] = button.dataset.navTab.split(':');
    if (navOn(button.dataset.nav) && state.tab[key] === tab) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  document.querySelectorAll('.sidebar .nav-item[data-nav]').forEach(btn => {
    const key = btn.dataset.nav;
    const on = navOn(key);
    btn.classList.toggle('active', on);
    if (on) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
    const existing = btn.querySelector('.nav-count');
    const n = counts[key] || 0;
    if (n) {
      const html = `<span class="nav-count"><span class="sr-only">${n} waiting</span><span aria-hidden="true">${n}</span></span>`;
      if (existing) existing.outerHTML = html;
      else btn.insertAdjacentHTML('beforeend', html);
    } else if (existing) existing.remove();
  });
}
function initials() {
  const user = state.user || {};
  const fallback = splitPendingName(user.name);
  const first = user.first_name?.trim() || fallback.first || '';
  const last = user.last_name?.trim() || fallback.last || '';
  return ([...first][0] || '').concat([...last][0] || '').toUpperCase() || 'U';
}
function render() {
  if (!state.user) {
    if (state.screen === 'auth') renderAuth(); else if (state.screen === 'help') renderPublicHelp(); else renderWelcome();
    return;
  }
  const sideTyping = document.activeElement?.classList?.contains('side-search-input');
  if (!sideTyping) closeMenu(false);
  const frame = document.querySelector('.app');
  const content = frame?.querySelector('.content');
  if (content && frame.dataset.account === `${state.user.role}:${state.user.id}`) {
    const typingSearch = document.activeElement?.classList?.contains('search-input') && document.activeElement.closest('.toolbar');
    const keepBar = typingSearch ? document.activeElement.closest('.toolbar') : null;
    if (keepBar) keepBar.remove();
    paintChrome();
    content.innerHTML = pageBody();
    const fresh = content.querySelector('.toolbar');
    if (keepBar && fresh) fresh.replaceWith(keepBar);
    finishRender();
    return;
  }
  app.innerHTML = shell();
  finishRender();
}

const STUDENT_EXAMPLE = '@lpunetwork.edu.ph';
const ROLE_GUIDE = [
  ['lpu', 'Students and professors', [`Choose <b>Sign up</b>, then <b>LPU member</b>. Use your ${STUDENT_EXAMPLE} email.`, 'Enter the code, your first and last name, and a password. Next time, log in with that email and password.', 'Choose <b>Report lost</b> or <b>Report found</b>. Say what it is, where on campus, and when.', 'Your item moves through Reported, Matched, Verified, and Released. Bring a valid ID to pick it up.']],
  ['guest', 'Guest', ['Choose <b>Sign up</b>, then <b>Guest</b>. Use a personal email. We send a code once.', 'After the code, enter your first name, last name, and password. Your phone number is optional.', 'Choose <b>Report lost</b> or <b>Report found</b>. CSA checks each guest lost report first. You can send up to 3 of each a day.', 'Your item moves through Reported, Matched, Verified, and Released. Pick-up still needs a valid ID.']]
];
const FAQS = [
  ['I lost something. What do I do?', 'Sign in and choose Report lost. Describe the item, where you lost it, and when. Check Notifications for updates from CSA.'],
  ['I found something. What do I do?', 'Choose Report found. Say what it is, where you found it, and where it is now: with you, with a campus guard, or left where it was. If you have it, hand it to CSA or a campus guard. CSA is the main office for checking and claiming lost items. An item cannot be claimed until it reaches the office.'],
  ['How do I prove it is mine?', 'When CSA invites you, answer a few questions only the owner would know. Then show a valid ID at the office. Photos and the exact place of found items stay private.'],
  ['What do I bring to the office?', 'A valid ID. CSA never hands an item over without one. If you found something, bring the item too.'],
  ['How long are items kept?', 'The holding period can vary by item. Ask CSA about the deadline for a specific item.'],
  ['Who can see my report?', 'You and CSA staff. Other students and guests never see your reports, answers, or photos. CSA checks guest reports before anything moves forward.'],
  ['How does matching work?', 'LyFind compares your report with items at CSA using photos and item details. It can use real local AI when available. CSA reviews suggestions and checks ownership before handover.'],
  ['Why did I get a match / why did I not?', 'Staff see ranked suggestions, including a Lower scores list. A good photo and distinctive details can help staff compare items. An invitation means CSA found a possibility and wants you to answer ownership questions.'],
  ['How should I take a photo?', 'Photograph your own item, not a similar one from the internet. Fill the frame, use even light, and include a mark only you would know (keychain, scratch, sticker). CSA photographs the found item the same way.']
];
const STATUS_HELP = [
  ['Reported', 'You told CSA what you lost, or someone handed in what they found.'],
  ['Matched', 'CSA thinks a found item could be yours and invites you to claim it.'],
  ['Verified', 'You answered the ownership questions and CSA checked your ID at the office.'],
  ['Released', 'CSA handed the item to you and recorded it. The report is closed.']
];
const STAFF_FAQS = [
  ['How do I handle a guest report?', 'Guest reports are listed under Lost reports and marked Needs a check. Open the report, then press Check report if it looks real. Matching waits until you do. If it looks like spam, press Hide report. The record is kept.'],
  ['How do I receive an item?', 'Only after the item is in the office. Press Receive item, fill in the form, and add a clear photo and the private details. Matching runs right away. If a finder reported it first, open Found items and press Receive item on their report.'],
  ['What happens when I approve a match?', 'The owner is invited to answer ownership questions. Their answers show under Claims. Nothing is handed over yet.'],
  ['How do I release an item?', 'Open the claim under Claims. Check the answers, then check the owner’s valid ID in person. Pass the office check, add the required photos, and select Approve handover. After physically returning the item, confirm Hand over item. The release is recorded in the audit log.'],
  ['A visitor has no account. Can I still file a report?', 'Yes. Press File a guest report and enter their personal email. If they have no account, they get a one-time code by email and the report saves when they finish signing up. Staff never see the code.'],
  ['Why is a match not shown?', 'CSA can review lower-score candidates in a separate list. Clear photos and distinctive details help staff compare items.'],
  ['Where is the log?', 'Administrators can open Administration, then Audit logs.']
];
const DESK_GUIDE = [
  'Open the <b>Dashboard</b>. The workflow shortcuts show how many lost reports, found items, matches, and claims are waiting.',
  'On <b>Lost reports</b>, open Action needed. Press Check report on a guest report before it can be matched.',
  'When the item is in the office, press <b>Receive item</b> and add a photo. Items still on the way are under Awaiting arrival.',
  'On <b>Matches</b>, review the evidence and choose Invite owner or Reject suggestion.',
  'On <b>Claims</b>, review the answers, verify the ID in person, and approve handover. Record the release after returning the item.'
];
const MEMBER_GUIDE = [
  'Press <b>Report lost</b>. Say what it is, where on campus, and when. A photo of your own item helps.',
  'Found something? Press <b>Report found</b>, say where it is now, and bring it to the CSA office if you still have it.',
  'Follow each item on your <b>Dashboard</b>. It moves through Reported, Matched, Verified, and Released.',
  'When CSA invites you, open <b>My claims</b> and answer questions only you would know.',
  'Bring a valid ID to the CSA office. CSA does not hand an item over without one.'
];
const GUEST_GUIDE = [
  'Press <b>Report lost</b> or <b>Report found</b>. Say what it is, where on campus, and when. You can send up to 3 of each a day.',
  'CSA checks each guest lost report before it moves forward.',
  'Follow it on your <b>Dashboard</b>. It moves through Reported, Matched, Verified, and Released.',
  'If you still have a found item, hand it to CSA or a campus guard after reporting it. Record who currently holds it.',
  'When CSA invites you, open <b>My claims</b>, answer the questions, and bring a valid ID.'
];
const STAFF_MANUAL = [
  ['Dashboard', 'The home page of the desk. Use the four shortcuts to open Lost reports, Found items, Matches, or Claims. Receive item is only for something already in the office. File a guest report files a lost report for a visitor who has no account yet.'],
  ['Lost reports', 'Action needed means you should do something now, including guest reports that still need a check. In progress means the owner was invited or a claim is open. Closed means the item was handed back or the report was hidden. Hidden reports stay on record.'],
  ['Found items', 'In the office is what you can match and hand over. Awaiting arrival is a found report that has not reached the desk. Press Receive item only when you have the item. Add a photo and private details that can help verify ownership.'],
  ['Matches', 'Open a candidate to compare evidence. Choose Invite owner or Reject suggestion. Lower scores contains additional candidates. Waiting for the owner means an invitation has been sent.'],
  ['Claims', 'Pending means the owner answered and you still need to check them. Review the answers online and verify the ID in person. After the office check, add the required photos and approve handover. Record the release after handing over the item. Completed lists items already handed back or not approved. Claims closest to pickup are listed first.'],
  ['Notifications', 'Each card is something waiting: a guest report to check, a match to review, or a claim to open. The button on the card takes you to that item.'],
  ['Administration', 'Staff is who can use this desk. Allowed emails limits school sign-in when the list is in use. Accounts is where you review accounts. Audit logs records sign-ins, checks, and handovers. Clean up marks old unclaimed items as not claimed.'],
  ['Account', 'Save your name and contact details, or change your password using your current one. For a forgotten password, ask a CSA administrator for help. Administrators can open Staff roles and choose Change password next to their own name.']
];
const MEMBER_MANUAL = [
  ['Sign in', 'Students and professors use an @lpunetwork.edu.ph email. The first time, you get one code, then you choose a password. After that, every login is email and password. Guests use a personal email the same way.'],
  ['Report lost', 'Say what it is, where on campus, and when. Add a color and brand if you know them. You can submit without a photo. Do not use a picture of a similar item from the internet.'],
  ['Report found', 'Say what you found, where, and where it is now: with you, with a campus guard, or left where it was. If you still have it, hand it to CSA or a campus guard. Select the correct current location in your report. Nobody can claim it until it arrives.'],
  ['Dashboard', 'Your home page. It shows open reports, invitations, claims in progress, and items already handed back. Each item moves through Reported, Matched, Verified, and Released.'],
  ['My reports', 'Lost lists what you reported missing. Found lists what you turned in or are still bringing to the office. Open and Done split the list once you have a few.'],
  ['My claims', 'When CSA thinks an office item may be yours, the invitation is here. Answer questions only you would know, then bring a valid ID. CSA does not show you match scores.'],
  ['Notifications', 'Updates that need attention appear first. Use Mark as read or Mark all as read to clear the unread count in this browser.'],
  ['Account and password', 'Your name, email, and phone if you added one. Open Accessibility to change the theme, text size, or motion. Set new password asks for the password you use now. If you forget it, visit the CSA office with a valid ID. Staff will set a new password. LyFind cannot email one.']
];
const PUBLIC_MANUAL = [
  ['Who can use it', 'Students and professors sign up with an @lpunetwork.edu.ph email. Guests sign up with a personal email. Both get one code, then a password. Later logins are email and password. The code is never shown on the screen.'],
  ['Report something lost', 'After you sign in, press Report lost. Name the item, the place on campus, and the date. A photo of your own item helps CSA compare it with what is at the office.'],
  ['Report something found', 'Press Report found and say where the item is now. If you still have it, hand it to CSA or a campus guard. Select the correct current location in your report. It cannot be claimed until it is there.'],
  ['The four steps', 'Reported means CSA has your report or the item. Matched means CSA invites you to claim a possible item. Verified means your answers and your ID checked out. Released means the item was handed to you.'],
  ['Pick-up', 'Bring a valid ID. CSA never hands an item over without one. You do not see match scores. Staff decide, then check you in person.']
];
const DEMO_ACCOUNTS = [['Student', 'demo.student@example.test'], ['Professor', 'demo.professor@example.test'], ['Guest', 'demo.guest@example.test'], ['CSA staff', 'demo.staff@example.test'], ['Administrator', 'demo.admin@example.test']];
const DEMO_PASSWORD = 'DemoOnly!2026';
const PW_MIN = 8;
const PW_MAX = 20;
const PW_RULES = [
  ['length', () => `${PW_MIN} to ${PW_MAX} characters, spaces not counted`, () => `Use ${PW_MIN} to ${PW_MAX} characters. Spaces do not count.`],
  ['identity', () => 'Not your name or email', () => 'Do not use your name or email in your password.'],
  ['letter', () => 'Has a letter', () => 'Add at least one letter.'],
  ['mix', () => 'Has a number or symbol', () => 'Add a number or a symbol.']
];
function roleGuide(prefix) {
  const tabsHtml = ROLE_GUIDE.map(([key, label], index) => `<button class="tab" type="button" role="tab" id="${prefix}-tab-${key}" data-guide-tab aria-controls="${prefix}-panel-${key}" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}">${label}</button>`).join('');
  const panels = ROLE_GUIDE.map(([key, label, steps], index) => `<div class="guide-panel" role="tabpanel" id="${prefix}-panel-${key}" aria-labelledby="${prefix}-tab-${key}" ${index ? 'hidden' : ''}><ol class="guide-steps">${steps.map(step => `<li><span>${step}</span></li>`).join('')}</ol></div>`).join('');
  return `<div class="guide" data-guide><div class="tabs" role="tablist" aria-label="Who are you?">${tabsHtml}</div>${panels}</div>`;
}
function passwordSize(password) {
  return [...String(password || '')].filter(ch => !/\s/u.test(ch)).length;
}
function pwChecks(password, name, email, min) {
  const clean = text => String(text || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const flat = clean(password);
  const local = clean(String(email || '').split('@')[0]);
  const words = String(name || '').split(/\s+/).map(clean);
  const uses = (local.length >= 3 && flat.includes(local)) || words.some(word => word.length >= 3 && flat.includes(word));
  const size = passwordSize(password);
  return { length: size >= min && size <= PW_MAX && [...String(password || '')].length <= PW_MAX, identity: !uses, letter: /\p{L}/u.test(password), mix: /[^\p{L}]/u.test(password) };
}
function pwProblem(password, name, email, min) {
  const result = pwChecks(password, name, email, min);
  const rule = PW_RULES.find(([key]) => !result[key]);
  return rule ? rule[2](min) : '';
}
function pwError(name) {
  return `<small class="field-error" id="err-${name}" data-error-for="${name}" role="alert" hidden></small>`;
}
function passwordInput(name, label, autocomplete, placeholder, extra, optional) {
  return `<label class="field"><span>${label}</span><span class="pw"><input name="${name}" type="password" ${optional ? '' : 'required'} autocomplete="${autocomplete}" placeholder="${esc(placeholder)}" ${extra || ''}><button class="pw-toggle" type="button" data-action="toggle-pw" aria-pressed="false" aria-label="Show ${label.toLowerCase()}" title="Show ${label.toLowerCase()}"><span class="pw-eye">${svg('eye')}</span></button></span>${pwError(name)}</label>`;
}
function passwordPolicy() {
  const length = 'A password needs 8 to 20 characters. Spaces do not count.';
  openModal(`<div class="modal-head"><div><h2 id="modal-title">Password policy</h2><p>These are the rules LyFind already uses when you create or change a password.</p></div><button class="icon-button" type="button" data-action="close-modal" aria-label="Close" title="Close">${svg('close')}</button></div><div class="modal-body"><ol class="policy-list"><li><b>Length.</b> ${length}</li><li><b>A letter, and a number or a symbol.</b> The password needs at least one letter, plus a number or a symbol.</li><li><b>Not your name or email.</b> Do not use your name, or the part of your email before the @.</li><li><b>A useful shape.</b> A few words with a number works well, like Blue-Tree-Rain-42.</li><li><b>Too many sign-in tries.</b> Five wrong passwords lock that email for 15 minutes.</li><li><b>Forgot your password.</b> Visit the CSA office with a valid ID. An administrator can set a new password. LyFind cannot email one.</li></ol><div class="modal-actions"><button class="btn primary" type="button" data-action="close-modal">Close</button></div></div>`);
}
function passwordSet(min, confirm, optional) {
  const rules = PW_RULES.map(([key, label]) => `<li data-rule="${key}"><span class="rule-icon" aria-hidden="true">${svg('cross')}</span><span data-rule-label>${label(min)}</span><span class="sr-only" data-rule-state> (not met yet)</span></li>`).join('');
  return `<div class="pw-set" data-pw-set data-min="${min}">
    ${passwordInput('password', optional ? 'New password' : 'Password', 'new-password', `${PW_MIN} to ${PW_MAX} characters`, 'aria-describedby="pw-hint pw-rules"', optional)}
    <div data-password-feedback hidden>
      <p class="pw-hint" id="pw-hint">Use ${PW_MIN} to ${PW_MAX} characters. Spaces do not count. A few words with a number works well, like Blue-Tree-Rain-42.</p>
      <div class="pw-policy-row"><button class="link-button" type="button" data-action="password-policy">Password policy</button></div>
      <div class="pw-meter"><span class="pw-bar" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="pw-label" data-strength aria-live="polite">Password check: start typing</span></div>
      <ul class="pw-checklist" id="pw-rules" aria-label="Password rules">${rules}</ul>
    </div>
    ${confirm ? `${passwordInput('confirm', 'Confirm password', 'new-password', 'Type it again', '', optional)}<p class="pw-match" data-match aria-live="polite"></p>` : ''}
  </div>`;
}
function updatePasswordHelper(box) {
  const form = box.closest('form');
  const min = Number(box.dataset.min) || PW_MIN;
  const password = box.querySelector('[name=password]').value;
  box.querySelector('[data-password-feedback]').hidden = !password;
  const name = ['first_name', 'middle_name', 'last_name', 'suffix', 'name']
    .map(key => form.elements.namedItem(key)?.value || '').filter(Boolean).join(' ');
  const result = pwChecks(password, name, form.elements.namedItem('email')?.value, min);
  let passed = 0;
  box.querySelectorAll('[data-rule]').forEach(item => {
    const ok = Boolean(password) && result[item.dataset.rule];
    if (ok) passed += 1;
    item.classList.toggle('ok', ok);
    item.querySelector('.rule-icon').innerHTML = svg(ok ? 'check' : 'cross');
    item.querySelector('[data-rule-state]').textContent = ok ? ' (met)' : ' (not met yet)';
    if (item.dataset.rule === 'length') {
      const counted = passwordSize(password);
      item.querySelector('[data-rule-label]').textContent = password
        ? `${counted} counted · ${PW_MIN} to ${PW_MAX}, spaces not counted`
        : `${PW_MIN} to ${PW_MAX} characters, spaces not counted`;
    }
  });
  const size = passwordSize(password);
  const level = !password ? 0 : passed < 4 ? 1 : size >= 18 ? 4 : size >= 14 ? 3 : 2;
  const names = ['start typing', 'requirements not met', 'requirements met', 'longer password', 'long password'];
  box.querySelector('.pw-bar').className = `pw-bar l${level}`;
  box.querySelector('[data-strength]').textContent = `Password check: ${names[level]}`;
  const confirm = box.querySelector('[name=confirm]');
  const match = box.querySelector('[data-match]');
  if (confirm && match) {
    const typed = Boolean(confirm.value);
    const same = typed && confirm.value === password;
    match.hidden = !typed;
    match.className = `pw-match ${same ? 'ok' : 'no'}`;
    match.innerHTML = typed ? `${svg(same ? 'check' : 'cross')}<span>${same ? 'The passwords match.' : 'The passwords are not the same yet.'}</span>` : '';
  }
}
function clearFieldErrors(root) {
  const summary = root.querySelector('.form-error');
  if (summary) { summary.hidden = true; summary.textContent = ''; delete summary.dataset.validationSummary; }
  root.querySelectorAll('[data-error-for]').forEach(item => { item.hidden = true; item.textContent = ''; });
  root.querySelectorAll('[aria-invalid]').forEach(input => { input.removeAttribute('aria-invalid'); });
}
function syncValidationSummary(root) {
  const summary = root?.querySelector('.form-error');
  if (!summary || !summary.dataset.validationSummary) return;
  const invalid = [...root.querySelectorAll('[aria-invalid="true"]')].filter(input => {
    if (!input.disabled) return true;
    input.removeAttribute('aria-invalid');
    const slot = root.querySelector(`[data-error-for="${CSS.escape(input.name)}"]`);
    if (slot) { slot.hidden = true; slot.textContent = ''; }
    return false;
  });
  const count = invalid.length;
  summary.hidden = !count;
  if (count) {
    const signIn = ['login', 'switch-account'].includes(root.dataset.form);
    const requestCode = ['register', 'school-request'].includes(root.dataset.form);
    const entries = invalid.map(input => ({ input, message: root.querySelector(`[data-error-for="${CSS.escape(input.name)}"]`)?.textContent })).filter(entry => entry.message);
    const title = requestCode ? (root.elements.namedItem('email')?.value.trim() ? 'Check your email address' : 'Enter your email to continue') : signIn ? 'Check your sign-in details' : count === 1 ? 'One detail needs attention' : `${count} details need attention`;
    const links = entries.map(({input,message}) => `<li><a href="#${esc(input.id)}" data-error-link>${esc(message)}</a></li>`).join('');
    summary.innerHTML = `<span class="validation-symbol" aria-hidden="true">${svg('alert')}</span><div><strong>${esc(title)}</strong><ul class="validation-links">${links}</ul></div>`;
  }
}
function showFieldErrors(root, fields) {
  let first = null;
  Object.entries(fields || {}).forEach(([name, message]) => {
    const key = CSS.escape(name);
    let slot = root.querySelector(`[data-error-for="${key}"]`);
    const input = root.querySelector(`[name="${key}"]`);
    if (!input) return;
    if (!input.id) input.id = `validation-field-${++fieldHintNumber}`;
    if (!slot) {
      slot = document.createElement('small');
      slot.className = 'field-error';
      slot.dataset.errorFor = name;
      slot.id = `field-error-${++fieldHintNumber}`;
      (input.closest('.field') || input.parentElement).append(slot);
    }
    slot.hidden = false;
    slot.textContent = message;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', [...new Set([...(input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean), slot.id])].join(' '));
    first = first || input;
  });
  const step = first?.closest('.wizard-step[hidden]');
  if (step) {
    const steps = [...root.querySelectorAll('.wizard-step')];
    showWizardStep(root, steps, steps.indexOf(step));
  }
  const summary = root.querySelector('.form-error');
  if (first && summary) {
    summary.dataset.validationSummary = 'true';
    syncValidationSummary(root);
  }
  const target = first && summary ? summary : first;
  target?.focus();
  target?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  return Boolean(first);
}
document.addEventListener('click', event => {
  const link = event.target.closest?.('[data-error-link]');
  if (!link) return;
  const form = link.closest('form');
  const input = document.getElementById(link.getAttribute('href').slice(1));
  if (!form || !input || !form.contains(input)) return;
  event.preventDefault();
  const step = input.closest('.wizard-step[hidden]');
  if (step) { const steps = [...form.querySelectorAll('.wizard-step')]; showWizardStep(form, steps, steps.indexOf(step)); }
  input.focus(); input.scrollIntoView({block:'center',behavior:'auto'});
});
const NAME_SUFFIXES = new Set(['jr', 'jr.', 'sr', 'sr.', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x']);
function suffixProblem(value) {
  const suffix = String(value || '').trim().toLowerCase();
  return suffix && !NAME_SUFFIXES.has(suffix)
    ? 'Use Jr., Sr., or a Roman numeral from II to X, or leave it blank.' : '';
}
function splitPendingName(value) {

  const parts = String(value || '').replace(/,/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return {};
  let suffix = '';
  if (parts.length > 1 && NAME_SUFFIXES.has(parts[parts.length - 1].toLowerCase())) suffix = parts.pop();
  if (parts.length === 1) return { first: parts[0], suffix };
  if (parts.length === 2) return { first: parts[0], last: parts[1], suffix };
  return { first: parts[0], middle: parts.slice(1, -1).join(' '), last: parts.at(-1), suffix };
}
function nameFields(seed = '') {
  const name = typeof seed === 'string' ? splitPendingName(seed) : {
    first: seed.first_name, middle: seed.middle_name, last: seed.last_name, suffix: seed.suffix
  };
  return `<div class="name-grid">
    ${field('first_name', 'First name', 'text', { required: true, maxlength: 40, autocomplete: 'given-name', value: name.first || '' })}
    ${field('last_name', 'Last name', 'text', { required: true, maxlength: 40, autocomplete: 'family-name', value: name.last || '' })}
    ${field('middle_name', 'Middle name', 'text', { maxlength: 40, autocomplete: 'additional-name', value: name.middle || '' })}
    ${field('suffix', 'Suffix', 'text', { maxlength: 12, autocomplete: 'honorific-suffix', value: name.suffix || '', placeholder: 'Jr., III', hint: 'Use Jr., Sr., or II–X. Leave blank if you have no suffix.' })}
  </div>`;
}
function studentNumberFrom(email) {
  const local = String(email || '').trim().toLowerCase().split('@')[0];
  return /^\d{4}-\d{1,2}-\d{5}$/.test(local) && String(email || '').trim().toLowerCase().endsWith('@lpunetwork.edu.ph') ? local : '';
}
function phoneProblem(value) {
  const phone = String(value || '').trim();
  if (!phone) return '';
  if (!/^\+?[\d\s().-]+$/.test(phone)) return 'Use numbers only in the phone field.';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return 'Enter a phone number with 10 to 15 digits, like 0917 123 4567.';
  return '';
}
function accountNumberField(value, readonly = false, hint) {
  return field('student_number', 'LPU account number', 'text', {
    value, readonly, required: true, maxlength: 13, placeholder: '2025-02-48317',
    hint: hint || (readonly ? 'Filled from your LPU email or the school roster.' : 'Use your assigned number. It starts with your enrollment or employment year.')
  });
}
function contactFields() {
  return field('phone', 'Phone', 'tel', { maxlength: 20, placeholder: '0917 123 4567', autocomplete: 'tel', inputmode: 'tel', hint: 'Saved once, so staff never retype it when you claim an item.' });
}
function checkSchoolPassword(data) {
  const problems = {};
  const first = String(data.first_name || '').trim();
  const middle = String(data.middle_name || '').trim();
  const last = String(data.last_name || '').trim();
  const suffix = String(data.suffix || '').trim();
  if (first.length < 2) problems.first_name = 'Enter at least two letters.';
  else if (first.length > 40) problems.first_name = 'Use 40 characters or fewer.';
  if (last.length < 2) problems.last_name = 'Enter at least two letters.';
  else if (last.length > 40) problems.last_name = 'Use 40 characters or fewer.';
  if (middle.length > 40) problems.middle_name = 'Use 40 characters or fewer.';
  const suffixError = suffixProblem(suffix);
  if (suffixError) problems.suffix = suffixError;
  const display = [first, middle, last, suffix].filter(Boolean).join(' ');
  const weak = pwProblem(data.password || '', display, data.email, PW_MIN);
  if (weak) problems.password = weak;
  if ((data.confirm || '') !== (data.password || '')) problems.confirm = 'The two passwords are not the same.';
  const phone = phoneProblem(data.phone);
  if (phone) problems.phone = phone;
  return problems;
}
function checkSignUp(data) {
  const problems = {};
  if (!String(data.name || '').trim()) problems.name = 'Add your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || '').trim())) problems.email = 'Enter a valid email address.';
  const weak = pwProblem(data.password || '', data.name, data.email, PW_MIN);
  if (weak) problems.password = weak;
  if ((data.confirm || '') !== (data.password || '')) problems.confirm = 'The two passwords are not the same.';
  return problems;
}
function officeVisit() {
  return `<div class="office-visit"><span class="icon-tile" aria-hidden="true">${svg('pin')}</span><div><h3>East Building · Ground floor</h3><p>The Center for Student Affairs (CSA) office is on the ground floor of the East Building at LPU Cavite.</p><p class="meta">Go to the East Building and look for the CSA office on the ground floor. Campus security can help you find the building.</p><div class="row-actions"><a class="btn secondary sm" href="mailto:${esc(OFFICE.email)}">${svg('mail')} Email CSA</a><a class="btn secondary sm" href="tel:${OFFICE.phone.replace(/[^\d+]/g, '')}">${svg('phone')} Call campus</a></div></div></div>`;
}
function helpContent() {
  const staff = operational();
  const signedIn = Boolean(state.user);
  const guest = state.user?.role === 'guest';
  const demo = !signedIn && state.config.demo_mode ? `<section class="card quiet" aria-labelledby="demo-h"><details class="fold"><summary id="demo-h">Sample accounts</summary><p class="muted">Made-up people for trying LyFind. These accounts already have a password. Use the email and password form on the sign-in page.</p><div class="table-wrap"><table><thead><tr><th>Role</th><th>Email</th></tr></thead><tbody>${DEMO_ACCOUNTS.map(([role, email]) => `<tr><td>${role}</td><td>${esc(email)}</td></tr>`).join('')}</tbody></table></div><p class="meta" style="margin:16px 0 0">Password for the sample accounts: <b>${DEMO_PASSWORD}</b></p></details></section>` : '';
  const stages = `<ol class="tracker help-tracker" aria-label="The four steps">${STAGES.map((name, index) => `<li class="later"><span class="step-name"><span class="mark" aria-hidden="true">${svg(STAGE_ICONS[index])}</span><span>${name}</span></span><p>${STATUS_HELP[index][1]}</p></li>`).join('')}</ol>`;
  const pages = !signedIn ? PUBLIC_MANUAL : staff ? STAFF_MANUAL.filter(([title]) => administrator() || title !== 'Administration') : MEMBER_MANUAL;
  const manual = `<section class="card" aria-labelledby="help-manual"><h2 id="help-manual">How to use LyFind</h2><p class="card-sub">${staff ? 'What each page on the staff desk is for, in the order you use them.' : 'What to do on each page, from sign-in to pick-up.'}</p><div class="manual">${pages.map(([title, text]) => `<section class="manual-topic"><h3>${title}</h3><p>${text}</p></section>`).join('')}</div></section>`;
  const matching = `<section class="card" aria-labelledby="help-match"><h2 id="help-match">How matching works</h2>
      <p class="card-sub">LyFind compares lost reports with items received by CSA. It can use descriptions, item details, and available photos.</p>
      <ul class="tick-list">
        <li>${svg('search')}<span><b>Report without a photo.</b> Include details such as color, brand, location, and distinctive marks.</span></li>
        <li>${svg('camera')}<span><b>Use a photo of your actual item.</b> A clear photo gives staff more evidence to compare.</span></li>
        <li>${svg('match')}<span><b>Staff review suggestions.</b> A high score means the pair ranked well. CSA still checks ownership evidence and a valid ID before handing over the item.</span></li>
      </ul>
    </section>`;
  const steps = list => `<ol class="guide-steps">${list.map(step => `<li><span>${step}</span></li>`).join('')}</ol>`;
  const start = !signedIn
    ? `<section class="card" aria-labelledby="help-start"><h2 id="help-start">Get started</h2><p class="card-sub">Students and professors share one path. Guests have their own.</p>${roleGuide('help')}</section>`
    : `<section class="card" aria-labelledby="help-start"><h2 id="help-start">${staff ? 'Your daily routine' : 'What to do next'}</h2><p class="card-sub">${staff ? 'Work from the Dashboard, top to bottom.' : 'Five steps from a lost item to pick-up.'}</p>${steps(staff ? DESK_GUIDE : guest ? GUEST_GUIDE : MEMBER_GUIDE)}</section>`;
  const faqs = staff ? [...STAFF_FAQS.filter(([question]) => administrator() || question !== 'Where is the log?'), FAQS[4], FAQS[8]] : FAQS;
  const office = `<section class="card" aria-labelledby="help-office"><h2 id="help-office">Contact the CSA office</h2>${officeVisit()}<div class="manual"><section class="manual-topic"><h3>Bringing a found item</h3><p>File a found report, keep the item safe, and hand it to CSA. Tell staff your report reference. Do not give it to someone claiming ownership yourself.</p></section><section class="manual-topic"><h3>Collecting an item</h3><p>Check your claim instructions first. Bring a valid ID and your claim reference. CSA must complete ownership verification before handover.</p></section></div></section>`;
  const tasks = staff ? [['lostReport','Review reports','Check guest submissions before matching.','lost'],['foundBox','Receive an item','Record it only after it reaches the office.','items'],['match','Review matches','Compare evidence before inviting an owner.','matches'],['claimCheck','Verify a claim','Check private answers and ID before handover.','claims']] : [['lostReport','Report a lost item','Describe your own item and add identifying details.','lost'],['foundBox','Report a found item','Record where it is and bring it to CSA.','found'],['documents','Track your reports','Open a report to see its progress.','reports'],['claimCheck','Respond to an invitation','Answer ownership questions in My claims.','claims']];
  const taskCards = `<section class="help-task-grid" aria-label="Find help by task">${tasks.map(([icon,title,copy,dest]) => `<article class="card help-task"><span class="icon-tile" aria-hidden="true">${svg(icon)}</span><h3>${title}</h3><p>${copy}</p>${!signedIn ? button('Login to continue','go-login','','secondary sm') : staff || ['reports','claims'].includes(dest) ? navButton(title,dest,'secondary sm') : button(title,dest,'','secondary sm')}</article>`).join('')}</section>`;
  const access = `<section class="card" id="help-access"><h2>Use LyFind your way</h2><div class="manual"><section class="manual-topic"><h3>Reading and display</h3><p>Open Accessibility to choose light or dark mode, larger text, stronger focus indicators, or reduced motion.</p></section><section class="manual-topic"><h3>Keyboard navigation</h3><p>Use Tab to move between controls, Enter or Space to activate buttons, and Escape to close dialogs. The Accessibility page lists available shortcuts.</p></section><section class="manual-topic"><h3>Something did not save?</h3><p>Read the message beside the highlighted field. Correct it and submit again. If a connection fails, check your reports before retrying to avoid duplicate submissions.</p></section><section class="manual-topic"><h3>Can’t sign in?</h3><p>Check your email and password, including Caps Lock. For account recovery, contact CSA and bring a valid ID. Never share your password or verification code.</p></section></div>${signedIn ? navButton('Accessibility','accessibility','secondary sm') : ''}</section>`;
  const topic = (title, hint, content) => `<details class="help-topic"><summary><span><strong>${title}</strong><span class="help-topic-hint">${hint}</span></span><span class="help-topic-chevron" aria-hidden="true">${svg('chevronDown')}</span></summary><div class="help-topic-body">${content}</div></details>`;
  return `<div class="page-stack help-page help-simple">${pageHead('How can we help?', 'Choose a task or search for an answer. Only open what you need.')}
    <section class="help-search-panel"><label class="search-box help-search">Search Help<input type="search" id="help-search" placeholder="Try “photo”, “ID”, or “pickup”" autocomplete="off" aria-controls="help-faq-list help-topics"></label><p class="meta help-count" id="help-count" role="status" aria-live="polite"></p></section>
    <section class="help-quick-start" aria-labelledby="help-task-title"><h2 id="help-task-title">What do you need to do?</h2>${taskCards}</section>
    <section class="card help-answers" aria-labelledby="help-faq"><h2 id="help-faq">Common questions</h2><div class="faq flush" id="help-faq-list">${faqs.map(([question, answer]) => `<details class="faq-item"><summary>${question}</summary><p>${answer}</p></details>`).join('')}</div></section>
    <section class="card help-guides" aria-labelledby="help-guides-title"><h2 id="help-guides-title">More help</h2><div id="help-topics">
      ${topic(staff ? 'Your daily routine' : 'Get started', staff ? 'A short guide for the CSA desk' : 'From reporting an item to collecting it', start)}
      ${topic('Find your way around', 'What each page is for', manual)}
      ${topic('How matching works', 'Photos, scores, and ownership checks', matching)}
      ${topic('What the statuses mean', 'Understand the progress of an item', `<section aria-labelledby="help-status"><h2 id="help-status">What the statuses mean</h2>${stages}</section>`)}
      ${topic('Contact the CSA office', 'East Building · Ground floor', office)}
      ${topic('Reading, display, and sign-in help', 'Text size, keyboard controls, and account recovery', access)}
      ${topic('Privacy and ownership', 'Keep your information safe', '<p>Reports and identifying details are private to you and authorized CSA staff. A matching score is a suggestion; CSA still verifies ownership.</p><p>Keep passwords, ID numbers, and signatures out of descriptions. Use the protected claim screen for requested identity evidence.</p>')}
    </div></section>
    <aside class="help-contact-strip"><span class="icon-tile" aria-hidden="true">${svg('pin')}</span><div><h2>Still need help?</h2><p>Visit CSA, East Building, ground floor.</p></div><a class="btn secondary" href="mailto:${esc(OFFICE.email)}">${svg('mail')} Email CSA</a></aside>${demo}
    </div>`;
}
function filterHelp(text) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  let shown = 0;
  document.querySelectorAll('#help-faq-list .faq-item, #help-topics > .help-topic').forEach(item => {
    const body = item.textContent.toLowerCase();
    const match = words.every(word => body.includes(word));
    item.hidden = !match;
    if (match) shown += 1;
  });
  const note = document.querySelector('#help-count');
  document.querySelectorAll('.help-quick-start').forEach(section => { section.hidden = Boolean(words.length); });
  document.querySelectorAll('.help-answers, .help-guides').forEach(section => { section.hidden = !Array.from(section.querySelectorAll('.faq-item, .help-topic')).some(item => !item.hidden); });
  if (note) note.textContent = !words.length ? '' : shown ? `${shown} result${shown === 1 ? '' : 's'} found. Open a question or guide below.` : 'No answers found. Try “photo”, “ID”, or “pickup”, or contact CSA below.';
}
function renderPublicHelp() {
  app.innerHTML = `${publicNav(false)}<main id="main" tabindex="-1"><div class="wrap help-public">${helpContent()}</div></main>`;
  closeMenu(false);
  finishRender();
}
function publicNav(onWelcome) {
  const pageLinks = [['what', 'About', 'home'], ['how', 'How it works', 'activity'], ['start', 'Get started', 'plus'], ['faq', 'FAQ', 'bulb'], ['contact', 'Contact', 'pin']];
  const topLink = ([id, label]) => onWelcome ? `<a href="#${id}">${label}</a>` : `<button class="pub-link" type="button" data-action="go-section" data-section="${id}">${label}</button>`;
  const sideLink = ([id, label, icon]) => onWelcome
    ? `<a class="nav-item" href="#${id}"><span aria-hidden="true">${svg(icon)}</span><span>${label}</span></a>`
    : `<button class="nav-item" type="button" data-action="go-section" data-section="${id}"><span aria-hidden="true">${svg(icon)}</span><span>${label}</span></button>`;
  const desktop = `<nav class="pub-links" aria-label="${onWelcome ? 'On this page' : 'Site'}">${pageLinks.map(topLink).join('')}<button class="pub-link" type="button" data-action="go-help">Help</button></nav>`;
  const drawerItems = pageLinks.map(sideLink).join('')
    + `<button class="nav-item" type="button" data-action="go-help"><span aria-hidden="true">${svg('help')}</span><span>Help</span></button>`;
  return `<header class="pub-nav"><div class="pub-nav-inner"><button class="menu-button" type="button" data-action="menu" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false">${svg('menu')}</button><button class="wordmark" type="button" data-action="go-welcome" aria-label="LyFind home"><span class="logo-mark">${LOGO}</span>LyFind</button>${desktop}<div class="pub-actions"><button class="btn secondary" type="button" data-action="go-login">Login</button><button class="btn primary" type="button" data-action="go-register">Sign up</button></div></div></header><button class="nav-overlay" type="button" data-action="menu-close" aria-label="Close menu" hidden></button><aside class="pub-drawer" id="sidebar"><div class="drawer-head"><button class="wordmark" type="button" data-action="go-welcome" aria-label="LyFind home"><span class="logo-mark">${LOGO}</span>LyFind</button><button class="icon-button drawer-close" type="button" data-action="menu-close" aria-label="Close menu">${svg('close')}</button></div><nav class="nav-list" aria-label="Menu">${drawerItems}</nav><div class="drawer-actions"><button class="btn secondary" type="button" data-action="go-login">Login</button><button class="btn primary" type="button" data-action="go-register">Sign up</button></div></aside>`;
}
function renderWelcome() {
  const feature = (icon, title, text, action = '') => `<article class="welcome-feature"><span class="icon-tile" aria-hidden="true">${svg(icon)}</span><h3>${title}</h3><p>${text}</p>${action}</article>`;
  app.innerHTML = `${publicNav(true)}<main id="main" class="welcome-modern" tabindex="-1">
    <section class="welcome-hero"><div class="welcome-shell"><p class="welcome-tag">${svg('pin')} LPU CAVITE · CAMPUS LOST & FOUND</p><h1>Lost happens.<br><span>Finding starts here.</span></h1><p class="welcome-lead">A familiar backpack. Your everyday keys. Something that matters.<br>Let’s help it find its way back to you.</p><div class="welcome-actions">${button('Report a lost item ' + svg('arrow'), 'go-login', '', 'primary big')}${button('I found something', 'go-login', '', 'secondary big')}</div><p class="welcome-caption">Sign in to report an item. New here? <button class="link-button" data-action="go-register" type="button">Create an account</button></p>
    <div class="welcome-preview"><div class="welcome-preview-top"><span class="wordmark"><span class="logo-mark">${LOGO}</span>LyFind</span><span class="welcome-demo-label">An example journey</span></div><div class="welcome-preview-body"><div class="welcome-preview-item"><span class="reunion-bag">${svg('bag')}</span><div><span class="welcome-overline">YOUR LOST REPORT</span><h2>One backpack.<br>One step closer.</h2><p>Your details help CSA review possible matches.</p></div></div><div class="welcome-journey">${[['documents','Report','Describe your item'],['match','Match','CSA compares evidence'],['id','Verify','Prove ownership'],['returnItem','Collect','Back where it belongs']].map(([icon,title,copy],i)=>`<div><span class="welcome-step">${svg(icon)}</span><span><b>${title}</b><small>${copy}</small></span></div>`).join('')}</div></div><div class="welcome-preview-foot">${svg('shield')} Private details. Staff-reviewed matches. Verified handovers.</div></div></div></section>
    <section id="what" class="welcome-section"><div class="welcome-shell"><div class="welcome-section-head"><div><p class="welcome-overline">A LITTLE LESS WORRY</p><h2>A clearer way<br>from lost to found.</h2></div><p>One place to report an item, follow its progress, and know when it’s time to visit CSA.</p></div><div class="welcome-features">${feature('lostReport','Tell us what’s missing','Add a description, campus location, and a photo of your own item if you have one.')}${feature('notices','Know your next step','Follow report updates and private invitations from your dashboard.')}${feature('shield','Ownership comes first','Found-item details stay private. CSA checks the evidence and your ID before handover.')}</div></div></section>
    <section id="how" class="welcome-section"><div class="welcome-shell welcome-how"><div><p class="welcome-overline">HOW IT WORKS</p><h2>Small steps.<br>A safer return.</h2><p class="welcome-section-copy">LyFind helps connect the details. CSA makes the decision.</p><button class="btn secondary" type="button" data-action="go-help">Explore the help center ${svg('arrow')}</button></div><ol class="welcome-steps">${[['01','Make your report','Lost something? Describe your own item. Found something? Say where it is now and bring it to CSA.'],['02','Let CSA review','Staff compare reports with items received at the office. A possible match is an invitation to verify, not proof of ownership.'],['03','Verify and collect','Answer ownership questions privately. Follow your claim instructions and bring a valid ID for pickup.']].map(([n,title,text])=>`<li><span>${n}</span><div><h3>${title}</h3><p>${text}</p></div></li>`).join('')}</ol></div></section>
    <section id="start" class="welcome-section"><div class="welcome-shell"><div class="welcome-section-head"><div><p class="welcome-overline">MADE FOR OUR CAMPUS</p><h2>Your place in LyFind.</h2></div><p>The same care for every item, with the right tools for each person.</p></div><div class="welcome-features">${feature('id','Students & professors','Use your LPU email to create an account, submit reports, and follow your claims.', button('LPU sign up', 'go-school', '', 'secondary'))}${feature('user','Guests','Use your personal email. CSA reviews guest lost reports before matching.', '<button class="btn secondary" type="button" data-action="signup-kind" data-kind="guest">Guest sign up</button>')}${feature('adminAccess','CSA staff','Receive items, review possible matches, verify ownership, and record safe handovers.', button('Staff login', 'go-login', '', 'secondary'))}</div></div></section>
    <section id="faq" class="welcome-section"><div class="welcome-shell welcome-faq"><div><p class="welcome-overline">GOOD TO KNOW</p><h2>A few answers<br>before you start.</h2><button class="btn secondary welcome-help-button" type="button" data-action="go-help">Open Help center ${svg('arrow')}</button></div><div class="welcome-questions">${[['Can I browse found items?','Found-item photos and identifying details stay private. Submit a lost report so CSA can review possible matches.'],['Do I need a photo?','You can report without one. If you add a photo, use your actual item rather than a similar image from the internet.'],['What if I found an item?','Sign in and submit a found report. If it is with you, hand it to CSA or a campus guard. Update your report if you hand it to a guard. Items cannot be claimed before CSA receives them.'],['What should I bring for pickup?','Follow the instructions in My claims. Bring a valid ID and your claim reference; staff must verify ownership before returning the item.']].map(([q,a])=>`<details class="faq-item"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>
    <section id="contact" class="welcome-section"><div class="welcome-shell welcome-office"><div><span class="icon-tile">${svg('pin')}</span><p class="welcome-overline">HERE TO HELP</p><h2>Meet us at CSA.</h2><p>East Building, ground floor<br>LPU Cavite campus</p><div class="welcome-actions"><a class="btn secondary" href="mailto:${esc(OFFICE.email)}">${svg('mail')} Email CSA</a><a class="btn secondary" href="tel:${OFFICE.phone.replace(/[^\d+]/g,'')}">Call campus</a></div><p class="welcome-caption">Confirm office hours before travelling. Bring a valid ID for pickup.</p></div><div class="welcome-office-note"><span>${svg('foundBox')}</span><h3>Found it?<br>Help return it.</h3><p>A small act of care can make someone’s day. Report it, keep it safe, and hand it to CSA.</p>${button('Get started ' + svg('arrow'),'go-register','','primary')}</div></div></section>
    <section class="welcome-final welcome-shell"><p class="welcome-overline">BACK WHERE IT BELONGS</p><h2>Your next step starts here.</h2><p>Report. Track. Verify. Reconnect.</p><div class="welcome-actions">${button('Create an account','go-register','','primary big')}${button('Login','go-login','','secondary big')}</div></section>
    </main><footer class="welcome-footer"><div class="welcome-shell"><div><span class="wordmark"><span class="logo-mark">${LOGO}</span>LyFind</span><p>Campus lost and found,<br>with care at every step.</p></div><nav aria-label="Footer"><a href="#what">About</a><a href="#how">How it works</a><a href="#faq">Questions</a><a href="#contact">CSA office</a><button class="link-button" type="button" data-action="go-help">Help center</button></nav><p class="welcome-footer-bottom">LyFind · LPU Cavite · Center for Student Affairs</p></div></footer>`;
  finishRender();
  watchSections();
}
function renderWelcomeLegacy() {
  const steps = [
    ['pencil', 'Reported', 'Tell CSA what you lost, where on campus, and when.'],
    ['match', 'Matched', 'CSA compares your report with items at the office.'],
    ['shield', 'Verified', 'Answer owner-only questions, then show a valid ID.'],
    ['check', 'Released', 'CSA hands it over and records the return.']
  ];
  const people = [
    ['user', 'Students and professors', 'Sign up, then LPU. One code, then a password. Report lost or found, and follow the four steps.'],
    ['mail', 'Guests', 'Sign up, then Guest. One code to a personal email. Report lost or found, and follow the four steps.']
  ];
  const facts = [
    ['4 steps', 'Report to pick-up'],
    ['ID required', 'At every handover'],
    ['LPU email', 'Code once, then a password'],
    ['On record', 'Every return is logged']
  ];
  const contact = [
    ['pin', 'Visit', `${OFFICE.name}`, OFFICE.place],
    ['clock', 'Office hours', OFFICE.hours, 'Closed on holidays'],
    ['mail', 'Contact', OFFICE.email, OFFICE.phone, `mailto:${OFFICE.email}`, `tel:${OFFICE.phone.replace(/[^\d+]/g, '')}`]
  ];
  const linked = (text, href) => href ? `<a href="${esc(href)}">${esc(text)}</a>` : esc(text);
  app.innerHTML = `${publicNav(true)}<main id="main">
    <section class="hero"><div class="hero-inner">
      <div class="hero-copy">
        <p class="eyebrow">LPU Cavite</p>
        <h1>Lost something on campus? <span class="accent">Get it back.</span></h1>
        <p class="lead">Tell CSA what you lost or found. Track your report here and collect your item after verifying ownership.</p>
        <div class="hero-cta"><button class="btn primary big" type="button" data-action="go-login">Login</button><button class="btn secondary big" type="button" data-action="go-register">Sign up</button></div>
        <p class="hero-note">Students and professors use an ${STUDENT_EXAMPLE} email. Guests use a personal email. One code, then a password.</p>
      </div>
      <div class="hero-visual"><img src="/assets/hero.jpg" alt="A green backpack, brass keys with a yellow tag, a brown wallet, and a phone laid out on a dark desk"></div>
    </div></section>
    <section class="stats-band" aria-label="How LyFind works"><div class="wrap"><div class="stats-strip">${facts.map(([n, label]) => `<div><strong>${n}</strong><span>${label}</span></div>`).join('')}</div></div></section>
    <section class="band" id="what"><div class="wrap split">
      <div class="photo-card"><img src="/assets/campus.jpg?v=229" alt="Lyceum of the Philippines University campus, with palm trees and the main building" loading="lazy"></div>
      <div><p class="eyebrow">What is LyFind?</p><h2 class="big-title">One place to report, track, and collect lost items.</h2><p class="lead dark">Items found around campus are kept safely at the CSA office. LyFind connects your report to those items, so you do not have to walk from desk to desk or guess if anyone found it.</p><ul class="tick-list"><li>${svg('check')}<span><b>No guessing.</b> You always see which step your item is on.</span></li><li>${svg('check')}<span><b>Safe handovers.</b> Items only go to the person who proves they own them.</span></li><li>${svg('check')}<span><b>Simple for everyone.</b> Plain words, big buttons, and works on a phone.</span></li></ul></div>
    </div></section>
    <section class="band alt" id="how"><div class="wrap"><p class="eyebrow center">How it works</p><h2 class="big-title center">From report to return</h2><p class="section-lead">Follow these four steps in your dashboard.</p>
      <ol class="how-grid">${steps.map(([icon, title, text]) => `<li class="how-card"><span class="how-icon">${svg(icon)}</span><h3>${title}</h3><p>${text}</p></li>`).join('')}</ol>
    </div></section>
    <section class="band" id="who"><div class="wrap"><p class="eyebrow center">Who it is for</p><h2 class="big-title center">Made for the whole campus</h2><p class="section-lead">Students and professors use the same steps. Guests use a personal email.</p>
      <div class="who-grid">${people.map(([icon, title, text]) => `<article class="who-card"><span class="icon-tile">${svg(icon)}</span><h3>${title}</h3><p>${text}</p></article>`).join('')}</div>
    </div></section>
    <section class="band alt" id="start"><div class="wrap"><p class="eyebrow center">Get started</p><h2 class="big-title center">How to log in or sign up</h2><p class="section-lead">Students and professors share one path. Guests have their own.</p>
      <div class="guide-wrap">${roleGuide('welcome')}<div class="hero-cta center"><button class="btn primary big" type="button" data-action="go-login">Login</button><button class="btn secondary big" type="button" data-action="go-register">Sign up</button></div></div>
    </div></section>
    <section class="band" id="faq"><div class="wrap"><p class="eyebrow center">Questions</p><h2 class="big-title center">Frequently asked questions</h2><p class="section-lead">Short answers to what people ask most.</p>
      <div class="faq">${FAQS.map(([question, answer]) => `<details class="faq-item"><summary>${question}</summary><p>${answer}</p></details>`).join('')}</div>
    </div></section>
    <section class="band alt" id="contact"><div class="wrap"><p class="eyebrow center">Contact</p><h2 class="big-title center">Visit the CSA office</h2><p class="section-lead">Bring a valid ID when you come to pick up an item.</p>
      <div class="contact-grid">${contact.map(([icon, title, line, extra, lineHref, extraHref]) => `<article class="contact-card"><span class="icon-tile">${svg(icon)}</span><h3>${title}</h3><p><b>${linked(line, lineHref)}</b></p><p>${linked(extra, extraHref)}</p></article>`).join('')}</div>
    </div></section>
    <section class="band close-band"><div class="wrap">
      <p class="found-strip"><span class="icon-tile sm">${svg('pin')}</span><span><b>Found something?</b> Report it in LyFind, then hand it to CSA or a campus guard. CSA remains the main office for lost-item inquiries and claims.</span></p>
      <div class="cta-card"><div><h2>Ready to find it?</h2><p>Log in with your email and password. New here? Students and professors choose LPU. A personal email chooses Guest.</p><div class="hero-cta"><button class="btn primary big" type="button" data-action="go-login">Login</button><button class="btn secondary big" type="button" data-action="go-register">Sign up</button></div></div><img src="/assets/handover.jpg" alt="A CSA staff member handing a black backpack back to a smiling student at the office desk" loading="lazy"></div>
    </div></section>
  </main><footer class="pub-footer"><div class="wrap">
    <div class="footer-grid">
      <div><span class="wordmark small"><span class="logo-mark">${LOGO}</span>LyFind</span><p>LPU Cavite CSA’s lost and found for students, professors, and guests. Four steps: Reported, Matched, Verified, Released.</p></div>
      <div><h3>Links</h3><ul class="footer-links"><li><a href="#what">About</a></li><li><a href="#how">How it works</a></li><li><a href="#start">Get started</a></li><li><a href="#faq">FAQ</a></li><li><a href="#contact">Contact</a></li><li><button class="footer-link" type="button" data-action="go-help">Help</button></li><li><button class="footer-link" type="button" data-action="go-login">Login</button></li></ul></div>
      <div><h3>CSA office</h3><ul><li>${esc(OFFICE.place)}</li><li>${esc(OFFICE.hours)}</li><li>${linked(OFFICE.email, `mailto:${OFFICE.email}`)}</li><li>${linked(OFFICE.phone, `tel:${OFFICE.phone.replace(/[^\d+]/g, '')}`)}</li></ul></div>
    </div>
    <div class="footer-bottom"><span>© 2026 LyFind</span><span>CSA Automated Lost and Found</span></div>
  </div></footer>`;
  closeMenu(false);
  finishRender();
  watchSections();
}
let sectionSpy = null;
function watchSections() {
  sectionSpy?.disconnect();
  const links = [...document.querySelectorAll('.pub-links a[href^="#"]')];
  if (!links.length || !('IntersectionObserver' in window)) return;
  sectionSpy = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(link => {
        if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach(link => { const target = document.querySelector(link.getAttribute('href')); if (target) sectionSpy.observe(target); });
}
const QUICK_DEMO_ROLES = [
  ['student', 'Student', 'demo.student@example.test', 'user'],
  ['professor', 'Professor', 'demo.professor@example.test', 'documents'],
  ['guest', 'Guest', 'demo.guest@example.test', 'mail'],
  ['admin', 'CSA Admin', 'demo.admin@example.test', 'shield'],
];
function syncQuickTools() {
  const tools = document.querySelector('#quick-tools');
  if (!tools) return;
  if (!tools.querySelector('[data-action="toggle-theme"]')) {
    tools.innerHTML = `<button type="button" class="quick-control" data-action="toggle-theme"></button><button type="button" class="quick-control" data-action="quick-demo" aria-label="Demo accounts" title="Demo accounts" aria-haspopup="dialog" hidden>${svg('more')}</button>`;
  }
  updateQuickThemeButton(tools.querySelector('[data-action="toggle-theme"]'));
  const demoBtn = tools.querySelector('[data-action="quick-demo"]');
  if (demoBtn) demoBtn.hidden = !state.config.demo_mode;
}
function openDemoAccountsModal() {
  if (!state.config.demo_mode) return;
  openModal(`<div class="modal-head"><div><p class="form-kicker">Demo workspace</p><h2 id="modal-title">Try a demo account</h2><p>Pick a sample account to sign in or switch roles right away.</p></div><button class="icon-button" type="button" data-action="close-modal" aria-label="Close" title="Close">${svg('close')}</button></div><div class="modal-body quick-accounts">${QUICK_DEMO_ROLES.map(([role, label, email, icon]) => `<button type="button" class="quick-account" data-action="demo-login" data-role="${role}"><span class="quick-account-icon">${svg(icon)}</span><span><strong>${esc(label)}</strong><small>${esc(email)}</small></span>${svg('arrow')}</button>`).join('')}<div style="margin-top:6px;padding-top:10px;border-top:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><button type="button" class="btn secondary sm" data-action="undo-demo-step">Undo last step</button><button type="button" class="btn secondary sm" data-action="clear-demo-data">Clear demo data</button></div></div>`);
}
function loginPane(errorBox, microsoft) {
  return `<h1>Welcome back</h1><p class="auth-sub">Sign in with your email and password.</p>${errorBox}
    <form data-form="login" novalidate>${field('email', 'Email', 'email', { required: true, hideRequirement: true, maxlength: 254, autocomplete: 'username', placeholder: 'Enter your email' })}${passwordInput('password', 'Password', 'current-password', 'Enter your password')}<div class="forgot-row"><button class="link-button" type="button" data-action="password-policy">Password policy</button><button class="link-button" type="button" data-action="forgot-password">Forgot password?</button></div><p class="note" role="note" id="forgot-note" hidden>Visit the CSA office with a valid ID. An administrator can set a new password. LyFind cannot email one.</p><button class="btn primary full big" type="submit">Login</button></form>
    <p class="auth-switch">Don't have an account? <button class="link-button" type="button" data-action="go-register">Sign up</button></p>${microsoft ? `<div class="auth-extra">${microsoft}</div>` : ''}`;
}
function authArtwork() {
  return `<aside class="auth-art auth-illustration" aria-label="Find your way back to what matters"><div class="auth-art-copy"><button class="wordmark" type="button" data-action="go-welcome" aria-label="LyFind home"><span class="logo-mark">${LOGO}</span>LyFind</button><div class="reunion-scene" aria-hidden="true"><span class="scene-orbit orbit-one"></span><span class="scene-orbit orbit-two"></span><span class="scene-tile tile-keys">${svg('key')}</span><span class="scene-tile tile-wallet">${svg('wallet')}</span><div class="reunion-card"><div class="reunion-eyebrow"><span></span> A little closer to found</div><div class="reunion-item"><span class="reunion-bag">${svg('bag')}</span><div><strong>A familiar backpack.</strong><p>A step closer to its owner.</p></div></div><div class="reunion-progress"><span>${svg('documents')} Report</span><i></i><span>${svg('match')} Match</span><i></i><span>${svg('id')} Verify</span></div><div class="reunion-footer">${svg('shield')} Carefully checked. Safely returned.</div></div><span class="scene-confirm">${svg('check')} Back where it belongs</span></div><div class="reunion-copy"><p class="reunion-kicker">CAMPUS LOST & FOUND</p><h2>Lost happens.<br>Finding starts here.</h2><p>Report what’s missing, discover a possible match, and reconnect with what matters.</p></div></div></aside>`;
}
function signupPane(errorBox) {
  const guest = state.signupKind === 'guest';
  const kindTabs = `<div class="kind-tabs" role="tablist" aria-label="Account type">${[['lpu', 'LPU member', 'id'], ['guest', 'Guest', 'user']].map(([key, label, icon]) => {
    const on = (key === 'guest') === guest;
    return `<button class="kind-tab" type="button" role="tab" data-action="signup-kind" data-kind="${key}" aria-selected="${on}" tabindex="${on ? 0 : -1}">${svg(icon)}<span>${label}</span></button>`;
  }).join('')}</div>`;
  const panel = guest
    ? `<p class="kind-note">Use your personal email to receive a verification code.</p><form data-form="register" novalidate>${field('email', 'Personal email', 'email', { required: true, maxlength: 254, autocomplete: 'email', placeholder: 'Enter your email' })}<div class="hp" aria-hidden="true"><label>Leave this empty<input name="website" type="text" tabindex="-1" autocomplete="off"></label></div><button class="btn primary full big" type="submit">Send code</button></form>`
    : `<p class="kind-note">For LPU students and professors. Use your ${STUDENT_EXAMPLE} email.</p><form data-form="school-request" novalidate>${field('email', 'LPU email', 'email', { required: true, maxlength: 254, autocomplete: 'email', placeholder: 'Enter your ' + STUDENT_EXAMPLE })}<button class="btn primary full big" type="submit">Send code</button></form>`;
  return `<h1>Create your account</h1><p class="auth-sub">Choose your account type. After verifying your email, enter your first name, last name, and password.</p>${errorBox}${kindTabs}${panel}
    <p class="auth-switch">Already have an account? <button class="link-button" type="button" data-action="go-login">Login</button></p>`;
}
function renderAuth() {
  const mode = state.authMode;
  const pending = state.pending;
  const onRegister = mode === 'register' || mode === 'school' || mode === 'guest-details' || (mode === 'code' && pending?.kind === 'signup');
  const microsoft = state.config.microsoft_enabled ? '<a class="btn secondary full" href="/auth/microsoft">Sign in with Microsoft</a>' : '';
  const errorBox = '<div data-auth-error class="form-error" role="alert" hidden></div>';
  const back = action => `<button class="btn secondary sm back-link" type="button" data-action="${action}">${svg('arrow')}<span>Back</span></button>`;
  let body;
  if (mode === 'school-password' && pending) {
    body = `${back('go-register')}<h1>Finish your account</h1><p class="auth-sub">Your email <b>${esc(pending.email)}</b> is confirmed. Enter your first and last name and choose a password.</p>${errorBox}
      <form data-form="school-password" novalidate>${nameFields(pending.name)}<input type="hidden" name="email" value="${esc(pending.email)}">${accountNumberField(pending.studentNumber, Boolean(pending.studentNumber))}${contactFields()}${passwordSet(PW_MIN, true)}<button class="btn primary full big" type="submit">Create password and sign in</button></form>`;
  } else if (mode === 'guest-details' && pending) {
    body = `${back('go-register')}<h1>Finish your account</h1><p class="auth-sub">Your email <b>${esc(pending.email)}</b> is confirmed. Enter your first and last name and choose a password. Your phone number is optional.</p>${errorBox}
      <form data-form="guest-details" novalidate>${nameFields('')}<input type="hidden" name="email" value="${esc(pending.email)}">${contactFields()}${passwordSet(PW_MIN, true)}<button class="btn primary full big" type="submit">Create password and sign in</button></form>`;
  } else if (mode === 'code' && pending) {
    const school = pending.kind === 'school';
    body = `${back('change-email')}<h1>Check your email</h1><p class="auth-sub">We sent a 6-digit code to <b>${esc(pending.email)}</b>. ${school ? 'Open Outlook (or your school Mail app).' : 'Open the inbox for that address.'} It works once and expires in 10 minutes.</p>${errorBox}
      <form data-form="${school ? 'school-code' : 'register-code'}" novalidate>${field('code', '6-digit code', 'text', { required: true, maxlength: 6, autocomplete: 'one-time-code', inputmode: 'numeric', pattern: '[0-9]{6}', placeholder: '123456' })}<button class="btn primary full big" type="submit">Continue</button></form>
      <div class="code-actions"><button class="btn secondary sm" type="button" data-action="resend-code" data-resend>Send a new code</button><button class="link-button" type="button" data-action="change-email">Use a different email</button></div>`;
  } else if (mode === 'register' || mode === 'school') {
    const guest = state.signupKind === 'guest';
    const kindTabs = `<div class="kind-tabs" role="tablist" aria-label="Account type">${[['lpu', 'LPU member', 'id'], ['guest', 'Guest', 'user']].map(([key, label, icon]) => {
      const on = (key === 'guest') === guest;
      return `<button class="kind-tab" type="button" role="tab" data-action="signup-kind" data-kind="${key}" aria-selected="${on}" tabindex="${on ? 0 : -1}">${svg(icon)}<span>${label}</span></button>`;
    }).join('')}</div>`;
    const panel = guest
      ? `<p class="kind-note">Use your personal email to receive a verification code.</p><form data-form="register" novalidate>${field('email', 'Personal email', 'email', { required: true, maxlength: 254, autocomplete: 'email', placeholder: 'Enter your email' })}<div class="hp" aria-hidden="true"><label>Leave this empty<input name="website" type="text" tabindex="-1" autocomplete="off"></label></div><button class="btn primary full big" type="submit">Send code</button></form>`
      : `<p class="kind-note">For LPU students and professors. Use your ${STUDENT_EXAMPLE} email.</p><form data-form="school-request" novalidate>${field('email', 'LPU email', 'email', { required: true, maxlength: 254, autocomplete: 'email', placeholder: 'Enter your ' + STUDENT_EXAMPLE })}<button class="btn primary full big" type="submit">Send code</button></form>`;
    body = `<h1>Create your account</h1><p class="auth-sub">We email a code once. After the code, enter your first name, last name, and password.</p>${errorBox}${kindTabs}${panel}
      <p class="auth-switch">Already have an account? <button class="link-button" type="button" data-action="go-login">Login</button></p>`;
  } else {
    body = `<h1>Welcome back</h1><p class="auth-sub">Sign in with your email and password.</p>${errorBox}
      <form data-form="login" novalidate>${field('email', 'Email', 'email', { required: true, hideRequirement: true, maxlength: 254, autocomplete: 'username', placeholder: 'Enter your email' })}${passwordInput('password', 'Password', 'current-password', 'Enter your password')}<div class="forgot-row"><button class="link-button" type="button" data-action="password-policy">Password policy</button><button class="link-button" type="button" data-action="forgot-password">Forgot password?</button></div><p class="note" role="note" id="forgot-note" hidden>Visit the CSA office with a valid ID. An administrator can set a new password. LyFind cannot email one.</p><button class="btn primary full big" type="submit">Login</button></form>
      <p class="auth-switch">Don't have an account? <button class="link-button" type="button" data-action="go-register">Sign up</button></p>${microsoft ? `<div class="auth-extra">${microsoft}</div>` : ''}`;
  }
  const split = mode === 'signin' || mode === 'register' || mode === 'school';
  if (split) {
    const loginOn = mode === 'signin';
    const signupBody = mode === 'register' || mode === 'school' ? body : signupPane(errorBox);
    const loginBody = loginOn ? body : loginPane(errorBox, microsoft);
    const authTabs = [['signin', 'Login', 'go-login'], ['register', 'Sign up', 'go-register']].map(([key, label, action]) => {
      const on = (key === 'signin') === loginOn;
      return `<button class="tab" type="button" role="tab" data-action="${action}" aria-selected="${on}" tabindex="${on ? 0 : -1}">${label}</button>`;
    }).join('');
    app.innerHTML = `<main class="auth" id="main" tabindex="-1">
      ${authArtwork()}
      <section class="auth-panel auth-panel-refined"><div class="auth-box"><button class="wordmark auth-mobile-brand" type="button" data-action="go-welcome" aria-label="LyFind home"><span class="logo-mark">${LOGO}</span>LyFind</button><button class="btn secondary sm back-link" type="button" data-action="go-welcome">${svg('arrow')}<span>Back</span></button><div class="tabs auth-tabs" role="tablist" aria-label="Account">${authTabs}</div><div class="auth-split"><section class="auth-card auth-pane${loginOn ? ' on' : ''}">${loginBody}</section><section class="auth-card auth-pane${!loginOn ? ' on' : ''}">${signupBody}</section></div></div></section></main>`;
    closeMenu(false);
    finishRender();
    if (state.keepTabFocus === 'kind') document.querySelector('.kind-tab[aria-selected="true"]')?.focus();
    else if (state.keepTabFocus) document.querySelector('.auth-tabs .tab[aria-selected="true"]')?.focus();
    state.keepTabFocus = false;
    return;
  }
  app.innerHTML = `<main class="auth" id="main" tabindex="-1">
    ${authArtwork()}
    <section class="auth-panel auth-panel-refined"><div class="auth-card">
      <button class="wordmark auth-mobile-brand" type="button" data-action="go-welcome" aria-label="LyFind home"><span class="logo-mark">${LOGO}</span>LyFind</button>
      ${mode === 'signin' || mode === 'register' || mode === 'school' ? `<button class="btn secondary sm back-link" type="button" data-action="go-welcome">${svg('arrow')}<span>Back</span></button>
      <div class="tabs auth-tabs" role="tablist" aria-label="Account">${[['signin', 'Sign in', 'go-login'], ['register', 'Sign up', 'go-register']].map(([key, label, action]) => `<button class="tab" type="button" role="tab" data-action="${action}" aria-selected="${(key === 'register') === onRegister}" tabindex="${(key === 'register') === onRegister ? 0 : -1}">${label}</button>`).join('')}</div>` : ''}
      ${body}
      <p class="auth-foot"><button class="link-button" type="button" data-action="go-help">Help</button><span aria-hidden="true">·</span><button class="link-button" type="button" data-action="go-welcome">About LyFind</button></p>
    </div></section></main>`;
  closeMenu(false);
  finishRender();
  if (mode === 'code') { startResendTimer(); document.querySelector('.auth-card input[name=code]')?.focus(); }
  else if (state.keepTabFocus) { document.querySelector('.auth-card .auth-tabs .tab[aria-selected="true"]')?.focus(); state.keepTabFocus = false; }
  else document.querySelector('.auth-card input')?.focus();
}
let resendTimer;
function startResendTimer() {
  clearInterval(resendTimer);
  const tick = () => {
    const button = document.querySelector('[data-resend]');
    if (!button) { clearInterval(resendTimer); return; }
    const left = Math.ceil(((state.pending?.until || 0) - Date.now()) / 1000);
    if (left > 0) { button.disabled = true; button.textContent = `Send a new code (${left}s)`; }
    else { button.disabled = state.authBusy; button.textContent = 'Send a new code'; clearInterval(resendTimer); }
  };
  tick();
  resendTimer = setInterval(tick, 500);
}

let fieldHintNumber = 0;
function field(name, label, type, opts) {
  opts = opts || {};
  const required = opts.required ? 'required' : '';
  const wide = opts.wide ? ' wide' : '';
  const hintId = opts.hint ? `field-hint-${++fieldHintNumber}` : '';
  const hint = hintId ? `<small id="${hintId}">${opts.hint}</small>` : '';
  const description = hintId ? `aria-describedby="${hintId}"` : '';
  const value = opts.value ?? '';
  let control;
  if (type === 'select') {
    control = `<select name="${esc(name)}" ${required} ${description}>${(opts.options || []).map(([key, text]) => `<option value="${esc(key)}" ${String(key) === String(value) ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select>`;
  } else if (type === 'textarea') {
    control = `<textarea name="${esc(name)}" spellcheck="true" autocapitalize="sentences" ${required} ${description} maxlength="${opts.maxlength || 2000}" placeholder="${esc(opts.placeholder || '')}"${name === 'private_details' ? ' data-private-notes rows="5"' : ''}>${esc(value)}</textarea>${name === 'private_details' ? `<span class="private-notes-count" data-notes-count>${String(value).length.toLocaleString()} / ${(opts.maxlength || 2000).toLocaleString()} characters</span>` : ''}`;
  } else if (type === 'date') {
    control = `<input name="${esc(name)}" type="text" data-calendar-date value="${esc(value)}" ${required} ${description} readonly aria-haspopup="dialog" aria-label="${esc(label)}. Choose date" ${opts.min ? `min="${esc(opts.min)}"` : ''} ${opts.max ? `max="${esc(opts.max)}"` : ''}>`;
  } else {
    const writing = ['first_name', 'middle_name', 'last_name', 'name'].includes(name)
      ? 'autocapitalize="words" spellcheck="false"'
      : type === 'text' && !['code', 'student_number', 'suffix'].includes(name) ? 'spellcheck="true" autocapitalize="sentences"' : 'spellcheck="false" autocapitalize="off"';
    const extras = ['min', 'max', 'maxlength', 'minlength', 'accept', 'placeholder', 'autocomplete', 'inputmode', 'pattern'].filter(key => opts[key] != null).map(key => `${key}="${esc(opts[key])}"`).join(' ');
    control = `<input name="${esc(name)}" type="${esc(type)}" ${type === 'file' ? '' : `value="${esc(value)}"`} ${required} ${description} ${writing} ${opts.disabled ? 'disabled' : ''} ${opts.multiple ? 'multiple' : ''} ${opts.readonly ? 'readonly tabindex="-1"' : ''} ${extras}>`;
  }
  const caption = `${label}${opts.readonly || opts.hideRequirement ? '' : opts.required ? ' (required)' : ' (optional)'}`;
  const locked = opts.disabled || opts.readonly ? ' locked' : '';
  return `<label class="field${wide}${locked}"><span>${caption}</span>${control}${hint}${pwError(name)}</label>`;
}
function placeFields(value, label) {
  const known = PLACES.includes(value);
  const selected = value && !known ? 'Other' : (value || '');
  const groups = PLACE_GROUPS.map(([name, places]) => `<optgroup label="${esc(name)}">${places.map(place => `<option value="${esc(place)}" ${place === selected ? 'selected' : ''}>${esc(place)}</option>`).join('')}</optgroup>`).join('');
  const select = `<select name="place" required><option value="" ${selected ? '' : 'selected'}>Choose an LPU Cavite place</option>${groups}</select>`;
  return `<label class="field"><span>${label || 'Where on campus?'} (required)</span>${select}<small>Buildings from the campus directory, plus COECSA and Laboratory Building. Pick Other if the room is not listed.</small></label>`
    + `<div class="place-other" ${selected === 'Other' ? '' : 'hidden'}>${field('place_other', 'Other place', 'text', { required: selected === 'Other', maxlength: 200, value: known ? '' : (value || ''), placeholder: 'Building, floor, or nearby landmark' })}</div>`;
}
function colorField(value) {
  return field('color', 'Color', 'select', { required: true, value: COLORS.includes(value) ? value : '', options: [['', 'Choose a color'], ...COLORS.map(color => [color, color])] });
}
function categoryField(value) {
  return `<label class="field"><span>What kind of item? (required)</span><select name="category" required>${categoryOptions(value, 'Choose a kind')}</select></label>`;
}
function brandFields(value) {
  const text = String(value ?? '').trim();
  const mode = !text ? 'unknown' : text === 'Unbranded' ? 'unbranded' : 'known';
  const option = (key, label) => `<option value="${key}" ${mode === key ? 'selected' : ''}>${label}</option>`;
  return `<div class="brand-field wide"><label class="field"><span>Brand</span><select name="brand_choice" data-brand-choice required>${option('unknown', "I don't know")}${option('known', 'I know the brand')}${option('unbranded', 'No brand on it')}</select><small>Not sure? Leave it unknown. Unknown brands earn no brand-match points.</small></label><div class="brand-name" ${mode === 'known' ? '' : 'hidden'}>${field('brand', 'Brand name', 'text', { maxlength: 80, placeholder: 'For example, Nike', value: mode === 'known' ? text : '', disabled: mode !== 'known', required: mode === 'known' })}</div></div>`;
}
function timeField(name, label, hint) {
  return field(name, label, 'select', {
    value: '',
    options: [
      ['', 'Not sure / I don’t remember'],
      ['Morning', 'Morning — before 11 AM'],
      ['Lunch time', 'Midday — 11 AM to 1 PM'],
      ['Afternoon', 'Afternoon — 1 PM to 6 PM'],
      ['Evening', 'Evening — 6 PM onward']
    ],
    hint: 'Choose the closest time of day. An estimate is enough.'
  });
}
function dateField(name, label, opts) {
  const report = Boolean(opts.report);
  const min = report ? earliestReportDay() : opts.min;
  const max = report ? today() : opts.max;
  let value = opts.value || today();
  if (report && (value > today() || value < earliestReportDay())) value = today();
  const control = field(name, label, 'date', { required: true, value, min, max, hint: report ? REPORT_DATE_HINT : opts.hint });
  return `<div class="date-field">${control}</div>`;
}
function openDateCalendar(input) {
  const picker = document.createElement('dialog');
  picker.className = 'shared-date-picker';
  picker.setAttribute('aria-label', 'Choose a date');
  let cursor = parseDay(input.value) || parseDay(today());
  const allowed = key => (!input.getAttribute('min') || key >= input.getAttribute('min')) && (!input.getAttribute('max') || key <= input.getAttribute('max'));
  const draw = () => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const title = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const length = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    picker.innerHTML = `<div class="inventory-calendar"><div class="inventory-calendar-head"><button class="btn secondary" type="button" data-month="-1" aria-label="Previous month">‹</button><strong aria-live="polite">${esc(title)}</strong><button class="btn secondary" type="button" data-month="1" aria-label="Next month">›</button></div><div class="inventory-calendar-grid">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(day => `<span class="meta" aria-hidden="true">${day}</span>`).join('')}${'<span></span>'.repeat(first.getDay())}${Array.from({length}, (_, i) => {
      const date = new Date(cursor.getFullYear(), cursor.getMonth(), i + 1), key = dayKey(date);
      return `<button class="inventory-day" type="button" data-date="${key}" aria-label="${esc(date.toLocaleDateString('en-US', {weekday:'long',year:'numeric',month:'long',day:'numeric'}))}" aria-pressed="${key === input.value}" ${allowed(key) ? '' : 'disabled'}>${i + 1}</button>`;
    }).join('')}</div><div class="calendar-actions"><button class="btn secondary sm" type="button" data-date="${today()}" ${allowed(today()) ? '' : 'disabled'}>Today</button><button class="btn secondary sm" type="button" data-close-calendar>Close</button></div></div>`;
  };
  picker.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.dataset.month) { cursor = new Date(cursor.getFullYear(), cursor.getMonth() + Number(button.dataset.month), 1); draw(); picker.querySelector(`[data-month="${button.dataset.month}"]`).focus(); }
    else if (button.dataset.date && allowed(button.dataset.date)) { input.value = button.dataset.date; input.dispatchEvent(new Event('input', {bubbles:true})); input.dispatchEvent(new Event('change', {bubbles:true})); picker.close(); }
    else if (button.hasAttribute('data-close-calendar')) picker.close();
  });
  picker.addEventListener('close', () => { picker.remove(); if (input.isConnected) input.focus(); });
  picker.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); picker.close(); return; }
    const step = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7}[event.key];
    if (!step || !event.target.matches('[data-date]')) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const date = parseDay(event.target.dataset.date);
    date.setDate(date.getDate() + step);
    const key = dayKey(date);
    if (!allowed(key)) return;
    cursor = date; draw(); picker.querySelector(`[data-date="${key}"]`)?.focus();
  });
  draw(); document.body.append(picker); picker.showModal();
  (picker.querySelector('[aria-pressed="true"]:not(:disabled)') || picker.querySelector('.inventory-day:not(:disabled)') || picker.querySelector('[data-close-calendar]')).focus();
}
document.addEventListener('click', event => {
  if (event.target.matches?.('[data-calendar-date]')) { event.preventDefault(); openDateCalendar(event.target); }
});
document.addEventListener('keydown', event => {
  if (event.target.matches?.('[data-calendar-date]') && ['Enter',' ','ArrowDown'].includes(event.key)) { event.preventDefault(); openDateCalendar(event.target); }
});
function openModal(html) {
  const previousForm = modal.querySelector('form[data-form]');
  if (previousForm) saveDraft(previousForm);
  if (!modal.open) modalReturnFocus = document.activeElement;
  modal.classList.remove('match-sheet');
  modal.innerHTML = html;
  enhanceSelects(modal);
  prepareForms(modal);
  labelTables(modal);
  modalClosing = false;
  modal.showModal();
  const box = modal.querySelector('[data-lock]');
  const submit = modal.querySelector('button[type=submit]');
  if (box && submit) {
    submit.disabled = true;
    submit.title = box.dataset.lock || 'Confirm first';
  }
  const first = modal.querySelector('input:not([type=checkbox]):not([disabled]), textarea, select');
  (first || modal.querySelector('.record-sheet-head [data-action="close-modal"], .modal-head button:not(.status-toggle)'))?.focus();
}
function formShell(title, text, name, body, submitLabel, context, wizard) {
  const destructive = ['block', 'cancel-claim', 'delete'].includes(name)
    || (name === 'decision' && context?.passed === false)
    || (name === 'match-decision' && context?.confirmed === false)
    || (name === 'review' && context?.action === 'hide');
  const steps = wizard ? `<ol class="wizard-steps" aria-label="Form steps">${wizard.map((label, index) => `<li class="${index === 0 ? 'now' : ''}">${svg(index === 0 ? 'camera' : 'shield')} ${label}</li>`).join('')}</ol>` : '';
  const demoFill = state.config.demo_mode && ['lost', 'found', 'receive', 'claim', 'decision', 'consent', 'approve', 'release'].includes(name)
    ? `<button class="btn secondary sm demo-fill-btn" type="button" data-action="demo-fill-form">Demo fill</button>`
    : '';
  const actions = wizard
    ? `<div class="modal-actions">${demoFill}<button class="btn" type="button" data-action="close-modal">Cancel</button><button class="btn" type="button" data-wizard="back" hidden>Back</button><button class="btn primary" type="button" data-wizard="next">Next</button><button class="btn primary" type="submit" hidden>${submitLabel}</button></div>`
    : `<div class="modal-actions">${demoFill}<button class="btn" type="button" data-action="close-modal">Cancel</button><button class="btn ${destructive ? 'danger' : 'primary'}" type="submit">${submitLabel}</button></div>`;
  const reviewStage = { review: 0, 'match-decision': 1, decision: 2, consent: 2, approve: 2, release: 3 }[name];
  const process = reviewStage === undefined ? '' : `<ol class="review-process" aria-label="Return process">${['Check report', 'Compare match', 'Verify ownership', 'Hand over'].map((label, index) => `<li class="${index === reviewStage ? 'current' : index < reviewStage ? 'complete' : ''}"${index === reviewStage ? ' aria-current="step"' : ''}><span aria-hidden="true">${index < reviewStage ? svg('check') : index + 1}</span>${label}</li>`).join('')}</ol>`;
  openModal(`<div class="modal-head"><div><h2 id="modal-title">${title}</h2><p>${text}</p></div><button class="icon-button" type="button" data-action="close-modal" aria-label="Close" title="Close">${svg('close')}</button></div><form class="modal-form" data-form="${name}" ${['feedback', 'switch-account', 'roster-add', 'receive'].includes(name) ? 'novalidate' : ''} data-context="${esc(JSON.stringify(context || {}))}"><div class="modal-body"><div class="form-error" hidden role="alert" tabindex="-1"></div>${process}${steps}${body}</div>${actions}</form>`);
}
function formSection(kicker, body) {
  const headingId = `form-section-${++fieldHintNumber}`;
  return `<section class="form-section" aria-labelledby="${headingId}"><h3 class="form-kicker" id="${headingId}">${kicker}</h3>${body}</section>`;
}
function lockBox(name, label, why) {
  return `<div class="confirmation-check-card"><label class="check-field confirmation-check"><input name="${name}" type="checkbox" data-lock="${esc(why)}" aria-describedby="confirmation-hint-${esc(name)}" required><span>${label}</span></label><p class="why submit-why" id="confirmation-hint-${esc(name)}">${esc(why)}</p></div>`;
}
function confirmAction(title, text, lock, submit, next, path, payload, message) {
  formShell(title, text, 'confirm-action', `${lockBox('confirmed', lock, 'Tick the box to continue.')}${next ? nextNote(next) : ''}`, submit, { path, payload: payload || {}, message });
}
function aiPhotoBar() {
  return `<div class="ai-photo-bar" data-ai-photo-bar hidden><button class="btn secondary sm" type="button" data-action="ai-describe-photo">${svg('match')} Fill details with AI</button><span class="ai-photo-status" data-ai-photo-status>Pick a photo to fill item details automatically.</span></div>`;
}
function lostSheet(forGuest) {
  const email = forGuest ? formSection('Guest', field('guest_email', "Guest's personal email", 'email', { required: true, wide: true, maxlength: 254, autocomplete: 'email', placeholder: 'visitor@example.com', hint: 'We email them a sign-up code and link this report automatically.' })) : '';
  const tip = CATEGORY_TIPS.other;
  const photos = `${field('photo_id', 'Main photo of your item', 'file', { wide: true, accept: 'image/png,image/jpeg,image/webp', hint: 'Upload a clear photo first so AI can fill in the details.' })}${aiPhotoBar()}${!forGuest && state.config.lost_extra_photo_limit > 0 ? field('extra_photos', 'Other views', 'file', { multiple: true, wide: true, accept: 'image/png,image/jpeg,image/webp', hint: `Optional, up to ${state.config.lost_extra_photo_limit} extra photos.` }) : ''}`;
  return `${email}
    ${formSection('Photo (start here)', photos)}
    ${formSection('Item and location', `<div class="pair">${categoryField()}${dateField('date_lost', 'When did you lose it?', { report: true })}</div>${field('description', 'What did you lose?', 'textarea', { required: true, wide: true, maxlength: 2000, placeholder: `For example: ${tip[0]}.` })}<div class="pair">${placeFields('', 'Where was it last seen?')}${timeField('time_lost', 'About what time?')}</div>`)}
    ${formSection('Identifying details', `<div class="pair">${colorField()}${brandFields()}</div>${field('identifying_marks', 'What makes it yours?', 'textarea', { wide: true, maxlength: 2000, placeholder: tip[1], hint: 'Private to CSA: unique marks, contents, or Bluetooth name.' })}`)}`;
}
function lostForm() {
  formShell('Report a lost item', 'Share where and when you last had the item.', 'lost', lostSheet(false), 'Submit lost report');
  modal.classList.add('sheet');
}
function guestLostForm() {
  formShell('File a guest report', 'Save a lost report for a visitor at the desk.', 'guest-lost', lostSheet(true), 'Submit lost report');
  modal.classList.add('sheet');
}
let deskTimer = 0;
let deskCloseTimer = 0;
function stopDeskWatch() {
  clearTimeout(deskTimer);
  clearTimeout(deskCloseTimer);
  deskTimer = 0;
  deskCloseTimer = 0;
}
function watchDeskHold(hold) {
  stopDeskWatch();
  const sent = hold.code_sent
    ? `We emailed a code to <b>${esc(hold.email)}</b>.`
    : `Check the inbox for <b>${esc(hold.email)}</b>. If no code arrived, the guest can request one from Sign up.`;
  const waiting = `<div class="modal-head"><div><h2 id="modal-title">Waiting for the guest</h2><p>The report stays here until they finish sign-up.</p></div><button class="icon-button" type="button" data-action="close-modal" aria-label="Close" title="Close">${svg('close')}</button></div>
    <div class="modal-body"><div class="note" role="note" id="desk-wait" data-label="At the desk"><p id="desk-status">${sent} Ask them to open LyFind, choose Sign up, then Guest, and enter that code. They add their name and a password.</p><p>This report saves when they finish. You can leave this open.</p><p id="desk-check" role="status" hidden></p></div>
    <div class="modal-actions"><button class="btn" type="button" data-action="close-modal">Close</button></div></div>`;
  if (modal.open) { modal.innerHTML = waiting; labelTables(modal); }
  else openModal(waiting);
  modal.classList.add('sheet');
  const box = modal.querySelector('#desk-wait');
  const check = box.querySelector('#desk-check');
  const tick = async () => {
    try {
      const status = await api('/api/reports/desk-hold', { hold_id: hold.hold_id });
      if (!box.isConnected) return;
      if (status.status === 'saved') {
        const message = 'Saved. They can see it when they sign in.';
        box.innerHTML = `<p role="status">${message}</p>`;
        const refreshed = await refreshDashboard(message);
        if (refreshed) toast(message);
        if (box.isConnected) deskCloseTimer = setTimeout(() => closeModal(), 1200);
        return;
      }
      check.hidden = true;
    } catch (error) {
      if (!box.isConnected) return;
      const unavailable = error.status === 403 || error.status === 404;
      check.textContent = unavailable ? error.message : 'Could not check the report. LyFind will try again.';
      check.hidden = false;
      if (unavailable) return;
    }
    deskTimer = setTimeout(tick, 3000);
  };
  deskTimer = setTimeout(tick, 3000);
}
function foundSheet() {
  const tip = CATEGORY_TIPS.other;
  const photo = `${field('photo_id', 'Photo of the item', 'file', { wide: true, accept: 'image/png,image/jpeg,image/webp', hint: 'Upload a clear photo so AI can help fill the form.' })}${aiPhotoBar()}`;
  return `${formSection('Photo (start here)', photo)}
    ${formSection('Item and location', `<div class="pair">${categoryField()}${dateField('date_found', 'When did you find it?', { report: true })}</div>${field('description', 'What did you find?', 'textarea', { required: true, wide: true, maxlength: 2000, placeholder: `For example: ${tip[0]}.` })}<div class="pair">${placeFields('', 'Where did you find it?')}${timeField('time_found', 'About what time?')}</div>`)}
    ${formSection('Color and brand', `<div class="pair">${colorField()}${brandFields()}</div>`)}
    ${formSection('Current location', `${field('where_now', 'Where is the item now?', 'select', { required: true, wide: true, value: 'with_me', options: WHERE_NOW })}<div class="turn-in">${dateField('turn_in_deadline', 'When will you bring it to CSA?', { min: today(), value: today() })}</div><p class="note where-note" role="note" data-where-note>Bring it to CSA by that day. Nobody can claim it before arrival.</p>${nextNote('CSA adds the item to Found items when it arrives.')}`)}`;
}
function foundForm() {
  formShell('Report a found item', 'Tell CSA where the item is now. CSA records custody after receiving it.', 'found', foundSheet(), 'Submit found report');
  modal.classList.add('sheet');
}
function foundItemSheet(found) {
  const linked = found ? `<input type="hidden" name="found_report_id" value="${esc(found.id)}"><p class="note" role="note">From this found report. Confirm it is physically in the office.</p>` : '';
  const photos = `${field('photo_id', 'Office photo of the item', 'file', { required: true, wide: true, accept: 'image/png,image/jpeg,image/webp', hint: 'Photograph the item at the desk. AI can also fill blank fields.' })}${aiPhotoBar()}${field('extra_photos', 'Additional views', 'file', { multiple: true, wide: true, accept: 'image/png,image/jpeg,image/webp', hint: 'Optional, up to three extra views.' })}`;
  return `${linked ? `<section class="form-section">${linked}</section>` : ''}
    ${formSection('Photo (start here)', photos)}
    ${formSection('Item and location', `<div class="pair">${categoryField(found?.category)}${dateField('date_found', 'Date found', { report: true, value: found?.date_found || today() })}</div>${field('description', 'What is it?', 'textarea', { required: true, wide: true, maxlength: 2000, value: found?.description || '', placeholder: 'For example: a black umbrella left at the JPL lobby.' })}${placeFields(found?.place || '')}`)}
    ${formSection('Office inventory details', `<div class="pair">${colorField(found?.color)}${brandFields(found?.brand)}</div>${field('unclaimed_after_days', 'Keep for how many days?', 'number', { required: true, value: Math.min(30, Math.max(1, state.config.default_holding_days || 30)), min: 1, max: 30, hint: 'Choose 1–30 days.' })}${field('private_details', 'Private details', 'textarea', { required: true, wide: true, maxlength: 3000, placeholder: 'Unique marks, contents, or Bluetooth pairing name for ownership checks.', hint: 'Staff only — hidden from claimants.' })}${nextNote('The item shows in Found items, and matching runs right away.')}`)}`;
}
function receiveForm(found) {
  formShell('Receive item', 'Use this only after the item is physically in the office.', 'receive', foundItemSheet(found), 'Receive item');
  modal.classList.add('sheet');
}
function nextNote(text) {
  return text ? `<aside class="next-note" role="note"><strong>What happens next</strong><p>${esc(text)}</p>${/office|pick.?up|bring|hand.?over/i.test(text) ? button('Where is the CSA office?', 'office-directions', '', 'secondary sm') : ''}</aside>` : '';
}
function claimForm(match) {
  if (!match) return;
  formShell('Claim item', 'Describe something only the owner would know. CSA compares it with the item.', 'claim', `<p class="note" role="note" data-label="How you get it back">Answer these questions correctly, then show a valid ID at the CSA office. CSA never hands an item over without ID.</p>${formSection('Ownership details', `${field('details', 'What proves it is yours?', 'textarea', { required: true, minlength: 3, maxlength: 3000, hint: 'A mark, the contents, or a label. Do not type a password.' })}<label class="check-field"><input name="consent" type="checkbox" required><span>I agree to send these answers to CSA.</span></label>`)}${nextNote('CSA reads your answers. You will see an update here when they decide.')}`, 'Send', { item_id: match.item_id, report_id: match.report_id });
}
function decisionForm(id, stage, passed) {
  const office = stage === 'in-person';
  const title = passed ? (office ? 'Pass the office check?' : 'Pass the online check?') : 'Reject this claim?';
  const text = passed
    ? (office ? 'You checked the owner’s ID and answers in person.' : 'The answers match what you know about the item.')
    : 'Tell the owner what happened and what they can do next.';
  const next = passed
    ? (office ? 'Save the three verification images and approve the claim before recording a separate handover.' : 'The owner is asked to bring ID for the office check. The item stays in CSA custody.')
    : 'The owner reads your reason. The item goes back to the office shelf. They have 3 tries per item.';
  const suggestions = passed ? ['Ownership answers match the recorded private details.', 'Distinctive marks were checked and match the item.', ...(office ? ['The presented ID matches the claimant’s details.'] : [])] : ['The ownership answers do not match the recorded details.', 'The identifying marks differ from the item.'];
  const suggestedNotes = `<div class="note-suggestions"><p>Suggested notes</p><div>${suggestions.map(note => `<button class="btn secondary sm" type="button" data-action="use-decision-note" data-note="${esc(note)}">${esc(note)}</button>`).join('')}</div><small>Choose only what you verified. You can edit the note.</small></div>`;
  formShell(title, text, 'decision', `${field('reason', passed ? 'Notes' : 'Reason', 'textarea', { required: !passed, maxlength: 2000, hint: passed ? 'Optional. Record what you checked.' : 'Required. The owner will see this.' })}${suggestedNotes}${lockBox('checked', passed ? 'I checked this myself.' : 'I want to reject this claim.', 'Tick the box to continue.')}${nextNote(next)}`, passed ? (office ? 'Pass office check' : 'Pass online check') : 'Reject', { claim_id: id, stage, passed });
}
function consentForm(id) {
  formShell('Start the office check?', 'The owner must be at the office. Tell them you will take three photos: the owner with the item, their ID, and their signature.', 'consent', `${field('purpose', 'What you told the owner', 'textarea', { required: true, value: 'To check ownership and record the handover' })}${lockBox('in_person', 'The owner is here and agrees to the photos.', 'Tick the box to continue.')}${nextNote('You can then pass the office check, or reject the claim.')}`, 'Start office check', { claim_id: id });
}
function approveForm(id) {
  const claim = arr('claims').find(item => String(item.id) === String(id));
  if (!claim?.consent_at && !claim?.in_person_consent) { toast('Press Start office check first.', true); return; }
  formShell('Approve the handover?', 'The owner must show a valid ID at the office. Add the three photos, then confirm. You hand the item over as a separate step.', 'approve', `
    <div class="wizard-step">${formSection('Verification photos', `${field('claimant_photo', 'Owner with the item', 'file', { required: true, accept: 'image/png,image/jpeg,image/webp' })}${field('id_photo', 'ID photo', 'file', { required: true, accept: 'image/png,image/jpeg,image/webp' })}${field('signature', 'Signature', 'file', { required: true, accept: 'image/png,image/jpeg,image/webp', hint: 'JPEG, PNG, or WebP, up to 5 MB each.' })}`)}</div>
    <div class="wizard-step" hidden>${field('handover_note', 'Note', 'textarea', { maxlength: 2000 })}${lockBox('verified', 'I checked the person, the photos, and both checks.', 'Tick the box to continue.')}${nextNote('The owner is told they can pick up the item. Then you press Hand over item.')}</div>`, 'Approve handover', { claim_id: id }, ['Photos', 'Confirm']);
}
function releaseForm(id) {
  const claim = arr('claims').find(item => String(item.id) === String(id));
  const item = claim ? claimTitle(claim) : 'this item';
  const who = firstName(claim?.claimant_name);
  formShell('Hand over the item?', `Check the owner’s ID against the verification photo. Hand ${item} to ${who} before confirming. The release is permanent.`, 'release', `${lockBox('confirmed', 'The owner has the item now.', 'Tick the box to continue.')}${nextNote('The claim and the report close, and the owner is told.')}`, 'Hand over item', { claim_id: id });
}
function staffForm(person) {
  const identity = formSection('Staff details', nameFields(person || '') + `<div class="pair">
    ${field('email', 'Sign-in email', 'email', { required: true, value: person?.email || '', maxlength: 250, placeholder: 'Enter the staff member’s email' })}
    ${accountNumberField(person?.student_number, false, 'Use the staff member’s assigned LPU account number.')}
  </div>`);
  const role = field('role', 'Role', 'select', {
    required: true, value: person?.role || 'staff', options: [['staff', 'CSA staff'], ['admin', 'Administrator']],
    hint: 'Administrators can also manage accounts and view audit logs.'
  });
  const status = person ? field('active', 'Account status', 'select', {
    required: true, value: String(Boolean(person.active)), options: [['true', 'Active'], ['false', 'Inactive']]
  }) : '';
  const access = formSection('Role and access', person ? `<div class="pair">${role}${status}</div>` : role);
  const password = person ? '' : formSection('Sign-in password', passwordSet(PW_MIN, true));
  formShell(person ? 'Edit staff account' : 'Add staff',
    person ? 'Update this staff member’s details, role, or access.' : 'Create a sign-in account for a CSA staff member or administrator.',
    'staff', identity + access + password, person ? 'Save changes' : 'Add staff',
    { action: person ? 'update' : 'create', user_id: person?.id });
  const box = modal.querySelector('[data-pw-set]');
  if (box) updatePasswordHelper(box);
}
function hideForm(kind, id) {
  formShell('Hide this report?', 'Use this for spam or pranks. The record stays in the database and the log. You can show it again later.', 'review', `${field('reason', 'Reason', 'textarea', { required: true, maxlength: 500, hint: 'Other staff will see this in the activity log.' })}${lockBox('confirmed', 'I want to hide this report.', 'Tick the box to continue.')}${nextNote('The owner and matching stop seeing it. Nothing is deleted.')}`, 'Hide report', { kind, id, action: 'hide' });
}
function memberDetails(person) {
  if (!person || !administrator()) return;
  const fields = [['Name', person.name], ['Sign-in email', person.email], ['Role', roleLabel(person.role)],
    ['Status', person.blocked ? 'Blocked' : person.active === 0 ? 'Inactive' : person.email_verified ? 'Active' : 'Email not confirmed'],
    ['Phone', person.phone || 'Not provided'], ['LPU account number', person.student_number || 'Not applicable'],
    ['Lost reports', person.reports || 0], ['Claims', person.claims || 0],
    ['Active sessions', person.active_sessions || 0], ['Joined', dateText(person.created_at)]];
  openModal(`<div class="modal-head"><div><h2 id="modal-title">Account details</h2><p>${esc(person.name)}</p></div><button class="icon-button" type="button" data-action="close-modal" aria-label="Close" title="Close">${svg('close')}</button></div><div class="modal-body"><dl class="member-details">${fields.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl></div><div class="modal-actions">${button('Edit profile', 'edit-member', person.id, 'secondary')}${button('Close', 'close-modal', '', 'primary')}</div>`);
}
function memberProfileForm(person) {
  if (!person || !administrator()) return;
  const fromEmail = person.role === 'student' ? studentNumberFrom(person.email) : '';
  const number = person.role === 'guest' ? '' : accountNumberField(fromEmail || person.student_number, Boolean(fromEmail));
  formShell('Edit account profile', `${esc(person.name)} · ${esc(person.email)}`, 'member-profile',
    formSection('Name', nameFields(person)) + formSection('Contact details', field('phone', 'Phone', 'tel', {
      value: person.phone || '', maxlength: 20, placeholder: '0917 123 4567', inputmode: 'tel'
    }) + number) + nextNote('Sign-in email and role stay unchanged. Profile corrections are recorded in the activity log.'),
    'Save changes', { user_id: person.id });
}
function setPersonPasswordForm(person) {
  if (!person || !administrator()) return;
  const ownAccount = String(person.id) === String(state.user.id);
  const guidance = ownAccount ? 'You’ll be signed out and asked to sign in with your new password.' : 'Changing this password signs the account out on all devices. Share the new password privately with the account holder.';
  const confirmation = ownAccount ? 'I confirm this is my account.' : 'I checked the account holder’s ID.';
  formShell(`Change password for ${esc(person.name)}`, `${esc(person.email)} · ${roleLabel(person.role)}`, 'set-person-password',
    `<p class="note" role="note">${guidance}</p><input type="hidden" name="name" value="${esc(person.name)}"><input type="hidden" name="email" value="${esc(person.email)}">${formSection('New password', passwordSet(PW_MIN, true))}${formSection('Identity check', lockBox('verified_identity', confirmation, 'Confirm the identity check to continue.'))}`,
    'Change password', { user_id: person.id });
  const box = modal.querySelector('[data-pw-set]');
  if (box) updatePasswordHelper(box);
}
function blockForm(person) {
  if (!person) return;
  formShell(`Block ${esc(person.name)}?`, `${esc(person.email)} is signed out now and cannot sign in. Their records stay.`, 'block', `${field('reason', 'Reason', 'textarea', { required: true, maxlength: 500, hint: 'Other staff will see this in the activity log.' })}${lockBox('confirmed', 'I want to block this account.', 'Tick the box to continue.')}${nextNote('They see a neutral message when they try to sign in. You can unblock them later.')}`, 'Block account', { user_id: person.id, blocked: true });
}
function rosterForm() {
  const identity = formSection('Name', nameFields());
  const schoolEmail = field('email', 'School email', 'email', {
    required: true, maxlength: 254, placeholder: STUDENT_EXAMPLE,
    hint: 'Numbered student emails can supply the account number automatically.'
  });
  const number = accountNumberField('', false, 'Use the assigned number. Leave blank only if the student’s LPU email already contains it.');
  const role = field('role', 'Role', 'select', {
    required: true, value: 'student', options: [['student', 'Student'], ['professor', 'Professor']]
  });
  formShell('Add an allowed email', 'Allow this person to set up an account using a school email code.',
    'roster-add', identity + formSection('School access', `<div class="pair">${schoolEmail}${number}</div>${role}`), 'Add email', {});
}
function rosterImportForm() {
  formShell('Import allowed emails', 'Choose a CSV file. The first row names the columns: email (required), name, student_number, role (student or professor).', 'roster-import', `${field('csv', 'CSV file', 'file', { required: true, wide: true, accept: '.csv,text/csv', hint: 'Emails already on the list are updated. Rows with a problem are skipped and counted.' })}`, 'Import', {});
}
function confirmMatch(id, confirmed) {
  formShell(confirmed ? 'Invite the owner to answer?' : 'Reject this match?', confirmed ? 'Check the photos and the private details first.' : 'It is not the same item.', 'match-decision', `${lockBox('confirmed', confirmed ? 'I checked the details.' : 'I want to reject this match.', 'Tick the box to continue.')}${nextNote(confirmed ? 'The owner is told, and is asked to answer a few questions. Their claim shows up in Claims.' : 'The owner is not told. The item stays in the office for other matches.')}`, confirmed ? 'Invite owner' : 'Reject', { match_id: id, confirmed });
}
function showDone(claim) {
  const item = claim ? claimTitle(claim) : 'The item';
  const who = firstName(claim?.claimant_name);
  const when = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  openModal(`<div class="modal-body closure"><p class="kicker">Handed back</p><h2 id="modal-title">Done.</h2><p>The ${esc(item)} was handed to ${esc(who)} on ${esc(when)}.</p><p class="muted">The lost report is closed. Nobody else can claim this item.</p><div class="modal-actions"><button class="btn primary" type="button" data-action="close-modal">Done</button></div></div>`);
}
function recordSheet(title, statusHtml, body, actions) {
  const row = actions || button('Close', 'close-modal', '', 'primary');
  openModal(`<div class="modal-head record-sheet-head${String(title).length <= 65 ? ' short-title' : ''}"><div class="record-sheet-title"><h2 id="modal-title">${esc(title)}</h2>${statusHtml}</div><button class="icon-button" type="button" data-action="close-modal" aria-label="Close" title="Close">${svg('close')}</button></div><div class="modal-body">${body}</div><div class="modal-actions">${row}</div>`);
}
function sheetActions(primary, extras) {
  const side = extras.filter(Boolean).join('');
  const close = button('Close', 'close-modal', '', primary ? 'secondary' : 'primary');
  if (!side) return `${close}${primary || ''}`;
  return `<div class="action-side">${side}</div><div class="action-main">${close}${primary || ''}</div>`;
}
function recordPhoto(id, alt) {
  return id ? `<img class="detail-photo" alt="${esc(alt)}" src="/api/files/${encodeURIComponent(id)}">` : '';
}
function looksLine(row) {
  const looks = [catName(row.category), row.color, row.brand && row.brand !== 'Unbranded' ? row.brand : ''].filter(Boolean).map(esc).join(' · ');
  return `<p class="detail-looks">${looks || esc(catName(row.category))}</p>`;
}
function recordSummary(row, photo, dates, details = '', extraPhotos = '') {
  const missing = label => `<div class="record-photo-empty"><span aria-hidden="true">${svg('camera')}</span><p>${label}</p></div>`;
  const photos = `<section class="record-photos" aria-label="Report photos"><div class="record-photo-slot">${photo || missing('No photo provided')}<span class="photo-caption">Main photo</span></div><div class="record-extra-photos">${extraPhotos || missing('No additional photos')}</div></section>`;
  const fact = (label, value, wide = false) => `<div${wide ? ' class="full"' : ''}><dt>${label}</dt><dd>${esc(value || 'Not specified')}</dd></div>`;
  const facts = `<dl class="detail-facts">${fact('Description', row.description, true)}${fact('Where', row.place || 'Campus', true)}${fact('Category', catName(row.category))}${fact('Color', row.color)}${row.brand ? fact('Brand', row.brand) : ''}</dl>`;
  return `<div class="record-summary">${photos}<section class="form-section record-summary-facts"><h3 class="form-kicker">Item details</h3>${facts}<div class="record-dates">${dates}</div>${details}</section></div>`;
}
function showReport(report) {
  if (!report) { toast('That report is not on this screen.', true); return; }
  const staff = operational();
  const desk = staff ? lostDesk(report) : null;
  const marks = report.identifying_marks ? `<div class="private-box"><span class="kicker">Identifying details</span><p>${esc(report.identifying_marks)}</p>${staff ? '<p class="muted">Private to CSA. Compare these details with the claimant’s answers.</p>' : ''}</div>`
    : staff ? '<p class="meta report-empty-marks">No identifying details recorded.</p>' : '';
  const who = staff ? whoLine('Reported by', report.owner_name || 'Owner', report.owner_role, report.owner_email, report.owner_phone, report.owner_number) : '';
  const next = staff ? nextNote(desk.next) : '';
  const progress = staff ? staffSteps(reportStage(report), true) : tracker(sourceForReport(report));
  const when = dateLine(report.date_lost, 'Date lost') + (staff ? dateLine(report.created_at, 'Filed') : '');
  const summary = recordSummary(report, recordPhoto(report.photo_id, 'Photo from the report'), when,
    timeLine(report.time_lost) + reportTags(report, !staff) + who, ownerExtraPhotos(report.extra_photo_ids));
  const body = `<div class="sheet-block report-detail">${summary}${staff ? matchSummary(desk.related, 'report') : ''}${progress}${marks}${next}</div>`;
  recordSheet(report.description, staff ? staffReportBadge(report, true, desk) : ownerReportBadge(report, sourceForReport(report), true), body, staff ? sheetActions(desk.primary, [desk.hide]) : ownerReportAction(sourceForReport(report)));
}
function showFoundReport(report) {
  if (!report) { toast('That report is not on this screen.', true); return; }
  const staff = operational();
  const desk = staff ? foundDesk(report) : null;
  const now = report.where_now || 'with_me';
  const where = WHERE_TEXT[now] ? WHERE_TEXT[now][staff ? 0 : 1] : '';
  const who = staff ? whoLine('Reported by', report.finder_name || 'a finder', report.finder_role, report.finder_email, report.finder_phone, '') : '';
  const noteText = { with_me: 'Bring this item to the CSA office. It cannot be claimed until then.', security: 'CSA will collect this from campus security. It cannot be claimed until it reaches the office.', left: 'CSA may check the place you named. It cannot be claimed until it reaches the office.' }[now];
  const next = staff ? nextNote(desk.next) : (report.status === 'awaiting_turn_in' ? nextNote(noteText) : '');
  const when = `${dateLine(report.date_found, 'Date found')}${report.status === 'awaiting_turn_in' && now === 'with_me' ? dateLine(report.turn_in_deadline, 'Bring in by') : ''}${staff ? dateLine(report.created_at, 'Filed') : ''}`;
  const hidden = report.hidden ? '<div class="pills"><span class="tag">Hidden</span></div>' : '';
  const details = (where ? `<p class="meta">${esc(where)}</p>` : '') + timeLine(report.time_found) + hidden + who;
  const summary = recordSummary(report, recordPhoto(report.photo_id, 'Photo from the found report'), when, details);
  const body = `<div class="sheet-block">${summary}${next}</div>`;
  recordSheet(report.description, badge(report, true), body, staff ? sheetActions(desk.primary, [desk.hide]) : '');
}
function showItem(item) {
  if (!item) { toast('That item is not on this screen.', true); return; }
  const staff = operational();
  const desk = staff ? itemDesk(item) : null;
  const secret = staff ? `<div class="private-box"><span class="kicker">Private details</span><p>${esc(item.private_details || 'None recorded.')}</p><p class="muted">Do not read these details aloud to the claimant. Compare them with the answers.</p></div>` : '';
  const who = staff && item.recorded_by_name ? `<p class="meta">Received by <b>${esc(item.recorded_by_name)}</b></p>` : '';
  const next = staff ? nextNote(desk.next) : '';
  const progress = staff ? staffSteps(itemStage(item), true) : '';
  const when = dateLine(item.date_found, 'Date found') + (item.received_at ? dateLine(item.received_at, 'Received') : '');
  const summary = recordSummary(item, recordPhoto(item.photo_id, 'Photo of the item, staff only'), when, who, extraItemPhotos(item));
  const body = `<div class="sheet-block">${summary}${progress}${next}${secret}${staff ? matchSummary(desk.related, 'item') : ''}</div>`;
  const label = `<a class="btn secondary" href="/inventory/${encodeURIComponent(item.id)}/label" target="_blank" rel="noopener">Open printable QR label</a>`;
  recordSheet(item.description, badge(item, true), body, staff ? sheetActions(desk.primary, [label]) : '');
}
function showMatch(match) {
  if (!match) { toast('That match is not on this screen.', true); return; }
  const needsCheck = match.status === 'suggested' && match.report_flagged;
  const photos = `<div class="photo-pair">${matchPhoto(match.report_photo_id, 'Owner’s photo', true)}${matchPhoto(match.item_photo_id, 'Item in the office', true)}</div>`;
  const guest = match.owner_role === 'guest' ? ' · Guest' : '';
  let primary = '';
  let next = 'The owner answers the questions. Their claim shows up in Claims.';
  if (needsCheck) { primary = button('Check report', 'check-report', match.report_id, 'primary'); next = 'A guest sent this report. Review it before inviting the owner.'; }
  else if (match.status === 'suggested') { primary = button('Invite owner', 'confirm-match', match.id, 'primary'); next = 'Compare the evidence before sending an invitation.'; }
  const reject = match.status === 'suggested' ? ['Reject suggestion', 'dismiss-match', match.id, true] : null;
  const score = `<span class="score-pill ${match.level === 'strong' ? 'strong' : 'possible'}">${matchLabel(match)}</span>`;
  const body = `<div class="sheet-block match-detail-content"><div class="ranking-context"><div class="ranking-context-head"><p class="kicker">Ranking score</p><div class="match-score">${score}</div></div><p class="ranking-guidance">${MATCH_GUIDANCE}</p>${matchEvidenceSummary(match)}</div>${photos}<section class="match-owner-card" aria-label="Owner and lost report"><h3>Lost report details</h3><dl class="match-owner-facts"><div><dt>Owner</dt><dd>${esc(match.owner_name || 'Not provided')}${esc(guest)}</dd></div><div class="full"><dt>Description</dt><dd>${esc(match.report_description || 'Not provided')}</dd></div><div class="full"><dt>Where lost</dt><dd>${esc(match.report_place || 'Not provided')}</dd></div><div><dt>Color</dt><dd>${esc(match.report_color || 'Not specified')}</dd></div><div><dt>Date lost</dt><dd>${esc(dateText(match.date_lost))}</dd></div></dl></section>${ownerExtraPhotos(match.owner_extra_photo_ids)}${extraItemPhotos(match)}${matchWhy(match)}${nextNote(next)}${match.private_details ? `<div class="private-box"><span class="kicker">Private details</span><p>${esc(match.private_details)}</p><p class="muted">Do not read these details aloud to the claimant. Compare them with the answers.</p></div>` : ''}</div>`;
  const tools = moreMenu([
    ['Record matching judgment', 'match-feedback', match.id],
    ['View report', 'open-lost', match.report_id],
    ['View item', 'view-item', match.item_id],
    ...(reject ? [reject] : [])
  ]);
  recordSheet(match.item_description || 'Match', badge({ status: match.status }, true), body,
    `<div class="match-actions">${tools}${primary || button('Close', 'close-modal', '', 'secondary')}</div>`);
  modal.classList.add('match-sheet');
}
function openRecord(kind, id) {
  if (kind === 'lost') return showReport(arr('reports').find(report => String(report.id) === String(id)));
  if (kind === 'found') return showFoundReport(arr('found_reports').find(report => String(report.id) === String(id)));
  if (kind === 'item') return showItem(arr('items').find(item => String(item.id) === String(id)));
  if (kind === 'match') return showMatch(arr('matches').find(row => String(row.id) === String(id)));
  return false;
}
function moveWizard(button) {
  const form = button.closest('form');
  const steps = [...form.querySelectorAll('.wizard-step')];
  const current = steps.findIndex(step => !step.hidden);
  const forward = button.dataset.wizard === 'next';
  if (forward && !stepValid(steps[current])) return;
  const next = current + (forward ? 1 : -1);
  if (next < 0 || next >= steps.length) return;
  showWizardStep(form, steps, next);
  steps[next].querySelector('input,select,textarea')?.focus();
}
function showWizardStep(form, steps, next) {
  steps.forEach((step, index) => { step.hidden = index !== next; });
  form.querySelectorAll('.wizard-steps li').forEach((item, index) => { item.className = index < next ? 'done' : index === next ? 'now' : ''; });
  form.querySelector('[data-wizard="back"]').hidden = next === 0;
  const last = next === steps.length - 1;
  form.querySelector('[data-wizard="next"]').hidden = last;
  form.querySelector('button[type=submit]').hidden = !last;
  if (last) fillSummary(form);
}
function receiveFormProblems(form) {
  const errors = {};
  const required = {
    category: 'Choose the kind of item.', description: 'Describe the item you received.',
    place: 'Choose where the item was found.', place_other: 'Enter the building, room, or landmark.',
    color: 'Choose the item’s color.', private_details: 'Add a private detail staff can use to verify the owner.',
    photo_id: 'Choose a clear photo of the item.', brand: 'Enter the brand, or choose “I don’t know”.'
  };
  form.querySelectorAll('input, select, textarea').forEach(input => {
    if (input.disabled || !input.name) return;
    if (input.required && (input.type === 'file' ? !input.files?.length : !input.value.trim())) {
      errors[input.name] = required[input.name] || 'Complete this field.';
    } else if (!input.validity.valid) errors[input.name] = input.validationMessage;
  });
  const days = form.elements.namedItem('unclaimed_after_days')?.value || '';
  if (!/^\d+$/.test(days) || Number(days) < 1 || Number(days) > 30) errors.unclaimed_after_days = 'Choose 1 to 30 whole days (up to one month).';
  return errors;
}
function formProblems(root, includeWizardSteps = false) {
  const errors = {};
  root.querySelectorAll('input,select,textarea').forEach(input => {
    if (!input.name || input.disabled || input.type === 'hidden' || input.closest('.hp')) return;
    const hiddenParents = [];
    for (let parent = input; parent && parent !== root.parentElement; parent = parent.parentElement) {
      if (parent.hidden) hiddenParents.push(parent);
    }
    if (hiddenParents.some(parent => !includeWizardSteps || !parent.classList.contains('wizard-step'))) return;
    const label = (input.closest('.field')?.querySelector('span')?.textContent || input.name.replaceAll('_', ' ')).replace(/\s*\((required|optional)\)/g, '').trim();
    const empty = input.type === 'checkbox' ? !input.checked : input.type === 'radio' ? !input.form?.querySelector(`input[name="${CSS.escape(input.name)}"]:checked`) : input.type === 'file' ? !input.files?.length : !input.value.trim();
    const requiredMessages = {
      guest_email: 'Enter the visitor’s personal email address.',
      category: 'Choose the kind of item.',
      description: 'Describe the item, including its distinctive features.',
      place: 'Choose the campus location.',
      place_other: 'Enter the building, room, or landmark.',
      color: 'Choose the item’s color.',
      brand: 'Enter the brand, or choose “I don’t know”.',
      identifying_marks: 'Describe a distinctive detail that can help verify ownership.',
      private_details: 'Add a private detail staff can use to verify the owner.'
    };
    if (input.required && empty) errors[input.name] = requiredMessages[input.name] || (input.type === 'checkbox' ? 'Confirm this before continuing.' : input.tagName === 'SELECT' ? `Choose ${label.toLowerCase().replace(/[?.:]+$/, '')}.` : `Enter ${label.toLowerCase().replace(/[?.:]+$/, '')}.`);
    else if (input.validity.typeMismatch && input.type === 'email') errors[input.name] = 'Enter a valid email address.';
    else if (!input.validity.valid) errors[input.name] = input.validationMessage;
    if (input.type === 'email' && input.form?.dataset.form === 'school-request' && !/^[^\s@]+@lpunetwork\.edu\.ph$/i.test(input.value.trim())) {
      errors[input.name] = 'Enter your LPU email address ending in @lpunetwork.edu.ph.';
    }
    if (['date_lost', 'date_found'].includes(input.name)) {
      const problem = dateProblem(input.value);
      if (problem) errors[input.name] = problem;
    } else if (input.matches('[data-calendar-date]') && input.value) {
      if (input.getAttribute('min') && input.value < input.getAttribute('min')) errors[input.name] = 'Choose a date on or after the earliest available day.';
      if (input.getAttribute('max') && input.value > input.getAttribute('max')) errors[input.name] = 'Choose a date on or before the latest available day.';
    }
  });
  return errors;
}
function prepareForms(root) {
  root.querySelectorAll('form[data-form]').forEach(form => {
    prepareDraft(form);
    form.noValidate = true;
    if (form.querySelector('.form-error')) return;
    const summary = document.createElement('div');
    summary.className = 'form-error'; summary.hidden = true;
    summary.setAttribute('role', 'alert'); summary.tabIndex = -1;
    (form.querySelector('.modal-body') || form).prepend(summary);
  });
}
function stepValid(step) {
  const errors = formProblems(step, true);
  if (!Object.keys(errors).length) return true;
  const form = step.closest('form');
  clearFieldErrors(form); showFieldErrors(form, errors);
  return false;
}
function fillSummary(form) {
  const box = form.querySelector('.wizard-summary');
  if (!box) return;
  const data = Object.fromEntries(new FormData(form).entries());
  const place = data.place === 'Other' ? data.place_other : data.place;
  const when = data.date_lost ? `Date lost ${dateText(data.date_lost)}` : data.date_found ? `Date found ${dateText(data.date_found)}` : '';
  const bits = [catName(data.category), data.description, place, data.color, when].filter(Boolean);
  box.innerHTML = `<p class="kicker">Check this</p><p>${esc(bits.join(' · '))}</p>`;
}
function closeModal() {
  if (!modal.open || modalClosing) return;
  const form = modal.querySelector('form[data-form]');
  if (form) saveDraft(form);
  stopDeskWatch();
  modal.classList.remove('sheet', 'match-sheet');
  modal.close();
  if (modalReturnFocus?.isConnected) modalReturnFocus.focus({ preventScroll: true });
  modalReturnFocus = null;
  modal.innerHTML = '';
  fileUrls.forEach(url => URL.revokeObjectURL(url));
  fileUrls.clear();
}
function validateImage(file, required) {
  if (!file || !file.size) { if (required) throw new Error('Choose a photo to continue.'); return; }
  if (file.size > 5 * 1024 * 1024) throw new Error('That photo is too big. Choose one that is 5 MB or smaller.');
  const type = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  const okType = ['image/png', 'image/jpeg', 'image/jpg', 'image/pjpeg', 'image/webp'].includes(type);
  const okName = /\.(jpe?g|png|webp)$/.test(name);
  if (okType || (!type && okName)) return;
  throw new Error('Use a JPEG, PNG, or WebP photo. Other file types are not accepted.');
}
function photoQuality(img) {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 64 / Math.max(img.naturalWidth, img.naturalHeight));
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const gray = [];
  for (let i = 0; i < pixels.length; i += 4) gray.push((54 * pixels[i] + 183 * pixels[i + 1] + 19 * pixels[i + 2]) / 256);
  const mean = gray.reduce((sum, value) => sum + value, 0) / gray.length;
  let texture = 0;
  let samples = 0;
  for (let y = 1; y < canvas.height - 1; y++) {
    for (let x = 1; x < canvas.width - 1; x++) {
      const i = y * canvas.width + x;
      const detail = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - canvas.width] - gray[i + canvas.width];
      texture += detail * detail;
      samples += 1;
    }
  }
  const warnings = [];
  if (Math.min(img.naturalWidth, img.naturalHeight) < 200) warnings.push('This photo is small. A closer, higher-resolution photo may help.');
  if (mean < 45) warnings.push('This photo looks dark. Try adding light.');
  if (samples && texture / samples < 12) warnings.push('This photo has little detail. Check the focus and try a closer photo.');
  return warnings.join(' ');
}
function previewFile(input) {
  const fieldEl = input.closest('.field');
  const files = [...(input.files || [])];
  const limit = input.name === 'extra_photos' && input.form?.dataset.form === 'lost' ? (state.config.lost_extra_photo_limit ?? 3) : 3;
  try {
    if (files.length > limit) throw new Error(`Choose up to ${limit} additional photos.`);
    files.forEach(file => validateImage(file, true));
  } catch (error) {
    const transfer = new DataTransfer();
    (selectedPhotos.get(input) || []).forEach(file => transfer.items.add(file));
    input.files = transfer.files;
    const form = input.closest('form');
    if (!form || !showFieldErrors(form, { [input.name]: error.message + ' Your previous selection has been kept.' })) toast(error.message, true);
    if (form) saveDraft(form);
    return;
  }
  selectedPhotos.set(input, files);
  const after = fieldEl?.nextElementSibling;
  if (after?.dataset.photoPreviews === input.name) after.querySelectorAll('.file-preview').forEach(preview => {
    const img = preview.querySelector('img');
    const url = img?.src;
    if (url) {
      img.removeAttribute('src');
      URL.revokeObjectURL(url);
      fileUrls.delete(url);
    }
  });
  if (after?.dataset.photoPreviews === input.name) after.remove();
  fieldEl?.querySelectorAll('[data-error-for]').forEach(item => { item.hidden = true; item.textContent = ''; });
  input.removeAttribute('aria-invalid');
  if (input.name === 'photo_id' && input.form) {
    const aiBar = input.form.querySelector('[data-ai-photo-bar]');
    const aiStatus = input.form.querySelector('[data-ai-photo-status]');
    if (aiBar) aiBar.hidden = !files.length;
    if (aiStatus) {
      aiStatus.textContent = files.length
        ? 'Ready — let Gemini AI read this photo and fill the form.'
        : 'Pick a photo to fill item details automatically.';
    }
  }
  if (!files.length) { if (input.form) { syncValidationSummary(input.form); saveDraft(input.form); } return; }
  const previews = document.createElement('div');
  previews.className = 'photo-previews';
  previews.dataset.photoPreviews = input.name;
  fieldEl?.after(previews);
  for (const [index, file] of files.entries()) {
    const url = URL.createObjectURL(file);
    fileUrls.add(url);
    const preview = document.createElement('div');
    preview.className = 'file-preview';
    preview.dataset.fileIndex = index;
    preview.innerHTML = `<img alt="Selected photo preview"><span>${esc(file.name)}<small role="status"></small></span>`;
    const img = preview.querySelector('img');
    const status = preview.querySelector('small');
    img.addEventListener('load', () => {
      try { status.textContent = photoQuality(img); }
      catch { /* Photo quality is advisory. Server validation still runs. */ }
    }, { once: true });
    img.addEventListener('error', () => { status.textContent = 'This preview could not open. Choose another photo if the file is damaged.'; }, { once: true });
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn secondary sm';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${file.name}`);
    remove.addEventListener('click', event => {
      event.preventDefault();
      if (input.form?.dataset.submitting === 'true') return;
      const remaining = new DataTransfer();
      files.filter((_, position) => position !== index).forEach(photo => remaining.items.add(photo));
      input.files = remaining.files;
      previewFile(input);
      if (input.form) saveDraft(input.form);
      input.focus();
    });
    const replace = document.createElement('button');
    replace.type = 'button'; replace.className = 'btn secondary sm'; replace.textContent = 'Replace';
    replace.setAttribute('aria-label', `Replace ${file.name}`);
    replace.addEventListener('click', () => {
      if (input.form?.dataset.submitting === 'true') return;
      const chooser = document.createElement('input'); chooser.type = 'file'; chooser.accept = input.accept;
      chooser.addEventListener('change', () => {
        const replacement = chooser.files?.[0]; if (!replacement) return;
        const transfer = new DataTransfer();
        files.forEach((photo, position) => transfer.items.add(position === index ? replacement : photo));
        input.files = transfer.files; previewFile(input);
        if (input.form) { input.form.dataset.draftDirty = 'true'; saveDraft(input.form); }
        input.focus();
      }, { once: true });
      chooser.click();
    });
    const actions = document.createElement('div'); actions.className = 'photo-actions'; actions.append(replace, remove);
    preview.append(actions);
    img.src = url;
    previews.append(preview);
  }
  if (input.form) syncValidationSummary(input.form);
}
function uploadFeedback(file, message, percent, failed = false) {
  const input = [...document.querySelectorAll('input[type=file]')].find(input => [...input.files].includes(file));
  const preview = input?.closest('.field')?.nextElementSibling?.querySelector(`[data-file-index="${[...input.files].indexOf(file)}"]`);
  if (!preview) return;
  const status = preview.querySelector('small');
  status.textContent = message;
  preview.classList.toggle('upload-failed', failed);
  let progress = preview.querySelector('progress');
  if (!progress) { progress = document.createElement('progress'); progress.max = 100; progress.setAttribute('aria-label', `Upload ${file.name}`); status.after(progress); }
  progress.value = percent;
}
async function upload(file, kind, claimId) {
  if (!file?.size) return null;
  try {
  validateImage(file, true);
  const csrf = state.csrf;
  const purpose = `${kind}:${claimId ?? ''}`;
  const previous = uploadedFiles.get(file);
  const receipt = previous?.purpose === purpose && previous.csrf === csrf ? previous : { csrf, purpose, key: newSubmissionId() };
  if (receipt.id) { uploadFeedback(file, 'Uploaded. Ready to save.', 100); return receipt.id; }
  uploadedFiles.set(file, receipt);
  uploadFeedback(file, 'Preparing photo…', 0);
  const content = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    const readFailed = () => reject(new Error('This image could not be read. Choose the photo again.'));
    reader.onerror = readFailed;
    reader.onabort = readFailed;
    reader.readAsDataURL(file);
  });
  const { id } = await api('/api/uploads', { name: file.name, mime: file.type, content, kind, ...(claimId ? { claim_id: claimId } : {}), submission_id: receipt.key }, percent => uploadFeedback(file, percent === 100 ? 'Photo sent. Checking file…' : `Uploading photo… ${percent}%`, Math.min(percent, 95)));
  receipt.id = id;
  uploadFeedback(file, 'Uploaded. Ready to save.', 100);
  return id;
  } catch (error) {
    uploadFeedback(file, 'Upload failed. Your selection is kept; submit again to retry.', 0, true);
    const input = [...document.querySelectorAll('input[type=file]')].find(input => [...input.files].includes(file));
    error.message = `${file.name}: ${error.message}`;
    if (input) error.fields = { [input.name]: error.message };
    throw error;
  }
}
function readPlace(data) {
  if (data.place === 'Other') data.place = data.place_other || '';
  delete data.place_other;
  return data;
}
function openTask(task) {
  state.taskKey = task.key;
  state.focusId = task.el;
  state.view = task.view;
  state.query = '';
  state.quick = null;
  const waitingList = waitingClaims();
  const isWaiting = waitingList.some(claim => String(claim.id) === String(task.id));
  state.tab.claims = isWaiting ? 'needs' : 'finished';
  const pool = isWaiting ? waitingList : arr('claims').filter(claim => ['released', 'rejected', 'canceled'].includes(claim.status));
  state.page = {};
  state.page.claims = Math.floor(Math.max(0, pool.findIndex(claim => String(claim.id) === String(task.id))) / PAGE_SIZE) + 1;
  render();
}
function loginEmailProblem(value) {
  const email = String(value || '').trim();
  if (!email) return 'Enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.';
  return '';
}
function showLoginError(message, credentials = false) {
  const el = document.querySelector('.auth-pane.on [data-auth-error]') || document.querySelector('[data-auth-error]');
  if (!el) { toast(message, true); return; }
  el.hidden = false;
  el.className = credentials ? 'form-error login-credentials-error' : 'form-error';
  el.innerHTML = statusMarkup(message, 'error');
  if (credentials) {
    el.tabIndex = -1;
    el.focus();
  }
}
function setAuthBusy(busy) {
  state.authBusy = busy;
  document.querySelectorAll('.auth-card button, .auth-card .btn').forEach(el => { el.disabled = busy; });
}

function resetSession() {
  clearSessionDrafts();
  uploadedFiles = new WeakMap();
  state.activityRange = 'days';
  document.querySelector('#refresh-error').hidden = true;
  state.user = null;
  state.data = {};
  state.foundFrom = '';
  state.foundTo = '';
  state.inventoryDatesOpen = state.inventoryDateCustom = false;
  state.inventoryDatePreset = state.inventoryDateStart = state.inventoryDateCursor = '';
  state.screen = 'welcome';
  state.authMode = 'signin';
  state.view = 'home';
  state.query = '';
  state.page = {};
  state.filter = '';
  state.quick = null;
  state.taskKey = null;
  state.focusId = null;
  state.intent = null;
  state.pending = null;
  state.flash = null;
  state.category = '';
  state.tab = { items: 'office', office: 'staff', reports: 'lost', claims: 'needs', matches: 'review', lost: 'need', mine: 'open', myclaims: 'invites' };
}

document.addEventListener('toggle', event => {
  const menu = event.target;
  if (!menu.matches?.('details.more')) return;
  if (menu.open) document.querySelectorAll('details.more[open]').forEach(other => { if (other !== menu) other.open = false; });
  placeMoreMenu(menu);
}, true);
document.addEventListener('scroll', event => {
  const open = document.querySelector('details.more[open]');
  if (!open) return;
  if (event.target?.contains?.(open) || event.target === document || event.target === document.documentElement) placeMoreMenu(open);
}, true);
window.addEventListener('resize', () => { const open = document.querySelector('details.more[open]'); if (open) placeMoreMenu(open); });
let deskGesture = null;
document.addEventListener('pointerdown', event => {
  const row = event.target.closest?.('.desk-row');
  if (!row) { deskGesture = null; return; }
  const scroller = row.closest('.desk-scroll');
  deskGesture = { row, x: event.clientX, y: event.clientY, top: scroller ? scroller.scrollTop : 0 };
}, true);
document.addEventListener('click', event => {
  const row = event.target.closest?.('.desk-row');
  if (!row || !deskGesture || deskGesture.row !== row) return;
  const scroller = row.closest('.desk-scroll');
  const moved = Math.abs(event.clientX - deskGesture.x) > 8 || Math.abs(event.clientY - deskGesture.y) > 8 || (scroller && Math.abs(scroller.scrollTop - deskGesture.top) > 2);
  deskGesture = null;
  if (moved) { event.preventDefault(); event.stopPropagation(); }
}, true);
function closeStatusLabel(button) {
  button.setAttribute('aria-expanded', 'false');
  button.classList.add('status-dismissed');
}
function scheduleSidebarBranchClose(toggle) {
  clearSidebarBranchTimer(toggle);
  sidebarBranchTimers.set(toggle, setTimeout(() => {
    if (toggle.isConnected && !toggle.closest('.nav-branch').querySelector(':focus-visible')) {
      setSidebarBranch(toggle, false);
    }
  }, 500));
}
document.addEventListener('pointerenter', event => {
  const branch = event.target;
  if (event.pointerType !== 'mouse' || !branch.matches?.('.nav-branch') || branch.closest('.sidebar-compact')) return;
  const toggle = branch.querySelector('.nav-branch-toggle');
  clearSidebarBranchTimer(toggle);
  if (toggle.hasAttribute('data-hover-dismissed')) return;
  if (toggle.getAttribute('aria-expanded') === 'true') return;
  sidebarBranchTimers.set(toggle, setTimeout(() => {
    if (branch.isConnected && !branch.closest('.sidebar-compact')) setSidebarBranch(toggle, true, true);
  }, 350));
}, true);
document.addEventListener('pointerleave', event => {
  const branch = event.target;
  if (event.pointerType !== 'mouse' || !branch.matches?.('.nav-branch')) return;
  const toggle = branch.querySelector('.nav-branch-toggle');
  clearSidebarBranchTimer(toggle);
  toggle.removeAttribute('data-hover-dismissed');
  if (toggle.getAttribute('aria-expanded') === 'true') scheduleSidebarBranchClose(toggle);
}, true);
document.addEventListener('focusout', event => {
  const branch = event.target.closest?.('.nav-branch');
  if (!branch || branch.contains(event.relatedTarget) || branch.matches(':hover')) return;
  const toggle = branch.querySelector('.nav-branch-toggle[aria-expanded="true"]');
  if (toggle) scheduleSidebarBranchClose(toggle);
});
function positionDeskStatus(button) {
  if (!button.matches?.('.desk-record .status-toggle')) return;
  const { right, top, bottom } = button.getBoundingClientRect();
  const rail = button.closest('.desk-scroll')?.getBoundingClientRect();
  button.classList.toggle('status-outside-rail', Boolean(rail && (bottom <= rail.top || top >= rail.bottom)));
  const below = top < 48;
  button.style.setProperty('--status-inset', `${Math.max(12, document.documentElement.clientWidth - right)}px`);
  button.style.setProperty('--status-top', `${below ? bottom : top}px`);
  button.classList.toggle('status-below', below);
}
document.addEventListener('focusin', event => positionDeskStatus(event.target));
document.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse' && event.target.matches?.('.status-toggle')) {
    positionDeskStatus(event.target);
    event.target.classList.add('status-hover');
  }
}, true);
document.addEventListener('pointerleave', event => {
  if (event.target.matches?.('.status-toggle')) event.target.classList.remove('status-hover', 'status-dismissed');
}, true);
document.addEventListener('blur', event => {
  if (!event.target.matches?.('.status-toggle')) return;
  event.target.setAttribute('aria-expanded', 'false');
  event.target.classList.remove('status-dismissed');
}, true);
const accountMenuCloseTimers = new WeakMap();
function cancelAccountMenuClose(menu) {
  const timer = accountMenuCloseTimers.get(menu);
  if (timer) clearTimeout(timer);
  accountMenuCloseTimers.delete(menu);
}
function scheduleAccountMenuClose(menu) {
  cancelAccountMenuClose(menu);
  accountMenuCloseTimers.set(menu, setTimeout(() => {
    accountMenuCloseTimers.delete(menu);
    if (!menu.matches(':hover') && !menu.contains(document.activeElement)) {
      menu.open = false;
      delete menu.dataset.hoverOpen;
    }
  }, 260));
}
document.addEventListener('pointerover', event => {
  const menu = event.target.closest('.account-menu');
  if (event.pointerType !== 'mouse' || !menu) return;
  cancelAccountMenuClose(menu);
  if (menu.open || menu.contains(event.relatedTarget)) return;
  menu.dataset.hoverOpen = 'true';
  menu.open = true;
});
document.addEventListener('pointerout', event => {
  const menu = event.target.closest('.account-menu');
  if (menu?.dataset.hoverOpen && !menu.contains(event.relatedTarget) && !menu.contains(document.activeElement)) {
    scheduleAccountMenuClose(menu);
  }
});
document.addEventListener('toggle', event => {
  if (event.target.matches?.('.account-menu') && !event.target.open) {
    cancelAccountMenuClose(event.target);
    delete event.target.dataset.hoverOpen;
  }
}, true);
document.addEventListener('click', async event => {
  document.querySelectorAll('.nav-branch-toggle[aria-expanded="true"]').forEach(toggle => {
    if (!toggle.closest('.nav-branch').contains(event.target)) scheduleSidebarBranchClose(toggle);
  });
  document.querySelectorAll('.status-toggle[aria-expanded="true"]').forEach(button => {
    if (!button.contains(event.target)) closeStatusLabel(button);
  });
  const wizardButton = event.target.closest('[data-wizard]');
  if (wizardButton) { moveWizard(wizardButton); return; }
  document.querySelectorAll('details.more[open]').forEach(menu => { if (!menu.contains(event.target) || event.target.closest('.menu-item')) menu.open = false; });
  const accountMenu = document.querySelector('.account-menu[open]');
  if (accountMenu?.contains(event.target) && event.target.closest('.menu-item')) {
    accountMenu.open = false;
    accountMenu.querySelector('summary').focus();
  } else if (accountMenu?.dataset.hoverOpen && event.target.closest('.account-menu > summary')) {
    event.preventDefault();
    delete accountMenu.dataset.hoverOpen;
  } else if (accountMenu && !accountMenu.contains(event.target)) {
    accountMenu.open = false;
  }
  const guideTab = event.target.closest('[data-guide-tab]');
  if (guideTab) {
    const box = guideTab.closest('[data-guide]');
    box.querySelectorAll('[data-guide-tab]').forEach(tab => { const on = tab === guideTab; tab.setAttribute('aria-selected', String(on)); tab.tabIndex = on ? 0 : -1; });
    box.querySelectorAll('.guide-panel').forEach(panel => { panel.hidden = panel.id !== guideTab.getAttribute('aria-controls'); });
    if (state.keepTabFocus) { guideTab.focus(); state.keepTabFocus = false; }
    return;
  }
  const group = event.target.closest('[data-tab-group]');
  if (group) {
    const key = group.dataset.tabGroup;
    const oldList = group.closest('.tabs');
    const changed = state.tab[key] !== group.dataset.tabValue;
    const scroll = oldList?.scrollLeft || 0;
    state.tab[key] = group.dataset.tabValue;
    state.page = {};
    state.query = '';
    state.quick = null;
    render();
    const selected = document.querySelector(`[data-tab-group="${CSS.escape(key)}"][aria-selected="true"]`);
    const list = selected?.closest('.tabs');
    if (list) list.scrollLeft = scroll;
    if (changed && selected?.animate && !reducedMotion()) {
      selected.animate([{ backgroundColor: 'transparent' }, { backgroundColor: getComputedStyle(selected).backgroundColor }],
        { duration: 140, easing: 'ease-out' });
    }
    if (state.keepTabFocus) {
      selected?.focus();
      state.keepTabFocus = false;
    }
    return;
  }
  const pageButton = event.target.closest('[data-page-key]');
  if (pageButton && !pageButton.disabled) {
    const key = pageButton.dataset.pageKey;
    state.page[key] = (state.page[key] || 1) + Number(pageButton.dataset.dir);
    render();
    return;
  }
  const quickCard = event.target.closest('[data-quick]');
  if (quickCard) { openQuick(quickCard.dataset.quick); return; }
  const hashLink = event.target.closest('a[href^="#"]');
  if (hashLink && hashLink.closest('.help-jump')) {
    const target = document.querySelector(hashLink.getAttribute('href'));
    if (target) {
      event.preventDefault();
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
    }
    return;
  }
  if (hashLink && hashLink.closest('.pub-nav, .pub-drawer, .welcome-footer')) {
    const target = document.getElementById(hashLink.getAttribute('href').slice(1));
    if (target) {
      event.preventDefault(); closeMenu(false);
      target.tabIndex = -1; target.focus({preventScroll:true});
      target.scrollIntoView({block:'start', behavior:reducedMotion() ? 'auto' : 'smooth'});
    }
  }
  if (hashLink && document.querySelector('.pub-drawer.open, .sidebar.open')) closeMenu(false);
  const sheet = event.target.closest('[data-sheet]');
  if (sheet && !event.target.closest('button, a, summary, details, input, select, textarea, label')) { openRecord(sheet.dataset.sheet, sheet.dataset.id); return; }
  const nav = event.target.closest('[data-nav]');
  if (nav) {
    if (nav.matches('.nav-branch-toggle') && nav.hasAttribute('aria-expanded')) {
  const close = state.view === nav.dataset.nav
        && nav.getAttribute('aria-expanded') === 'true'
        && !nav.hasAttribute('data-hover-open');
      setSidebarBranch(nav, !close);
      nav.toggleAttribute('data-hover-dismissed', close);
      if (close || state.view === nav.dataset.nav) return;
    }
    const dest = nav.dataset.navTab || '';
    const split = dest.indexOf(':');
    const branch = nav.closest('.nav-branch');
    if (branch && !nav.matches('.nav-branch-toggle')) setSidebarBranch(branch.querySelector('.nav-branch-toggle'), true);
    if (modal.open) closeModal();
    state.view = nav.dataset.nav;
    state.query = '';
    state.category = '';
    state.page = {};
    state.quick = null;
    state.filter = '';
    if (state.view !== 'account') state.flash = null;
    if (split > 0) state.tab[dest.slice(0, split)] = dest.slice(split + 1);
    closeMenu(false);
    render();
    return;
  }
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  if (action === 'text-size-step') {
    const sizes = ['small', 'standard', 'large', 'extra-large', 'largest'];
    const current = Math.max(0, sizes.indexOf(document.documentElement.dataset.textSize || 'standard'));
    const next = sizes[Math.max(0, Math.min(sizes.length - 1, current + Number(el.dataset.direction)))];
    if (!setAccessibilityPreference('text-size', next)) toast('Size changed for this visit; it could not be saved.', 'error');
    return;
  }
  if (action === 'notice-filter') { state.tab.updates = el.dataset.id; render(); return; }
  if (action === 'use-decision-note') {
    const input = el.closest('form')?.querySelector('textarea[name="reason"]');
    if (input) {
      const note = el.dataset.note;
      if (!input.value.includes(note)) input.value = input.value.trim() ? `${input.value.trim()}\n${note}` : note;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    }
    return;
  }
  if (action === 'queue-scroll-up' || action === 'queue-scroll-down') {
    const rail = document.getElementById(el.getAttribute('aria-controls'));
    if (rail) rail.scrollBy({ top: (action === 'queue-scroll-up' ? -1 : 1) * Math.max(100, rail.clientHeight * .7), behavior: reducedMotion() ? 'instant' : 'smooth' });
    return;
  }
  if (action === 'customize-widgets') { customizeWidgets(); return; }
  if (['widget-toggle', 'widget-up', 'widget-down', 'widget-reset'].includes(action)) {
    const scrollTop = modal.querySelector('.widget-settings')?.scrollTop || 0;
    const rows = widgetPreferences();
    const index = rows.findIndex(row => row.id === el.dataset.id);
    if (action === 'widget-toggle' && index >= 0) rows[index].visible = !rows[index].visible;
    if (action === 'widget-up' && index > 0) [rows[index - 1], rows[index]] = [rows[index], rows[index - 1]];
    if (action === 'widget-down' && index >= 0 && index < rows.length - 1) [rows[index + 1], rows[index]] = [rows[index], rows[index + 1]];
    try {
      if (action === 'widget-reset') localStorage.removeItem(widgetStorageKey());
      else localStorage.setItem(widgetStorageKey(), JSON.stringify(rows));
    } catch (_) { toast('Your browser could not save this layout.'); return; }
    render();
    customizeWidgets();
    const list = modal.querySelector('.widget-settings');
    if (list) list.scrollTop = scrollTop;
    modal.querySelector(`[data-action="${action}"][data-id="${el.dataset.id}"]:not(:disabled)`)?.focus({ preventScroll: true });
    return;
  }
  const id = el.dataset.id;
  if (action === 'office-directions') {
    openModal(`<div class="modal-head"><h2 id="modal-title">Visit the CSA office</h2><button class="icon-button" type="button" data-action="close-modal" aria-label="Close">${svg('close')}</button></div><div class="modal-body">${officeVisit()}<p class="note">For pickup, follow your claim instructions and bring a valid ID. For a found item, bring the item and your report reference.</p></div>`);
    return;
  }
  try {
    if (action === 'activity-day') {
      const chart = el.closest('.desk-activity');
      chart.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      el.setAttribute('aria-pressed', 'true');
      chart.querySelector('[data-activity-summary]').textContent = el.dataset.summary;
      const counts = el.dataset.counts.split(',');
      chart.querySelectorAll('[data-activity-count]').forEach((total, index) => { total.textContent = counts[index]; });
      return;
    }
    if (action === 'enlarge-match-photo' && operational()) return enlargeMatchPhoto(el);
    if (action === 'show-status') {
      positionDeskStatus(el);
      const mouseClick = event.pointerType === 'mouse'
        || (!event.pointerType && event.detail > 0 && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
      if (mouseClick) {
        el.setAttribute('aria-expanded', 'false');
        el.classList.remove('status-dismissed');
        return;
      }
      if (el.getAttribute('aria-expanded') === 'true') closeStatusLabel(el);
      else {
        el.classList.remove('status-dismissed');
        el.setAttribute('aria-expanded', 'true');
      }
      return;
    }
    if (action === 'search-open') {
      if (el.dataset.kind === 'claims') {
        const claim = arr('claims').find(row => String(row.id) === id);
        if (claim) openTask({ key: `claim:${id}`, el: `claim-${id}`, view: 'claims', id });
      } else {
        openRecord({ lost: 'lost', items: 'item', matches: 'match' }[el.dataset.kind], id);
      }
      return;
    }
    if (action === 'home') { if (state.user) { state.view = operational() ? 'today' : 'home'; render(); } return; }
    if (action === 'go-help') {
      if (state.user) { state.view = 'help'; closeMenu(false); render(); } else { state.screen = 'help'; render(); }
      window.scrollTo(0, 0);
      return;
    }
    if (action === 'go-welcome') { state.screen = 'welcome'; render(); window.scrollTo(0, 0); return; }
    if (action === 'go-section') {
      const section = el.dataset.section;
      state.screen = 'welcome';
      closeMenu(false);
      render();
      document.getElementById(section)?.scrollIntoView({ block: 'start' });
      return;
    }
    if (action === 'show-password' || action === 'forgot-password') {
      const password = action === 'show-password';
      const open = el.getAttribute('aria-expanded') !== 'true';
      const form = document.querySelector('#password-form');
      const note = document.querySelector('#forgot-note');
      document.querySelectorAll('.password-choices [aria-expanded]').forEach(control => {
        control.setAttribute('aria-expanded', String(open && control === el));
      });
      if (form) form.hidden = !open || !password;
      if (note) note.hidden = !open || password;
      el.setAttribute('aria-expanded', String(open));
      if (open && password) form?.querySelector('input')?.focus();
      if (open && !password) note?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (action === 'open-staff' && administrator()) {
      state.view = 'office';
      state.tab.office = 'staff';
      closeMenu(false);
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (action === 'password-policy') { passwordPolicy(el); return; }
    if (action === 'toggle-theme') { applyTheme(readTheme() === 'dark' ? 'light' : 'dark'); return; }
    if (action === 'ai-describe-photo') {
      const form = el.closest('form');
      const fileInput = form?.querySelector('input[type="file"][name="photo_id"]');
      const file = fileInput?.files?.[0];
      if (!file) { toast('Choose a photo first.', true); return; }
      const statusEl = form.querySelector('[data-ai-photo-status]');
      el.disabled = true;
      if (statusEl) statusEl.textContent = 'Reading photo with Gemini AI…';
      try {
        const content = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(',')[1]);
          reader.onerror = () => reject(new Error('This image could not be read.'));
          reader.readAsDataURL(file);
        });
        const res = await api('/api/ai/describe-photo', { name: file.name, content });
        const catSel = form.querySelector('select[name="category"]');
        if (catSel && res.category && [...catSel.options].some(o => o.value === res.category)) {
          catSel.value = res.category;
          catSel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const colSel = form.querySelector('select[name="color"]');
        if (colSel && res.color && [...colSel.options].some(o => o.value === res.color)) {
          colSel.value = res.color;
          colSel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const brandChoice = form.querySelector('select[name="brand_choice"]');
        const brandInput = form.querySelector('input[name="brand"]');
        if (brandChoice) {
          brandChoice.value = res.brand ? 'known' : 'unknown';
          brandChoice.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (brandInput && res.brand) {
          brandInput.value = res.brand;
          brandInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
        const descBox = form.querySelector('textarea[name="description"]');
        if (descBox && res.description) {
          descBox.value = res.description;
          descBox.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (statusEl) statusEl.textContent = 'Filled from photo with Gemini AI. Check and edit anything you like.';
        toast('Details filled from photo using Gemini AI.');
      } catch (error) {
        if (statusEl) statusEl.textContent = error.message || 'Could not read that photo right now. Type details manually.';
        toast(error.message || 'AI photo fill could not run right now.', true);
      } finally {
        el.disabled = false;
      }
      return;
    }
    if (action === 'demo-fill-form') {
      if (!state.config.demo_mode) return;
      const form = el.closest('form');
      if (!form) return;
      const kind = form.dataset.form;
      const setIfEmpty = (sel, val, ev = 'input') => {
        const node = form.querySelector(sel);
        if (!node || String(node.value || '').trim()) return;
        node.value = val;
        node.dispatchEvent(new Event(ev, { bubbles: true }));
      };
      if (['lost', 'found', 'receive'].includes(kind)) {
        setIfEmpty('select[name="category"]', 'earphones', 'change');
        setIfEmpty('select[name="color"]', 'White', 'change');
        const bc = form.querySelector('select[name="brand_choice"]');
        const bi = form.querySelector('input[name="brand"]');
        const body = form.querySelector('.modal-body');
        const prevScroll = body ? body.scrollTop : 0;
        if (bc && bc.value === 'unknown') {
          bc.value = 'known';
          bc.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (bi && !bi.value.trim()) {
          bi.value = 'Apple';
          bi.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (body) body.scrollTop = prevScroll;
        setIfEmpty('textarea[name="description"]',
          kind === 'lost' ? 'White wireless earbuds charging case with smooth rounded lid' : 'White wireless earbuds charging case found on a library desk');
        setIfEmpty('select[name="place"]', 'Academic Resource Center (Library)', 'change');
        if (kind === 'lost') {
          setIfEmpty('select[name="time_lost"]', 'Afternoon', 'change');
          setIfEmpty('textarea[name="identifying_marks"]', 'Bluetooth name is Philip Buds and small mark inside the upper lid.');
        } else if (kind === 'found') {
          setIfEmpty('select[name="time_found"]', 'Afternoon', 'change');
          setIfEmpty('select[name="where_now"]', 'with_me', 'change');
        } else {
          setIfEmpty('textarea[name="private_details"]', 'Bluetooth pairing name Philip Buds; small light mark inside the lid hinge.');
        }
      } else if (kind === 'claim') {
        setIfEmpty('textarea[name="details"]', 'Bluetooth name shows Philip Buds and there is a light mark inside the lid.');
        const box = form.querySelector('input[name="consent"]');
        if (box && !box.checked) { box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); }
      } else if (kind === 'decision') {
        setIfEmpty('textarea[name="reason"]', 'Ownership answers match the recorded private details.');
        const box = form.querySelector('input[name="checked"]');
        if (box && !box.checked) { box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); }
      } else if (kind === 'consent') {
        const box = form.querySelector('input[name="in_person"]');
        if (box && !box.checked) { box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); }
      } else if (kind === 'approve') {
        const makeSampleFile = async (filename, title, bg) => {
          const canvas = document.createElement('canvas');
          canvas.width = 480; canvas.height = 300;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = bg; ctx.fillRect(0, 0, 480, 300);
          ctx.strokeStyle = '#17365d'; ctx.lineWidth = 6; ctx.strokeRect(14, 14, 452, 272);
          ctx.fillStyle = '#17365d'; ctx.font = 'bold 26px Arial'; ctx.fillText(title, 36, 90);
          ctx.fillStyle = '#475569'; ctx.font = '18px Arial'; ctx.fillText('Fictional Demo Sample Only — LyFind', 36, 150);
          const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
          return new File([blob], filename, { type: 'image/png' });
        };
        for (const [fieldName, filename, label, color] of [
          ['claimant_photo', 'demo_claimant.png', 'Sample Claimant Photo', '#eff6ff'],
          ['id_photo', 'demo_student_id.png', 'Sample Campus ID Card', '#fef3c7'],
          ['signature', 'demo_signature.png', 'Sample Signature: J. P. Barinan', '#f8fafc'],
        ]) {
          const inp = form.querySelector(`input[name="${fieldName}"]`);
          if (inp && !inp.files?.length) {
            const dt = new DataTransfer();
            dt.items.add(await makeSampleFile(filename, label, color));
            inp.files = dt.files;
            previewFile(inp);
          }
        }
        setIfEmpty('textarea[name="handover_note"]', 'Verified claimant ID, photo, and signature at CSA desk.');
        const box = form.querySelector('input[name="verified"]');
        if (box && !box.checked) { box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); }
      } else if (kind === 'release') {
        const box = form.querySelector('input[name="confirmed"]');
        if (box && !box.checked) { box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); }
      }
      toast('Demo details filled.');
      return;
    }
    if (action === 'quick-demo') { openDemoAccountsModal(); return; }
    if (action === 'undo-demo-step') {
      if (!state.config.demo_mode || state.authBusy) return;
      state.authBusy = true;
      el.disabled = true;
      try {
        const res = await api('/api/auth/demo/undo', {});
        closeModal();
        if (state.user) await load();
        else render();
        toast(res.message || 'Undid last demo step.');
      } catch (error) {
        el.disabled = false;
        toast(error.message || 'Could not undo last step.', 'error');
      } finally {
        state.authBusy = false;
      }
      return;
    }
    if (action === 'clear-demo-data') {
      if (!state.config.demo_mode || state.authBusy) return;
      if (!window.confirm('Clear all demo reports, items, matches, and claims? Demo accounts will stay intact.')) return;
      state.authBusy = true;
      el.disabled = true;
      try {
        await api('/api/auth/demo/clear', {});
        closeModal();
        if (state.user) await load();
        else render();
        toast('Demo data cleared. Dashboard is now empty.');
      } catch (error) {
        el.disabled = false;
        toast(error.message || 'Could not clear demo data.', 'error');
      } finally {
        state.authBusy = false;
      }
      return;
    }
    if (action === 'demo-login') {
      if (state.authBusy) return;
      const role = el.dataset.role || '';
      if (!role) return;
      state.authBusy = true;
      const buttons = [...document.querySelectorAll('[data-action="demo-login"]')];
      buttons.forEach(button => { button.disabled = true; });
      try {
        const result = await api('/api/auth/demo', { role });
        closeModal();
        resetSession();
        state.user = result.user || result;
        state.csrf = result.csrf_token || state.csrf;
        state.pending = null;
        state.view = operational() ? 'today' : 'home';
        app.innerHTML = '<div class="loading-screen" role="status">Opening your dashboard…</div>';
        await load();
        window.scrollTo(0, 0);
        toast(`Signed in as ${state.user.name}.`);
      } catch (error) {
        buttons.forEach(button => { button.disabled = false; });
        toast(error.message || 'Could not sign in with that demo account.', 'error');
      } finally {
        state.authBusy = false;
      }
      return;
    }
    if (action === 'go-login' || action === 'go-register') {
      if (state.authBusy) return;
      if (state.screen === 'auth') state.keepTabFocus = true;
      state.screen = 'auth';
      state.pending = null;
      state.authMode = action === 'go-login' ? 'signin' : 'register';
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (action === 'signup-kind') {
      if (state.authBusy) return;
      const fromWelcome = state.screen !== 'auth';
      if (fromWelcome) state.pending = null;
      state.signupKind = el.dataset.kind === 'guest' ? 'guest' : 'lpu';
      state.screen = 'auth';
      state.authMode = 'register';
      state.keepTabFocus = 'kind';
      render();
      if (fromWelcome) window.scrollTo(0, 0);
      return;
    }
    if (action === 'go-school') { if (state.authBusy) return; state.screen = 'auth'; state.authMode = 'register'; state.signupKind = 'lpu'; state.pending = null; render(); window.scrollTo(0, 0); return; }
    if (action === 'change-email') { if (state.authBusy) return; state.signupKind = state.pending?.kind === 'signup' ? 'guest' : 'lpu'; state.authMode = 'register'; state.pending = null; render(); return; }
    if (action === 'resend-code') {
      const current = state.pending;
      if (!current || state.authBusy) return;
      setAuthBusy(true);
      try {
        const reply = current.kind === 'school' ? await api('/api/auth/school/request', { email: current.email }) : await api('/api/auth/register/resend', { email: current.email });
        state.pending = { ...current, until: Date.now() + (reply.resend_in || 60) * 1000 };
        render();
        toast('A new code was sent to your email. Use the newest code; earlier codes no longer work.', 'wait');
      } catch (error) {
        const wait = (error.message || '').match(/wait (\d+) seconds/i);
        if (wait) state.pending = { ...current, until: Date.now() + Number(wait[1]) * 1000 };
        toast(error.message || 'The code could not be sent. Try again.', 'error');
      } finally { setAuthBusy(false); startResendTimer(); }
      return;
    }
    if (action === 'set-theme') { applyTheme(el.dataset.theme); return; }
    if (action === 'reset-accessibility') {
      applyTheme('light');
      const saved = Object.entries(ACCESSIBILITY_OPTIONS).map(([key, [value]]) => setAccessibilityPreference(key, value));
      if (saved.every(Boolean)) toast('Accessibility defaults restored.');
      else toast('Defaults restored for this visit. This browser could not save them.', 'error');
      return;
    }
    if (Object.hasOwn(ACCESSIBILITY_OPTIONS, action.slice(4)) && action.startsWith('set-')) {
      if (!setAccessibilityPreference(action.slice(4), el.dataset.value)) toast('Preference applied for this visit. This browser could not save it.', 'error');
      return;
    }
    if (action === 'toggle-pw') {
      const input = el.closest('.pw').querySelector('input');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      const what = (el.closest('label')?.querySelector(':scope > span')?.textContent || 'password').toLowerCase();
      el.innerHTML = `<span class="pw-eye">${svg(show ? 'eyeoff' : 'eye')}</span>`;
      el.setAttribute('aria-pressed', String(show));
      el.setAttribute('aria-label', `${show ? 'Hide' : 'Show'} ${what}`);
      el.title = `${show ? 'Hide' : 'Show'} ${what}`;
      return;
    }
    if (action === 'reload') return location.reload();
    if (action === 'refresh-dashboard') {
      el.disabled = true;
      try { if (await refreshDashboard()) toast('Dashboard refreshed.'); }
      finally { el.disabled = false; }
      return;
    }
    if (action === 'match-feedback') {
      const match = arr('matches').find(row => String(row.id) === String(id));
      if (!match) return toast('Refresh Matches and reopen the candidate.', 'error');
      return formShell('Record matching judgment', 'CSA uses this judgment to evaluate suggestions. Recording it leaves invitations, claims, and pickup unchanged.',
        'match-feedback', field('judgment', 'Your judgment', 'select', { required: true,
          options: [['', 'Choose a judgment'], ...MATCH_JUDGMENTS], value: match.staff_feedback?.judgment }),
        'Save judgment', { match_id: id, revision: match.revision });
    }
    if (action === 'inventory-dates') {
      state.inventoryDatesOpen = !state.inventoryDatesOpen;
      el.setAttribute('aria-expanded', String(state.inventoryDatesOpen));
      document.getElementById('inventory-dates').hidden = !state.inventoryDatesOpen;
      return;
    }
    if (action === 'inventory-date-preset') {
      const end = new Date();
      const start = new Date(end);
      if (id) start.setDate(start.getDate() - Number(id) + 1);
      applyInventoryDates(id ? dayKey(start) : '', id ? dayKey(end) : '', id);
      return;
    }
    if (action === 'inventory-date-custom') {
      state.inventoryDateCustom = !state.inventoryDateCustom;
      state.inventoryDateStart = '';
      state.inventoryDateCursor = state.foundFrom || dayKey(new Date());
      render();
      document.querySelector(state.inventoryDateCustom ? '.inventory-day[tabindex="0"]' : '[data-action=inventory-date-custom]')?.focus();
      return;
    }
    if (action === 'inventory-date-month') {
      const current = parseDay(state.inventoryDateCursor) || new Date();
      const next = new Date(current.getFullYear(), current.getMonth() + Number(id), 1);
      state.inventoryDateCursor = dayKey(next);
      render();
      document.querySelector(`[data-action=inventory-date-month][data-id="${id}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (action === 'inventory-date-day') {
      if (state.inventoryDateStart) {
        const [from, through] = [state.inventoryDateStart, id].sort();
        applyInventoryDates(from, through, 'custom');
        return;
      }
      state.inventoryDateStart = state.inventoryDateCursor = id;
      render();
      document.querySelector(`[data-action=inventory-date-day][data-id="${id}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (action === 'inventory-clear') {
      state.filter = state.query = state.category = state.foundFrom = state.foundTo = '';
      state.inventoryDatePreset = state.inventoryDateStart = state.inventoryDateCursor = '';
      state.inventoryDateCustom = state.inventoryDatesOpen = false;
      state.quick = null;
      state.page = {};
      render();
      document.querySelector('.toolbar .search-input')?.focus();
      return;
    }
    if (action === 'export-inventory') {
      el.disabled = true;
      try {
        const { csv } = await api('/api/items/export', {});
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        const link = Object.assign(document.createElement('a'), { href: url, download: 'lyfind-inventory.csv' });
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast('Inventory CSV downloaded.');
      } finally { el.disabled = false; }
      return;
    }
    if (action === 'send-feedback' && !operational()) {
      return formShell('Send feedback', 'Tell the LyFind administrators what you would change or what went wrong. Leave out passwords and ID numbers.',
        'feedback', field('message', 'Your feedback', 'textarea', { required: true, maxlength: 2000, wide: true, hint: 'Describe what happened or what you would improve. Maximum 2,000 characters.' }) + '<p class="feedback-count meta" data-feedback-count>0 / 2,000 characters</p>', 'Send feedback');
    }
    if (action === 'toggle-sidebar') return setSidebarCompact(!sidebarCompact, true);
    if (action === 'expand-sidebar-search') {
      setSidebarCompact(false, false);
      document.querySelector('.side-search-input')?.focus();
      return;
    }
    if (action === 'menu') return toggleMenu();
    if (action === 'menu-close') return closeMenu();
    if (action === 'close-modal') { if (!modal.querySelector('form[data-submitting="true"]')) { closeModal(); if (operational()) { state.view = state.view || 'today'; } } return; }
    if (action === 'logout') {
      return formShell('Sign out?', 'You can sign back in with the same email.', 'logout',
        '<p class="muted">Sign out of LyFind. Your reports and claims stay saved.</p>', 'Sign out', {});
    }
    if (action === 'switch-account') {
      return formShell('Switch account', 'Enter the other account’s email and password. Your current session stays open until sign-in succeeds.', 'switch-account',
        formSection('Sign-in details', field('email', 'Email', 'email', { required: true, maxlength: 254, autocomplete: 'username', placeholder: 'Enter the other account’s email' }) +
        passwordInput('password', 'Password', 'current-password', 'Enter its password')), 'Switch account', {});
    }
    if (action === 'lost') return lostForm();
    if (action === 'guest-lost') return guestLostForm();
    if (action === 'found') return foundForm();
    if (action === 'receive') return receiveForm();
    if (action === 'receive-found') return receiveForm(arr('found_reports').find(report => String(report.id) === String(id)));
    if (action === 'view-item') return showItem(arr('items').find(item => String(item.id) === String(id)));
    if (action === 'view-claim-evidence' && operational()) {
      const claim = arr('claims').find(row => String(row.id) === id);
      const evidence = CLAIM_EVIDENCE.find(([field]) => field === el.dataset.evidence);
      const photoId = evidence && claim?.[evidence[0]];
      if (!photoId) return toast('That evidence is unavailable. Refresh the claim and try again.', 'error');
      const label = evidence[1];
      recordSheet(label, '', `<div class="claim-photo-preview">${recordPhoto(photoId, label)}<p role="status" hidden>This image could not load. Close the preview and try again.</p></div>`);
      modal.querySelector('.claim-photo-preview img').addEventListener('error', event => {
        event.currentTarget.hidden = true;
        event.currentTarget.nextElementSibling.hidden = false;
      }, { once: true });
      return;
    }
    if (action === 'claim') return claimForm(arr('matches').find(match => String(match.id) === String(id)));
    if (action === 'online-pass') return decisionForm(id, 'online', true);
    if (action === 'online-reject') return decisionForm(id, 'online', false);
    if (action === 'inperson-pass') return decisionForm(id, 'in-person', true);
    if (action === 'inperson-reject') return decisionForm(id, 'in-person', false);
    if (action === 'consent') return consentForm(id);
    if (action === 'approve') return approveForm(id);
    if (action === 'release') return releaseForm(id);
    if (action === 'confirm-match') return confirmMatch(id, true);
    if (action === 'dismiss-match') return confirmMatch(id, false);
    if (action === 'check-report') {
      return confirmAction('Mark this guest report as checked?', 'Matching waits until you do this. Hide it instead if it looks like a prank.',
        'This report looks real.', 'Check report', 'Matching can then compare it with items in the office.',
        '/api/reports/review', { kind: 'lost', id, action: 'checked' }, 'Report checked. Matching can go ahead.');
    }
    if (action === 'hide-report') return hideForm('lost', id);
    if (action === 'hide-found') return hideForm('found', id);
    if (action === 'unhide-report' || action === 'unhide-found') {
      const kind = action === 'unhide-report' ? 'lost' : 'found';
      return confirmAction('Show this report again?', 'It will be visible to matching and to the owner again.',
        'Show this report again.', 'Show again', '',
        '/api/reports/review', { kind, id, action: 'unhide' }, 'The report is visible again.');
    }
    if (action === 'set-person-password') return setPersonPasswordForm([...arr('people'), ...arr('staff')].find(person => String(person.id) === String(id)));
    if (action === 'view-member') return memberDetails(arr('people').find(person => String(person.id) === String(id)));
    if (action === 'edit-member') return memberProfileForm(arr('people').find(person => String(person.id) === String(id)));
    if (action === 'end-member-sessions') {
      const person = arr('people').find(row => String(row.id) === String(id));
      if (!person || !administrator()) return;
      return confirmAction('Sign out all devices?', `${esc(person.name)} will need to sign in again on every device. Their password, access, and saved reports stay unchanged.`,
        'Sign this account out on all devices.', 'Sign out devices', '',
        '/api/users/sessions/end', { user_id: id, confirmed: true }, 'Account signed out on all devices.');
    }
    if (action === 'block-user') return blockForm(arr('people').find(person => String(person.id) === String(id)));
    if (action === 'unblock-user') {
      const person = arr('people').find(row => String(row.id) === String(id));
      return confirmAction(`Unblock ${esc(person?.name || 'this account')}?`, `${esc(person?.email || 'This person')} will be able to sign in again.`,
        'Unblock this account.', 'Unblock', '',
        '/api/users/block', { user_id: id, blocked: false, reason: '' }, 'Account unblocked.');
    }
    if (action === 'add-roster') return rosterForm();
    if (action === 'import-roster') return rosterImportForm();
    if (action === 'toggle-roster') {
      const row = arr('roster').find(entry => String(entry.id) === String(id));
      const off = Boolean(row?.active);
      return confirmAction(off ? 'Switch this email off?' : 'Switch this email on?',
        off ? `${esc(row?.email || 'This email')} will not be able to sign in with a school email code until you switch it on again.` : `${esc(row?.email || 'This email')} can sign in with a school email code again.`,
        off ? 'Switch this email off.' : 'Switch this email on.',
        off ? 'Switch off' : 'Switch on',
        'Their reports stay.',
        '/api/roster/save', { action: 'toggle', id }, 'Allowed-email list updated.');
    }
    if (action === 'remove-roster') { const row = arr('roster').find(entry => String(entry.id) === String(id)); return formShell('Remove this email?', `${esc(row?.email || 'This email')} will no longer be able to sign in with a school email code. Their reports stay.`, 'roster-remove', `${lockBox('confirmed', 'Remove this email.', 'Tick the box to continue.')}`, 'Remove', { id }); }
    if (action === 'add-staff') return staffForm();
    if (action === 'edit-staff') return staffForm(arr('staff').find(person => String(person.id) === String(id)));
    if (action === 'go-activity') { state.view = 'office'; state.tab.office = 'activity'; state.query = ''; state.page = {}; render(); return; }
    if (action === 'office-tab') {
      state.tab.office = id === 'records' ? 'activity' : 'staff';
      state.query = '';
      state.page = {};
      render();
      if (state.keepTabFocus) document.querySelector('[data-action=office-tab][aria-selected=true]')?.focus();
      state.keepTabFocus = false;
      return;
    }
    if (action === 'office-list') {
      state.tab.office = id;
      state.query = '';
      state.page = {};
      render();
      return;
    }
    if (action === 'notice-read' && !operational() && arr('notifications').some(row => String(row.id) === id)) return markNoticesRead([id]);
    if (action === 'notices-read-all' && !operational()) {
      const read = readNoticeIds();
      const ids = arr('notifications').map(row => String(row.id)).filter(id => !read.has(id));
      if (ids.length) markNoticesRead(ids);
      return;
    }
    if (action === 'owner-claim' && !operational()) {
      const claim = arr('claims').find(row => String(row.id) === String(id));
      if (!claim) return;
      if (modal.open) closeModal();
      state.view = 'claims';
      state.tab.myclaims = claim.status === 'released' ? 'returned'
        : ['rejected', 'canceled'].includes(claim.status) ? 'rejected' : 'progress';
      state.focusId = `claim-${claim.id}`;
      render();
      return;
    }
    if (action === 'open-lost') { showReport(arr('reports').find(report => String(report.id) === String(id))); return; }
    if (action === 'open-found') { showFoundReport(arr('found_reports').find(report => String(report.id) === String(id))); return; }
    if (['request-claim-info', 'respond-claim-info', 'cancel-claim'].includes(action)) {
      const claim = arr('claims').find(row => String(row.id) === String(id));
      if (!claim) return toast('Refresh the claim and try again.', 'error');
      if (action === 'cancel-claim') return confirmAction('Cancel this claim?', 'CSA will keep the item in inventory.',
        'Cancel this claim', 'Cancel claim', 'The claim remains in your records.', '/api/claims/cancel', { claim_id: id }, 'Claim canceled.');
      const request = claim.information_requests?.at(-1);
      if (action === 'respond-claim-info' && (!request || request.response)) return toast('This request has closed.', 'error');
      const reply = action === 'respond-claim-info';
      return formShell(reply ? 'Send more information' : 'Request more information',
        reply ? esc(request.prompt) : 'Ask for details the owner can provide. Keep identifying answers private.',
        action, field(reply ? 'response' : 'prompt', reply ? 'Your response' : 'Question', 'textarea',
          { required: true, maxlength: reply ? 3000 : 1000 }), reply ? 'Send response' : 'Send request',
        { claim_id: id, request_id: reply ? request.id : null });
    }
    if (action === 'open-item') { showItem(arr('items').find(item => String(item.id) === String(id))); return; }
    if (action === 'open-match' || action === 'view-match') { openRecord('match', id); return; }
    if (action === 'open-claim') {
      if (modal.open) closeModal();
      openTask({ key: `claim:${id}`, view: 'claims', el: `claim-${id}`, id });
      return;
    }
    if (action === 'clear-quick') return clearQuick();
    if (action === 'expire') return formShell('Clean up old items?', 'Items past their keep time, with nobody checking them, will be marked Not claimed.', 'expire', `${lockBox('confirmed', 'Clean up old items now.', 'Tick the box to continue.')}${nextNote('Those items leave the active list. The activity log keeps a record.')}`, 'Clean up', {});
    if (action === 'run-matching') {
      return formShell('Find matches now?', 'This compares every open lost report with items in the office. It does not invite an owner. You can invite the owner or reject a suggestion after reviewing it.',
        'run-matching', `${lockBox('confirmed', 'Find matches now.', 'Tick the box to continue.')}${nextNote('The Lower scores tab holds a limited set of additional candidates for staff to compare.')}`, 'Find matches', {});
    }
  } catch (error) { toast(error.message, true); }
});

document.addEventListener('submit', async event => {
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  const steps = [...form.querySelectorAll('.wizard-step')];
  if (steps.length) {
    const current = steps.findIndex(step => !step.hidden);
    if (current !== steps.length - 1) { moveWizard(form.querySelector('[data-wizard="next"]')); return; }
    // Recheck earlier steps without permanently weakening their constraints.
    for (const step of steps) if (!stepValid(step)) return;
  }
  if (state.authBusy || form.dataset.submitting === 'true') return;
  clearFieldErrors(form);
  if (form.dataset.form === 'account') {
    if (!accountHasChanges(form)) {
      const status = form.querySelector('.account-edit-status');
      if (status) status.textContent = 'Your profile is up to date.';
      toast('No changes to save.', 'wait');
      return;
    }
    const saved = document.querySelector('.account-page .save-banner');
    if (saved) saved.hidden = true;
  }
  document.querySelectorAll('[data-auth-error]').forEach(box => { box.hidden = true; });
  const checked = Object.fromEntries(new FormData(form).entries());
  const early = ['login', 'switch-account'].includes(form.dataset.form)
    ? Object.fromEntries([
        ['email', loginEmailProblem(checked.email)],
        ['password', checked.password ? '' : 'Enter your password.']
      ].filter(([, message]) => message))
    : form.dataset.form === 'feedback' && !String(checked.message || '').trim()
    ? { message: 'Describe the website issue or suggestion before sending.' }
    : form.dataset.form === 'register'
    ? (loginEmailProblem(checked.email) ? { email: loginEmailProblem(checked.email) } : {})
    : form.dataset.form === 'school-password' || form.dataset.form === 'guest-details' ? checkSchoolPassword({ ...checked, email: state.pending?.email || checked.email })
    : form.dataset.form === 'staff' && checked.password ? Object.fromEntries([['password', pwProblem(checked.password, checked.name, checked.email, PW_MIN)], ['confirm', checked.confirm === checked.password ? '' : 'The two passwords are not the same.']].filter(([, text]) => text))
    : form.dataset.form === 'set-password' ? Object.fromEntries([['current_password', checked.current_password ? '' : 'Enter your current password.'], ['password', pwProblem(checked.password, state.user?.name, state.user?.email, PW_MIN)], ['confirm', checked.confirm === checked.password ? '' : 'The two passwords are not the same.']].filter(([, text]) => text))
    : form.dataset.form === 'set-person-password' ? Object.fromEntries([['password', pwProblem(checked.password, checked.name, checked.email, PW_MIN)], ['confirm', checked.confirm === checked.password ? '' : 'The two passwords are not the same.']].filter(([, text]) => text))
    : {};
  if (form.elements.namedItem('suffix')) {
    const problem = suffixProblem(checked.suffix);
    if (problem) early.suffix = problem;
  }
  form.querySelectorAll('input[name=date_lost], input[name=date_found]').forEach(input => {
    const problem = dateProblem(input.value);
    if (problem) early[input.name] = problem;
  });
  const genericErrors = formProblems(form);
  Object.entries(genericErrors).forEach(([name, message]) => { if (!early[name]) early[name] = message; });
  if (form.dataset.form === 'receive') Object.assign(early, receiveFormProblems(form));
  if (Object.keys(early).length) { showFieldErrors(form, early); return; }
  form.dataset.submitting = 'true';
  const submit = form.querySelector('button[type=submit]');
  const errorBox = form.querySelector('.form-error');
  if (errorBox) errorBox.hidden = true;
  const body = new FormData(form);
  const data = readPlace(Object.fromEntries(body.entries()));
  let context = {};
  try { context = JSON.parse(form.dataset.context || '{}'); } catch { context = {}; }
  const kind = form.dataset.form;
  const saveOnce = (path, payload) => {
    form.dataset.submissionId ||= newSubmissionId();
    return api(path, { ...payload, submission_id: form.dataset.submissionId });
  };
  const auth = ['login', 'register', 'school-request', 'school-code', 'school-password', 'register-code', 'guest-details'].includes(kind);
  const oldLabel = submit?.innerHTML;
  if (submit) {
    submit.style.minWidth = Math.ceil(submit.getBoundingClientRect().width) + 'px';
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    if (auth) submit.textContent = 'Please wait…';
  }
  if (auth) setAuthBusy(true);
  let message = 'Saved.';
  let tone = 'ok';
  let closure = null;
  try {
    if (auth) {
      let result;
      if (kind === 'login') result = await api('/api/auth/login', { email: data.email, password: data.password });
      else if (kind === 'school-code') {
        const reply = await api('/api/auth/school/verify', { email: state.pending?.email, code: data.code });
        state.pending = { kind: 'school-pass', email: reply.email, setup_token: reply.setup_token, name: reply.name || '', studentNumber: reply.student_number || '' };
        state.authMode = 'school-password';
        render();
        return;
      } else if (kind === 'school-password') {
        result = await api('/api/auth/school/password', { email: state.pending?.email, setup_token: state.pending?.setup_token, first_name: data.first_name, middle_name: data.middle_name || '', last_name: data.last_name, suffix: data.suffix || '', student_number: data.student_number, phone: data.phone || '', password: data.password, confirm: data.confirm });
      }
      else if (kind === 'register-code') {
        const reply = await api('/api/auth/register/verify', { email: state.pending?.email, code: data.code });
        state.pending = { kind: 'signup', email: reply.email, setup_token: reply.setup_token, until: state.pending?.until || 0 };
        state.authMode = 'guest-details';
        render();
        return;
      }       else if (kind === 'guest-details') {
        result = await api('/api/auth/register/finish', { email: state.pending?.email, setup_token: state.pending?.setup_token, first_name: data.first_name, middle_name: data.middle_name || '', last_name: data.last_name, suffix: data.suffix || '', phone: data.phone || '', password: data.password, confirm: data.confirm });
        state.deskSaved = result.desk_saved || 0;
      }
      else {
        const reply = kind === 'school-request'
          ? await api('/api/auth/school/request', { email: data.email })
          : await api('/api/auth/register', { email: data.email, website: data.website || '' });
        state.pending = { kind: kind === 'school-request' ? 'school' : 'signup', email: reply.email, until: Date.now() + (reply.resend_in || 60) * 1000 };
        state.authMode = 'code';
        render();
        toast(kind === 'school-request' ? 'We sent a 6-digit code to your Outlook inbox.' : 'We sent a 6-digit code to your email.', 'wait');
        return;
      }
      state.user = result.user || result;
      state.csrf = result.csrf_token || state.csrf;
      state.pending = null;
      state.view = operational() ? 'today' : 'home';
      try { await load(); }
      catch (error) {
        if (state.user) showStartupError(error, 'Signed in. Dashboard could not load.');
        return;
      }
      window.scrollTo(0, 0);
      toast(kind === 'guest-details' || kind === 'school-password'
        ? `Welcome to LyFind, ${firstName(state.user.name)}.${state.deskSaved ? ' CSA already saved a lost report for you.' : ''}`
        : `Signed in as ${state.user.name}.`);
      state.deskSaved = 0;
      return;
    }
    if (kind === 'switch-account') {
      const result = await api('/api/auth/login', { email: data.email, password: data.password });
      closeModal();
      resetSession();
      state.user = result.user;
      state.csrf = result.csrf_token;
      state.view = operational() ? 'today' : 'home';
      app.innerHTML = '<div class="loading-screen" role="status">Opening your dashboard…</div>';
      try { await load(); }
      catch (error) {
        if (state.user) showStartupError(error, 'Signed in. Dashboard could not load.');
        return;
      }
      window.scrollTo(0, 0);
      toast(`Switched to ${state.user.name}.`);
      return;
    }
    if (kind === 'logout') {
      await api('/api/logout', {});
      closeModal();
      resetSession();
      await boot();
      window.scrollTo(0, 0);
      toast('You signed out.');
      return;
    }
    if (kind === 'match-feedback') {
      await api('/api/matches/feedback', { ...context, judgment: data.judgment });
      message = 'Matching judgment saved.';
    } else if (kind === 'feedback') {
      await saveOnce('/api/feedback', { message: data.message });
      message = 'Feedback sent to the LyFind administrators.';
    } else if (kind === 'run-matching') {
      const result = await api('/api/matching/run', {});
      state.view = 'matches';
      state.tab.matches = 'review';
      state.quick = null;
      message = result.count
        ? `Matching finished. ${result.count} suggestion${result.count === 1 ? '' : 's'} to review in Matches.`
        : 'Matching finished. Nothing scored high enough. Reports stay open.';
      tone = result.count ? 'wait' : 'ok';
    } else if (kind === 'confirm-action') {
      await api(context.path, context.payload || {});
      message = context.message || 'Saved.';
    } else if (kind === 'lost' || kind === 'guest-lost') {
      const files = body.getAll('extra_photos').filter(file => file.size);
      if (files.length > (state.config.lost_extra_photo_limit || 0)) throw new Error('Too many additional photos.');
      files.forEach(file => validateImage(file, true));
      const photo_id = await upload(body.get('photo_id'), 'report_photo');
      const extra_photo_ids = [];
      for (const file of files) extra_photo_ids.push(await upload(file, 'report_photo'));
      delete data.photo_id;
      delete data.extra_photos;
      delete data.guest_email;
      if (kind === 'guest-lost') {
        const held = await saveOnce('/api/reports/lost-for-guest', { ...data, guest_email: checked.guest_email, photo_id });
        if (held && held.status === 'waiting') { form.dataset.draftSaved = 'true'; discardDraft(form); watchDeskHold(held); return; }
      } else await saveOnce('/api/reports/lost', { ...data, photo_id, extra_photo_ids });
      message = kind === 'guest-lost'
        ? 'Saved for that guest. They can see it when they sign in.'
        : 'Lost report saved. CSA will look for a match. You will see updates in My reports.';
    } else if (kind === 'found') {
      const photo_id = await upload(body.get('photo_id'), 'report_photo');
      delete data.photo_id;
      await saveOnce('/api/reports/found', { ...data, photo_id });
      message = data.where_now === 'security' ? 'Found report saved as held by a campus guard. CSA must confirm receipt before it can be claimed.'
        : data.where_now === 'left' ? 'Found report saved. Thank you. CSA will check the place you named.'
        : 'Found report saved. Next: bring the item to the CSA office.';
      tone = data.where_now === 'security' || data.where_now === 'left' ? 'ok' : 'wait';
    } else if (kind === 'receive') {
      const files = body.getAll('extra_photos').filter(file => file.size);
      if (files.length > 3) throw new Error('Choose up to three additional photos.');
      files.forEach(file => validateImage(file, true));
      const photo_id = await upload(body.get('photo_id'), 'item_photo');
      delete data.photo_id;
      delete data.extra_photos;
      const extra_photo_ids = [];
      for (const file of files) extra_photo_ids.push(await upload(file, 'item_photo'));
      await saveOnce('/api/items/receive', { ...data, photo_id, extra_photo_ids });
      message = 'Item saved. Matching ran right away. Next: open Matches.';
    } else if (kind === 'request-claim-info' || kind === 'respond-claim-info') {
      const reply = kind === 'respond-claim-info';
      await api(reply ? '/api/claims/respond' : '/api/claims/request-information', { ...data, ...context });
      message = reply ? 'Response sent to CSA.' : 'Information request sent.';
    } else if (kind === 'claim') {
      await saveOnce('/api/claims/submit', { ...context, answers: { details: data.details }, consent: true });
      message = 'Answers sent. CSA will review them. You will see an update here.';
      tone = 'wait';
    } else if (kind === 'decision') {
      await api(`/api/claims/${context.stage}`, { claim_id: context.claim_id, passed: context.passed, reason: data.reason || '' });
      message = !context.passed ? 'Rejected. The owner can read your reason in their claim.' : context.stage === 'online' ? 'Online check passed. The owner was told to bring their ID. Next: press Start office check when they arrive.' : 'Office check passed. Next: add the three photos and press Approve handover.';
      tone = 'wait';
    } else if (kind === 'consent') {
      await api('/api/claims/consent', { claim_id: context.claim_id, in_person: true, purpose: data.purpose });
      message = 'Office check started. Next: check the ID and answers, then Approve or Reject.';
      tone = 'wait';
    } else if (kind === 'approve') {
      for (const key of ['claimant_photo', 'id_photo', 'signature']) validateImage(body.get(key), true);
      const evidence = {};
      for (const key of ['claimant_photo', 'id_photo', 'signature']) evidence[key] = await upload(body.get(key), key, context.claim_id);
      await saveOnce('/api/claims/approve', { ...context, ...evidence, handover_note: data.handover_note || '' });
      message = 'Handover approved. The owner can pick up the item. Next: press Hand over item when they are here.';
      tone = 'wait';
    } else if (kind === 'release') {
      closure = arr('claims').find(claim => String(claim.id) === String(context.claim_id));
      await saveOnce('/api/claims/release', context);
    } else if (kind === 'match-decision') {
      await api('/api/matches/decide', context);
      message = context.confirmed ? 'Invitation sent. Their answers will appear in Claims.' : 'Rejected. The owner was not told.';
      tone = 'wait';
    } else if (kind === 'expire') {
      const cleaned = await api('/api/items/expire', {});
      message = cleaned.expired ? `${cleaned.expired} old item${cleaned.expired === 1 ? '' : 's'} marked Not claimed.` : 'Nothing was old enough to clean up.';
    } else if (kind === 'review') {
      await api('/api/reports/review', { ...context, reason: data.reason || '' });
      message = 'Hidden. The record is kept, and the owner and matching no longer see it.';
    } else if (kind === 'block') {
      await api('/api/users/block', { ...context, reason: data.reason || '' });
      message = 'Account blocked. That person is signed out.';
    } else if (kind === 'roster-add') {
      await api('/api/roster/save', { action: 'add', email: data.email, first_name: data.first_name, last_name: data.last_name, middle_name: data.middle_name, suffix: data.suffix, student_number: data.student_number || '', role: data.role || 'student' });
      message = 'Email added to the allowed list.';
    } else if (kind === 'roster-import') {
      const file = body.get('csv');
      if (!file || !file.size) throw new Error('Choose a CSV file first.');
      const result = await api('/api/roster/import', { csv: await file.text() });
      message = `${result.added} email${result.added === 1 ? '' : 's'} added or updated.${result.skipped_count ? ` ${result.skipped_count} skipped: ${result.skipped[0]}.` : ''}`;
      tone = result.skipped_count ? (result.added ? 'wait' : 'error') : 'ok';
    } else if (kind === 'roster-remove') {
      await api('/api/roster/save', { action: 'remove', id: context.id });
      message = 'Removed from the allowed list.';
    } else if (kind === 'set-password') {
      await api('/api/account/password', { current_password: data.current_password, password: data.password, confirm: data.confirm });
      state.flash = { view: 'account', text: 'Password updated. Use it the next time you sign in.' };
      message = 'Password updated.';
    } else if (kind === 'set-person-password') {
      await api('/api/users/password', {
        user_id: context.user_id, password: data.password, confirm: data.confirm, verified_identity: data.verified_identity === 'on'
      });
      if (String(context.user_id) === String(state.user.id)) {
        closeModal();
        resetSession();
        state.screen = 'auth';
        render();
        window.scrollTo(0, 0);
        await boot();
        toast('Password changed. Sign in with your new password.');
        return;
      }
      message = 'Password changed and existing sessions ended.';
    } else if (kind === 'member-profile') {
      const result = await api('/api/users/profile', { user_id: context.user_id, ...data });
      message = result.changed ? 'Account profile updated.' : 'No profile changes to save.';
    } else if (kind === 'account') {
      const result = await api('/api/account/save', {
        first_name: data.first_name, middle_name: data.middle_name || '', last_name: data.last_name,
        suffix: data.suffix || '', phone: data.phone || '', student_number: data.student_number || ''});
      state.user = { ...state.user, ...result.user };
      // Keep the form and scroll position; update the baseline after a real save.
      for (const input of form.elements) {
        if (input.name && 'defaultValue' in input) input.defaultValue = input.value;
      }
      discardDraft(form);
      state.flash = null;
      const status = form.querySelector('.account-edit-status');
      if (status) status.textContent = 'Your profile is up to date.';
      toast('Your profile changes have been saved.', 'ok');
      form.querySelector('.save-banner')?.remove();
      return;
      message = 'Saved. Your account details were updated.';
    } else if (kind === 'staff') {
      delete data.confirm;
      await api('/api/staff/save', { ...context, ...data, active: data.active !== undefined ? data.active === 'true' : true });
      message = 'Staff account saved.';
    }
    form.dataset.draftSaved = 'true';
    discardDraft(form);
    closeModal();
    if (!(await refreshDashboard(closure ? 'Item handed over.' : message))) return;
    if (closure) showDone(closure);
    else if (!(['account', 'set-password'].includes(kind) && state.flash?.view === 'account')) toast(message, tone);
  } catch (error) {
    if (['register', 'school-request'].includes(kind) && /wait \d+ seconds/i.test(error.message || '')) {
      const wait = Number(error.message.match(/wait (\d+) seconds/i)[1]);
      const school = kind === 'school-request';
      state.signupKind = school ? 'lpu' : 'guest';
      state.pending = { kind: school ? 'school' : 'signup', email: String(checked.email || '').trim().toLowerCase(), until: Date.now() + wait * 1000 };
      state.authMode = 'code';
      render();
      toast('A code was already requested. Use the latest email, or wait for the countdown to send a new one.', 'wait');
      return;
    }
    if (kind === 'login' && error.status === 401 && error.fields?.email && error.fields?.password) {
      showLoginError('Email or password is incorrect.', true);
    } else if (error.fields && showFieldErrors(form, error.fields)) {
      if (kind === 'login') showLoginError(error.message);
      // The message sits under the field it belongs to.
    } else if (errorBox) {
      delete errorBox.dataset.validationSummary;
      errorBox.hidden = false;
      errorBox.innerHTML = `<span class="validation-symbol" aria-hidden="true">${svg('alert')}</span><div><strong>${error.status === 429 ? 'Please wait before trying again' : error.status === 403 ? 'This action is not available' : 'We could not complete this action'}</strong><p>${esc(error.message)}</p></div>`;
      errorBox.focus();
    } else if (auth) showLoginError(error.message);
    else toast(error.message, true);
  } finally {
    if (auth) setAuthBusy(false);
    if (submit?.isConnected) {
      submit.disabled = Boolean(form.querySelector('[data-lock]:not(:checked)'));
      submit.removeAttribute('aria-busy');
      submit.style.minWidth = '';
      if (oldLabel) submit.innerHTML = oldLabel;
    }
    delete form.dataset.submitting;
  }
});

document.addEventListener('keydown', useAppShortcut);
document.addEventListener('keydown', event => {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
  if (step && event.target.matches?.('.inventory-day') && !event.target.closest('.shared-date-picker')) {
    event.preventDefault();
    const day = parseDay(event.target.dataset.id);
    day.setDate(day.getDate() + step);
    state.inventoryDateCursor = dayKey(day);
    render();
    document.querySelector('.inventory-day[tabindex="0"]')?.focus({ preventScroll: true });
    return;
  }
  const tab = event.target.closest?.('[role="tab"]');
  if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  const all = [...tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]')];
  const at = all.indexOf(tab);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? all.length - 1 : (at + (event.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length;
  event.preventDefault();
  state.keepTabFocus = true;
  all[next].click();
});
document.addEventListener('input', event => {
  if (event.target.matches?.('[data-private-notes]')) {
    const input = event.target;
    input.style.height = 'auto';
    input.style.height = `${Math.min(280, Math.max(144, input.scrollHeight))}px`;
    const counter = input.closest('.field')?.querySelector('[data-notes-count]');
    if (counter) counter.textContent = `${input.value.length.toLocaleString()} / ${input.maxLength.toLocaleString()} characters`;
  }
  if (event.target.id === 'help-search') { filterHelp(event.target.value); return; }
  const slot = event.target.closest?.('.field')?.querySelector('.field-error');
  if (slot && !slot.hidden) {
    const problem = event.target.name === 'suffix' ? suffixProblem(event.target.value)
      : event.target.name === 'email' && ['login', 'switch-account'].includes(event.target.form?.dataset.form) ? loginEmailProblem(event.target.value) : formProblems(event.target.form || document)[event.target.name] || '';
    if (problem) slot.textContent = problem;
    else { slot.hidden = true; event.target.removeAttribute('aria-invalid'); }
    syncValidationSummary(event.target.form);
  }
  if (event.target.form?.dataset.form === 'login') {
    const sharedError = event.target.form.closest('.auth-card')?.querySelector('[data-auth-error]');
    if (sharedError) sharedError.hidden = true;
  }
  const helper = event.target.closest?.('[data-pw-set]') || (['name', 'email', 'first_name', 'middle_name', 'last_name', 'suffix'].includes(event.target.name) ? event.target.closest('form')?.querySelector('[data-pw-set]') : null);
  if (helper) updatePasswordHelper(helper);
  if (!event.target.classList.contains('search-input')) return;
  const fromSide = event.target.classList.contains('side-search-input');
  const value = event.target.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.query = value;
    state.page = {};
    const still = event.target.isConnected ? event.target : null;
    if (fromSide && operational()) state.view = 'today';
    else if (fromSide && state.user && !document.querySelector('.toolbar .search-input')) state.view = 'reports';
    render();
    const box = still?.isConnected ? still : document.querySelector(fromSide ? '.side-search-input' : '.toolbar .search-input');
    if (box && document.activeElement !== box) {
      box.focus();
      const end = box.value.length;
      try { box.setSelectionRange(end, end); } catch (err) { /* some fields cannot place a caret */ }
    }
  }, 160);
});
document.addEventListener('focusin', event => {
  const box = event.target.closest?.('.auth-box, .auth-panel > .auth-card');
  if (!box || !event.target.matches('input, textarea, select')) return;
  setTimeout(() => {
    if (!event.target.isConnected) return;
    const field = event.target.getBoundingClientRect();
    const frame = box.getBoundingClientRect();
    if (field.top < frame.top + 8 || field.bottom > frame.bottom - 8) event.target.scrollIntoView({ block: 'nearest' });
  }, 280);
});
document.addEventListener('change', event => {
  const target = event.target;
  if (target.id === 'activity-range' && Object.hasOwn(ACTIVITY_RANGES, target.value)) {
    state.activityRange = target.value;
    target.closest('.desk-activity').outerHTML = deskActivity();
    document.getElementById('activity-range').focus({ preventScroll: true });
    return;
  }
  if (target.id === 'item-filter') { state.filter = target.value; state.quick = null; state.page.items = 1; render(); return; }
  if (target.getAttribute('data-list-filter') === 'category') { state.category = target.value; state.page = {}; render(); return; }
  if (target.name === 'place') {
    const extra = target.closest('form')?.querySelector('.place-other');
    const input = extra?.querySelector('input');
    const other = target.value === 'Other';
    if (extra) extra.hidden = !other;
    if (input) { input.required = other; input.disabled = !other; if (other) input.focus(); }
  }
  if (target.name === 'category') {
    const tip = CATEGORY_TIPS[target.value] || CATEGORY_TIPS.other;
    const form = target.closest('form');
    const desc = form?.querySelector('textarea[name=description]');
    const marks = form?.querySelector('textarea[name=identifying_marks]');
    if (desc) desc.placeholder = `For example: ${tip[0]}.`;
    if (marks) marks.placeholder = tip[1];
  }
  if (target.name === 'where_now') {
    const form = target.closest('form');
    const turn = form?.querySelector('.turn-in');
    const input = turn?.querySelector('input');
    const note = form?.querySelector('[data-where-note]');
    const holding = target.value === 'with_me';
    if (turn) turn.hidden = !holding;
    if (input) { input.disabled = !holding; input.required = holding; }
    if (note) note.textContent = {
      with_me: 'Bring it to the CSA office by that day. Nobody can claim it before it arrives.',
      security: 'A campus guard has the item. Tell CSA which guard post received it. CSA remains the main office for inquiries and claims.',
      left: 'Name the exact spot in the place above. Staff may collect it, but valuables can disappear, so bring it in if you can.'
    }[target.value] || '';
  }
  if (target.name === 'date_lost' || target.name === 'date_found') {
    const problem = dateProblem(target.value);
    const slot = target.form?.querySelector(`[data-error-for="${target.name}"]`);
    if (slot) { slot.hidden = !problem; slot.textContent = problem; }
    if (problem) target.setAttribute('aria-invalid', 'true');
    else target.removeAttribute('aria-invalid');
  }
  if (target.name === 'date_found') {
    const turn = target.form?.querySelector('[name=turn_in_deadline]');
    if (turn) turn.min = target.value;
  }
  if (target.matches('[data-brand-choice]')) {
    const region = target.closest('.brand-field');
    const wrap = region.querySelector('.brand-name');
    const input = wrap.querySelector('input');
    const known = target.value === 'known';
    wrap.hidden = !known;
    input.disabled = !known;
    input.required = known;
    const caption = wrap.querySelector('span');
    if (caption) caption.textContent = known ? 'Brand name' : 'Brand name (optional)';
    if (known) input.focus();
  }
  if (target.matches('[data-lock]')) {
    const submit = target.form.querySelector('button[type=submit]');
    const why = target.form.querySelector('.submit-why');
    if (submit) { submit.disabled = !target.checked; submit.title = target.checked ? '' : target.dataset.lock; }
    if (why) why.hidden = target.checked;
  }
  if (target.matches('input[type=file]')) previewFile(target);
  // Conditional fields may have become disabled after the input event ran.
  if (target.form) syncValidationSummary(target.form);
});
modal.addEventListener('cancel', event => {
  event.preventDefault();
  if (modal.querySelector('form[data-submitting="true"]')) return;
  const menu = modal.querySelector('details.more[open]');
  if (menu) { menu.open = false; menu.querySelector('summary')?.focus(); return; }
  closeModal();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const statusScope = modal.open ? modal : document;
  const shown = [...statusScope.querySelectorAll('.status-toggle[aria-expanded="true"], .status-toggle.status-hover, .status-toggle:focus-visible')]
    .filter(button => !button.classList.contains('status-dismissed'));
  if (shown.length) {
    event.preventDefault();
    shown.forEach(closeStatusLabel);
    return;
  }
  const open = (modal.open ? modal : document).querySelector('details.more[open], details.account-menu[open]');
  if (open) { event.preventDefault(); open.open = false; open.querySelector('summary')?.focus(); return; }
  const branchToggle = document.activeElement?.closest('.nav-branch')?.querySelector('.nav-branch-toggle[aria-expanded="true"]')
    || document.querySelector('.nav-branch-toggle[data-hover-open]');
  if (!modal.open && branchToggle) {
    event.preventDefault();
    if (branchToggle.closest('.nav-branch').contains(document.activeElement)) branchToggle.focus();
    setSidebarBranch(branchToggle, false);
    return;
  }
  if (drawer()?.classList.contains('open')) { event.preventDefault(); closeMenu(); }
});

// Phones show each table row as a card; every cell needs its column name to stay readable.
function labelTables(root) {
  root.querySelectorAll('table').forEach(table => {
    const wrapper = table.closest('.table-wrap');
    if (wrapper?.classList.contains('people-table')) {
      table.setAttribute('role', 'table');
      table.querySelectorAll('tr').forEach(row => row.setAttribute('role', 'row'));
      table.querySelectorAll('th').forEach(cell => cell.setAttribute('role', 'columnheader'));
      table.querySelectorAll('td').forEach(cell => cell.setAttribute('role', 'cell'));
    }
    const heads = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim());
    table.querySelectorAll('tbody tr').forEach(row => {
      [...row.children].forEach((cell, index) => { if (heads[index]) cell.dataset.label = heads[index]; });
    });
  });
}
function syncDeskDots() {
  const rail = document.querySelector('.desk-steps');
  const dots = document.querySelector('.desk-dots');
  if (!rail || !dots) return;
  const overflow = rail.scrollWidth > rail.clientWidth + 4;
  dots.hidden = !overflow;
  const marks = [...dots.children];
  if (!overflow) { marks.forEach(dot => dot.classList.remove('on')); return; }
  const max = rail.scrollWidth - rail.clientWidth;
  const index = Math.max(0, Math.min(marks.length - 1, Math.round((rail.scrollLeft / max) * (marks.length - 1))));
  marks.forEach((dot, i) => dot.classList.toggle('on', i === index));
}
function syncSlideDots() {
  document.querySelectorAll('.how-grid, .who-grid, .contact-grid, .help-rail, .found-grid, .footer-links, .tabs, .table-wrap, .tracker:not(.help-tracker)').forEach(rail => {
    if (rail.closest('.guide, .auth')) return;
    let dots = rail.nextElementSibling;
    if (!dots || !dots.classList.contains('slide-dots')) {
      dots = document.createElement('div');
      dots.className = 'slide-dots';
      dots.hidden = true;
      dots.setAttribute('aria-hidden', 'true');
      rail.after(dots);
    }
    const items = [...rail.children];
    const table = rail.classList.contains('table-wrap');
    const overflow = rail.scrollWidth > rail.clientWidth + 8;
    if (!table) rail.classList.toggle('can-slide', overflow);
    if (table && overflow) {
      rail.tabIndex = 0;
      rail.setAttribute('role', 'region');
      if (!rail.hasAttribute('aria-label')) {
        const heading = rail.closest('section, main, dialog')?.querySelector('h1, h2, summary');
        rail.setAttribute('aria-label', heading ? `${heading.textContent.trim()} table` : 'Scrollable table');
      }
    } else if (table && !rail.classList.contains('audit-scroll')) {
      rail.removeAttribute('tabindex');
    }
    const count = table
      ? Math.min(6, Math.max(2, Math.ceil(rail.scrollWidth / Math.max(rail.clientWidth, 1))))
      : Math.min(items.length, 8);
    if (!overflow || (!table && items.length < 2)) { dots.hidden = true; return; }
    if (dots.childElementCount !== count) dots.replaceChildren(...Array.from({ length: count }, () => document.createElement('i')));
    dots.hidden = false;
    const max = rail.scrollWidth - rail.clientWidth;
    const index = Math.max(0, Math.min(count - 1, Math.round((rail.scrollLeft / Math.max(max, 1)) * (count - 1))));
    [...dots.children].forEach((dot, i) => dot.classList.toggle('on', i === index));
    if (!rail.dataset.slideDots) {
      rail.dataset.slideDots = '1';
      rail.addEventListener('scroll', syncSlideDots, { passive: true });
    }
  });
}
function syncQueueIndicator(rail) {
  const controls = rail.parentElement.querySelector('.queue-scroll-controls');
  const track = controls?.querySelector('.desk-scroll-track') || rail.nextElementSibling;
  // Empty queues use the native scrollbar and have no decorative track.
  if (!track?.classList.contains('desk-scroll-track')) {
    rail.tabIndex = 0;
    return;
  }
  const max = rail.scrollHeight - rail.clientHeight;
  if (controls) {
    controls.querySelector('[data-action="queue-scroll-up"]').disabled = max < 2 || rail.scrollTop <= 1;
    controls.querySelector('[data-action="queue-scroll-down"]').disabled = max < 2 || rail.scrollTop >= max - 1;
  }
  track.hidden = false;
  rail.tabIndex = 0;
  track.classList.toggle('is-idle', max < 2);
  if (max < 2) {
    track.style.setProperty('--queue-thumb', `${Math.max(20, track.clientHeight)}px`);
    track.style.setProperty('--queue-offset', '0px');
    return;
  }
  const thumb = Math.max(16, track.clientHeight * rail.clientHeight / rail.scrollHeight);
  const offset = (track.clientHeight - thumb) * Math.min(1, Math.max(0, rail.scrollTop / max));
  track.style.setProperty('--queue-thumb', `${thumb}px`);
  track.style.setProperty('--queue-offset', `${offset}px`);
}

document.addEventListener('scroll', event => {
  if (event.target.matches?.('.desk-list-window > .desk-scroll')) syncQueueIndicator(event.target);
  document.querySelectorAll('.desk-record .status-toggle:is(.status-hover, :focus-visible, [aria-expanded="true"])').forEach(positionDeskStatus);
}, { capture: true, passive: true });

function layoutDashboard() {
  const board = document.querySelector('.desk-home .desk-board');
  if (!board) return;
  // CSS stretches cards to the tallest sibling; clear old compact-layout spans.
  [...board.children].forEach(card => { card.style.gridRowEnd = ''; });
}
function enhanceSelects(root) {
  root.querySelectorAll('select:not([multiple]):not([size])').forEach(select => {
    if (select.closest('.select-control, .activity-range-wrap')) return;
    const wrapper = document.createElement('span');
    wrapper.className = 'select-control';
    select.before(wrapper);
    wrapper.append(select);
    const arrow = document.createElement('span');
    arrow.className = 'select-chevron';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = svg('chevronDown');
    wrapper.append(arrow);
  });
}
function finishRender() {
  prepareForms(document);
  enhanceSelects(document);
  layoutDashboard();
  syncSidebar();
  labelTables(document);
  const rail = document.querySelector('.desk-steps');
  if (rail && !rail.dataset.dots) {
    rail.dataset.dots = '1';
    rail.addEventListener('scroll', syncDeskDots, { passive: true });
  }
  syncDeskDots();
  syncSlideDots();
  document.querySelectorAll('.desk-list-window > .desk-scroll').forEach(syncQueueIndicator);
  if (state.focusId) {
    const card = document.getElementById(state.focusId);
    card?.scrollIntoView({ block: 'center', inline: 'nearest' });
    const target = card?.querySelector('.btn.primary, h3');
    if (target?.matches('h3')) target.tabIndex = -1;
    target?.focus({ preventScroll: true });
    state.focusId = null;
  }
  const pinRowStart = () => {
    document.querySelectorAll('.tracker:not(.help-tracker)').forEach(rail => { rail.scrollLeft = 0; });
  };
  pinRowStart();
  requestAnimationFrame(pinRowStart);
  requestAnimationFrame(layoutDashboard);
}
window.addEventListener('resize', () => {
  layoutDashboard();
  syncDeskDots();
  syncSlideDots();
  document.querySelectorAll('.desk-list-window > .desk-scroll').forEach(syncQueueIndicator);
  document.querySelectorAll('.desk-record .status-toggle:is(.status-hover, :focus-visible, [aria-expanded="true"])').forEach(positionDeskStatus);
});
function drawer() {
  return document.querySelector('.sidebar') || document.querySelector('.pub-drawer');
}
function syncSidebar() {
  const sidebar = drawer();
  if (!sidebar) return;
  const open = sidebar.classList.contains('open');
  sidebar.inert = mobileLayout.matches && !open;
  const compact = !mobileLayout.matches && Boolean(sidebar.closest('.sidebar-compact'));
  sidebar.querySelectorAll('.nav-branch-toggle').forEach(toggle => {
    if (compact) toggle.removeAttribute('aria-expanded');
    else toggle.setAttribute('aria-expanded', String(!document.getElementById(toggle.getAttribute('aria-controls')).inert));
  });
}
function toggleMenu() {
  const sidebar = drawer();
  if (!sidebar) return;
  if (sidebar.classList.contains('open')) { closeMenu(); return; }
  sidebar.classList.add('open');
  sidebar.inert = false;
  const overlay = document.querySelector('.nav-overlay');
  if (overlay) overlay.hidden = false;
  document.querySelector('.menu-button')?.setAttribute('aria-expanded', 'true');
  sidebar.querySelector('.nav-item')?.focus();
}
function closeMenu(restore) {
  const sidebar = drawer();
  if (!sidebar) return;
  const wasOpen = sidebar.classList.contains('open');
  const menu = document.querySelector('.menu-button');
  if (wasOpen && (restore !== false || sidebar.contains(document.activeElement))) menu?.focus();
  sidebar.classList.remove('open');
  syncSidebar();
  menu?.setAttribute('aria-expanded', 'false');
  const overlay = document.querySelector('.nav-overlay');
  if (overlay) overlay.hidden = true;

}
document.addEventListener('keydown', event => {
  const sidebar = drawer();
  if (event.key !== 'Tab' || !mobileLayout.matches || !sidebar?.classList.contains('open') || modal.open) return;
  const controls = [...sidebar.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled)')]
    .filter(control => control.getClientRects().length);
  if (!controls.length) return;
  const first = controls[0], last = controls.at(-1);
  if (!sidebar.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
});
mobileLayout.addEventListener('change', () => closeMenu(false));

boot();

document.addEventListener('input', event => {
  if (!event.target.matches('form[data-form="feedback"] textarea[name="message"]')) return;
  const count = event.target.form.querySelector('[data-feedback-count]');
  if (count) count.textContent = `${event.target.value.length.toLocaleString()} / 2,000 characters`;
});

// Apply name formatting after editing, without moving the cursor during typing.
document.addEventListener('focusout', event => {
  const input = event.target;
  if (!input.matches?.('input[name="first_name"],input[name="middle_name"],input[name="last_name"]')) return;
  const formatted = input.value.replace(/\p{L}+/gu, word => word === word.toLocaleLowerCase() ? word[0].toLocaleUpperCase() + word.slice(1) : word);
  if (formatted !== input.value) {
    input.value = formatted;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
});
