import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  FileImage,
  FileJson,
  Link2,
  Mail,
  MailOpen,
  Wand2,
} from 'lucide-react';
import { AdminStudioPanel } from './AdminStudioPanel';
import type {
  CameraPreset,
  InvitationData,
  SavedClientProfile,
} from '../types/invitation';

interface ControlDockProps {
  data: InvitationData;
  profiles: SavedClientProfile[];
  isOpen: boolean;
  openProgress: number;
  cameraPreset: CameraPreset;
  dockCollapsed: boolean;
  adminStudioOpen: boolean;
  onToggleDock: () => void;
  onToggleOpen: () => void;
  onScrubProgress: (value: number) => void;
  onSelectCamera: (preset: CameraPreset) => void;
  onSetAdminStudioOpen: (open: boolean) => void;
  onChangeData: (patch: Partial<InvitationData>) => void;
  onApplyRequest: (requestText: string) => Promise<{ ok: boolean; message: string }>;
  onUploadCustomImage: (file: File) => void;
  onSaveProfile: (label: string, summary: string) => void;
  onLoadProfile: (profile: SavedClientProfile) => void;
  onDeleteProfile: (id: string) => void;
  onCopyProfileLink: (profile: SavedClientProfile) => void;
  onResetDefaults: () => void;
  onDownloadPrintableCard: () => void;
  onDownload3DSnapshot: () => void;
  onCopyShareLink: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

const CAMERA_OPTIONS: { id: CameraPreset; label: string }[] = [
  { id: 'hero', label: 'Hero' },
  { id: 'read', label: 'Read' },
  { id: 'top', label: 'Top' },
  { id: 'detail', label: 'Crest' },
];

export function ControlDock({
  data,
  profiles,
  isOpen,
  openProgress,
  cameraPreset,
  dockCollapsed,
  adminStudioOpen,
  onToggleDock,
  onToggleOpen,
  onScrubProgress,
  onSelectCamera,
  onSetAdminStudioOpen,
  onChangeData,
  onApplyRequest,
  onUploadCustomImage,
  onSaveProfile,
  onLoadProfile,
  onDeleteProfile,
  onCopyProfileLink,
  onResetDefaults,
  onDownloadPrintableCard,
  onDownload3DSnapshot,
  onCopyShareLink,
  onExportJson,
  onImportJson,
}: ControlDockProps) {
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);

  const handleToggleAdmin = () => {
    const next = !adminStudioOpen;
    if (next) setDownloadMenuOpen(false);
    onSetAdminStudioOpen(next);
  };

  const handleToggleDownload = () => {
    const next = !downloadMenuOpen;
    if (next) onSetAdminStudioOpen(false);
    setDownloadMenuOpen(next);
  };

  return (
    <div
      className={`fixed left-1/2 bottom-5 z-20 -translate-x-1/2 w-[min(920px,94vw)] flex flex-col items-center transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        dockCollapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
      }`}
    >
      {/* Upward-expanding Admin Studio Drawer */}
      <AnimatePresence>
        {!dockCollapsed && adminStudioOpen && (
          <AdminStudioPanel
            data={data}
            profiles={profiles}
            onChangeData={onChangeData}
            onApplyRequest={onApplyRequest}
            onUploadCustomImage={onUploadCustomImage}
            onSaveProfile={onSaveProfile}
            onLoadProfile={onLoadProfile}
            onDeleteProfile={onDeleteProfile}
            onCopyProfileLink={onCopyProfileLink}
            onImportJson={onImportJson}
            onResetDefaults={onResetDefaults}
            onClose={() => onSetAdminStudioOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Upward-expanding Download & Share Popover */}
      <AnimatePresence>
        {!dockCollapsed && downloadMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="self-end mb-2.5 w-full sm:w-76 rounded-xl bg-[#161124]/96 border border-[#e3c06f]/28 text-[#f6f1ea] shadow-2xl p-2 flex flex-col gap-1"
          >
            <button
              type="button"
              onClick={() => {
                onDownloadPrintableCard();
                setDownloadMenuOpen(false);
              }}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/8 text-left transition-colors cursor-pointer"
            >
              <FileImage className="w-4 h-4 text-[#e3c06f] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-medium text-white">Download Printable Card</div>
                <div className="text-[11px] text-[#b4abc8]">High-resolution PNG invitation</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onDownload3DSnapshot();
                setDownloadMenuOpen(false);
              }}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/8 text-left transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#e3c06f] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-medium text-white">Download 3D Studio Snapshot</div>
                <div className="text-[11px] text-[#b4abc8]">Current 3D angle as PNG keepsake</div>
              </div>
            </button>

            <div className="h-px bg-white/10 my-0.5" />

            <button
              type="button"
              onClick={() => {
                onCopyShareLink();
                setDownloadMenuOpen(false);
              }}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/8 text-left transition-colors cursor-pointer"
            >
              <Link2 className="w-4 h-4 text-[#d8d0e8] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-medium text-white">Copy Guest Share Link</div>
                <div className="text-[11px] text-[#b4abc8]">Send this personalized 3D card</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onExportJson();
                setDownloadMenuOpen(false);
              }}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/8 text-left transition-colors cursor-pointer"
            >
              <FileJson className="w-4 h-4 text-[#d8d0e8] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-medium text-white">Export JSON Template</div>
                <div className="text-[11px] text-[#b4abc8]">Save reusable config file</div>
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapse / Expand Dock Handle */}
      <button
        type="button"
        onClick={onToggleDock}
        aria-label={dockCollapsed ? 'Show controls' : 'Hide controls'}
        className="mb-1.5 flex items-center gap-1.5 px-3.5 py-1 rounded-t-lg rounded-b-sm bg-[#161124]/92 border border-[#e3c06f]/25 text-[11px] font-medium text-[#d8d0e8] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
      >
        {dockCollapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5 text-[#e3c06f]" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5 text-[#e3c06f]" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Unified Horizontal Royal Control Dock */}
      <div className="w-full rounded-xl bg-[#161124]/94 border border-[#e3c06f]/28 px-3 py-2.5 shadow-2xl flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 text-[#f6f1ea]">
        {/* Primary Open / Close CTA */}
        <button
          type="button"
          onClick={onToggleOpen}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#e3c06f] hover:bg-[#efd084] active:scale-[0.99] text-[#161124] text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isOpen ? (
            <>
              <Mail className="w-3.5 h-3.5" />
              <span>Close Card</span>
            </>
          ) : (
            <>
              <MailOpen className="w-3.5 h-3.5" />
              <span>Open Card</span>
            </>
          )}
        </button>

        {/* Smooth Reveal Progress Scrubber */}
        <div className="hidden md:flex items-center gap-2.5 flex-1 min-w-[100px] max-w-[175px] px-1">
          <span className="text-[11px] text-[#b4abc8] whitespace-nowrap shrink-0">Reveal</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(openProgress * 100)}
            onChange={(e) => onScrubProgress(Number(e.target.value) / 100)}
            aria-label="Card opening progress"
            className="atelier-range w-full"
          />
        </div>

        <div className="hidden md:block w-px h-6 bg-white/12 shrink-0" />

        {/* Camera View Presets */}
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/30 border border-white/8 shrink-0">
          {CAMERA_OPTIONS.map((cam) => {
            const active = cameraPreset === cam.id;
            return (
              <button
                key={cam.id}
                type="button"
                onClick={() => onSelectCamera(cam.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white/16 text-white'
                    : 'text-[#b4abc8] hover:text-white'
                }`}
              >
                {cam.label}
              </button>
            );
          })}
        </div>

        <div className="hidden sm:block w-px h-6 bg-white/12 shrink-0" />

        {/* Admin Studio & Download Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleAdmin}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              adminStudioOpen
                ? 'bg-[#e3c06f]/20 border-[#e3c06f] text-white'
                : 'bg-white/6 border-white/12 text-[#ebe4f7] hover:bg-white/12'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5 text-[#e3c06f]" />
            <span>Admin Studio</span>
          </button>

          <button
            type="button"
            onClick={handleToggleDownload}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              downloadMenuOpen
                ? 'bg-[#e3c06f]/20 border-[#e3c06f] text-white'
                : 'bg-white/6 border-white/12 text-[#ebe4f7] hover:bg-white/12'
            }`}
          >
            <Download className="w-3.5 h-3.5 text-[#e3c06f]" />
            <span>Download</span>
          </button>
        </div>
      </div>
    </div>
  );
}
