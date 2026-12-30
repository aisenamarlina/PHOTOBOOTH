import React, { useEffect, useRef, useState } from 'react';
import { Camera, Grid2x2, Heart, Home, Settings, Volume2, VolumeX, FlipHorizontal2, Timer, X } from 'lucide-react';
import { AppPage } from '../types/photobooth';

export interface StudioPreferences {
  countdownSec: 3 | 5 | 10;
  soundEnabled: boolean;
  mirrored: boolean;
}

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  memoriesCount: number;
  prefs: StudioPreferences;
  onUpdatePrefs: (patch: Partial<StudioPreferences>) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  memoriesCount,
  prefs,
  onUpdatePrefs,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    if (settingsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [settingsOpen]);

  const handleNav = (page: AppPage) => {
    onNavigate(page);
    setSettingsOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: Array<{ id: AppPage; label: string; matches?: AppPage[] }> = [
    { id: 'home', label: 'Booth', matches: ['home', 'modes', 'camera', 'ldr', 'editor'] },
    { id: 'collage', label: 'Frame Lab', matches: ['collage'] },
    { id: 'frames', label: 'Gallery', matches: ['frames'] },
    { id: 'memories', label: memoriesCount > 0 ? `Memories (${memoriesCount})` : 'Memories', matches: ['memories'] },
    { id: 'about', label: 'About', matches: ['about'] },
  ];

  return (
    <>
    <header className="sticky top-0 z-40 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#EDE3DA]/85">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-6">
        {/* Zone 1: Brand wordmark */}
        <div className="flex items-center gap-2.5 shrink-0 min-w-0">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="inline-flex items-center gap-1.5 font-display italic text-[1.6rem] sm:text-[1.8rem] font-medium tracking-tight text-[#231819] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#6E1B30] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1B30] rounded-md"
          >
            <span>Senéa</span>
            <Heart className="w-4 h-4 sm:w-[17px] sm:h-[17px] stroke-[1.6] text-[#C88473] mt-0.5" aria-hidden="true" />
          </button>
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#EFE5DC] text-[#6F5A5C] text-[11px] font-medium whitespace-nowrap">
            Studio Space
          </span>
        </div>

        {/* Zone 2: Centered pill navigation dock matching reference */}
        <nav className="hidden md:flex items-center gap-0.5 p-1 rounded-full bg-[#F3ECE4] border border-[#E8DDD3] text-xs sm:text-[13px] font-medium">
          {navItems.map((item) => {
            const active = item.matches ? item.matches.includes(currentPage) : currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1B30] ${
                  active
                    ? 'bg-white text-[#231819] font-semibold shadow-[0_2px_8px_rgba(35,24,25,0.08)]'
                    : 'text-[#6F5A5C] hover:text-[#231819]'
                }`}
              >
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Explore Frames button + Settings gear button */}
        <div className="flex items-center gap-2 shrink-0 relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => handleNav('frames')}
            className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-full bg-white hover:bg-[#FAF0ED] border border-[#E5D8D0] text-xs font-medium text-[#231819] transition-colors cursor-pointer whitespace-nowrap"
          >
            Explore Frames
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            aria-label="Studio settings"
            aria-expanded={settingsOpen}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors cursor-pointer ${
              settingsOpen
                ? 'bg-[#F3DCE2] border-[#D9A1AF] text-[#6E1B30]'
                : 'bg-white/90 border-[#E5D8D0] text-[#231819] hover:bg-[#FAF0ED] hover:text-[#6E1B30]'
            }`}
          >
            {settingsOpen ? <X className="w-[17px] h-[17px]" /> : <Settings className="w-[17px] h-[17px]" />}
          </button>

          {settingsOpen && (
            <div className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] bg-white border border-[#EBDCD8] rounded-2xl shadow-[0_18px_44px_rgba(35,24,25,0.12)] p-4 space-y-4 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-[#F2E7E3]">
                <p className="font-display italic text-lg text-[#231819]">Studio Settings</p>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label="Close settings"
                  className="p-1 text-[#6F5A5C] hover:text-[#231819] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6F5A5C] mb-2">
                  <Timer className="w-3.5 h-3.5 text-[#6E1B30]" />
                  <span>Default Timer</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {([3, 5, 10] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onUpdatePrefs({ countdownSec: sec })}
                      className={`py-1.5 rounded-full text-xs font-semibold tabular-nums cursor-pointer transition-colors ${
                        prefs.countdownSec === sec
                          ? 'bg-[#6E1B30] text-white'
                          : 'bg-[#FDF6F2] text-[#6F5A5C] border border-[#EBDCD8] hover:border-[#6E1B30]'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onUpdatePrefs({ soundEnabled: !prefs.soundEnabled })}
                className="w-full flex items-center justify-between py-2 px-3 rounded-xl bg-[#FDF6F2] border border-[#EBDCD8] text-xs font-medium text-[#231819] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  {prefs.soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#6E1B30]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#9B8688]" />
                  )}
                  Shutter Sound
                </span>
                <span className={prefs.soundEnabled ? 'text-[#6E1B30] font-semibold' : 'text-[#9B8688]'}>
                  {prefs.soundEnabled ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onUpdatePrefs({ mirrored: !prefs.mirrored })}
                className="w-full flex items-center justify-between py-2 px-3 rounded-xl bg-[#FDF6F2] border border-[#EBDCD8] text-xs font-medium text-[#231819] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <FlipHorizontal2 className="w-4 h-4 text-[#6E1B30]" />
                  Mirror Front Camera
                </span>
                <span className={prefs.mirrored ? 'text-[#6E1B30] font-semibold' : 'text-[#9B8688]'}>
                  {prefs.mirrored ? 'On' : 'Off'}
                </span>
              </button>

              <div className="pt-2 border-t border-[#F2E7E3] flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => handleNav('modes')}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-[#231819] hover:bg-[#FAF0ED] cursor-pointer"
                >
                  Local &amp; LDR Booth Modes
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('collage')}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-[#231819] hover:bg-[#FAF0ED] cursor-pointer"
                >
                  Frame Lab (Layouts A–L)
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('memories')}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-[#231819] hover:bg-[#FAF0ED] cursor-pointer"
                >
                  Saved Memories {memoriesCount > 0 ? `(${memoriesCount})` : ''}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>

      {/* Fixed bottom tab navigation for mobile phones (HP) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-[#FDF6F2]/96 backdrop-blur-md border-t border-[#EBDCD8] px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] grid grid-cols-4 gap-1 shadow-[0_-6px_20px_rgba(35,24,25,0.06)]"
      >
        {([
          { id: 'home', label: 'Booth', icon: Home },
          { id: 'camera', label: 'Camera', icon: Camera },
          { id: 'frames', label: 'Gallery', icon: Grid2x2 },
          { id: 'memories', label: memoriesCount > 0 ? `Saved (${memoriesCount})` : 'Saved', icon: Heart },
        ] as const).map(({ id, label, icon: Icon }) => {
          const active =
            currentPage === id ||
            (id === 'camera' && ['modes', 'ldr', 'collage', 'editor'].includes(currentPage));
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNav(id)}
              className={`min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
                active ? 'bg-[#6E1B30] text-white' : 'text-[#6F5A5C]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="leading-none truncate max-w-full px-1">{label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
