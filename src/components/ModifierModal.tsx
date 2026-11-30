import { RARITY_COLORS } from '../game/constants';
import { TRANSLATIONS } from '../game/i18n';
import type { Language, ModuleChoiceItem, ModuleId } from '../game/types';
import { ModuleIcon } from './ModuleIcon';

interface ModifierModalProps {
  lang: Language;
  waveCleared: number;
  choices: ModuleChoiceItem[];
  onSelect: (id: ModuleId) => void;
}

const ROMAN = ['', 'I', 'II', 'III'];

export function ModifierModal({ lang, waveCleared, choices, onSelect }: ModifierModalProps) {
  const t = TRANSLATIONS[lang];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#05070C]/86"
      role="dialog"
      aria-label={t.evoHeader}
    >
      <div className="w-full max-w-4xl chamfer-panel p-6 md:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-700/80 pb-4">
          <div>
            <div className="text-[11px] font-pixel text-cyan-300">
              {t.wave} {waveCleared} · {t.evoHeader}
            </div>
            <h2 className="font-pixel text-xl md:text-2xl text-[#F2F5FA] mt-1.5">{t.evoTitle}</h2>
          </div>
          <span className="text-[11px] font-pixel text-amber-300">{t.evoHint}</span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {choices.map((item, idx) => {
            const rCol = RARITY_COLORS[item.rarity];
            const mText = t.modules[item.id];
            const desc =
              item.nextLevel === 1
                ? mText.lv1
                : item.nextLevel === 2
                  ? mText.lv2
                  : mText.evoDesc;
            const title = item.isEvolution ? mText.evoName : mText.name;

            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelect(item.id);
                }}
                style={{ borderColor: rCol.border }}
                className="group chamfer-panel-sm flex flex-col justify-between text-left bg-[#080C15] border-2 hover:bg-[#101828] p-4 transition-colors cursor-pointer"
              >
                <div>
                  {/* Rarity & Level Banner */}
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
                    <span
                      className="px-2 py-0.5 text-[10px] font-pixel"
                      style={{ backgroundColor: rCol.badge, color: rCol.text }}
                    >
                      {item.isEvolution ? t.evoBadgeMax : t.rarities[item.rarity]}
                    </span>
                    <span className="font-pixel text-xs text-slate-200">
                      LV.{ROMAN[item.nextLevel]}
                    </span>
                  </div>

                  {/* Icon + Title */}
                  <div className="mt-3.5 flex items-center gap-3">
                    <ModuleIcon id={item.id} rarity={item.rarity} size={42} />
                    <div>
                      {item.isEvolution && (
                        <div className="text-[10px] font-pixel text-slate-400">{mText.name}</div>
                      )}
                      <h3
                        className="font-pixel text-sm leading-snug group-hover:underline"
                        style={{ color: item.isEvolution ? '#F9A8D4' : '#F2F5FA' }}
                      >
                        {title}
                      </h3>
                    </div>
                  </div>

                  <p className="mt-3 text-xs md:text-sm text-slate-200 leading-relaxed">
                    {desc}
                  </p>
                </div>

                <div
                  className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] font-pixel"
                  style={{ color: rCol.text }}
                >
                  <span>{t.evoInstall}</span>
                  <span>[{idx + 1}]</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
