import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookmarkPlus,
  Check,
  FolderOpen,
  ImagePlus,
  Link2,
  Loader2,
  Palette,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  THEME_LIST,
  deriveMonogram,
  type CardStyle,
  type InvitationData,
  type NameFontStyle,
  type SavedClientProfile,
  type ThemeId,
} from '../types/invitation';

interface AdminStudioPanelProps {
  data: InvitationData;
  profiles: SavedClientProfile[];
  onChangeData: (patch: Partial<InvitationData>) => void;
  onApplyRequest: (requestText: string) => Promise<{ ok: boolean; message: string }>;
  onUploadCustomImage: (file: File) => void;
  onSaveProfile: (label: string, summary: string) => void;
  onLoadProfile: (profile: SavedClientProfile) => void;
  onDeleteProfile: (id: string) => void;
  onCopyProfileLink: (profile: SavedClientProfile) => void;
  onImportJson: (file: File) => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

type AdminTab = 'request' | 'details' | 'style' | 'library';

const SAMPLE_CLIENT_REQUESTS = [
  {
    label: 'Udaipur Palace Ceremony',
    prompt:
      'Change names to Ananya & Vikram, Ring Ceremony on Sunday 24th January 2027 at 6:30 PM, Taj Lake Palace, Udaipur. Switch the 3D suite to Emerald Sovereign and update monogram.',
  },
  {
    label: 'Evening Midnight Gala',
    prompt:
      'Update couple to Maya & Ethan, Engagement Gala on Saturday 14th November 2026 at 7:00 PM, The Conservatory Hall, New York. Use Midnight Sapphire theme with serif calligraphy.',
  },
  {
    label: 'Crimson Royal Celebration',
    prompt:
      'Set names to Rhea & Kabir, Engagement Celebration on Friday 18th December 2026 at 5:30 PM, Rambagh Courtyard, Jaipur. Apply Crimson Velvet suite and deep gold lettering.',
  },
];

const NAME_COLOR_SWATCHES = [
  { label: 'Antique Gold', hex: '#8c6d1f' },
  { label: 'Royal Plum', hex: '#4b2369' },
  { label: 'Deep Indigo', hex: '#232059' },
  { label: 'Emerald Ink', hex: '#1d4736' },
  { label: 'Crimson Wine', hex: '#6e1d2e' },
];

export function AdminStudioPanel({
  data,
  profiles,
  onChangeData,
  onApplyRequest,
  onUploadCustomImage,
  onSaveProfile,
  onLoadProfile,
  onDeleteProfile,
  onCopyProfileLink,
  onImportJson,
  onResetDefaults,
  onClose,
}: AdminStudioPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('request');
  const [requestText, setRequestText] = useState('');
  const [isApplying, setIsApplying] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [customMonogramTouched, setCustomMonogramTouched] = useState(false);
  const [profileLabel, setProfileLabel] = useState('');

  const jsonFileRef = useRef<HTMLInputElement | null>(null);
  const imageFileRef = useRef<HTMLInputElement | null>(null);

  const handleSubmitRequest = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? requestText).trim();
    if (!text || isApplying) return;
    if (overridePrompt) setRequestText(overridePrompt);

    setIsApplying(true);
    setRequestFeedback(null);
    const result = await onApplyRequest(text);
    setIsApplying(false);
    setRequestFeedback({
      type: result.ok ? 'success' : 'error',
      text: result.message,
    });
  };

  const handlePartnerChange = (field: 'partnerOne' | 'partnerTwo', value: string) => {
    const nextOne = field === 'partnerOne' ? value : data.partnerOne;
    const nextTwo = field === 'partnerTwo' ? value : data.partnerTwo;
    if (!customMonogramTouched) {
      onChangeData({
        [field]: value,
        monogram: deriveMonogram(nextOne, nextTwo),
      });
    } else {
      onChangeData({ [field]: value });
    }
  };

  const handleSaveCurrentProfile = () => {
    const cleanLabel =
      profileLabel.trim() || `${data.partnerOne || 'Couple'} & ${data.partnerTwo || 'Guest'}`;
    onSaveProfile(cleanLabel, requestFeedback?.text || `${data.eventTitle} · ${data.monthYear}`);
    setProfileLabel('');
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Admin Customization Studio"
      className="w-full mb-2.5 rounded-xl bg-[#161124]/96 border border-[#e3c06f]/28 text-[#f6f1ea] shadow-2xl overflow-hidden"
    >
      {/* Hidden file inputs */}
      <input
        ref={jsonFileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            onImportJson(f);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={imageFileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            onUploadCustomImage(f);
            e.target.value = '';
          }
        }}
      />

      {/* Studio Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-white/10 bg-[#1c1530]">
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/30 border border-white/8">
          <button
            type="button"
            onClick={() => setActiveTab('request')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'request'
                ? 'bg-[#e3c06f] text-[#161124]'
                : 'text-[#d8d0e8] hover:text-white'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Client Request</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'details'
                ? 'bg-[#e3c06f] text-[#161124]'
                : 'text-[#d8d0e8] hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Details</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('style')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'style'
                ? 'bg-[#e3c06f] text-[#161124]'
                : 'text-[#d8d0e8] hover:text-white'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Artwork &amp; Suite</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'library'
                ? 'bg-[#e3c06f] text-[#161124]'
                : 'text-[#d8d0e8] hover:text-white'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Saved ({profiles.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => jsonFileRef.current?.click()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#d0c7e0] hover:text-white rounded-md hover:bg-white/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Import</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCustomMonogramTouched(false);
              setRequestFeedback(null);
              onResetDefaults();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#d0c7e0] hover:text-white rounded-md hover:bg-white/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-semibold text-[#e3c06f] hover:text-[#f5dca0] rounded-md hover:bg-white/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-4 max-h-[40vh] overflow-y-auto atelier-scroll">
        {activeTab === 'request' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <textarea
                rows={2}
                value={requestText}
                onChange={(e) => setRequestText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleSubmitRequest();
                  }
                }}
                placeholder="Describe any client customization request — e.g. 'Change couple to Priya & Aarav, Dec 20, 2026 at 7:00 PM Sunday, Grand Palace Jaipur, Emerald Sovereign theme...'"
                className="flex-1 resize-none px-3.5 py-2.5 text-xs leading-relaxed rounded-lg bg-black/35 border border-white/14 text-white placeholder:text-white/40 focus:outline-none focus:border-[#e3c06f]"
              />
              <button
                type="button"
                disabled={isApplying || !requestText.trim()}
                onClick={() => handleSubmitRequest()}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#e3c06f] hover:bg-[#efd084] disabled:opacity-50 disabled:cursor-not-allowed text-[#161124] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:self-stretch"
              >
                {isApplying ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Applying...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Apply Request</span>
                  </>
                )}
              </button>
            </div>

            {requestFeedback && (
              <div
                role="status"
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border ${
                  requestFeedback.type === 'success'
                    ? 'bg-emerald-950/60 border-emerald-500/35 text-emerald-200'
                    : 'bg-rose-950/60 border-rose-500/35 text-rose-200'
                }`}
              >
                {requestFeedback.type === 'success' && <Check className="w-3.5 h-3.5 shrink-0" />}
                <span>{requestFeedback.text}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-[11px] text-[#b4abc8]">Quick requests:</span>
              {SAMPLE_CLIENT_REQUESTS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  disabled={isApplying}
                  onClick={() => handleSubmitRequest(sample.prompt)}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-white/7 hover:bg-white/14 border border-white/10 text-[#ebe4f7] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'details' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#b9b0cc]">First Partner</span>
              <input
                type="text"
                value={data.partnerOne}
                onChange={(e) => handlePartnerChange('partnerOne', e.target.value)}
                maxLength={28}
                className="px-3 py-2 text-xs rounded-lg bg-black/35 border border-white/12 text-white focus:outline-none focus:border-[#e3c06f]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#b9b0cc]">Second Partner</span>
              <input
                type="text"
                value={data.partnerTwo}
                onChange={(e) => handlePartnerChange('partnerTwo', e.target.value)}
                maxLength={28}
                className="px-3 py-2 text-xs rounded-lg bg-black/35 border border-white/12 text-white focus:outline-none focus:border-[#e3c06f]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#b9b0cc]">Wax Seal Monogram</span>
              <input
                type="text"
                value={data.monogram}
                onChange={(e) => {
                  setCustomMonogramTouched(true);
                  onChangeData({ monogram: e.target.value });
                }}
                maxLength={9}
                className="px-3 py-2 text-xs rounded-lg bg-black/35 border border-white/12 text-white focus:outline-none focus:border-[#e3c06f]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#b9b0cc]">Time</span>
              <input
                type="text"
                value={data.timeText}
                onChange={(e) => onChangeData({ timeText: e.target.value })}
                maxLength={18}
                className="px-3 py-2 text-xs rounded-lg bg-black/35 border border-white/12 text-white focus:outline-none focus:border-[#e3c06f]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#b9b0cc]">Day Number</span>
              <input
                type="text"
                value={data.dayNumber}
                onChange={(e) => onChangeData({ dayNumber: e.target.value })}
                maxLength={4}
                className="px-3 py-2 text-xs rounded-lg bg-black/35 border border-white/12 text-white focus:outline-none focus:border-[#e3c06f]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#b9b0cc]">Weekday</span>
              <input
                type="text"
                value={data.dayOfWeek}
                onChange={(e) => onChangeData({ dayOfWeek: e.target.value })}
                maxLength={14}
                className="px-3 py-2 text-xs rounded-lg bg-black/35 border border-white/12 text-white focus:outline-none focus:border-[#e3c06f]"
              />
            </label>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] font-medium text-[#b9b0cc]">Month &amp; Year</span>
              <input
                type="text"
                value={data.monthYear}
                onChange={(e) => onChangeData({ monthYear: e.target.value })}
                maxLength={30}
                className="px-3 py-2 text-xs rounded-lg bg-black/35 border border-white/12 text-white focus:outline-none focus:border-[#e3c06f]"
              />
            </label>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] font-medium text-[#b9b0cc]">Venue / Street Line 1</span>
              <input
                type="text"
                value={data.venueLine1}
                onChange={(e) => onChangeData({ venueLine1: e.target.value })}
                maxLength={44}
                className="px-3 py-2 text-xs rounded-lg bg-black/35 border border-white/12 text-white focus:outline-none focus:border-[#e3c06f]"
              />
            </label>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] font-medium text-[#b9b0cc]">City / Location Line 2</span>
              <input
                type="text"
                value={data.venueLine2}
                onChange={(e) => onChangeData({ venueLine2: e.target.value })}
                maxLength={44}
                className="px-3 py-2 text-xs rounded-lg bg-black/35 border border-white/12 text-white focus:outline-none focus:border-[#e3c06f]"
              />
            </label>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] font-medium text-[#b9b0cc]">Header Intro Line</span>
              <input
                type="text"
                value={data.introLine}
                onChange={(e) => onChangeData({ introLine: e.target.value })}
                maxLength={42}
                className="px-3 py-2 text-xs rounded-lg bg-black/35 border border-white/12 text-white focus:outline-none focus:border-[#e3c06f]"
              />
            </label>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] font-medium text-[#b9b0cc]">Ceremony Title</span>
              <input
                type="text"
                value={data.eventTitle}
                onChange={(e) => onChangeData({ eventTitle: e.target.value })}
                maxLength={36}
                className="px-3 py-2 text-xs rounded-lg bg-black/35 border border-white/12 text-white focus:outline-none focus:border-[#e3c06f]"
              />
            </label>
          </div>
        )}

        {activeTab === 'style' && (
          <div className="flex flex-col gap-4">
            {/* Card Artwork Mode + Upload */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'royal-silk', label: 'Royal Silk Artwork' },
                    { id: 'bespoke-cotton', label: 'Bespoke Letterpress' },
                    ...(data.customImageUrl
                      ? [{ id: 'custom-upload', label: 'Uploaded Artwork' }]
                      : []),
                  ] as { id: CardStyle; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeData({ cardStyle: opt.id })}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      data.cardStyle === opt.id
                        ? 'bg-[#e3c06f]/20 border-[#e3c06f] text-white'
                        : 'bg-white/5 border-white/10 text-[#cfc7e0] hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => imageFileRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white/8 hover:bg-white/14 border border-[#e3c06f]/35 text-[#f4dfad] transition-colors whitespace-nowrap cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Upload Custom Card Image</span>
              </button>
            </div>

            {/* 3D Suite Themes */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {THEME_LIST.map((theme) => {
                const active = data.themeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onChangeData({ themeId: theme.id as ThemeId })}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-white/14 border-[#e3c06f] text-white'
                        : 'bg-black/25 border-white/10 text-[#d5cde5] hover:bg-white/8'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full shrink-0 border border-white/25 flex items-center justify-center"
                      style={{ backgroundColor: theme.swatch }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: theme.accentSwatch }}
                      />
                    </span>
                    <span className="text-[11px] font-medium truncate">{theme.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Name Typography & Ink Color */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-white/10">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#b9b0cc]">Names Font:</span>
                {(
                  [
                    { id: 'script', label: 'Calligraphy Script' },
                    { id: 'serif', label: 'Editorial Serif' },
                  ] as { id: NameFontStyle; label: string }[]
                ).map((fontOpt) => (
                  <button
                    key={fontOpt.id}
                    type="button"
                    onClick={() => onChangeData({ nameStyle: fontOpt.id })}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                      data.nameStyle === fontOpt.id
                        ? 'bg-white/16 border-[#e3c06f] text-white'
                        : 'bg-white/4 border-white/10 text-[#cfc7e0] hover:bg-white/10'
                    }`}
                  >
                    {fontOpt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#b9b0cc]">Names Ink:</span>
                {NAME_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.label}
                    onClick={() => onChangeData({ nameAccentColor: sw.hex })}
                    className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                      data.nameAccentColor.toLowerCase() === sw.hex
                        ? 'border-white scale-115'
                        : 'border-white/30 hover:scale-110'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Custom names color"
                  value={data.nameAccentColor}
                  onChange={(e) => onChangeData({ nameAccentColor: e.target.value })}
                  className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'library' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={profileLabel}
                onChange={(e) => setProfileLabel(e.target.value)}
                placeholder={`Save current card as client profile (e.g. ${data.partnerOne} & ${data.partnerTwo})`}
                className="flex-1 px-3 py-2 text-xs rounded-lg bg-black/35 border border-white/12 text-white placeholder:text-white/40 focus:outline-none focus:border-[#e3c06f]"
              />
              <button
                type="button"
                onClick={handleSaveCurrentProfile}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#e3c06f] hover:bg-[#efd084] text-[#161124] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Save Client Profile</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {profiles.map((profile) => (
                <div
                  key={profile.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-black/28 border border-white/10"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-white truncate">{profile.label}</div>
                    <div className="text-[11px] text-[#afa5c4] truncate">
                      {profile.requestSummary}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoadProfile(profile)}
                      className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-white/10 hover:bg-[#e3c06f] hover:text-[#161124] text-white transition-colors cursor-pointer"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => onCopyProfileLink(profile)}
                      title="Copy client share link"
                      className="p-1.5 rounded-md text-[#cfc7e0] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                    </button>
                    {profiles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteProfile(profile.id)}
                        title="Delete saved profile"
                        className="p-1.5 rounded-md text-[#cfc7e0] hover:text-rose-300 hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.section>
  );
}
