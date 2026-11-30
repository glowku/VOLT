import { TRANSLATIONS } from '../game/i18n';
import type { HudSnapshot, Language } from '../game/types';

interface PauseModalProps {
  lang: Language;
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({ lang, hud, onResume, onRestart, onTitle }: PauseModalProps) {
  const t = TRANSLATIONS[lang];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#05070C]/86"
      role="dialog"
      aria-label={t.pauseTitle}
    >
      <div className="w-full max-w-md chamfer-panel p-6">
        <div className="text-[11px] font-pixel text-cyan-300">
          {t.wave} {hud.wave} · {hud.nodesRemaining} {t.activeNodes}
        </div>
        <h2 className="font-pixel text-2xl text-[#F2F5FA] mt-1.5">{t.pauseTitle}</h2>

        <div className="mt-4 grid grid-cols-2 gap-3 bg-[#070B13] border border-slate-700/80 p-3.5">
          <div>
            <div className="text-[10px] font-pixel text-slate-400">{t.currentScore}</div>
            <div className="font-pixel text-xl font-mono-num text-[#F2F5FA] mt-1">
              {hud.score.toLocaleString('fr-FR')}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-pixel text-slate-400">{t.corruption}</div>
            <div className="font-pixel text-xl font-mono-num text-cyan-300 mt-1">
              {hud.corruption}%
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onResume();
            }}
            className="chamfer-btn w-full py-3 px-4 bg-[#22D3EE] text-[#05070C] font-pixel text-xs font-bold hover:bg-[#67E8F9] cursor-pointer"
          >
            {t.resumeBtn}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="chamfer-btn w-full py-3 px-4 bg-[#0B101B] border border-slate-600 text-slate-200 font-pixel text-xs hover:border-amber-400 hover:text-amber-300 cursor-pointer"
          >
            {t.restartBtn}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTitle();
            }}
            className="w-full py-2 px-4 text-slate-400 hover:text-slate-200 font-pixel text-[11px] cursor-pointer"
          >
            {t.titleBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  lang: Language;
  hud: HudSnapshot;
  onRestart: () => void;
  onTitle: () => void;
}

export function GameOverModal({ lang, hud, onRestart, onTitle }: GameOverModalProps) {
  const t = TRANSLATIONS[lang];
  const reasonLabel = hud.defeatReason === 'corruption' ? t.reasonCorruption : t.reasonVitality;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#05070C]/88"
      role="dialog"
      aria-label={t.gameOverTitle}
    >
      <div className="w-full max-w-md chamfer-panel p-6 border-2 border-rose-500/70">
        <div className="flex items-center justify-between text-[10px] font-pixel">
          <span className="text-rose-400">{reasonLabel}</span>
          {hud.isNewRecord && <span className="text-amber-300">{t.newRecord}</span>}
        </div>
        <h2 className="font-pixel text-3xl text-[#F2F5FA] mt-2">{t.gameOverTitle}</h2>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="bg-[#070B13] border border-slate-700/80 p-3.5">
            <div className="text-[10px] font-pixel text-slate-400">{t.finalScore}</div>
            <div className="font-pixel text-2xl font-mono-num text-[#F2F5FA] mt-1">
              {hud.score.toLocaleString('fr-FR')}
            </div>
          </div>
          <div className="bg-[#070B13] border border-slate-700/80 p-3.5">
            <div className="text-[10px] font-pixel text-slate-400">{t.bestScore}</div>
            <div className="font-pixel text-2xl font-mono-num text-amber-300 mt-1">
              {hud.bestScore.toLocaleString('fr-FR')}
            </div>
          </div>
          <div className="bg-[#070B13] border border-slate-700/80 p-3.5">
            <div className="text-[10px] font-pixel text-slate-400">{t.waveReached}</div>
            <div className="font-pixel text-xl font-mono-num text-cyan-300 mt-1">{hud.wave}</div>
          </div>
          <div className="bg-[#070B13] border border-slate-700/80 p-3.5">
            <div className="text-[10px] font-pixel text-slate-400">{t.maxCombo}</div>
            <div className="font-pixel text-xl font-mono-num text-slate-200 mt-1">
              x{Math.max(1, hud.maxCombo)}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="chamfer-btn w-full py-3.5 px-4 bg-[#22D3EE] text-[#05070C] font-pixel text-xs font-bold hover:bg-[#67E8F9] cursor-pointer"
          >
            {t.playAgainBtn}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTitle();
            }}
            className="chamfer-btn w-full py-2.5 px-4 bg-[#0B101B] border border-slate-600 text-slate-300 hover:text-white font-pixel text-[11px] cursor-pointer"
          >
            {t.titleBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
