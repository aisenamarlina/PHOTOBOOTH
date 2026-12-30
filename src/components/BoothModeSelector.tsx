import React from 'react';
import { ArrowRight, Camera, LayoutGrid, Users } from 'lucide-react';
import { AppPage, BoothMode } from '../types/photobooth';

interface BoothModeSelectorProps {
  onSelectMode: (mode: BoothMode) => void;
  onNavigate: (page: AppPage) => void;
}

export const BoothModeSelector: React.FC<BoothModeSelectorProps> = ({ onSelectMode, onNavigate }) => {
  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <p className="text-xs font-medium text-[#6E1B30] mb-2">Step 1 of your session</p>
        <h1 className="font-display italic text-4xl sm:text-5xl font-medium tracking-tight text-[#231819]">
          Choose your booth
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#6F5A5C]">
          Start a solo or in-person Local Booth right here, or invite someone far away into a synchronized LDR Booth room.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 items-stretch">
        {/* Local Booth */}
        <div className="bg-white border border-[#EBDCD8] rounded-[28px] overflow-hidden flex flex-col shadow-[0_12px_32px_rgba(35,24,25,0.05)]">
          <div className="p-8 flex flex-col flex-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#6E1B30] mb-2">
              <Camera className="w-4 h-4" />
              <span>Device camera or photo upload</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#43322E]">Local Booth</h2>
            <p className="mt-3 text-sm text-[#755B55] leading-relaxed flex-1">
              Perfect for solo portraits, bestie hangouts, and dates in the same room. Switch between front and rear cameras, mirror the preview, pick your countdown (3s, 5s, or 10s), retake any shot, and style it in our editor.
            </p>
            <div className="mt-6 pt-5 border-t border-[#EADCD6] flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onSelectMode('local')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Start Local Booth
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('collage')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#FAF0ED] hover:bg-[#F3DCE2] text-[#6E1B30] text-sm font-medium transition-colors cursor-pointer"
              >
                <LayoutGrid className="w-4 h-4" />
                Customize Collage First
              </button>
            </div>
          </div>
        </div>

        {/* LDR Booth */}
        <div className="bg-white border border-[#EBDCD8] rounded-[28px] overflow-hidden flex flex-col shadow-[0_12px_32px_rgba(35,24,25,0.05)]">
          <div className="p-8 flex flex-col flex-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#6E1B30] mb-2">
              <Users className="w-4 h-4" />
              <span>WebRTC live video · Synchronized shutter</span>
            </div>
            <h2 className="font-display italic text-2xl sm:text-3xl font-medium text-[#231819]">LDR Booth</h2>
            <p className="mt-3 text-sm text-[#6F5A5C] leading-relaxed flex-1">
              For two or more people using separate devices and locations. Create a private room with a 6-character code or QR invitation, see each other live, trigger a synchronized countdown, and automatically merge everyone&apos;s shots into one shared collage.
            </p>
            <div className="mt-6 pt-5 border-t border-[#EBDCD8] flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onSelectMode('ldr')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#231819] hover:bg-[#3A2B2D] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Enter LDR Studio
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick shortcut to jump straight into editor with uploaded photos */}
      <div className="mt-10 p-6 rounded-2xl bg-[#F9EAF0]/60 border border-[#EADCD6] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#43322E]">Already have photos on your device?</p>
          <p className="text-xs sm:text-sm text-[#755B55]">
            Skip straight to the Photo Editor to upload, arrange dynamic collages, add stickers, and export.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('editor')}
          className="self-start sm:self-auto px-5 py-2.5 rounded-full bg-white hover:bg-[#FFF9F2] text-[#43322E] border border-[#EADCD6] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open Photo Editor
        </button>
      </div>
    </div>
  );
};
