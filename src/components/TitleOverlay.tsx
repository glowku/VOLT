import { Volume2, VolumeX, Wrench } from 'lucide-react';
import { TRANSLATIONS } from '../game/i18n';
import type { Language } from '../game/types';

interface TitleOverlayProps {
  lang: Language;
  bestScore: number;
  muted: boolean;
  onSelectLang: (lang: Language) => void;
  onOpenHangar: () => void;
  onStart: () => void;
  onToggleMute: () => void;
}

const LANGS: Language[] = ['fr', 'en', 'es'];

export function TitleOverlay({
  lang,
  bestScore,
  muted,
  onSelectLang,
  onOpenHangar,
  onStart,
  onToggleMute,
}: TitleOverlayProps) {
  const t = TRANSLATIONS[lang];

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-5 md:p-8 pointer-events-none"
      role="dialog"
      aria-label="VOLTWEAVE Title Screen"
    >
      {/* Top Arcade Cabinet Header */}
      <div className="flex items-center justify-between gap-4 w-full">
        <div className="flex items-center gap-3 text-xs font-pixel text-slate-300">
          <span>
            {t.bestRecord}:{' '}
            <span className="font-mono-num text-cyan-300 font-bold">
              {bestScore.toLocaleString('fr-FR')}
            </span>
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {/* 3-Language Segmented Switcher */}
          <div className="flex items-center bg-[#0B101B] border border-slate-600/80 p-0.5 chamfer-panel-sm">
            {LANGS.map((code) => (
              <button
                key={code}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectLang(code);
                }}
                className={`px-2.5 py-1 text-[11px] font-pixel uppercase cursor-pointer transition-colors ${
                  lang === code
                    ? 'bg-cyan-400 text-[#05070C] font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="chamfer-panel-sm flex items-center justify-center w-9 h-9 border border-slate-600/80 bg-[#0B101B] text-slate-200 hover:border-cyan-400 hover:text-cyan-300 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Lower-Center Arcade Title Lockup (keeps upper-center clear for live AI Attract battle) */}
      <div className="flex flex-col items-center text-center mt-auto mb-3 max-w-2xl mx-auto">
        {/* Chrome / Neon SVG Arcade Emblem */}
        <svg
          viewBox="0 0 180 64"
          className="w-36 h-12 mb-1.5 drop-shadow-[0_0_16px_rgba(34,211,238,0.45)]"
          aria-hidden="true"
        >
          <polygon points="90,4 166,32 90,60 14,32" fill="#070B13" stroke="#94A3B8" strokeWidth="2.2" />
          <polygon points="90,11 146,32 90,53 34,32" fill="#0D1626" stroke="#22D3EE" strokeWidth="2" />
          <polygon points="90,20 112,32 90,44 68,32" fill="#22D3EE" />
          <rect x="44" y="29" width="6" height="6" fill="#F59E0B" />
          <rect x="130" y="29" width="6" height="6" fill="#F59E0B" />
        </svg>

        <h1 className="font-pixel text-4xl sm:text-5xl md:text-6xl tracking-wider text-[#F2F5FA] hud-stroke">
          VOLT<span className="text-cyan-400">WEAVE</span>
        </h1>

        <p className="mt-2 text-xs md:text-sm text-slate-300 max-w-lg leading-relaxed">
          {t.tagline}
        </p>

        {/* Chamfered 3-Step Arcade Strip */}
        <div className="mt-4 grid grid-cols-3 gap-3 w-full max-w-xl text-left chamfer-panel px-5 py-3">
          <div>
            <div className="font-pixel text-[10px] text-cyan-300">{t.step1Title}</div>
            <div className="text-xs text-slate-200 mt-1">{t.step1Desc}</div>
          </div>
          <div className="border-l border-slate-700/80 pl-3">
            <div className="font-pixel text-[10px] text-amber-300">{t.step2Title}</div>
            <div className="text-xs text-slate-200 mt-1">{t.step2Desc}</div>
          </div>
          <div className="border-l border-slate-700/80 pl-3">
            <div className="font-pixel text-[10px] text-rose-300">{t.step3Title}</div>
            <div className="text-xs text-slate-200 mt-1">{t.step3Desc}</div>
          </div>
        </div>

        {/* Arcade Action Buttons: Blinking PRESS START + HANGAR */}
        <div className="pointer-events-auto mt-5 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="chamfer-btn px-8 py-3.5 bg-[#22D3EE] text-[#05070C] font-pixel text-xs md:text-sm font-bold tracking-wider hover:bg-[#67E8F9] active:scale-[0.98] shadow-[0_0_26px_rgba(34,211,238,0.45)] cursor-pointer whitespace-nowrap"
          >
            <span className="animate-arcade-blink">{t.pressStart}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenHangar();
            }}
            className="chamfer-btn flex items-center gap-2 px-6 py-3.5 bg-[#121927] border-2 border-amber-400/80 text-amber-300 font-pixel text-xs md:text-sm hover:bg-[#1B2538] hover:border-amber-300 cursor-pointer whitespace-nowrap"
          >
            <Wrench className="w-4 h-4" />
            <span>{t.hangarBtn}</span>
          </button>
        </div>
      </div>

      {/* Bottom Flat Control Hint Line */}
      <div className="text-center text-[11px] font-arcade text-slate-400 tracking-wide">
        {t.controlsHint}
      </div>
    </div>
  );
}
