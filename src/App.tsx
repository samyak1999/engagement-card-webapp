import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ControlDock } from './components/ControlDock';
import { InvitationCanvas, type InvitationCanvasHandle } from './components/InvitationCanvas';
import { loadCardImage, renderInvitationCardToCanvas } from './three/textures';
import {
  ATTACHED_CARD_IMAGE_URL,
  DEFAULT_INVITATION_DATA,
  STATIONERY_THEMES,
  buildShareableUrl,
  formatShortDateSummary,
  loadSavedInvitation,
  loadSavedProfiles,
  mergeInvitationData,
  saveInvitationToStorage,
  saveProfilesToStorage,
  type CameraPreset,
  type InvitationData,
  type SavedClientProfile,
} from './types/invitation';

function triggerDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function slugifyCouple(partnerOne: string, partnerTwo: string): string {
  const raw = `${partnerOne}-${partnerTwo}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return raw || 'engagement-invitation';
}

export default function App() {
  const [data, setData] = useState<InvitationData>(() => loadSavedInvitation());
  const [profiles, setProfiles] = useState<SavedClientProfile[]>(() => loadSavedProfiles());
  const [isOpen, setIsOpen] = useState(false);
  const [openProgress, setOpenProgress] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [adminStudioOpen, setAdminStudioOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const canvasRef = useRef<InvitationCanvasHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const activeTheme = STATIONERY_THEMES[data.themeId];
  const isDarkStudio = activeTheme.isDarkStudio;

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  // Persist current invitation & saved client profiles locally
  useEffect(() => {
    saveInvitationToStorage(data);
  }, [data]);

  useEffect(() => {
    saveProfilesToStorage(profiles);
  }, [profiles]);

  // Smooth theatrical grand reveal shortly after mount so the royal 3D card pops up gracefully
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsOpen(true);
      canvasRef.current?.setOpen(true);
    }, 700);
    return () => window.clearTimeout(timer);
  }, []);

  const handleToggleOpen = useCallback(() => {
    const next = !isOpenRef.current;
    setIsOpen(next);
    canvasRef.current?.setOpen(next);
  }, []);

  const handleScrubProgress = useCallback((value: number) => {
    setOpenProgress(value);
    setIsOpen(value >= 0.5);
    canvasRef.current?.setOpenProgress(value);
  }, []);

  const handleSelectCamera = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    if (preset === 'read' && !isOpenRef.current) {
      setIsOpen(true);
    }
    canvasRef.current?.setCameraPreset(preset);
  }, []);

  const handleChangeData = useCallback((patch: Partial<InvitationData>) => {
    setData((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleApplyRequest = useCallback(
    async (requestText: string): Promise<{ ok: boolean; message: string }> => {
      try {
        const res = await fetch('/api/customize-card', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestText,
            currentData: {
              ...data,
              customImageUrl: undefined,
            },
          }),
        });

        const payload = (await res.json()) as {
          updates?: Partial<InvitationData>;
          summary?: string;
          error?: string;
        };

        if (!res.ok || !payload.updates) {
          return {
            ok: false,
            message: payload.error || 'Could not process that customization request.',
          };
        }

        const merged = mergeInvitationData({
          ...data,
          ...payload.updates,
          customImageUrl: data.customImageUrl,
        });
        setData(merged);

        // Ensure card is popped open so the admin immediately sees their applied changes
        if (!isOpenRef.current) {
          setIsOpen(true);
          canvasRef.current?.setOpen(true);
        }

        const summary = payload.summary || 'Updated invitation card from client request.';
        showToast(summary);
        return { ok: true, message: summary };
      } catch (err) {
        return {
          ok: false,
          message:
            err instanceof Error
              ? err.message
              : 'Network error while contacting customization service.',
        };
      }
    },
    [data, showToast],
  );

  const handleUploadCustomImage = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        if (!dataUrl.startsWith('data:image/')) {
          showToast('Please select a valid PNG, JPG, or WebP image');
          return;
        }
        setData((prev) => ({
          ...prev,
          cardStyle: 'custom-upload',
          customImageUrl: dataUrl,
        }));
        if (!isOpenRef.current) {
          setIsOpen(true);
          canvasRef.current?.setOpen(true);
        }
        showToast('Applied custom invitation card artwork');
      };
      reader.readAsDataURL(file);
    },
    [showToast],
  );

  const handleSaveProfile = useCallback(
    (label: string, summary: string) => {
      const nextProfile: SavedClientProfile = {
        id: `client-${Date.now()}`,
        label,
        requestSummary: summary,
        updatedAt: new Date().toLocaleDateString(),
        data: { ...data },
      };
      setProfiles((prev) => [nextProfile, ...prev]);
      showToast(`Saved "${label}" to client library`);
    },
    [data, showToast],
  );

  const handleLoadProfile = useCallback(
    (profile: SavedClientProfile) => {
      setData(mergeInvitationData(profile.data));
      if (!isOpenRef.current) {
        setIsOpen(true);
        canvasRef.current?.setOpen(true);
      }
      showToast(`Loaded "${profile.label}"`);
    },
    [showToast],
  );

  const handleDeleteProfile = useCallback(
    (id: string) => {
      setProfiles((prev) => prev.filter((p) => p.id !== id));
      showToast('Removed saved client profile');
    },
    [showToast],
  );

  const handleCopyProfileLink = useCallback(
    async (profile: SavedClientProfile) => {
      const shareUrl = buildShareableUrl(profile.data);
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast(`Copied share link for "${profile.label}"`);
      } catch {
        window.location.hash = new URL(shareUrl).hash;
        showToast('Updated URL with client invitation');
      }
    },
    [showToast],
  );

  const handleResetDefaults = useCallback(() => {
    setData({ ...DEFAULT_INVITATION_DATA });
    showToast('Restored original Royal Silk invitation');
  }, [showToast]);

  const handleDownloadPrintableCard = useCallback(async () => {
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = 1860;
    exportCanvas.height = 2622;
    const theme = STATIONERY_THEMES[data.themeId];

    let img: HTMLImageElement | null = null;
    try {
      if (data.cardStyle === 'custom-upload' && data.customImageUrl) {
        img = await loadCardImage(data.customImageUrl);
      } else if (data.cardStyle === 'royal-silk') {
        img = await loadCardImage(ATTACHED_CARD_IMAGE_URL);
      }
    } catch {
      img = null;
    }

    renderInvitationCardToCanvas(exportCanvas, data, theme, 'color', img);
    const url = exportCanvas.toDataURL('image/png');
    triggerDownload(url, `${slugifyCouple(data.partnerOne, data.partnerTwo)}-invitation.png`);
    showToast('Downloaded high-resolution printable card');
  }, [data, showToast]);

  const handleDownload3DSnapshot = useCallback(() => {
    const url = canvasRef.current?.captureSnapshotDataUrl();
    if (!url) {
      showToast('3D snapshot unavailable');
      return;
    }
    triggerDownload(url, `${slugifyCouple(data.partnerOne, data.partnerTwo)}-3d-keepsake.png`);
    showToast('Downloaded 3D studio snapshot');
  }, [data.partnerOne, data.partnerTwo, showToast]);

  const handleCopyShareLink = useCallback(async () => {
    const shareUrl = buildShareableUrl(data);
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Guest share link copied');
    } catch {
      window.location.hash = new URL(shareUrl).hash;
      showToast('Updated URL with your custom invitation');
    }
  }, [data, showToast]);

  const handleExportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `${slugifyCouple(data.partnerOne, data.partnerTwo)}-template.json`);
    URL.revokeObjectURL(url);
    showToast('Exported reusable JSON template');
  }, [data, showToast]);

  const handleImportJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as Partial<InvitationData>;
          setData(mergeInvitationData(parsed));
          showToast('Imported invitation template');
        } catch {
          showToast('Could not read template file');
        }
      };
      reader.readAsText(file);
    },
    [showToast],
  );

  // Keyboard shortcuts: Space (open/close), H (hide/show controls)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleOpen();
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleOpen]);

  return (
    <main className="relative w-screen h-screen overflow-hidden">
      {/* Full-bleed 3D Royal Studio Viewport */}
      <InvitationCanvas
        ref={canvasRef}
        data={data}
        onOpenProgressChange={setOpenProgress}
        onCardClickToggle={handleToggleOpen}
      />

      {/* Measured Top Editorial Scrim (Zero viewport occlusion) */}
      <div
        className={`pointer-events-none fixed inset-x-0 top-0 h-28 z-10 ${
          isDarkStudio
            ? 'bg-gradient-to-b from-[#0c0816]/85 via-[#0c0816]/35 to-transparent'
            : 'bg-gradient-to-b from-[#ece6dc]/85 via-[#ece6dc]/35 to-transparent'
        }`}
      />

      {/* Minimal Luxury Top Bar (Single-Row, Clean Typography, Zero Pills) */}
      <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-6 px-6 py-4 pointer-events-none">
        <div className="flex flex-col gap-0.5 pointer-events-auto">
          <h1
            className={`font-serif text-2xl font-semibold tracking-tight leading-none whitespace-nowrap ${
              isDarkStudio ? 'text-[#f8f3eb]' : 'text-[#1e1a16]'
            }`}
          >
            Atelier Vow
          </h1>
          <p
            className={`text-xs flex items-center gap-1.5 whitespace-nowrap ${
              isDarkStudio ? 'text-[#cfc6df]' : 'text-[#5b5349]'
            }`}
          >
            <span className="font-medium text-[#e3c06f]">
              {data.partnerOne || 'Sam'} &amp; {data.partnerTwo || 'Arch'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatShortDateSummary(data)}</span>
          </p>
        </div>

        {/* Clean Guest / Admin Mode Switcher */}
        <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-lg bg-[#161124]/92 border border-[#e3c06f]/28">
          <button
            type="button"
            onClick={() => setAdminStudioOpen(false)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !adminStudioOpen
                ? 'bg-[#e3c06f] text-[#161124]'
                : 'text-[#d5cde5] hover:text-white'
            }`}
          >
            Invitation View
          </button>
          <button
            type="button"
            onClick={() => {
              setDockCollapsed(false);
              setAdminStudioOpen(true);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              adminStudioOpen
                ? 'bg-[#e3c06f] text-[#161124]'
                : 'text-[#d5cde5] hover:text-white'
            }`}
          >
            Admin Studio
          </button>
        </div>
      </header>

      {/* Subtle Closed-Envelope Prompt */}
      <div
        className={`pointer-events-none fixed left-1/2 bottom-24 z-10 -translate-x-1/2 transition-opacity duration-300 ${
          openProgress < 0.08 && !dockCollapsed && !adminStudioOpen ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <p
          className={`text-xs font-medium tracking-wide whitespace-nowrap ${
            isDarkStudio ? 'text-[#e3c06f]/90' : 'text-[#4e463e]'
          }`}
        >
          Click the wax seal to open · Drag to orbit 360°
        </p>
      </div>

      {/* Transient Non-Blocking Confirmation Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed top-16 left-1/2 z-30 -translate-x-1/2 px-4 py-2 rounded-lg bg-[#161124]/96 border border-[#e3c06f]/40 text-xs font-medium text-[#f8f3eb] shadow-xl whitespace-nowrap"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unified Collapsible Bottom Royal Control Dock */}
      <ControlDock
        data={data}
        profiles={profiles}
        isOpen={isOpen}
        openProgress={openProgress}
        cameraPreset={cameraPreset}
        dockCollapsed={dockCollapsed}
        adminStudioOpen={adminStudioOpen}
        onToggleDock={() => setDockCollapsed((prev) => !prev)}
        onToggleOpen={handleToggleOpen}
        onScrubProgress={handleScrubProgress}
        onSelectCamera={handleSelectCamera}
        onSetAdminStudioOpen={setAdminStudioOpen}
        onChangeData={handleChangeData}
        onApplyRequest={handleApplyRequest}
        onUploadCustomImage={handleUploadCustomImage}
        onSaveProfile={handleSaveProfile}
        onLoadProfile={handleLoadProfile}
        onDeleteProfile={handleDeleteProfile}
        onCopyProfileLink={handleCopyProfileLink}
        onResetDefaults={handleResetDefaults}
        onDownloadPrintableCard={handleDownloadPrintableCard}
        onDownload3DSnapshot={handleDownload3DSnapshot}
        onCopyShareLink={handleCopyShareLink}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
      />
    </main>
  );
}
