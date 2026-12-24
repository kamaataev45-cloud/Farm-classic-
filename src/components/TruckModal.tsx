import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import {
  formatCoins,
  formatTime,
  ITEM_DEFS,
  ItemType,
  TruckSpeedMode,
  UISnapshot,
} from '../game/types';
import { CoinIcon, ItemSvgIcon, TruckSvgIcon } from './GameIcons';

interface TruckModalProps {
  snap: UISnapshot;
  onClose: () => void;
  onDispatch: (cargo: Partial<Record<ItemType, number>>) => void;
  onChangeSpeedMode: (mode: TruckSpeedMode) => void;
}

export function TruckModal({
  snap,
  onClose,
  onDispatch,
  onChangeSpeedMode,
}: TruckModalProps) {
  const [cargo, setCargo] = useState<Partial<Record<ItemType, number>>>({});

  const warehouseItems = (Object.keys(snap.warehouse) as ItemType[]).filter(
    (k) => (snap.warehouse[k] ?? 0) > 0
  );

  const usedSlots = (Object.keys(cargo) as ItemType[]).reduce(
    (sum, k) => sum + (cargo[k] ?? 0) * ITEM_DEFS[k].size,
    0
  );
  const totalValue = (Object.keys(cargo) as ItemType[]).reduce(
    (sum, k) => sum + (cargo[k] ?? 0) * ITEM_DEFS[k].price,
    0
  );
  const cap = snap.truckCargoCap;
  const isParked = snap.truck.status === 'parked';
  const remain = Math.max(0, snap.truck.tripDuration - snap.truck.tripElapsed);

  const adjust = (type: ItemType, delta: number) => {
    const have = snap.warehouse[type] ?? 0;
    const cur = cargo[type] ?? 0;
    const def = ITEM_DEFS[type];
    if (delta > 0) {
      if (cur >= have) return;
      if (usedSlots + def.size > cap) return;
      setCargo({ ...cargo, [type]: cur + 1 });
    } else if (cur > 0) {
      const next = { ...cargo, [type]: cur - 1 };
      if ((next[type] ?? 0) <= 0) delete next[type];
      setCargo(next);
    }
  };

  const loadAll = () => {
    const next: Partial<Record<ItemType, number>> = {};
    let slots = 0;
    // Prefer higher value per slot first
    const sorted = [...warehouseItems].sort(
      (a, b) => ITEM_DEFS[b].price / ITEM_DEFS[b].size - ITEM_DEFS[a].price / ITEM_DEFS[a].size
    );
    for (const k of sorted) {
      const def = ITEM_DEFS[k];
      const have = snap.warehouse[k] ?? 0;
      let taken = 0;
      while (taken < have && slots + def.size <= cap) {
        taken++;
        slots += def.size;
      }
      if (taken > 0) next[k] = taken;
    }
    setCargo(next);
  };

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
          <div className="flex items-center gap-2">
            <TruckSvgIcon className="w-8 h-6" />
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#4a2b10] leading-none">
                Грузовик · Рынок
              </h2>
              <p className="text-[11px] font-bold text-[#78512a] mt-0.5 tabular-nums">
                Кузов: {usedSlots}/{cap} мест · Рейс {snap.truckTripSeconds} сек
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[#e6cda0] border-2 border-[#8a5624] flex items-center justify-center text-[#4a2b10] active:scale-95"
            aria-label="Закрыть окно грузовика"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Speed mode switcher */}
        <div className="px-3.5 py-2 bg-[#ead5a9]/60 border-b border-[#8a5624]/20 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#5c3614]">Темп поездки:</span>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#d9be8c]">
            <button
              onClick={() => onChangeSpeedMode('real')}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                snap.truckSpeedMode === 'real'
                  ? 'bg-[#6c3e16] text-[#fff6dc]'
                  : 'text-[#523012]'
              }`}
            >
              Реальный
            </button>
            <button
              onClick={() => onChangeSpeedMode('fast')}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                snap.truckSpeedMode === 'fast'
                  ? 'bg-[#1f8a22] text-white'
                  : 'text-[#523012]'
              }`}
            >
              Тест 15 сек
            </button>
          </div>
        </div>

        {/* Truck traveling view vs Loader */}
        {!isParked ? (
          <div className="p-6 text-center space-y-3 safe-bottom">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#f3e1ba] flex items-center justify-center">
              <TruckSvgIcon className="w-12 h-9" />
            </div>
            <h3 className="font-display text-lg font-extrabold text-[#4a2b10]">
              Грузовик в пути на рынок
            </h3>
            <p className="text-sm font-bold text-[#6e4924] tabular-nums">
              Возврат через {formatTime(remain)} · Выручка +{formatCoins(snap.truck.pendingCoins)} монет
            </p>
            <div className="h-3 rounded-full bg-[#dcc495] overflow-hidden border border-[#8a5624]/30">
              <div
                className="h-full bg-[#3eb532] transition-all duration-200"
                style={{
                  width: `${Math.min(100, (snap.truck.tripElapsed / Math.max(1, snap.truck.tripDuration)) * 100)}%`,
                }}
              />
            </div>
            <button
              onClick={onClose}
              className="mt-2 w-full min-h-[48px] rounded-2xl farm-btn-wood font-display font-extrabold text-[#4a2b10]"
            >
              Вернуться на ферму
            </button>
          </div>
        ) : (
          <>
            {/* Quick load controls */}
            {warehouseItems.length > 0 && (
              <div className="px-3.5 pt-2.5 flex gap-2">
                <button
                  onClick={loadAll}
                  className="flex-1 min-h-[38px] rounded-xl farm-btn-wood text-xs font-extrabold text-[#4a2b10]"
                >
                  Загрузить лучшее
                </button>
                <button
                  onClick={() => setCargo({})}
                  className="px-4 min-h-[38px] rounded-xl bg-[#f2e2c2] border border-[#9c6f38]/50 text-xs font-bold text-[#6a4420]"
                >
                  Очистить
                </button>
              </div>
            )}

            {/* Warehouse list */}
            <div className="farm-scroll flex-1 p-3 space-y-2">
              {warehouseItems.length === 0 ? (
                <div className="py-10 text-center text-[#78512a]">
                  <p className="font-display font-bold text-base">Склад пока пуст</p>
                  <p className="text-xs mt-1">Собирайте яйца, товары и пойманных медведей на поле.</p>
                </div>
              ) : (
                warehouseItems.map((type) => {
                  const def = ITEM_DEFS[type];
                  const have = snap.warehouse[type] ?? 0;
                  const sel = cargo[type] ?? 0;
                  const canAdd = sel < have && usedSlots + def.size <= cap;
                  return (
                    <div
                      key={type}
                      className="flex items-center gap-2.5 p-2 rounded-2xl bg-[#fffaf0] border border-[#c69c65]/55"
                    >
                      <div className="w-11 h-11 rounded-xl bg-[#f3e4c3] flex items-center justify-center shrink-0">
                        <ItemSvgIcon type={type} className="w-8 h-8" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-display font-bold text-sm text-[#3f240c] truncate">
                          {def.name}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-bold text-[#78512a] tabular-nums">
                          <span className="flex items-center gap-0.5 text-[#9a5c0c]">
                            <CoinIcon className="w-3.5 h-3.5" />
                            {formatCoins(def.price)}
                          </span>
                          <span>·</span>
                          <span>Размер {def.size}</span>
                          <span>·</span>
                          <span>Есть {have}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => adjust(type, -1)}
                          disabled={sel <= 0}
                          className="w-9 h-9 rounded-xl bg-[#efe0bf] border border-[#8a5624]/45 flex items-center justify-center text-[#4a2b10] disabled:opacity-40 active:scale-95"
                          aria-label="Убрать"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-6 text-center font-display font-extrabold text-sm text-[#3f240c] tabular-nums">
                          {sel}
                        </span>
                        <button
                          onClick={() => adjust(type, 1)}
                          disabled={!canAdd}
                          className="w-9 h-9 rounded-xl bg-[#5cd64e] border border-[#1d6418] flex items-center justify-center text-white disabled:opacity-40 active:scale-95"
                          aria-label="Добавить"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer dispatch bar */}
            <div className="p-3.5 pt-2.5 border-t border-[#8a5624]/25 bg-[#f2e2bf] safe-bottom">
              <div className="flex items-center justify-between mb-2.5 text-sm font-extrabold text-[#4a2b10] tabular-nums">
                <span>Итого к получению:</span>
                <span className="flex items-center gap-1 text-base text-[#8a4f0a]">
                  <CoinIcon className="w-4 h-4" />
                  {formatCoins(totalValue)}
                </span>
              </div>
              <button
                onClick={() => {
                  if (usedSlots > 0) {
                    onDispatch(cargo);
                    onClose();
                  }
                }}
                disabled={usedSlots <= 0}
                className={`w-full min-h-[50px] rounded-2xl font-display font-extrabold text-base ${
                  usedSlots > 0
                    ? 'farm-btn-green text-white'
                    : 'farm-btn-wood-disabled text-[#4a4339]'
                }`}
              >
                Отправить грузовик ({snap.truckTripSeconds} сек)
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
