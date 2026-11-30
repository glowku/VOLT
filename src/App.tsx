import { useEffect, useRef, useState } from 'react';
import { HangarModal } from './components/HangarModal';
import { HudOverlay } from './components/HudOverlay';
import { ModifierModal } from './components/ModifierModal';
import { GameOverModal, PauseModal } from './components/StatusModals';
import { TitleOverlay } from './components/TitleOverlay';
import { DEFAULT_SHIP_CONFIG } from './game/constants';
import { VoltweaveEngine } from './game/engine';
import { loadSavedLanguage, saveLanguage } from './game/i18n';
import type { HudSnapshot, Language, ModuleId, ShipConfig } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'title',
  phase: 'combat',
  score: 0,
  bestScore: 0,
  isNewRecord: false,
  combo: 0,
  maxCombo: 0,
  comboRatio: 0,
  wave: 1,
  nodesRemaining: 0,
  hp: 3,
  maxHp: 3,
  corruption: 0,
  tetheredCount: 0,
  maxTetherOrbs: 4,
  muted: false,
  ambientEnabled: true,
  upgradeChoices: [],
  equippedModules: {},
  shipConfig: { ...DEFAULT_SHIP_CONFIG },
  defeatReason: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<VoltweaveEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [lang, setLang] = useState<Language>(() => loadSavedLanguage());
  const [hangarOpen, setHangarOpen] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const engine = new VoltweaveEngine(
      canvas,
      (snapshot) => {
        setHud(snapshot);
      },
      lang,
      autostart
    );
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleSelectLang = (nextLang: Language) => {
    setLang(nextLang);
    saveLanguage(nextLang);
    engineRef.current?.setLanguage(nextLang);
  };

  const handleChangeShipConfig = (next: ShipConfig) => {
    engineRef.current?.setShipConfig(next);
  };

  const handleStart = () => {
    setHangarOpen(false);
    engineRef.current?.startNewRun();
  };

  const handleTogglePause = () => engineRef.current?.togglePause();
  const handleReturnTitle = () => engineRef.current?.returnToTitle();
  const handleToggleMute = () => engineRef.current?.toggleMute();
  const handleToggleAmbient = () => engineRef.current?.toggleAmbient();
  const handleSelectUpgrade = (id: ModuleId) => engineRef.current?.selectUpgrade(id);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#05070C]">
      <div className="absolute inset-0">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          className="block w-full h-full cursor-crosshair"
        />
      </div>

      {/* Lightweight CRT scanlines + cabinet bezel vignette */}
      <div className="fixed inset-0 z-10 pointer-events-none crt-overlay" aria-hidden="true" />

      {hud.gameState === 'title' && !hangarOpen && (
        <TitleOverlay
          lang={lang}
          bestScore={hud.bestScore}
          muted={hud.muted}
          onSelectLang={handleSelectLang}
          onOpenHangar={() => setHangarOpen(true)}
          onStart={handleStart}
          onToggleMute={handleToggleMute}
        />
      )}

      {hud.gameState === 'title' && hangarOpen && (
        <HangarModal
          lang={lang}
          config={hud.shipConfig}
          onChangeConfig={handleChangeShipConfig}
          onClose={() => setHangarOpen(false)}
          onLaunch={handleStart}
        />
      )}

      {hud.gameState !== 'title' && (
        <HudOverlay
          lang={lang}
          hud={hud}
          onToggleMute={handleToggleMute}
          onToggleAmbient={handleToggleAmbient}
          onTogglePause={handleTogglePause}
          onRestart={handleStart}
        />
      )}

      {hud.gameState === 'playing' && hud.phase === 'modifier_choice' && (
        <ModifierModal
          lang={lang}
          waveCleared={hud.wave}
          choices={hud.upgradeChoices}
          onSelect={handleSelectUpgrade}
        />
      )}

      {hud.gameState === 'paused' && (
        <PauseModal
          lang={lang}
          hud={hud}
          onResume={handleTogglePause}
          onRestart={handleStart}
          onTitle={handleReturnTitle}
        />
      )}

      {hud.gameState === 'gameover' && (
        <GameOverModal
          lang={lang}
          hud={hud}
          onRestart={handleStart}
          onTitle={handleReturnTitle}
        />
      )}
    </main>
  );
}
