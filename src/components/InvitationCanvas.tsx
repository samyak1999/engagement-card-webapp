import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { InvitationSceneManager } from '../three/InvitationSceneManager';
import {
  ATTACHED_CARD_IMAGE_URL,
  type CameraPreset,
  type InvitationData,
} from '../types/invitation';

export interface InvitationCanvasHandle {
  setOpen: (open: boolean) => void;
  setOpenProgress: (progress: number) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  captureSnapshotDataUrl: () => string | null;
}

interface InvitationCanvasProps {
  data: InvitationData;
  onOpenProgressChange: (progress: number) => void;
  onCardClickToggle: () => void;
}

export const InvitationCanvas = forwardRef<InvitationCanvasHandle, InvitationCanvasProps>(
  function InvitationCanvas({ data, onOpenProgressChange, onCardClickToggle }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const managerRef = useRef<InvitationSceneManager | null>(null);
    const initialDataRef = useRef<InvitationData>(data);

    const callbacksRef = useRef({
      onOpenProgressChange,
      onCardClickToggle,
    });
    callbacksRef.current = {
      onOpenProgressChange,
      onCardClickToggle,
    };

    const [contextLost, setContextLost] = useState(false);

    useImperativeHandle(
      ref,
      () => ({
        setOpen: (open: boolean) => managerRef.current?.setOpen(open),
        setOpenProgress: (progress: number) => managerRef.current?.setOpenProgress(progress),
        setCameraPreset: (preset: CameraPreset) => managerRef.current?.setCameraPreset(preset),
        captureSnapshotDataUrl: () => managerRef.current?.captureSnapshotDataUrl() ?? null,
      }),
      [],
    );

    useEffect(() => {
      const el = mountRef.current;
      if (!el) return;

      let manager: InvitationSceneManager | null = null;
      try {
        manager = new InvitationSceneManager(el, initialDataRef.current, {
          onOpenProgressChange: (progress) => callbacksRef.current.onOpenProgressChange(progress),
          onCardClickToggle: () => callbacksRef.current.onCardClickToggle(),
          onContextLost: (lost) => setContextLost(lost),
        });
        managerRef.current = manager;
      } catch {
        setContextLost(true);
      }

      return () => {
        manager?.dispose();
        managerRef.current = null;
      };
    }, []);

    useEffect(() => {
      managerRef.current?.updateInvitationData(data);
    }, [data]);

    return (
      <div className="relative w-full h-full">
        <div
          ref={mountRef}
          className="w-full h-full"
          aria-label="Interactive 3D engagement invitation"
        />

        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#120d1f] p-6">
            <div className="max-w-sm w-full rounded-xl overflow-hidden border border-[#e3c06f]/30 shadow-2xl bg-[#1a132c]">
              <img
                src={data.customImageUrl || ATTACHED_CARD_IMAGE_URL}
                alt={`${data.partnerOne} and ${data.partnerTwo} engagement invitation`}
                className="w-full h-auto block"
              />
              <div className="p-4 text-center">
                <p className="font-serif text-xl text-[#f6f1ea]">
                  {data.partnerOne} &amp; {data.partnerTwo}
                </p>
                <p className="text-xs text-[#c8bfd8] mt-1">
                  3D viewport paused on this device. You can still customize and download your high-resolution invitation below.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
);
