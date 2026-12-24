import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Infinity as InfinityIcon,
  Pause,
  Play,
  ShoppingBag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FarmEngine } from './game/engine';
import {
  ANIMAL_DEFS,
  AnimalType,
  formatCoins,
  formatShortCoins,
  formatTime,
  UISnapshot,
} from './game/types';
import { AnimalSvgIcon, CoinIcon, TruckSvgIcon } from './components/GameIcons';
import { ShopModal } from './components/ShopModal';
import { TruckModal } from './components/TruckModal';
import { LevelSelectModal, PauseModal, VictoryModal } from './components/GameModals';

const DOCK_ANIMALS: AnimalType[] = ['chicken', 'pig', 'cow', 'ostrich'];

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FarmEngine | null>(null);
  const [snap, setSnap] = useState<UISnapshot | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [truckOpen, setTruckOpen] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new FarmEngine(
      canvas,
      (next) => setSnap(next),
      () => {
        setTruckOpen(true);
        engineRef.current?.setScreen('PAUSED');
      }
    );
    engineRef.current = engine;
    engine.start();

    const ro = new ResizeObserver(() => engine.resize());
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const onResize = () => engine.resize();
    const onGesture = (e: Event) => e.preventDefault();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    document.addEventListener('gesturestart', onGesture, { passive: false });

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      document.removeEventListener('gesturestart', onGesture);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const openShop = () => {
    setShopOpen(true);
    engineRef.current?.setScreen('PAUSED');
  };

  const closeShop = () => {
    setShopOpen(false);
    engineRef.current?.setScreen('PLAYING');
  };

  const openTruck = () => {
    setTruckOpen(true);
    engineRef.current?.setScreen('PAUSED');
  };

  const closeTruck = () => {
    setTruckOpen(false);
    engineRef.current?.setScreen('PLAYING');
  };

  const isPlayingHud =
    snap && (snap.screen === 'PLAYING' || snap.screen === 'PAUSED' || shopOpen || truckOpen);

  const truckAway = snap && snap.truck.status !== 'parked';
  const truckRemain = snap
    ? Math.max(0, snap.truck.tripDuration - snap.truck.tripElapsed)
    : 0;

  return (
    <div className="fixed inset-0 w-full h-full flex flex-col overflow-hidden bg-[#3d90d9] select-none">
      {/* Top HUD Bar (shown during gameplay) */}
      {isPlayingHud && snap && (
        <header className="farm-hud-bar safe-top safe-x shrink-0 z-20 px-2 pb-1.5">
          <div className="flex items-center justify-between gap-1.5 min-h-[42px]">
            {/* Coins + Mode / Timer */}
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex items-center gap-1 bg-[#2a1809]/80 border border-[#b48349]/60 rounded-xl px-2 py-1 shrink-0">
                <CoinIcon className="w-4 h-4 shrink-0" />
                <span className="font-display font-extrabold text-sm text-[#ffe066] tabular-nums leading-none">
                  {formatCoins(snap.coins)}
                </span>
              </div>
              <div className="min-w-0 leading-tight">
                <div className="font-display font-extrabold text-[11px] text-[#fff6dc] truncate">
                  {snap.mode === 'campaign' ? `Ур. ${snap.levelId}` : 'Песочница'}
                </div>
                <div className="text-[11px] font-bold text-[#e7cda0] tabular-nums leading-none">
                  {formatTime(snap.elapsed)}
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={openShop}
                className="min-h-[40px] px-2.5 rounded-xl farm-btn-amber flex items-center gap-1 text-[#3d2104] font-display font-extrabold text-xs"
                aria-label="Открыть магазин"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="hidden min-[380px]:inline whitespace-nowrap">Магазин</span>
              </button>
              <button
                onClick={() => engineRef.current?.toggleSound()}
                className="w-10 h-10 rounded-xl farm-btn-wood flex items-center justify-center text-[#4a2b10]"
                aria-label="Звук"
              >
                {snap.soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#9a3b2e]" />
                )}
              </button>
              <button
                onClick={() => {
                  if (shopOpen) closeShop();
                  else if (truckOpen) closeTruck();
                  else engineRef.current?.togglePause();
                }}
                className="w-10 h-10 rounded-xl farm-btn-wood flex items-center justify-center text-[#4a2b10]"
                aria-label="Пауза"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Slim Goals / Bonuses text line */}
          {(snap.goals.length > 0 ||
            snap.bonuses.fertilizer > 0 ||
            snap.bonuses.super_feed > 0 ||
            snap.bonuses.repair_kit > 0) && (
            <div className="flex items-center justify-center flex-wrap gap-x-2.5 gap-y-0.5 pt-1 text-[11px] font-extrabold text-[#fff4d4] tabular-nums">
              {snap.goals.map((g, i) => (
                <span
                  key={i}
                  className={`inline-flex items-center gap-0.5 ${
                    g.done ? 'text-[#86efac]' : 'text-[#fff4d4]'
                  }`}
                >
                  {g.done && <Check className="w-3 h-3 stroke-[3]" />}
                  <span>
                    {g.label}: {formatShortCoins(g.current)}/{formatShortCoins(g.target)}
                  </span>
                </span>
              ))}
              {snap.bonuses.fertilizer > 0 && (
                <span className="text-[#86efac]">
                  Удобр. {Math.ceil(snap.bonuses.fertilizer)}с
                </span>
              )}
              {snap.bonuses.super_feed > 0 && (
                <span className="text-[#fde047]">
                  Корм {Math.ceil(snap.bonuses.super_feed)}с
                </span>
              )}
              {snap.bonuses.repair_kit > 0 && (
                <span className="text-[#7dd3fc]">
                  Заводы {Math.ceil(snap.bonuses.repair_kit)}с
                </span>
              )}
            </div>
          )}
        </header>
      )}

      {/* Main Live 2D Farm Canvas */}
      <main className="relative flex-1 min-h-0 w-full overflow-hidden">
        <canvas ref={canvasRef} className="game-canvas w-full h-full" />

        {/* Subtle non-blocking toast message */}
        {snap?.toast && snap.screen !== 'TITLE' && (
          <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-[60] max-w-[92%] px-3.5 py-1.5 rounded-xl bg-[#2a1809]/92 border border-[#d69f4c] text-[#fff6dc] font-display font-bold text-xs text-center shadow-lg truncate">
            {snap.toast}
          </div>
        )}

        {/* Title Screen Overlay over living farm canvas */}
        {snap && snap.screen === 'TITLE' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-between safe-top safe-bottom safe-x px-5 py-6 bg-gradient-to-b from-[#1e4b7a]/45 via-transparent to-[#1d3b12]/65">
            <div className="w-full flex justify-end">
              <button
                onClick={() => engineRef.current?.toggleSound()}
                className="w-11 h-11 rounded-2xl farm-btn-wood flex items-center justify-center text-[#4a2b10]"
                aria-label="Переключить звук"
              >
                {snap.soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>
            </div>

            <div className="flex flex-col items-center text-center">
              <h1
                className="font-display font-black text-[#fff7d6] text-4xl sm:text-5xl leading-tight tracking-tight"
                style={{
                  textShadow:
                    '0 4px 0 #5a3210, 0 8px 20px rgba(32,16,4,0.45)',
                  textWrap: 'balance',
                }}
              >
                Ферма 2: Классика
              </h1>
              <p
                className="mt-2 font-bold text-sm sm:text-base text-[#fffdf5] max-w-xs"
                style={{ textShadow: '0 2px 6px rgba(15,35,8,0.85)' }}
              >
                Выращивай траву, корми животных, лови медведей и вози товары на рынок
              </p>
            </div>

            <div className="w-full max-w-xs space-y-2.5">
              <button
                onClick={() => engineRef.current?.setScreen('LEVEL_SELECT')}
                className="w-full min-h-[56px] rounded-2xl farm-btn-green font-display font-extrabold text-xl text-white flex items-center justify-center gap-2"
              >
                <Play className="w-6 h-6 fill-white" />
                Играть
              </button>

              <button
                onClick={() =>
                  engineRef.current?.startEndless(snap.hasEndlessSave)
                }
                className="w-full min-h-[50px] rounded-2xl farm-btn-amber font-display font-extrabold text-base text-[#3d2104] flex items-center justify-center gap-2"
              >
                <InfinityIcon className="w-5 h-5" />
                {snap.hasEndlessSave
                  ? 'Продолжить песочницу'
                  : 'Бесконечный режим'}
              </button>

              {snap.hasEndlessSave && (
                <button
                  onClick={() => engineRef.current?.startEndless(false)}
                  className="w-full min-h-[38px] rounded-xl bg-[#2a1809]/65 border border-[#f5d89e]/50 text-[#fff6dc] font-bold text-xs"
                >
                  Начать песочницу заново
                </button>
              )}

              {/* Truck tempo toggle on start screen */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#2a1809]/72 border border-[#d4a460]/55 text-[#fff6dc]">
                <span className="text-[11px] font-bold whitespace-nowrap">Темп грузовика:</span>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/30">
                  <button
                    onClick={() => engineRef.current?.setTruckSpeedMode('real')}
                    className={`px-2 py-1 rounded-md text-[11px] font-extrabold whitespace-nowrap ${
                      snap.truckSpeedMode === 'real'
                        ? 'bg-[#e6a438] text-[#2e1804]'
                        : 'text-[#e9d9b7]'
                    }`}
                  >
                    Реальный
                  </button>
                  <button
                    onClick={() => engineRef.current?.setTruckSpeedMode('fast')}
                    className={`px-2 py-1 rounded-md text-[11px] font-extrabold whitespace-nowrap ${
                      snap.truckSpeedMode === 'fast'
                        ? 'bg-[#4ade80] text-[#113d15]'
                        : 'text-[#e9d9b7]'
                    }`}
                  >
                    Тест 15с
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Quick-Action Dock */}
      {isPlayingHud && snap && (
        <nav className="farm-dock-bar safe-bottom safe-x shrink-0 z-20 px-1.5 pt-1.5">
          <div className="grid grid-cols-[1fr_1fr_1fr_1fr_1.35fr] gap-1.5">
            {DOCK_ANIMALS.map((type) => {
              const def = ANIMAL_DEFS[type];
              const affordable = snap.coins >= def.cost;
              return (
                <button
                  key={type}
                  onClick={() => engineRef.current?.buyAnimal(type)}
                  className={`min-h-[54px] rounded-xl flex flex-col items-center justify-center px-1 py-1 leading-none ${
                    affordable
                      ? 'farm-btn-wood text-[#3f240c]'
                      : 'farm-btn-wood-disabled text-[#4d463c]'
                  }`}
                >
                  <AnimalSvgIcon type={type} className="w-7 h-7" />
                  <span className="font-display font-extrabold text-[10px] mt-0.5 tabular-nums whitespace-nowrap">
                    {formatShortCoins(def.cost)}
                  </span>
                </button>
              );
            })}

            <button
              onClick={openTruck}
              className={`min-h-[54px] rounded-xl flex flex-col items-center justify-center px-1.5 py-1 leading-none text-[#3d2104] ${
                truckAway ? 'farm-btn-green text-white' : 'farm-btn-amber'
              }`}
            >
              <TruckSvgIcon className="w-8 h-5" />
              <span className="font-display font-extrabold text-[11px] mt-1 tabular-nums whitespace-nowrap">
                {truckAway ? formatTime(truckRemain) : `Рынок`}
              </span>
            </button>
          </div>
        </nav>
      )}

      {/* Modals */}
      {snap && snap.screen === 'LEVEL_SELECT' && (
        <LevelSelectModal
          snap={snap}
          onSelect={(id) => engineRef.current?.startCampaignLevel(id)}
          onClose={() => engineRef.current?.setScreen('TITLE')}
        />
      )}

      {snap && shopOpen && (
        <ShopModal
          snap={snap}
          onClose={closeShop}
          onBuyAnimal={(t) => engineRef.current?.buyAnimal(t)}
          onBuyBonus={(id) => engineRef.current?.buyBonus(id)}
          onBuyUpgrade={(id) => engineRef.current?.buyUpgrade(id)}
        />
      )}

      {snap && truckOpen && (
        <TruckModal
          snap={snap}
          onClose={closeTruck}
          onDispatch={(c) => engineRef.current?.dispatchTruck(c)}
          onChangeSpeedMode={(m) => engineRef.current?.setTruckSpeedMode(m)}
        />
      )}

      {snap && snap.screen === 'PAUSED' && !shopOpen && !truckOpen && (
        <PauseModal
          snap={snap}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.restartCurrent()}
          onHome={() => engineRef.current?.goToTitle()}
          onToggleSound={() => engineRef.current?.toggleSound()}
          onChangeSpeedMode={(m) => engineRef.current?.setTruckSpeedMode(m)}
        />
      )}

      {snap && snap.screen === 'VICTORY' && (
        <VictoryModal
          snap={snap}
          onNext={() => engineRef.current?.startCampaignLevel(snap.levelId + 1)}
          onReplay={() => engineRef.current?.restartCurrent()}
          onHome={() => engineRef.current?.goToTitle()}
        />
      )}
    </div>
  );
}

export default App;
