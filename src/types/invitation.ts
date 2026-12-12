export type ThemeId = 'amethyst' | 'emerald' | 'midnight' | 'burgundy' | 'ivory';

export type CameraPreset = 'hero' | 'read' | 'top' | 'detail';

export type CardStyle = 'royal-silk' | 'bespoke-cotton' | 'custom-upload';

export type NameFontStyle = 'script' | 'serif';

export interface StationeryTheme {
  id: ThemeId;
  name: string;
  isDarkStudio: boolean;
  swatch: string;
  accentSwatch: string;
  envelopeColor: string;
  envelopeInsideColor: string;
  cardPaperColor: string;
  cardInkColor: string;
  cardMutedInkColor: string;
  foilColor: string;
  foilHex: number;
  waxColor: string;
  studioBg: string;
  stoneColor: string;
  stoneVeinColor: string;
  petalColors: number[];
}

export interface InvitationData {
  partnerOne: string;
  partnerTwo: string;
  monogram: string;
  introLine: string;
  eventTitle: string;
  timeText: string;
  dayNumber: string;
  dayOfWeek: string;
  monthYear: string;
  venueLine1: string;
  venueLine2: string;
  footerNote: string;
  themeId: ThemeId;
  cardStyle: CardStyle;
  nameStyle: NameFontStyle;
  nameAccentColor: string;
  customImageUrl?: string;
}

export interface SavedClientProfile {
  id: string;
  label: string;
  requestSummary: string;
  updatedAt: string;
  data: InvitationData;
}

export const ATTACHED_CARD_IMAGE_URL = '/assets/aistudio/1_b874f7ba.png';

export const STATIONERY_THEMES: Record<ThemeId, StationeryTheme> = {
  amethyst: {
    id: 'amethyst',
    name: 'Royal Amethyst',
    isDarkStudio: true,
    swatch: '#2a1b54',
    accentSwatch: '#e3c06f',
    envelopeColor: '#25174d',
    envelopeInsideColor: '#190f36',
    cardPaperColor: '#f7f3fc',
    cardInkColor: '#221840',
    cardMutedInkColor: '#635882',
    foilColor: '#d9b560',
    foilHex: 0xe3c06f,
    waxColor: '#9c782b',
    studioBg: '#120d1f',
    stoneColor: '#1b142d',
    stoneVeinColor: 'rgba(227, 192, 111, 0.14)',
    petalColors: [0xe6c475, 0xb8a3f5, 0xf2d99d],
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Sovereign',
    isDarkStudio: true,
    swatch: '#183329',
    accentSwatch: '#dfb968',
    envelopeColor: '#173429',
    envelopeInsideColor: '#0f241c',
    cardPaperColor: '#faf6ee',
    cardInkColor: '#1a2822',
    cardMutedInkColor: '#58665f',
    foilColor: '#c9a252',
    foilHex: 0xdfb968,
    waxColor: '#7f212a',
    studioBg: '#0d1714',
    stoneColor: '#14221d',
    stoneVeinColor: 'rgba(223, 185, 104, 0.12)',
    petalColors: [0xe1be6e, 0xf4e3be, 0x9fc2b0],
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Sapphire',
    isDarkStudio: true,
    swatch: '#16223d',
    accentSwatch: '#dfc07c',
    envelopeColor: '#162340',
    envelopeInsideColor: '#0e172b',
    cardPaperColor: '#f7f5f0',
    cardInkColor: '#182135',
    cardMutedInkColor: '#556078',
    foilColor: '#c7a45c',
    foilHex: 0xdfc07c,
    waxColor: '#a38036',
    studioBg: '#0c111e',
    stoneColor: '#131b2e',
    stoneVeinColor: 'rgba(223, 192, 124, 0.12)',
    petalColors: [0xe3c684, 0xd8e2f8, 0xc4a052],
  },
  burgundy: {
    id: 'burgundy',
    name: 'Crimson Velvet',
    isDarkStudio: true,
    swatch: '#4a1824',
    accentSwatch: '#dfa980',
    envelopeColor: '#4c1824',
    envelopeInsideColor: '#340f18',
    cardPaperColor: '#fbf7f1',
    cardInkColor: '#33161c',
    cardMutedInkColor: '#6f4f55',
    foilColor: '#c78f66',
    foilHex: 0xdfa980,
    waxColor: '#851e2c',
    studioBg: '#190d11',
    stoneColor: '#251319',
    stoneVeinColor: 'rgba(223, 169, 128, 0.13)',
    petalColors: [0xe3b18a, 0xf6dfcf, 0xd17e8a],
  },
  ivory: {
    id: 'ivory',
    name: 'Ivory Atelier',
    isDarkStudio: false,
    swatch: '#dfd5c6',
    accentSwatch: '#b9934c',
    envelopeColor: '#d9cfc0',
    envelopeInsideColor: '#bfb3a1',
    cardPaperColor: '#fdfaf4',
    cardInkColor: '#29241e',
    cardMutedInkColor: '#696157',
    foilColor: '#b08a42',
    foilHex: 0xcfa85a,
    waxColor: '#7d2832',
    studioBg: '#ece6dc',
    stoneColor: '#e5ddd0',
    stoneVeinColor: 'rgba(176, 138, 66, 0.14)',
    petalColors: [0xd9b772, 0xf5ead5, 0xc99c80],
  },
};

export const THEME_LIST: StationeryTheme[] = Object.values(STATIONERY_THEMES);

export const DEFAULT_INVITATION_DATA: InvitationData = {
  partnerOne: 'Sam',
  partnerTwo: 'Arch',
  monogram: 'S & A',
  introLine: "YOU'RE INVITED TO THE",
  eventTitle: 'ENGAGEMENT CEREMONY',
  timeText: '11.30 AM',
  dayNumber: '17',
  dayOfWeek: 'SUNDAY',
  monthYear: 'NOVEMBER, 2030',
  venueLine1: '123 ANYWHERE ST.,',
  venueLine2: 'ANY CITY, ST 12345',
  footerNote: '',
  themeId: 'amethyst',
  cardStyle: 'royal-silk',
  nameStyle: 'script',
  nameAccentColor: '#8c6d1f',
};

const STORAGE_KEY = 'atelier_vow_invitation_v2';
const PROFILES_KEY = 'atelier_vow_admin_profiles_v1';

export function deriveMonogram(partnerOne: string, partnerTwo: string): string {
  const a = partnerOne.trim().charAt(0).toUpperCase() || 'S';
  const b = partnerTwo.trim().charAt(0).toUpperCase() || 'A';
  return `${a} & ${b}`;
}

export function formatShortDateSummary(data: InvitationData): string {
  const parts = [data.dayOfWeek, data.dayNumber, data.monthYear]
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return 'Engagement Ceremony';
  return `${data.dayNumber ? `${data.monthYear.split(',')[0]} ${data.dayNumber}, ${data.monthYear.split(',')[1]?.trim() || ''}`.replace(/,\s*$/, '') : data.monthYear}${data.timeText ? ` · ${data.timeText}` : ''}`;
}

export function isOriginalArtworkTextUnchanged(data: InvitationData): {
  headerUnchanged: boolean;
  namesUnchanged: boolean;
  lowerUnchanged: boolean;
} {
  const norm = (s: string) => s.trim().toUpperCase().replace(/\s+/g, ' ');
  const headerUnchanged =
    norm(data.introLine) === norm(DEFAULT_INVITATION_DATA.introLine) &&
    norm(data.eventTitle) === norm(DEFAULT_INVITATION_DATA.eventTitle);

  const namesUnchanged =
    data.partnerOne.trim() === DEFAULT_INVITATION_DATA.partnerOne &&
    data.partnerTwo.trim() === DEFAULT_INVITATION_DATA.partnerTwo &&
    data.nameStyle === 'script' &&
    data.nameAccentColor.toLowerCase() === DEFAULT_INVITATION_DATA.nameAccentColor.toLowerCase();

  const lowerUnchanged =
    norm(data.timeText) === norm(DEFAULT_INVITATION_DATA.timeText) &&
    norm(data.dayNumber) === norm(DEFAULT_INVITATION_DATA.dayNumber) &&
    norm(data.dayOfWeek) === norm(DEFAULT_INVITATION_DATA.dayOfWeek) &&
    norm(data.monthYear) === norm(DEFAULT_INVITATION_DATA.monthYear) &&
    norm(data.venueLine1) === norm(DEFAULT_INVITATION_DATA.venueLine1) &&
    norm(data.venueLine2) === norm(DEFAULT_INVITATION_DATA.venueLine2) &&
    !data.footerNote.trim();

  return { headerUnchanged, namesUnchanged, lowerUnchanged };
}

export function mergeInvitationData(partial: Partial<InvitationData>): InvitationData {
  const themeId: ThemeId =
    partial.themeId && partial.themeId in STATIONERY_THEMES
      ? partial.themeId
      : DEFAULT_INVITATION_DATA.themeId;

  const cardStyle: CardStyle =
    partial.cardStyle === 'royal-silk' ||
    partial.cardStyle === 'bespoke-cotton' ||
    partial.cardStyle === 'custom-upload'
      ? partial.cardStyle
      : DEFAULT_INVITATION_DATA.cardStyle;

  const nameStyle: NameFontStyle =
    partial.nameStyle === 'serif' || partial.nameStyle === 'script'
      ? partial.nameStyle
      : DEFAULT_INVITATION_DATA.nameStyle;

  return {
    partnerOne:
      typeof partial.partnerOne === 'string'
        ? partial.partnerOne
        : DEFAULT_INVITATION_DATA.partnerOne,
    partnerTwo:
      typeof partial.partnerTwo === 'string'
        ? partial.partnerTwo
        : DEFAULT_INVITATION_DATA.partnerTwo,
    monogram:
      typeof partial.monogram === 'string'
        ? partial.monogram
        : DEFAULT_INVITATION_DATA.monogram,
    introLine:
      typeof partial.introLine === 'string'
        ? partial.introLine
        : DEFAULT_INVITATION_DATA.introLine,
    eventTitle:
      typeof partial.eventTitle === 'string'
        ? partial.eventTitle
        : DEFAULT_INVITATION_DATA.eventTitle,
    timeText:
      typeof partial.timeText === 'string'
        ? partial.timeText
        : DEFAULT_INVITATION_DATA.timeText,
    dayNumber:
      typeof partial.dayNumber === 'string'
        ? partial.dayNumber
        : DEFAULT_INVITATION_DATA.dayNumber,
    dayOfWeek:
      typeof partial.dayOfWeek === 'string'
        ? partial.dayOfWeek
        : DEFAULT_INVITATION_DATA.dayOfWeek,
    monthYear:
      typeof partial.monthYear === 'string'
        ? partial.monthYear
        : DEFAULT_INVITATION_DATA.monthYear,
    venueLine1:
      typeof partial.venueLine1 === 'string'
        ? partial.venueLine1
        : DEFAULT_INVITATION_DATA.venueLine1,
    venueLine2:
      typeof partial.venueLine2 === 'string'
        ? partial.venueLine2
        : DEFAULT_INVITATION_DATA.venueLine2,
    footerNote:
      typeof partial.footerNote === 'string'
        ? partial.footerNote
        : DEFAULT_INVITATION_DATA.footerNote,
    themeId,
    cardStyle,
    nameStyle,
    nameAccentColor:
      typeof partial.nameAccentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(partial.nameAccentColor)
        ? partial.nameAccentColor
        : DEFAULT_INVITATION_DATA.nameAccentColor,
    customImageUrl:
      typeof partial.customImageUrl === 'string' ? partial.customImageUrl : undefined,
  };
}

export function loadSavedInvitation(): InvitationData {
  try {
    const hash = window.location.hash;
    if (hash.startsWith('#invite=')) {
      const encoded = hash.slice('#invite='.length);
      const json = decodeURIComponent(escape(atob(encoded)));
      const parsed = JSON.parse(json) as Partial<InvitationData>;
      return mergeInvitationData(parsed);
    }
  } catch {
    // Ignore malformed hash
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<InvitationData>;
      return mergeInvitationData(parsed);
    }
  } catch {
    // Ignore storage errors
  }

  return { ...DEFAULT_INVITATION_DATA };
}

export function saveInvitationToStorage(data: InvitationData): void {
  try {
    // Avoid storing huge base64 custom uploads if over quota
    const toStore = { ...data };
    if (toStore.customImageUrl && toStore.customImageUrl.length > 500_000) {
      delete toStore.customImageUrl;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
  } catch {
    // Ignore quota errors
  }
}

export function loadSavedProfiles(): SavedClientProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedClientProfile[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((p) => ({
          ...p,
          data: mergeInvitationData(p.data),
        }));
      }
    }
  } catch {
    // Ignore storage errors
  }

  return [
    {
      id: 'default-sam-arch',
      label: 'Sam & Arch — Royal Silk',
      requestSummary: 'Original royal violet silk engagement ceremony invitation',
      updatedAt: 'Default',
      data: { ...DEFAULT_INVITATION_DATA },
    },
  ];
}

export function saveProfilesToStorage(profiles: SavedClientProfile[]): void {
  try {
    const sanitized = profiles.map((p) => ({
      ...p,
      data:
        p.data.customImageUrl && p.data.customImageUrl.length > 350_000
          ? { ...p.data, customImageUrl: undefined }
          : p.data,
    }));
    localStorage.setItem(PROFILES_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore quota errors
  }
}

export function buildShareableUrl(data: InvitationData): string {
  // Exclude large custom uploaded data URLs from URL hash
  const payload: Partial<InvitationData> = { ...data };
  delete payload.customImageUrl;
  const json = JSON.stringify(payload);
  const encoded = btoa(unescape(encodeURIComponent(json)));
  const url = new URL(window.location.href);
  url.hash = `invite=${encoded}`;
  return url.toString();
}
