import { useEffect, useRef } from 'react';
import { renderShipPreviewCanvas } from '../game/assets';
import { CHASSIS_DEFS, LIVERY_PALETTES, WING_DEFS } from '../game/constants';
import { TRANSLATIONS } from '../game/i18n';
import type { ChassisId, Language, LiveryId, ShipConfig, WingModuleId } from '../game/types';

interface HangarModalProps {
  lang: Language;
  config: ShipConfig;
  onChangeConfig: (next: ShipConfig) => void;
  onClose: () => void;
  onLaunch: () => void;
}

const CHASSIS_ORDER: ChassisId[] = ['interceptor', 'dreadnought', 'phantom'];
const LIVERY_ORDER: LiveryId[] = ['cyber_cyan', 'crimson_overdrive', 'gold_prototype', 'toxic_matrix'];
const WING_ORDER: WingModuleId[] = ['vector_stabilizer', 'side_capacitor', 'thruster_fin'];

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  const pct = Math.min(100, Math.max(15, Math.round(value * 100)));
  return (
    <div>
      <div className="flex justify-between text-[11px] font-pixel text-slate-300 mb-1">
        <span>{label}</span>
        <span className="font-mono-num">{pct}%</span>
      </div>
      <div className="h-2 bg-[#05070C] border border-slate-700/80">
        <div className="h-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export function HangarModal({ lang, config, onChangeConfig, onClose, onLaunch }: HangarModalProps) {
  const t = TRANSLATIONS[lang];
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    document.body.dataset.hangar = 'open';
    return () => {
      delete document.body.dataset.hangar;
    };
  }, []);

  useEffect(() => {
    const start = performance.now();
    const draw = () => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
        renderShipPreviewCanvas(canvas, config, (performance.now() - start) / 1000);
      }
    };
    draw();
    const id = window.setInterval(draw, 85);
    return () => window.clearInterval(id);
  }, [config]);

  const chassis = CHASSIS_DEFS[config.chassis];
  const wing = WING_DEFS[config.wing];
  const pal = LIVERY_PALETTES[config.livery];

  const speedStat = (chassis.speedMult * (1 + wing.speedBonus)) / 1.4;
  const magnetStat = (chassis.attractMult * (1 + wing.attractBonus) + chassis.maxOrbsBonus * 0.12) / 1.5;
  const powerStat = (chassis.repulseMult * (1 + wing.repulseBonus)) / 1.5;
  const hullStat = chassis.maxHp / 4;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#05070C]/88"
      role="dialog"
      aria-label={t.hangarTitle}
    >
      <div className="relative w-full max-w-4xl chamfer-panel p-5 md:p-7">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-700/80 pb-4">
          <div>
            <div className="text-[11px] font-pixel tracking-wider" style={{ color: pal.primary }}>
              {t.hangarSubtitle}
            </div>
            <h2 className="font-pixel text-2xl md:text-3xl text-[#F2F5FA] mt-1">{t.hangarTitle}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="chamfer-btn px-4 py-2 bg-[#1E293B] border border-slate-500/70 text-xs font-pixel text-slate-200 hover:border-cyan-400 hover:text-cyan-300 cursor-pointer"
          >
            {t.closeHangar}
          </button>
        </div>

        {/* Main 2-column Hangar Layout */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Live Ship Viewport + Telemetry Bars */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-[#070B13] border border-slate-700/80 p-4">
            <div className="relative border border-slate-800 bg-[#05070C] overflow-hidden">
              <canvas
                ref={previewCanvasRef}
                width={320}
                height={190}
                className="block w-full h-[185px]"
              />
              <div
                className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-pixel bg-[#05070C]/90 border"
                style={{ borderColor: pal.primary, color: pal.primary }}
              >
                {t.chassis[config.chassis].name}
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              <StatBar label={t.statSpeed} value={speedStat} color={pal.primary} />
              <StatBar label={t.statMagnet} value={magnetStat} color="#38BDF8" />
              <StatBar label={t.statPower} value={powerStat} color="#F59E0B" />
              <StatBar label={t.statHull} value={hullStat} color="#10B981" />
            </div>
          </div>

          {/* Right: Chassis + Livery + Wing Module Controls */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Chassis Selector */}
            <div>
              <div className="text-[11px] font-pixel text-slate-400 mb-2">{t.chassisLabel}</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {CHASSIS_ORDER.map((cid) => {
                  const active = config.chassis === cid;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, chassis: cid })}
                      className={`chamfer-panel-sm text-left p-3 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#162235] border-cyan-400'
                          : 'bg-[#0B101B] border-slate-700/80 hover:border-slate-500'
                      }`}
                    >
                      <div className="font-pixel text-[11px] text-[#F2F5FA]">{t.chassis[cid].name}</div>
                      <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                        {t.chassis[cid].desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Livery Selector */}
            <div>
              <div className="text-[11px] font-pixel text-slate-400 mb-2">{t.liveryLabel}</div>
              <div className="grid grid-cols-2 gap-2.5">
                {LIVERY_ORDER.map((lid) => {
                  const lp = LIVERY_PALETTES[lid];
                  const active = config.livery === lid;
                  return (
                    <button
                      key={lid}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, livery: lid })}
                      className={`chamfer-panel-sm flex items-center gap-2.5 p-2.5 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#162235] border-white'
                          : 'bg-[#0B101B] border-slate-700/80 hover:border-slate-500'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 shrink-0 border border-white/40"
                        style={{ backgroundColor: lp.primary }}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-medium text-slate-200 whitespace-nowrap">
                        {t.liveries[lid]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wing Module Selector */}
            <div>
              <div className="text-[11px] font-pixel text-slate-400 mb-2">{t.wingLabel}</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {WING_ORDER.map((wid) => {
                  const active = config.wing === wid;
                  return (
                    <button
                      key={wid}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, wing: wid })}
                      className={`chamfer-panel-sm text-left p-2.5 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#162235] border-amber-400'
                          : 'bg-[#0B101B] border-slate-700/80 hover:border-slate-500'
                      }`}
                    >
                      <div className="font-pixel text-[10px] text-amber-300">{t.wings[wid].name}</div>
                      <div className="text-[11px] text-slate-300 mt-1">{t.wings[wid].bonus}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Launch CTA */}
        <div className="mt-6 pt-4 border-t border-slate-700/80 flex justify-end gap-3">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onLaunch();
            }}
            className="chamfer-btn px-7 py-3 bg-[#22D3EE] text-[#05070C] font-pixel text-xs md:text-sm font-bold hover:bg-[#67E8F9] cursor-pointer"
          >
            {t.launchFromHangar}
          </button>
        </div>
      </div>
    </div>
  );
}
