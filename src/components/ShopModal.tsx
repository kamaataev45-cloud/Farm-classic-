import { useState } from 'react';
import { X } from 'lucide-react';
import {
  ANIMAL_DEFS,
  AnimalType,
  BONUS_DEFS,
  BonusId,
  formatCoins,
  UISnapshot,
  UPGRADE_DEFS,
  UpgradeId,
} from '../game/types';
import { AnimalSvgIcon, BonusSvgIcon, CoinIcon, UpgradeSvgIcon } from './GameIcons';

interface ShopModalProps {
  snap: UISnapshot;
  onClose: () => void;
  onBuyAnimal: (type: AnimalType) => void;
  onBuyBonus: (id: BonusId) => void;
  onBuyUpgrade: (id: UpgradeId) => void;
}

type ShopTab = 'animals' | 'bonuses' | 'upgrades';

const ANIMAL_ORDER: AnimalType[] = ['chicken', 'pig', 'cow', 'ostrich', 'cat', 'dog'];
const BONUS_ORDER: BonusId[] = ['fertilizer', 'super_feed', 'repair_kit'];
const UPGRADE_ORDER: UpgradeId[] = ['warehouse', 'truck_speed', 'truck_cargo', 'well', 'factories'];

export function ShopModal({
  snap,
  onClose,
  onBuyAnimal,
  onBuyBonus,
  onBuyUpgrade,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('animals');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="farm-wood-panel w-full sm:max-w-md max-h-[84dvh] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5 border-b border-[#8a5624]/25">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-xl font-extrabold text-[#4a2b10]">Магазин</h2>
            <span className="flex items-center gap-1 text-sm font-extrabold text-[#8a4f0a] tabular-nums">
              <CoinIcon className="w-4 h-4" />
              {formatCoins(snap.coins)}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[#e6cda0] border-2 border-[#8a5624] flex items-center justify-center text-[#4a2b10] active:scale-95"
            aria-label="Закрыть магазин"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1.5 px-3 py-2.5 bg-[#ead5a9]/60 border-b border-[#8a5624]/20">
          {([
            ['animals', 'Животные'],
            ['bonuses', 'Бонусы'],
            ['upgrades', 'Улучшения'],
          ] as [ShopTab, string][]).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`min-h-[40px] rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap ${
                tab === id
                  ? 'bg-[#6c3e16] text-[#fff6dc] shadow-sm'
                  : 'bg-[#f8eccf] text-[#5c3614] border border-[#b48349]/45'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="farm-scroll flex-1 p-3 space-y-2.5 safe-bottom">
          {tab === 'animals' &&
            ANIMAL_ORDER.map((type) => {
              const def = ANIMAL_DEFS[type];
              const affordable = snap.coins >= def.cost;
              const count = snap.animalCounts[type];
              return (
                <div
                  key={type}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#fffaf0] border border-[#c69c65]/55"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#f3e4c3] flex items-center justify-center shrink-0">
                    <AnimalSvgIcon type={type} className="w-10 h-10" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display font-bold text-[#3f240c] text-sm truncate">
                        {def.name}
                      </span>
                      <span className="text-[11px] font-bold text-[#7c532c] tabular-nums">
                        ×{count}
                      </span>
                    </div>
                    <p className="text-xs text-[#6f4b29] leading-tight mt-0.5">{def.description}</p>
                  </div>
                  <button
                    onClick={() => onBuyAnimal(type)}
                    className={`min-w-[84px] min-h-[44px] px-3 rounded-xl flex items-center justify-center gap-1 font-display font-extrabold text-xs shrink-0 tabular-nums ${
                      affordable
                        ? 'farm-btn-green text-white'
                        : 'farm-btn-wood-disabled text-[#4a4339]'
                    }`}
                  >
                    <CoinIcon className="w-3.5 h-3.5" />
                    {formatCoins(def.cost)}
                  </button>
                </div>
              );
            })}

          {tab === 'bonuses' &&
            BONUS_ORDER.map((id) => {
              const def = BONUS_DEFS[id];
              const affordable = snap.coins >= def.cost;
              const activeSec = Math.ceil(snap.bonuses[id]);
              return (
                <div
                  key={id}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#fffaf0] border border-[#c69c65]/55"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#e6f5df] flex items-center justify-center shrink-0">
                    <BonusSvgIcon id={id} className="w-9 h-9" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display font-bold text-[#3f240c] text-sm">
                        {def.name}
                      </span>
                      {activeSec > 0 && (
                        <span className="text-[11px] font-extrabold text-[#15803d] tabular-nums">
                          {activeSec}с
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6f4b29] leading-tight mt-0.5">{def.description}</p>
                  </div>
                  <button
                    onClick={() => onBuyBonus(id)}
                    className={`min-w-[80px] min-h-[44px] px-3 rounded-xl flex items-center justify-center gap-1 font-display font-extrabold text-xs shrink-0 tabular-nums ${
                      affordable
                        ? 'farm-btn-amber text-[#3d2104]'
                        : 'farm-btn-wood-disabled text-[#4a4339]'
                    }`}
                  >
                    <CoinIcon className="w-3.5 h-3.5" />
                    {def.cost}
                  </button>
                </div>
              );
            })}

          {tab === 'upgrades' &&
            UPGRADE_ORDER.map((id) => {
              const def = UPGRADE_DEFS[id];
              const lvl = snap.upgrades[id];
              const maxed = lvl >= def.maxLevel;
              const cost = maxed ? 0 : def.costs[lvl];
              const affordable = !maxed && snap.coins >= cost;
              return (
                <div
                  key={id}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#fffaf0] border border-[#c69c65]/55"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#efe2c4] flex items-center justify-center shrink-0">
                    <UpgradeSvgIcon id={id} className="w-8 h-8" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display font-bold text-[#3f240c] text-sm truncate">
                        {def.name}
                      </span>
                      <span className="text-[11px] font-bold text-[#7c532c] tabular-nums">
                        ур. {lvl}/{def.maxLevel}
                      </span>
                    </div>
                    <p className="text-xs text-[#6f4b29] leading-tight mt-0.5">
                      {maxed ? `Максимум: ${def.values[lvl]}` : `${def.values[lvl]} → ${def.values[lvl + 1]}`}
                    </p>
                    <div className="flex gap-1 mt-1.5">
                      {Array.from({ length: def.maxLevel }).map((_, i) => (
                        <div
                          key={i}
                          className={`h-1.5 flex-1 rounded-full ${
                            i < lvl ? 'bg-[#3aa92b]' : 'bg-[#d9c39b]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => !maxed && onBuyUpgrade(id)}
                    disabled={maxed}
                    className={`min-w-[84px] min-h-[44px] px-3 rounded-xl flex items-center justify-center gap-1 font-display font-extrabold text-xs shrink-0 tabular-nums ${
                      maxed
                        ? 'bg-[#d9ead3] border-2 border-[#4d9342] text-[#276020]'
                        : affordable
                          ? 'farm-btn-green text-white'
                          : 'farm-btn-wood-disabled text-[#4a4339]'
                    }`}
                  >
                    {maxed ? (
                      'МАКС'
                    ) : (
                      <>
                        <CoinIcon className="w-3.5 h-3.5" />
                        {formatCoins(cost)}
                      </>
                    )}
                  </button>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
