import { Music, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { LIVERY_PALETTES } from '../game/constants';
import { TRANSLATIONS } from '../game/i18n';
import type { HudSnapshot, Language, ModuleId } from '../game/types';
import { ModuleIcon } from './ModuleIcon';

interface HudOverlayProps {
  lang: Language;
  hud: HudSnapshot;
  onToggleMute: () => void;
  onToggleAmbient: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
}

function ShieldHex({ full, color }: { full: boolean; color: string }) {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
      <polygon
        points="12,2 21,7 21,17 12,22 3,17 3,7"
        fill={full ? '#0B101B' : '#05070C'}
        stroke={full ? '#F2F5FA' : '#475569'}
        strokeWidth="2"
      />
      {full ? (
        <polygon points="12,5.5 17.5,8.8 17.5,15.2 12,18.5 6.5,15.2 6.5,8.8" fill={color} />
      ) : (
        <path d="M8 8 L16 16 M16 8 L8 16" stroke="#475569" strokeWidth="1.8" strokeLinecap="square" />
      )}
    </svg>
  );
}

const ROMAN = ['', 'I', 'II', 'III'];

export function HudOverlay({
  lang,
  hud,
  onToggleMute,
  onToggleAmbient,
  onTogglePause,
  onRestart,
}: HudOverlayProps) {
  const t = TRANSLATIONS[lang];
  const pal = LIVERY_PALETTES[hud.shipConfig.livery];
  const corrDanger = hud.corruption >= 70;
  const corrWarn = hud.corruption >= 45 && hud.corruption < 70;
  const equippedEntries = Object.entries(hud.equippedModules) as [ModuleId, number][];

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-5">
      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Pixel Arcade Score, Best, Orbs & Combo */}
        <div className="flex flex-col gap-1 min-w-[185px]">
          <div className="flex items-baseline gap-2.5">
            <span className="text-[10px] font-pixel text-slate-400">{t.score}</span>
            <span
              data-testid="hud-score"
              className="font-pixel text-2xl md:text-3xl text-[#F2F5FA] font-mono-num hud-stroke"
            >
              {hud.score.toLocaleString('fr-FR')}
            </span>
          </div>

          <div className="text-[11px] font-arcade text-slate-300 flex items-center gap-2">
            <span>
              {t.best}{' '}
              <span className="font-mono-num text-amber-300 font-bold">
                {hud.bestScore.toLocaleString('fr-FR')}
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>
              {t.orbs}{' '}
              <span className="font-mono-num font-bold" style={{ color: pal.primary }}>
                {hud.tetheredCount}/{hud.maxTetherOrbs}
              </span>
            </span>
          </div>

          {hud.combo > 0 && (
            <div className="mt-1 flex items-center gap-2.5 max-w-[205px]">
              <span className="font-pixel text-base text-amber-300 font-mono-num hud-stroke leading-none">
                x{hud.combo}
              </span>
              <div className="flex-1 h-2 bg-[#05070C] border border-amber-500/70 overflow-hidden">
                <div
                  className="h-full bg-amber-400 origin-left"
                  style={{ transform: `scaleX(${hud.comboRatio})` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Center: Arena Corruption Bar */}
        <div className="hidden sm:flex flex-col items-center w-64 md:w-72 pt-0.5">
          <div className="flex items-center justify-between w-full text-[10px] font-pixel mb-1">
            <span className={corrDanger ? 'text-rose-400' : 'text-slate-300'}>{t.corruption}</span>
            <span
              className={`font-mono-num ${
                corrDanger ? 'text-rose-400' : corrWarn ? 'text-amber-300' : 'text-slate-200'
              }`}
            >
              {hud.corruption}%{' '}
              <span className="text-slate-300 font-arcade text-[11px]">
                · {hud.nodesRemaining} {hud.nodesRemaining <= 1 ? t.nodeSingular : t.nodePlural}
              </span>
            </span>
          </div>
          <div className="w-full h-2.5 bg-[#05070C] border border-slate-600/80 overflow-hidden">
            <div
              className={`h-full origin-left ${
                corrDanger ? 'bg-rose-500' : corrWarn ? 'bg-amber-400' : 'bg-cyan-400'
              }`}
              style={{ transform: `scaleX(${Math.min(1, hud.corruption / 100)})` }}
            />
          </div>
        </div>

        {/* Top-Right: Wave, Hex Shields & Arcade Utility Buttons */}
        <div className="flex items-center gap-3 md:gap-4">
          <div className="flex flex-col items-end">
            <div className="flex items-baseline gap-2">
              <span className="text-[10px] font-pixel text-slate-400">{t.wave}</span>
              <span
                data-testid="hud-wave"
                className="font-pixel text-xl md:text-2xl text-[#F2F5FA] font-mono-num hud-stroke"
              >
                {hud.wave}
              </span>
            </div>
            <div
              className="flex items-center gap-1 mt-0.5"
              aria-label={`${t.vitalityLabel} : ${hud.hp} / ${hud.maxHp}`}
            >
              {Array.from({ length: hud.maxHp }).map((_, idx) => (
                <ShieldHex key={idx} full={idx < hud.hp} color={pal.primary} />
              ))}
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label="Mute [M]"
              title="Audio [M]"
              className="chamfer-panel-sm w-9 h-9 flex items-center justify-center border border-slate-600/80 bg-[#0B101B] text-slate-200 hover:border-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleAmbient();
              }}
              aria-label="Ambient Synth"
              title="Synth"
              className={`chamfer-panel-sm w-9 h-9 flex items-center justify-center border bg-[#0B101B] cursor-pointer ${
                hud.ambientEnabled && !hud.muted
                  ? 'border-cyan-400/70 text-cyan-300'
                  : 'border-slate-600/80 text-slate-500 hover:text-slate-300'
              }`}
            >
              <Music className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              aria-label="Pause [P]"
              title="Pause [P]"
              className="chamfer-panel-sm w-9 h-9 flex items-center justify-center border border-slate-600/80 bg-[#0B101B] text-slate-200 hover:border-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              aria-label="Restart [R]"
              title="Restart [R]"
              className="chamfer-panel-sm w-9 h-9 flex items-center justify-center border border-slate-600/80 bg-[#0B101B] text-slate-200 hover:border-amber-400 hover:text-amber-300 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Perimeter: Equipped Module Retro Badges (Level I / II / III) + Mobile Corruption */}
      <div className="flex items-end justify-between gap-4">
        {equippedEntries.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {equippedEntries.map(([modId, level]) => {
              const rarity = level >= 3 ? 'prototype' : level === 2 ? 'overclock' : 'standard';
              const modText = t.modules[modId];
              return (
                <div
                  key={modId}
                  className="chamfer-panel-sm flex items-center gap-1.5 px-2 py-1 bg-[#0B101B]/95 border border-slate-600/80"
                  title={level >= 3 ? modText.evoName : modText.name}
                >
                  <ModuleIcon id={modId} rarity={rarity} size={24} />
                  <div className="flex flex-col leading-none pr-1">
                    <span className="text-[10px] font-arcade text-slate-200">
                      {level >= 3 ? modText.evoName : modText.name}
                    </span>
                    <span
                      className={`text-[10px] font-pixel mt-0.5 ${
                        level >= 3 ? 'text-rose-400' : level === 2 ? 'text-amber-300' : 'text-sky-300'
                      }`}
                    >
                      NV.{ROMAN[level]}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div />
        )}

        <div className="sm:hidden flex items-center gap-2 bg-[#0B101B] border border-slate-700 px-3 py-1 text-[11px] font-pixel">
          <span>{hud.corruption}%</span>
          <span className="text-slate-400">· {hud.nodesRemaining}</span>
        </div>
      </div>
    </div>
  );
}
