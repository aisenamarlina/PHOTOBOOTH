import React from 'react';
import { ArrowRight, Camera, Heart, Lock, Sparkles } from 'lucide-react';
import { SAMPLE_MEDIA } from '../data/samples';
import { AppPage } from '../types/photobooth';

interface AboutPageProps {
  onNavigate: (page: AppPage) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
      <div className="grid md:grid-cols-12 gap-10 items-center mb-16">
        <div className="md:col-span-7">
          <p className="text-xs font-medium text-[#6E1B30] mb-3">About Senéa</p>
          <h1 className="font-display italic text-4xl sm:text-5xl font-medium tracking-tight text-[#231819] [text-wrap:balance]">
            Your little moment studio, built for closeness.
          </h1>
          <p className="mt-5 text-base text-[#6F5A5C] leading-relaxed">
            Inspired by Korean four-cut studios, SENÉA brings the softness of printed photo strips into a warm digital keepsake space. Whether you are laughing beside your best friend or celebrating an anniversary across time zones, every moment deserves a frame worth keeping.
          </p>
        </div>
        <div className="md:col-span-5">
          <div className="rounded-[24px] overflow-hidden border border-[#EADCD6] aspect-[3/4] bg-[#F9EAF0]">
            <img
              src={SAMPLE_MEDIA.soloLavender}
              alt="SENÉA studio portrait inspiration"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-6 border-t border-[#EADCD6] pt-12">
        <div>
          <Camera className="w-5 h-5 text-[#8D716B] mb-3" />
          <h2 className="font-display text-xl font-medium text-[#43322E]">Real Camera &amp; Canvas</h2>
          <p className="mt-2 text-sm text-[#755B55] leading-relaxed">
            Live MediaDevices capture, synchronized WebRTC video previews, and crisp high-resolution HTML Canvas PNG/JPG exports.
          </p>
        </div>
        <div>
          <Lock className="w-5 h-5 text-[#8D716B] mb-3" />
          <h2 className="font-display text-xl font-medium text-[#43322E]">Privacy by Design</h2>
          <p className="mt-2 text-sm text-[#755B55] leading-relaxed">
            Cameras only start after you grant permission. Temporary LDR room photos expire automatically and can be wiped immediately when ending a session.
          </p>
        </div>
        <div>
          <Heart className="w-5 h-5 text-[#8D716B] mb-3" />
          <h2 className="font-display text-xl font-medium text-[#43322E]">Made for Memories</h2>
          <p className="mt-2 text-sm text-[#755B55] leading-relaxed">
            Clean customizable canvas, flexible 1 to 12+ photo layouts, Korean doodles, bows, bunnies, and soft color grading — all ready in your browser.
          </p>
        </div>
      </div>

      <div className="mt-16 p-8 sm:p-10 rounded-[28px] bg-[#F9EAF0]/75 border border-[#EADCD6] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <p className="font-hand text-2xl text-[#8D716B]">ready to strike a pose?</p>
          <h3 className="font-display text-2xl font-medium text-[#43322E] mt-1">
            Capture little moments, keep them forever.
          </h3>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('modes')}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          Start Photobooth
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
