import { Lock, Play, RotateCcw, Star, Volume2, VolumeX, X, Home } from 'lucide-react';
import {
  formatCoins,
  formatTime,
  LEVEL_DEFS,
  TruckSpeedMode,
  UISnapshot,
} from '../game/types';

interface LevelSelectProps {
  snap: UISnapshot;
  onSelect: (levelId: number) => void;
  onClose: () => void;
}

export function LevelSelectModal({ snap, onSelect, onClose }: LevelSelectProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="farm-wood-panel w-full max-w-md max-h-[84dvh] rounded-3xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#8a5624]/25">
          <h2 className="font-display text-xl font-extrabold text-[#4a2b10]">Выбор уровня</h2>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[#e6cda0] border-2 border-[#8a5624] flex items-center justify-center text-[#4a2b10]"
            aria-label="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="farm-scroll p-3.5 space-y-2.5">
          {LEVEL_DEFS.map((lvl) => {
            const locked = lvl.id > snap.unlockedLevel;
            const stars = snap.levelStars[lvl.id] ?? 0;
            return (
              <button
                key={lvl.id}
                onClick={() => !locked && onSelect(lvl.id)}
                disabled={locked}
                className={`w-full text-left p-3 rounded-2xl flex items-center gap-3 transition-transform active:scale-[0.99] ${
                  locked
                    ? 'bg-[#dfd5c1] border-2 border-[#a89b84] opacity-70'
                    : 'bg-[#fffaf0] border-2 border-[#b48349] shadow-sm'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center font-display font-extrabold text-lg shrink-0 ${
                    locked
                      ? 'bg-[#beb29b] text-[#5e5445]'
                      : 'bg-[#5cd64e] text-white border-2 border-[#1d6418]'
                  }`}
                >
                  {locked ? <Lock className="w-5 h-5" /> : lvl.id}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-display font-bold text-sm text-[#3f240c] truncate">
                    {lvl.name}
                  </div>
                  <div className="text-xs text-[#6f4b29] truncate mt-0.5">{lvl.subtitle}</div>
                  <div className="flex items-center gap-1 mt-1">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= stars
                            ? 'fill-[#facc15] text-[#a16207]'
                            : 'text-[#cdb58d]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                {!locked && <Play className="w-5 h-5 text-[#2f9f28] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps {
  snap: UISnapshot;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onToggleSound: () => void;
  onChangeSpeedMode: (mode: TruckSpeedMode) => void;
}

export function PauseModal({
  snap,
  onResume,
  onRestart,
  onHome,
  onToggleSound,
  onChangeSpeedMode,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4">
      <div className="farm-wood-panel w-full max-w-xs rounded-3xl p-5 space-y-3.5">
        <div className="text-center">
          <h2 className="font-display text-2xl font-extrabold text-[#4a2b10]">Пауза</h2>
          <p className="text-xs font-bold text-[#78512a] mt-1 tabular-nums">
            {snap.mode === 'campaign' ? `Уровень ${snap.levelId}` : 'Бесконечный режим'} · {formatTime(snap.elapsed)}
          </p>
        </div>

        {/* Speed toggle */}
        <div className="p-2.5 rounded-2xl bg-[#efe0be] border border-[#b48349]/45">
          <div className="text-[11px] font-bold text-[#5c3614] text-center mb-1.5">
            Темп поездки грузовика
          </div>
          <div className="grid grid-cols-2 gap-1">
            <button
              onClick={() => onChangeSpeedMode('real')}
              className={`min-h-[36px] rounded-xl text-xs font-extrabold ${
                snap.truckSpeedMode === 'real'
                  ? 'bg-[#6c3e16] text-[#fff6dc]'
                  : 'bg-[#fdf4df] text-[#523012]'
              }`}
            >
              Реальный
            </button>
            <button
              onClick={() => onChangeSpeedMode('fast')}
              className={`min-h-[36px] rounded-xl text-xs font-extrabold ${
                snap.truckSpeedMode === 'fast'
                  ? 'bg-[#1f8a22] text-white'
                  : 'bg-[#fdf4df] text-[#523012]'
              }`}
            >
              Быстрый 15с
            </button>
          </div>
        </div>

        <button
          onClick={onToggleSound}
          className="w-full min-h-[46px] rounded-2xl farm-btn-wood font-display font-bold text-sm text-[#4a2b10] flex items-center justify-center gap-2"
        >
          {snap.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          {snap.soundEnabled ? 'Звук включён' : 'Звук выключен'}
        </button>

        <button
          onClick={onResume}
          className="w-full min-h-[50px] rounded-2xl farm-btn-green font-display font-extrabold text-base text-white flex items-center justify-center gap-2"
        >
          <Play className="w-5 h-5 fill-white" />
          Продолжить
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onRestart}
            className="min-h-[46px] rounded-2xl farm-btn-amber font-display font-bold text-sm text-[#3d2104] flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            Заново
          </button>
          <button
            onClick={onHome}
            className="min-h-[46px] rounded-2xl farm-btn-wood font-display font-bold text-sm text-[#4a2b10] flex items-center justify-center gap-1.5"
          >
            <Home className="w-4 h-4" />
            В меню
          </button>
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  snap: UISnapshot;
  onNext: () => void;
  onReplay: () => void;
  onHome: () => void;
}

export function VictoryModal({ snap, onNext, onReplay, onHome }: VictoryModalProps) {
  const hasNext = snap.levelId < LEVEL_DEFS.length;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4">
      <div className="farm-wood-panel w-full max-w-xs rounded-3xl p-5 text-center space-y-4">
        <h2 className="font-display text-2xl font-extrabold text-[#2e7c24]">
          Уровень пройден!
        </h2>

        <div className="flex items-center justify-center gap-2">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`w-10 h-10 transition-transform ${
                s <= snap.lastStars
                  ? 'fill-[#facc15] text-[#a16207] scale-110'
                  : 'text-[#cdb58d]'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-[#fffaf0] border border-[#c69c65]/55 text-xs font-bold text-[#6e4924] tabular-nums">
          <div>
            <div className="text-[#92693f]">Время</div>
            <div className="text-base font-display font-extrabold text-[#3f240c]">
              {formatTime(snap.elapsed)}
            </div>
          </div>
          <div>
            <div className="text-[#92693f]">Заработано</div>
            <div className="text-base font-display font-extrabold text-[#8a4f0a]">
              {formatCoins(snap.totalEarned)}
            </div>
          </div>
        </div>

        {hasNext ? (
          <button
            onClick={onNext}
            className="w-full min-h-[50px] rounded-2xl farm-btn-green font-display font-extrabold text-base text-white"
          >
            Следующий уровень
          </button>
        ) : (
          <button
            onClick={onHome}
            className="w-full min-h-[50px] rounded-2xl farm-btn-green font-display font-extrabold text-base text-white"
          >
            Все уровни пройдены!
          </button>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onReplay}
            className="min-h-[44px] rounded-2xl farm-btn-wood font-display font-bold text-sm text-[#4a2b10]"
          >
            Ещё раз
          </button>
          <button
            onClick={onHome}
            className="min-h-[44px] rounded-2xl farm-btn-wood font-display font-bold text-sm text-[#4a2b10]"
          >
            В меню
          </button>
        </div>
      </div>
    </div>
  );
}
