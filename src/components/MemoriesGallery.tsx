import React, { useState } from 'react';
import { ArrowRight, Download, Trash2, X } from 'lucide-react';
import { AppPage, SavedMemory } from '../types/photobooth';
import { triggerDownload } from '../utils/canvasExporter';

interface MemoriesGalleryProps {
  memories: SavedMemory[];
  onDelete: (id: string) => void;
  onNavigate: (page: AppPage) => void;
}

export const MemoriesGallery: React.FC<MemoriesGalleryProps> = ({ memories, onDelete, onNavigate }) => {
  const [selected, setSelected] = useState<SavedMemory | null>(null);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs font-medium text-[#6E1B30] mb-2">Saved locally in your browser</p>
          <h1 className="font-display italic text-4xl sm:text-5xl font-medium tracking-tight text-[#231819]">
            Your memories
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('camera')}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white text-sm font-semibold cursor-pointer"
        >
          Capture Another
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {memories.length === 0 ? (
        <div className="bg-white border border-[#EADCD6] rounded-[28px] py-20 px-6 text-center">
          <p className="font-hand text-3xl text-[#8D716B]">no strips yet ♡</p>
          <h2 className="font-display text-2xl font-medium text-[#43322E] mt-2">
            Your keepsake gallery is waiting
          </h2>
          <p className="text-sm text-[#755B55] mt-2 max-w-md mx-auto">
            Capture a Local or LDR strip and tap Save inside the Photo Editor to keep it here for quick viewing and downloads.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('modes')}
            className="mt-6 px-7 py-3 rounded-full bg-[#F6DCE7] hover:bg-[#F0C9D9] text-[#43322E] text-sm font-semibold cursor-pointer"
          >
            Start Your First Booth
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {memories.map((mem) => (
            <div
              key={mem.id}
              className="group bg-white border border-[#EADCD6] rounded-[24px] p-4 flex flex-col"
            >
              <button
                type="button"
                onClick={() => setSelected(mem)}
                className="aspect-[3/4] rounded-2xl overflow-hidden bg-[#FFF9F2] cursor-pointer flex items-center justify-center p-2"
              >
                <img src={mem.dataUrl} alt={mem.title} className="max-h-full max-w-full object-contain rounded-lg shadow-sm" />
              </button>
              <div className="mt-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#43322E] truncate">{mem.title}</p>
                  <p className="text-xs text-[#755B55] truncate">
                    {mem.mode === 'ldr' ? 'LDR Booth' : 'Local Booth'} · {mem.photoCount} cuts
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    title="Download"
                    onClick={() => triggerDownload(mem.dataUrl, `senea-${mem.id}.jpg`)}
                    className="p-2 rounded-full hover:bg-[#F9EAF0] text-[#755B55] cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    onClick={() => onDelete(mem.id)}
                    className="p-2 rounded-full hover:bg-[#FBEAE8] text-[#9E4747] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Viewer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-[#43322E]/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-[#FFF9F2] rounded-[28px] p-6 max-w-lg w-full max-h-[90vh] flex flex-col items-center relative border border-[#EADCD6]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close preview"
              className="absolute top-4 right-4 p-2 rounded-full bg-white text-[#43322E] border border-[#EADCD6] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={selected.dataUrl}
              alt={selected.title}
              className="max-h-[65vh] w-auto object-contain rounded-xl shadow-lg"
            />
            <div className="mt-5 text-center">
              <h3 className="font-display text-xl text-[#43322E]">{selected.title}</h3>
              <p className="text-xs text-[#755B55] mt-1">
                {selected.frameName} · {selected.layoutName} · {new Date(selected.createdAt).toLocaleDateString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => triggerDownload(selected.dataUrl, `senea-${selected.id}.jpg`)}
              className="mt-5 inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white text-sm font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download Memory
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
