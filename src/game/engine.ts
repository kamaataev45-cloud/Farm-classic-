import { sound } from './sound';
import {
  computeWorldLayout,
  drawAnimal,
  drawBackground,
  drawBear,
  drawFactory,
  drawGrass,
  drawGroundItem,
  drawTruck,
  drawWarehouse,
  drawWell,
  WorldLayout,
} from './sprites';
import {
  ANIMAL_DEFS,
  AnimalEntity,
  AnimalType,
  BEAR_DEFS,
  BearEntity,
  BearType,
  BONUS_DEFS,
  BonusId,
  DEFAULT_UPGRADES,
  FACTORY_DEFS,
  FACTORY_ORDER,
  FactoryId,
  FactoryState,
  FloatingText,
  GameMode,
  GameScreen,
  GrassPatch,
  GroundItem,
  ITEM_DEFS,
  ItemType,
  LEVEL_DEFS,
  Particle,
  SAVE_KEY,
  SaveData,
  TruckSpeedMode,
  TruckState,
  UISnapshot,
  UPGRADE_DEFS,
  UPGRADE_VALUES,
  UpgradeId,
  UpgradesState,
} from './types';

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function dist(x1: number, y1: number, x2: number, y2: number) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function randRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) throw new Error('empty');
    const p = JSON.parse(raw) as Partial<SaveData>;
    return {
      unlockedLevel: clamp(p.unlockedLevel ?? 1, 1, LEVEL_DEFS.length),
      levelStars: p.levelStars ?? {},
      upgrades: { ...DEFAULT_UPGRADES, ...(p.upgrades ?? {}) },
      soundEnabled: p.soundEnabled ?? true,
      truckSpeedMode: p.truckSpeedMode === 'fast' ? 'fast' : 'real',
      endlessBestCoins: p.endlessBestCoins ?? 0,
      endlessSnapshot: p.endlessSnapshot,
    };
  } catch {
    return {
      unlockedLevel: 1,
      levelStars: {},
      upgrades: { ...DEFAULT_UPGRADES },
      soundEnabled: true,
      truckSpeedMode: 'real',
      endlessBestCoins: 0,
    };
  }
}

export class FarmEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: (snap: UISnapshot) => void;
  private onOpenTruck: () => void;

  private rafId: number | null = null;
  private lastTs = 0;
  private worldTime = 0;
  private snapTimer = 0;
  private saveTimer = 0;
  private layout: WorldLayout;

  private saveData: SaveData;
  private screen: GameScreen = 'TITLE';
  private mode: GameMode = 'campaign';
  private levelId = 1;

  private nextId = 1;
  private coins = 180;
  private totalEarned = 0;
  private elapsed = 0;
  private water = 5;
  private warehouse: Partial<Record<ItemType, number>> = {};
  private itemsProduced: Partial<Record<ItemType, number>> = {};
  private bearsCaught = 0;
  private lastStars = 0;

  private grass: GrassPatch[] = [];
  private animals: AnimalEntity[] = [];
  private bears: BearEntity[] = [];
  private items: GroundItem[] = [];
  private factories: Record<FactoryId, FactoryState>;
  private truck: TruckState;
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private bonuses: Record<BonusId, number> = {
    fertilizer: 0,
    super_feed: 0,
    repair_kit: 0,
  };

  private bearSpawnTimer = 26;
  private shakeTime = 0;
  private shakeMag = 0;
  private toast: string | null = null;
  private toastTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    onSnapshot: (snap: UISnapshot) => void,
    onOpenTruck: () => void
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.onSnapshot = onSnapshot;
    this.onOpenTruck = onOpenTruck;

    this.saveData = loadSave();
    sound.enabled = this.saveData.soundEnabled;

    this.layout = computeWorldLayout(canvas.clientWidth || 390, canvas.clientHeight || 680);
    this.factories = this.createInitialFactories();
    this.truck = this.createInitialTruck();

    this.seedTitleDemo();
    this.bindEvents();
    this.resize();
    this.emitSnapshot();
  }

  private createInitialFactories(): Record<FactoryId, FactoryState> {
    const out = {} as Record<FactoryId, FactoryState>;
    FACTORY_ORDER.forEach((fid) => {
      out[fid] = {
        id: fid,
        active: false,
        progress: 0,
        elapsed: 0,
        duration: FACTORY_DEFS[fid].duration,
        smokeTimer: 0,
        bounce: 0,
      };
    });
    return out;
  }

  private createInitialTruck(): TruckState {
    return {
      status: 'parked',
      x: 0,
      tripElapsed: 0,
      tripDuration: this.getTruckTripDuration(),
      cargo: {},
      pendingCoins: 0,
      wheelAngle: 0,
      dustTimer: 0,
    };
  }

  private seedTitleDemo() {
    this.grass = [];
    this.animals = [];
    this.bears = [];
    this.items = [];
    this.particles = [];
    this.floatingTexts = [];
    const { lawn } = this.layout;
    for (let i = 0; i < 6; i++) {
      this.spawnGrass(
        lawn.x + randRange(0.14, 0.86) * lawn.w,
        lawn.y + randRange(0.32, 0.86) * lawn.h,
        true
      );
    }
    this.spawnAnimal('chicken');
    this.spawnAnimal('chicken');
    this.spawnAnimal('pig');
    this.spawnAnimal('cow');
    this.spawnAnimal('cat');
  }

  private bindEvents() {
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
  }

  public destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
  }

  public start() {
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public resize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect?.width || window.innerWidth));
    const h = Math.max(400, Math.round(rect?.height || window.innerHeight));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
    }

    const oldLawn = this.layout.lawn;
    this.layout = computeWorldLayout(w, h);
    const newLawn = this.layout.lawn;

    // Rescale existing entities proportionally so resize never traps them off-lawn
    if (oldLawn.w > 0 && oldLawn.h > 0 && (oldLawn.w !== newLawn.w || oldLawn.h !== newLawn.h)) {
      const mapPt = (x: number, y: number) => {
        const rx = clamp((x - oldLawn.x) / oldLawn.w, 0.08, 0.92);
        const ry = clamp((y - oldLawn.y) / oldLawn.h, 0.24, 0.92);
        return { x: newLawn.x + rx * newLawn.w, y: newLawn.y + ry * newLawn.h };
      };
      this.grass.forEach((g) => {
        const p = mapPt(g.x, g.y);
        g.x = p.x;
        g.y = p.y;
      });
      this.animals.forEach((a) => {
        if (a.state !== 'tossed') {
          const p = mapPt(a.x, a.y);
          a.x = p.x;
          a.y = p.y;
          const t = mapPt(a.targetX, a.targetY);
          a.targetX = t.x;
          a.targetY = t.y;
        }
      });
      this.bears.forEach((b) => {
        const p = mapPt(b.x, b.y);
        b.x = p.x;
        b.y = p.y;
      });
      this.items.forEach((it) => {
        if (!it.collecting) {
          const p = mapPt(it.x, it.y);
          it.x = p.x;
          it.y = p.y;
        }
      });
    }
  }

  private persistSave() {
    if (this.mode === 'endless' && (this.screen === 'PLAYING' || this.screen === 'PAUSED')) {
      this.saveData.endlessSnapshot = {
        coins: Math.floor(this.coins),
        elapsed: Math.floor(this.elapsed),
        warehouse: { ...this.warehouse },
        animals: this.animals.filter((a) => a.state !== 'tossed').map((a) => a.type),
        totalEarned: Math.floor(this.totalEarned),
        bearsCaught: this.bearsCaught,
      };
      if (this.totalEarned > this.saveData.endlessBestCoins) {
        this.saveData.endlessBestCoins = Math.floor(this.totalEarned);
      }
    }
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.saveData));
    } catch {
      // Ignore storage quota errors
    }
  }

  private getWaterMax(): number {
    return UPGRADE_VALUES.well_cap[this.saveData.upgrades.well];
  }

  private getWellCost(): number {
    return UPGRADE_VALUES.well_cost[this.saveData.upgrades.well];
  }

  private getWarehouseCap(): number {
    return UPGRADE_VALUES.warehouse[this.saveData.upgrades.warehouse];
  }

  private getTruckCargoCap(): number {
    return UPGRADE_VALUES.truck_cargo[this.saveData.upgrades.truck_cargo];
  }

  private getTruckTripDuration(): number {
    if (this.saveData.truckSpeedMode === 'fast') return 15;
    return UPGRADE_VALUES.truck_speed[this.saveData.upgrades.truck_speed];
  }

  private getFactorySpeedMult(): number {
    const base = UPGRADE_VALUES.factories[this.saveData.upgrades.factories];
    const bonus = this.bonuses.repair_kit > 0 ? 2.5 : 1;
    return base * bonus;
  }

  private getWarehouseUsed(): number {
    let used = 0;
    for (const key of Object.keys(this.warehouse) as ItemType[]) {
      const cnt = this.warehouse[key] ?? 0;
      if (cnt > 0) used += cnt * ITEM_DEFS[key].size;
    }
    return used;
  }

  private showToast(msg: string, duration = 2.1) {
    this.toast = msg;
    this.toastTimer = duration;
    this.emitSnapshot();
  }

  private addFloatText(x: number, y: number, text: string, color = '#FFE066', scale = 1) {
    this.floatingTexts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
      scale,
    });
  }

  private spawnBurst(
    x: number,
    y: number,
    count: number,
    kind: Particle['kind'],
    color: string,
    speed = 80
  ) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * randRange(0.35, 1.05);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'water' || kind === 'coin' ? 50 : 12),
        life: randRange(0.35, 0.78),
        maxLife: 0.78,
        size: kind === 'ring' ? 14 : randRange(3, 6.5),
        color,
        kind,
        gravity: kind === 'smoke' ? -24 : kind === 'water' || kind === 'coin' ? 190 : 75,
      });
    }
  }

  private addRing(x: number, y: number, color: string, size = 18) {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.36,
      maxLife: 0.36,
      size,
      color,
      kind: 'ring',
      gravity: 0,
    });
  }

  private shake(mag = 5, duration = 0.2) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  // ----- Public Controls -----
  public setScreen(screen: GameScreen) {
    sound.unlock();
    this.screen = screen;
    this.emitSnapshot();
  }

  public startCampaignLevel(levelId: number) {
    sound.unlock();
    sound.click();
    const def = LEVEL_DEFS.find((l) => l.id === levelId) ?? LEVEL_DEFS[0];
    this.mode = 'campaign';
    this.levelId = def.id;
    this.resetRunState(def.startCoins, def.startAnimals);
    this.bearSpawnTimer = randRange(def.bearInterval[0] * 0.75, def.bearInterval[0]);
    this.screen = 'PLAYING';
    this.showToast(`Уровень ${def.id}: ${def.name}`);
    this.emitSnapshot();
  }

  public startEndless(resume: boolean) {
    sound.unlock();
    sound.click();
    this.mode = 'endless';
    if (resume && this.saveData.endlessSnapshot) {
      const snap = this.saveData.endlessSnapshot;
      this.resetRunState(snap.coins, snap.animals);
      this.warehouse = { ...snap.warehouse };
      this.elapsed = snap.elapsed;
      this.totalEarned = snap.totalEarned;
      this.bearsCaught = snap.bearsCaught;
    } else {
      this.resetRunState(450, ['chicken', 'chicken']);
    }
    this.bearSpawnTimer = 24;
    this.screen = 'PLAYING';
    this.showToast(resume ? 'Возвращение на ферму!' : 'Бесконечный режим');
    this.emitSnapshot();
  }

  public restartCurrent() {
    if (this.mode === 'campaign') {
      this.startCampaignLevel(this.levelId);
    } else {
      this.startEndless(false);
    }
  }

  public goToTitle() {
    sound.click();
    this.persistSave();
    this.screen = 'TITLE';
    this.seedTitleDemo();
    this.emitSnapshot();
  }

  public togglePause() {
    sound.unlock();
    sound.click();
    if (this.screen === 'PLAYING') this.screen = 'PAUSED';
    else if (this.screen === 'PAUSED') this.screen = 'PLAYING';
    this.emitSnapshot();
  }

  public toggleSound() {
    this.saveData.soundEnabled = !this.saveData.soundEnabled;
    sound.enabled = this.saveData.soundEnabled;
    if (sound.enabled) {
      sound.unlock();
      sound.click();
    }
    this.persistSave();
    this.emitSnapshot();
  }

  public setTruckSpeedMode(mode: TruckSpeedMode) {
    sound.click();
    this.saveData.truckSpeedMode = mode;
    if (this.truck.status === 'parked') {
      this.truck.tripDuration = this.getTruckTripDuration();
    }
    this.persistSave();
    this.emitSnapshot();
  }

  private resetRunState(coins: number, animals: AnimalType[]) {
    this.coins = coins;
    this.totalEarned = 0;
    this.elapsed = 0;
    this.water = this.getWaterMax();
    this.warehouse = {};
    this.itemsProduced = {};
    this.bearsCaught = 0;
    this.grass = [];
    this.animals = [];
    this.bears = [];
    this.items = [];
    this.particles = [];
    this.floatingTexts = [];
    this.bonuses = { fertilizer: 0, super_feed: 0, repair_kit: 0 };
    this.factories = this.createInitialFactories();
    this.truck = this.createInitialTruck();

    // Seed two starter grass tufts
    const { lawn } = this.layout;
    this.spawnGrass(lawn.x + lawn.w * 0.34, lawn.y + lawn.h * 0.56, true);
    this.spawnGrass(lawn.x + lawn.w * 0.66, lawn.y + lawn.h * 0.62, true);

    animals.forEach((a) => this.spawnAnimal(a));
  }

  public buyAnimal(type: AnimalType): boolean {
    sound.unlock();
    const def = ANIMAL_DEFS[type];
    if (this.coins < def.cost) {
      sound.error();
      this.showToast(`Нужно ${def.cost.toLocaleString('ru-RU')} монет`);
      return false;
    }
    this.coins -= def.cost;
    const ent = this.spawnAnimal(type);
    ent.squash = 1;
    this.addRing(ent.x, ent.y, '#4ADE80', 22);
    this.addFloatText(ent.x, ent.y - 36, `-${def.cost}`, '#FFE0A3', 0.95);
    sound.buy();
    if (type === 'cat') sound.meow();
    else if (type === 'dog') sound.bark();
    else sound.animalProduce(type);
    this.persistSave();
    this.emitSnapshot();
    return true;
  }

  public buyBonus(id: BonusId): boolean {
    sound.unlock();
    const def = BONUS_DEFS[id];
    if (this.coins < def.cost) {
      sound.error();
      this.showToast(`Нужно ${def.cost} монет`);
      return false;
    }
    this.coins -= def.cost;
    this.bonuses[id] = def.duration;
    sound.bonus();

    if (id === 'fertilizer') {
      const { lawn } = this.layout;
      for (let i = 0; i < 4; i++) {
        const p = this.randomLawnPoint();
        this.spawnGrass(p.x, p.y, false);
        this.spawnBurst(p.x, p.y, 7, 'leaf', '#4ADE80', 65);
      }
      this.showToast('Удобрение: +4 куста травы и рост ×2!');
      this.addFloatText(lawn.x + lawn.w / 2, lawn.y + lawn.h * 0.45, 'РОСТ ×2!', '#4ADE80', 1.2);
    } else if (id === 'super_feed') {
      this.animals.forEach((a) => {
        if (a.state !== 'tossed') {
          const adef = ANIMAL_DEFS[a.type];
          a.fullness = 100;
          if (adef.role === 'producer') {
            a.canProduce = true;
            if (a.produceTimer <= 0) {
              a.produceTimer = (adef.produceTime ?? 22) * randRange(0.75, 0.95);
            }
          }
          a.squash = 0.8;
          this.spawnBurst(a.x, a.y - 16, 5, 'spark', '#FACC15', 55);
        }
      });
      this.showToast('Супер-корм: все сыты и скорость ×2!');
    } else if (id === 'repair_kit') {
      let finished = 0;
      FACTORY_ORDER.forEach((fid) => {
        const f = this.factories[fid];
        if (f.active) {
          this.completeFactory(f);
          finished++;
        }
      });
      this.showToast(
        finished > 0
          ? `Ремкомплект: готово ${finished} и ускорение ×2.5!`
          : 'Ремкомплект: заводы работают ×2.5!'
      );
    }
    this.persistSave();
    this.emitSnapshot();
    return true;
  }

  public buyUpgrade(id: UpgradeId): boolean {
    sound.unlock();
    const def = UPGRADE_DEFS[id];
    const current = this.saveData.upgrades[id];
    if (current >= def.maxLevel) return false;
    const cost = def.costs[current];
    if (this.coins < cost) {
      sound.error();
      this.showToast(`Нужно ${cost.toLocaleString('ru-RU')} монет`);
      return false;
    }
    this.coins -= cost;
    this.saveData.upgrades[id] = current + 1;
    if (id === 'well') {
      this.water = this.getWaterMax();
    }
    if (id === 'truck_speed' && this.truck.status === 'parked') {
      this.truck.tripDuration = this.getTruckTripDuration();
    }
    sound.victory();
    this.showToast(`Улучшено: ${def.name} (${def.values[current + 1]})`);
    this.persistSave();
    this.emitSnapshot();
    return true;
  }

  public dispatchTruck(cargo: Partial<Record<ItemType, number>>): boolean {
    sound.unlock();
    if (this.truck.status !== 'parked') {
      sound.error();
      return false;
    }
    let slots = 0;
    let totalValue = 0;
    const verified: Partial<Record<ItemType, number>> = {};
    for (const key of Object.keys(cargo) as ItemType[]) {
      const want = Math.floor(cargo[key] ?? 0);
      const have = this.warehouse[key] ?? 0;
      const take = Math.min(want, have);
      if (take > 0) {
        slots += take * ITEM_DEFS[key].size;
        totalValue += take * ITEM_DEFS[key].price;
        verified[key] = take;
      }
    }
    if (slots <= 0) {
      sound.error();
      this.showToast('Выберите товары для отправки');
      return false;
    }
    if (slots > this.getTruckCargoCap()) {
      sound.error();
      this.showToast('Слишком много груза для кузова');
      return false;
    }

    // Deduct from warehouse
    for (const key of Object.keys(verified) as ItemType[]) {
      const rem = (this.warehouse[key] ?? 0) - (verified[key] ?? 0);
      if (rem <= 0) delete this.warehouse[key];
      else this.warehouse[key] = rem;
    }

    this.truck.cargo = verified;
    this.truck.pendingCoins = totalValue;
    this.truck.tripElapsed = 0;
    this.truck.tripDuration = this.getTruckTripDuration();
    this.truck.status = 'leaving';
    sound.truckHorn();
    this.showToast(`Грузовик выехал! Привезёт ${totalValue.toLocaleString('ru-RU')} монет`);
    this.persistSave();
    this.emitSnapshot();
    return true;
  }

  public refillWellAction(): boolean {
    sound.unlock();
    const maxW = this.getWaterMax();
    if (this.water >= maxW) return false;
    const cost = this.getWellCost();
    const { well } = this.layout;
    if (this.coins < cost) {
      if (this.water === 0) {
        // Prevent soft-lock when completely broke & dry
        this.water = maxW;
        sound.refillWell();
        this.spawnBurst(well.cx, well.cy, 12, 'water', '#38BDF8', 75);
        this.addFloatText(well.cx, well.cy - 26, 'ВОДА +', '#7DD3FC', 1);
        this.showToast('Экстренное пополнение колодца!');
        this.emitSnapshot();
        return true;
      }
      sound.error();
      this.showToast(`Для колодца нужно ${cost} монет`);
      return false;
    }
    this.coins -= cost;
    this.water = maxW;
    sound.refillWell();
    this.spawnBurst(well.cx, well.cy, 14, 'water', '#38BDF8', 80);
    this.addFloatText(well.cx, well.cy - 26, `-${cost}`, '#7DD3FC', 1);
    this.emitSnapshot();
    return true;
  }

  public startFactory(fid: FactoryId): boolean {
    sound.unlock();
    const f = this.factories[fid];
    const def = FACTORY_DEFS[fid];
    const rect = this.layout.factories[fid];
    if (f.active) {
      this.showToast(`${def.name}: идёт производство`);
      return false;
    }
    const have = this.warehouse[def.input] ?? 0;
    if (have <= 0) {
      sound.error();
      this.showToast(`Нужно: ${ITEM_DEFS[def.input].name}`);
      return false;
    }
    const nextHave = have - 1;
    if (nextHave <= 0) delete this.warehouse[def.input];
    else this.warehouse[def.input] = nextHave;

    f.active = true;
    f.elapsed = 0;
    f.progress = 0;
    f.duration = def.duration;
    f.bounce = 1;
    sound.factoryStart();
    this.spawnBurst(rect.x + rect.w * 0.78, rect.y + 4, 5, 'smoke', '#E2E8F0', 30);
    this.emitSnapshot();
    return true;
  }

  // ----- Spawners -----
  private isFreeBear(b: BearEntity): boolean {
    return b.state === 'roam' || b.state === 'roar' || b.state === 'falling';
  }

  private getBearDangerRadius(b: BearEntity): number {
    return (b.state === 'caged' ? 92 : 112) * this.layout.scale;
  }

  private isPointNearBear(x: number, y: number, includeCaged = true, margin = 0): boolean {
    for (const b of this.bears) {
      if (!includeCaged && !this.isFreeBear(b)) continue;
      if (dist(x, y, b.x, b.y) < this.getBearDangerRadius(b) + margin) {
        return true;
      }
    }
    return false;
  }

  private randomLawnPoint(): { x: number; y: number } {
    const { lawn, well } = this.layout;
    for (let i = 0; i < 12; i++) {
      const x = lawn.x + randRange(0.08, 0.92) * lawn.w;
      const y = lawn.y + randRange(0.26, 0.9) * lawn.h;
      if (dist(x, y, well.cx, well.cy) > well.r * 1.45) return { x, y };
    }
    return { x: lawn.x + lawn.w * 0.5, y: lawn.y + lawn.h * 0.65 };
  }

  private randomSafeLawnPoint(includeCaged = true): { x: number; y: number } {
    const { lawn, well } = this.layout;
    const bears = includeCaged ? this.bears : this.bears.filter((b) => this.isFreeBear(b));
    if (bears.length === 0) return this.randomLawnPoint();

    let bestPt = { x: lawn.x + lawn.w * 0.5, y: lawn.y + lawn.h * 0.65 };
    let bestMinDist = -1;
    for (let i = 0; i < 18; i++) {
      const x = lawn.x + randRange(0.08, 0.92) * lawn.w;
      const y = lawn.y + randRange(0.26, 0.9) * lawn.h;
      if (dist(x, y, well.cx, well.cy) <= well.r * 1.45) continue;

      let safe = true;
      let minDist = Infinity;
      for (const b of bears) {
        const d = dist(x, y, b.x, b.y);
        if (d < minDist) minDist = d;
        if (d < this.getBearDangerRadius(b)) {
          safe = false;
        }
      }
      if (safe) return { x, y };
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestPt = { x, y };
      }
    }
    return bestPt;
  }

  private spawnGrass(x: number, y: number, instant = false): GrassPatch {
    const colors = ['#FFFFFF', '#FDE047', '#F9A8D4', '#C4B5FD'];
    const g: GrassPatch = {
      id: this.nextId++,
      x,
      y,
      growth: instant ? 1 : 0.12,
      amount: 1,
      swayPhase: Math.random() * Math.PI * 2,
      hasFlower: Math.random() < 0.48,
      flowerColor: colors[Math.floor(Math.random() * colors.length)],
    };
    this.grass.push(g);
    return g;
  }

  private spawnAnimal(type: AnimalType): AnimalEntity {
    const p = this.randomSafeLawnPoint(true);
    const target = this.randomSafeLawnPoint(true);
    const def = ANIMAL_DEFS[type];
    const isProducer = def.role === 'producer';
    const a: AnimalEntity = {
      id: this.nextId++,
      type,
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      facing: Math.random() > 0.5 ? 1 : -1,
      targetX: target.x,
      targetY: target.y,
      state: 'wander',
      fullness: isProducer ? 52 : 100,
      canProduce: false,
      produceTimer: 0,
      eatConsumed: 0,
      walkPhase: Math.random() * Math.PI * 2,
      blinkTimer: randRange(1.5, 4.5),
      isBlinking: false,
      squash: 0,
      eatTimer: 0,
      targetId: null,
      tossTimer: 0,
      tossSpin: 0,
      barkCooldown: 0,
      idleTimer: 0,
    };
    this.animals.push(a);
    return a;
  }

  private spawnItem(type: ItemType, x: number, y: number, countProduced = true) {
    const { lawn } = this.layout;
    const item: GroundItem = {
      id: this.nextId++,
      type,
      x: clamp(x, lawn.x + 22, lawn.x + lawn.w - 22),
      y: clamp(y, lawn.y + 42, lawn.y + lawn.h - 18),
      z: 14,
      vz: 120,
      vx: randRange(-26, 26),
      vy: randRange(8, 28),
      age: 0,
      lifeTime: 42,
      collecting: false,
      collectProgress: 0,
      startX: x,
      startY: y,
    };
    this.items.push(item);
    if (countProduced) {
      this.itemsProduced[type] = (this.itemsProduced[type] ?? 0) + 1;
    }
  }

  private spawnBear(forcedType?: BearType) {
    let type: BearType = forcedType ?? 'panda';
    if (!forcedType) {
      if (this.mode === 'campaign') {
        const lvl = LEVEL_DEFS.find((l) => l.id === this.levelId) ?? LEVEL_DEFS[0];
        type = lvl.bearPool[Math.floor(Math.random() * lvl.bearPool.length)];
      } else {
        const m = this.elapsed / 60;
        const pool: BearType[] =
          m < 1.2
            ? ['panda']
            : m < 3
              ? ['panda', 'brown']
              : m < 6
                ? ['brown', 'grizzly']
                : ['grizzly', 'polar', 'brown'];
        type = pool[Math.floor(Math.random() * pool.length)];
      }
    }
    const p = this.randomLawnPoint();
    const target = this.randomLawnPoint();
    const def = BEAR_DEFS[type];
    const bear: BearEntity = {
      id: this.nextId++,
      type,
      x: p.x,
      y: p.y,
      facing: Math.random() > 0.5 ? 1 : -1,
      state: 'falling',
      fallY: 260,
      taps: 0,
      maxTaps: def.tapsRequired,
      walkPhase: 0,
      roarTimer: 0,
      hitFlash: 0,
      cageShake: 0,
      cageEscapeTimer: def.cageEscapeTime,
      slowTimer: 0,
      attackCooldown: 1.4,
      targetX: target.x,
      targetY: target.y,
    };
    this.bears.push(bear);
    sound.bearRoar();
    this.showToast(`Осторожно! ${def.name} на ферме!`);
  }

  // ----- Pointer Input (prioritized mobile touch hit-testing) -----
  private handlePointerDown = (e: PointerEvent) => {
    if (this.screen !== 'PLAYING') return;
    sound.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // 1. Bears & caged bears (highest priority, generous hitbox!)
    for (let i = this.bears.length - 1; i >= 0; i--) {
      const b = this.bears[i];
      const by = b.y - b.fallY - 26 * this.layout.scale;
      if (dist(x, y, b.x, by) <= 44 * this.layout.scale) {
        if (b.state === 'caged') {
          this.collectCagedBear(b);
          return;
        }
        this.tapBear(b);
        return;
      }
    }

    // 2. Ground products (generous 34px radius hitbox)
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (it.collecting) continue;
      if (dist(x, y, it.x, it.y - it.z - 6) <= 34 * this.layout.scale) {
        this.collectGroundItem(it);
        return;
      }
    }

    // 3. Well
    const wr = this.layout.well.rect;
    if (x >= wr.x - 8 && x <= wr.x + wr.w + 8 && y >= wr.y - 8 && y <= wr.y + wr.h + 12) {
      this.refillWellAction();
      return;
    }

    // 4. Factories
    for (const fid of FACTORY_ORDER) {
      const fr = this.layout.factories[fid];
      if (x >= fr.x - 4 && x <= fr.x + fr.w + 4 && y >= fr.y - 6 && y <= fr.y + fr.h + 8) {
        this.startFactory(fid);
        return;
      }
    }

    // 5. Truck or Warehouse -> open Truck cargo modal
    const wh = this.layout.warehouse;
    const inWh = x >= wh.x && x <= wh.x + wh.w && y >= wh.y && y <= wh.y + wh.h;
    const inTruck =
      this.truck.status === 'parked' &&
      x >= this.layout.truckParkedX - 8 &&
      x <= this.layout.truckParkedX + this.layout.truckW + 12 &&
      y >= this.layout.truckY - this.layout.truckH * 0.65 &&
      y <= this.layout.truckY + this.layout.truckH * 0.55;
    if (inWh || inTruck) {
      sound.click();
      this.onOpenTruck();
      return;
    }

    // 6. Empty lawn -> plant grass with water!
    const { lawn } = this.layout;
    if (x >= lawn.x && x <= lawn.x + lawn.w && y >= lawn.y + 10 && y <= lawn.y + lawn.h) {
      if (this.water <= 0) {
        sound.error();
        this.addFloatText(x, y - 16, 'Нет воды!', '#7DD3FC', 0.95);
        this.showToast('Вода закончилась — нажмите на колодец!');
        return;
      }
      this.water -= 1;
      const g = this.spawnGrass(
        clamp(x, lawn.x + 22, lawn.x + lawn.w - 22),
        clamp(y, lawn.y + 42, lawn.y + lawn.h - 14),
        false
      );
      sound.water();
      this.spawnBurst(g.x, g.y - 4, 10, 'water', '#38BDF8', 75);
      this.addRing(g.x, g.y, '#7DD3FC', 20);
      this.emitSnapshot();
    }
  };

  private tapBear(b: BearEntity) {
    if (b.state === 'falling') {
      b.fallY = Math.max(0, b.fallY - 60);
    }
    b.taps += 1;
    b.hitFlash = 1;
    b.cageShake = 1;
    this.shake(3.5, 0.12);
    this.spawnBurst(b.x + randRange(-14, 14), b.y - 26, 6, 'spark', '#E2E8F0', 95);

    if (b.taps >= b.maxTaps) {
      b.state = 'caged';
      b.fallY = 0;
      b.cageEscapeTimer = BEAR_DEFS[b.type].cageEscapeTime;
      this.bearsCaught += 1;
      sound.cageCapture();
      this.addRing(b.x, b.y - 22, '#FACC15', 38);
      this.spawnBurst(b.x, b.y - 24, 16, 'spark', '#FDE047', 120);
      this.addFloatText(b.x, b.y - 60, 'ПОЙМАН!', '#4ADE80', 1.15);
      this.shake(6, 0.22);
      this.checkCampaignVictory();
    } else {
      sound.cageTap(b.taps / b.maxTaps);
      this.addFloatText(b.x + randRange(-10, 10), b.y - 54, `${b.taps}/${b.maxTaps}`, '#FFFFFF', 0.9);
    }
    this.emitSnapshot();
  }

  private collectCagedBear(b: BearEntity) {
    const def = BEAR_DEFS[b.type];
    if (this.getWarehouseUsed() + def.size > this.getWarehouseCap()) {
      sound.error();
      this.addFloatText(b.x, b.y - 44, 'Склад полон!', '#F87171', 1);
      this.showToast(`Нужно ${def.size} свободных мест на складе`);
      return;
    }
    this.warehouse[def.itemType] = (this.warehouse[def.itemType] ?? 0) + 1;
    this.bears = this.bears.filter((x) => x.id !== b.id);
    sound.pickup();
    this.spawnBurst(b.x, b.y - 24, 10, 'spark', '#38BDF8', 85);
    this.addFloatText(b.x, b.y - 46, 'На склад!', '#7DD3FC', 1);
    this.emitSnapshot();
  }

  private collectGroundItem(it: GroundItem, byCat = false): boolean {
    const def = ITEM_DEFS[it.type];
    if (this.getWarehouseUsed() + def.size > this.getWarehouseCap()) {
      if (!byCat) {
        sound.error();
        this.addFloatText(it.x, it.y - 26, 'Склад полон!', '#F87171', 0.95);
        this.showToast('Склад полон! Отправьте грузовик на рынок.');
      }
      return false;
    }
    it.collecting = true;
    it.collectProgress = 0;
    it.startX = it.x;
    it.startY = it.y;
    this.warehouse[it.type] = (this.warehouse[it.type] ?? 0) + 1;
    if (!byCat) sound.pickup();
    else sound.meow();
    this.emitSnapshot();
    return true;
  }

  private completeFactory(f: FactoryState) {
    const def = FACTORY_DEFS[f.id];
    const rect = this.layout.factories[f.id];
    f.active = false;
    f.progress = 0;
    f.elapsed = 0;
    f.bounce = 1;
    const outX = rect.x + rect.w / 2 + randRange(-14, 14);
    const outY = this.layout.lawn.y + 52 + randRange(0, 26);
    this.spawnItem(def.output, outX, outY, true);
    sound.factoryReady();
    this.spawnBurst(rect.x + rect.w / 2, rect.y + rect.h * 0.6, 8, 'spark', '#FDE047', 65);
    this.addFloatText(outX, outY - 22, `+${ITEM_DEFS[def.output].shortName}`, '#FFE066', 0.95);
    this.checkCampaignVictory();
  }

  private checkCampaignVictory() {
    if (this.mode !== 'campaign' || this.screen !== 'PLAYING') return;
    const lvl = LEVEL_DEFS.find((l) => l.id === this.levelId);
    if (!lvl) return;
    const allDone = lvl.goals.every((g) => this.getGoalProgress(g) >= g.target);
    if (allDone) {
      const stars = this.elapsed <= lvl.parTime ? 3 : this.elapsed <= lvl.parTime * 1.45 ? 2 : 1;
      this.lastStars = stars;
      const prev = this.saveData.levelStars[lvl.id] ?? 0;
      if (stars > prev) this.saveData.levelStars[lvl.id] = stars;
      if (lvl.id >= this.saveData.unlockedLevel && lvl.id < LEVEL_DEFS.length) {
        this.saveData.unlockedLevel = lvl.id + 1;
      }
      this.screen = 'VICTORY';
      sound.victory();
      this.persistSave();
      this.emitSnapshot();
    }
  }

  private getGoalProgress(g: { kind: string; item?: ItemType }): number {
    if (g.kind === 'coins') return Math.floor(this.coins);
    if (g.kind === 'bears') return this.bearsCaught;
    if (g.kind === 'item' && g.item) return this.itemsProduced[g.item] ?? 0;
    return 0;
  }

  // ----- Main Update Loop -----
  private update(dt: number) {
    this.worldTime += dt;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.emitSnapshot();
      }
    }

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }

    // Gentle living demo on title / level select screens
    if (this.screen === 'TITLE' || this.screen === 'LEVEL_SELECT') {
      this.updateGrass(dt);
      this.updateAnimals(dt, true);
      this.updateParticles(dt);
      return;
    }

    if (this.screen !== 'PLAYING') {
      return;
    }

    this.elapsed += dt;

    // Bonus timers
    (['fertilizer', 'super_feed', 'repair_kit'] as BonusId[]).forEach((b) => {
      if (this.bonuses[b] > 0) this.bonuses[b] = Math.max(0, this.bonuses[b] - dt);
    });

    this.updateGrass(dt);
    this.updateAnimals(dt, false);
    this.updateBears(dt);
    this.updateItems(dt);
    this.updateFactories(dt);
    this.updateTruck(dt);
    this.updateParticles(dt);

    // Bear spawner
    this.bearSpawnTimer -= dt;
    if (this.bearSpawnTimer <= 0) {
      if (this.bears.filter((b) => b.state !== 'caged').length < 2) {
        this.spawnBear();
      }
      if (this.mode === 'campaign') {
        const lvl = LEVEL_DEFS.find((l) => l.id === this.levelId) ?? LEVEL_DEFS[0];
        this.bearSpawnTimer = randRange(lvl.bearInterval[0], lvl.bearInterval[1]);
      } else {
        const pressure = Math.min(10, this.elapsed / 90);
        this.bearSpawnTimer = randRange(Math.max(14, 24 - pressure), Math.max(22, 36 - pressure));
      }
    }

    this.snapTimer += dt;
    if (this.snapTimer >= 0.16) {
      this.snapTimer = 0;
      this.emitSnapshot();
    }

    this.saveTimer += dt;
    if (this.saveTimer >= 5) {
      this.saveTimer = 0;
      this.persistSave();
    }
  }

  private updateGrass(dt: number) {
    const rate = this.bonuses.fertilizer > 0 ? 1.45 : 0.72;
    for (let i = this.grass.length - 1; i >= 0; i--) {
      const g = this.grass[i];
      if (g.growth < 1) g.growth = Math.min(1, g.growth + dt * rate);
      // Smoothly shrink and remove chewed-down remnants that are no longer edible
      if (g.amount <= 0.12) {
        g.amount = Math.max(0, g.amount - dt * 0.65);
      }
      if (g.amount <= 0.01) this.grass.splice(i, 1);
    }
  }

  private updateAnimals(dt: number, demoMode: boolean) {
    const { lawn, well } = this.layout;
    const speedBoost = this.bonuses.super_feed > 0 ? 1.35 : 1;
    const prodBoost = this.bonuses.super_feed > 0 ? 2 : 1;

    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      const def = ANIMAL_DEFS[a.type];

      if (a.state === 'tossed') {
        a.tossTimer += dt;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.vy += 260 * dt;
        a.tossSpin += dt * 11;
        if (a.tossTimer > 1.3) {
          this.animals.splice(i, 1);
        }
        continue;
      }

      // Blink & squash animation timers
      a.blinkTimer -= dt;
      if (a.blinkTimer <= 0) {
        a.isBlinking = !a.isBlinking;
        a.blinkTimer = a.isBlinking ? 0.13 : randRange(2.2, 5.2);
      }
      if (a.squash > 0) a.squash = Math.max(0, a.squash - dt * 2.4);
      if (a.barkCooldown > 0) a.barkCooldown = Math.max(0, a.barkCooldown - dt);

      // Cat AI: auto-collect fallen ground items while steering clear of free bears
      if (a.type === 'cat' && !demoMode) {
        const freeBearRadius = 80 * this.layout.scale;
        const itemSafeRadius = 84 * this.layout.scale;
        const freeBears = this.bears.filter((b) => this.isFreeBear(b));
        let evadeX = 0;
        let evadeY = 0;
        let nearFreeBear = false;
        for (const b of freeBears) {
          const d = dist(a.x, a.y, b.x, b.y);
          if (d < freeBearRadius) {
            nearFreeBear = true;
            const len = Math.max(1, d);
            const weight = (freeBearRadius - d) / freeBearRadius + 0.25;
            evadeX += ((a.x - b.x) / len) * weight;
            evadeY += ((a.y - b.y) / len) * weight;
          }
        }

        if (nearFreeBear) {
          const cx = lawn.x + lawn.w * 0.5;
          const cy = lawn.y + lawn.h * 0.62;
          const pad = 42;
          if (a.x < lawn.x + pad || a.x > lawn.x + lawn.w - pad) {
            evadeX += Math.sign(cx - a.x) * 0.45;
          }
          if (a.y < lawn.y + 56 || a.y > lawn.y + lawn.h - 28) {
            evadeY += Math.sign(cy - a.y) * 0.45;
          }
          const elen = Math.max(0.01, Math.hypot(evadeX, evadeY));
          a.targetX = clamp(a.x + (evadeX / elen) * 76, lawn.x + 22, lawn.x + lawn.w - 22);
          a.targetY = clamp(a.y + (evadeY / elen) * 76, lawn.y + 40, lawn.y + lawn.h - 14);
          a.state = 'evade';
        } else {
          const available = this.items.filter(
            (it) =>
              !it.collecting &&
              this.getWarehouseUsed() + ITEM_DEFS[it.type].size <= this.getWarehouseCap() &&
              freeBears.every((b) => dist(it.x, it.y, b.x, b.y) >= itemSafeRadius)
          );
          if (available.length > 0) {
            available.sort((p, q) => dist(a.x, a.y, p.x, p.y) - dist(a.x, a.y, q.x, q.y));
            const target = available[0];
            a.targetX = target.x;
            a.targetY = target.y;
            a.state = 'seek_item';
            const d = dist(a.x, a.y, target.x, target.y);
            if (d < 22) {
              this.collectGroundItem(target, true);
              a.squash = 0.65;
            }
          } else {
            a.state = 'wander';
          }
        }
      }

      // Dog AI: chase active bears & slow them down
      if (a.type === 'dog' && !demoMode) {
        const threats = this.bears.filter((b) => b.state === 'roam' || b.state === 'roar');
        if (threats.length > 0) {
          threats.sort((p, q) => dist(a.x, a.y, p.x, p.y) - dist(a.x, a.y, q.x, q.y));
          const bear = threats[0];
          a.targetX = bear.x;
          a.targetY = bear.y;
          a.state = 'chase_bear';
          const d = dist(a.x, a.y, bear.x, bear.y);
          if (d < 56 && a.barkCooldown <= 0) {
            a.barkCooldown = 1.1;
            bear.slowTimer = 2.0;
            sound.bark();
            this.spawnBurst(bear.x, bear.y - 18, 4, 'dust', '#FDE68A', 40);
            // Push bear gently away from nearest farm animal
            const dx = bear.x - a.x;
            const dy = bear.y - a.y;
            const len = Math.max(1, Math.hypot(dx, dy));
            bear.x = clamp(bear.x + (dx / len) * 18, lawn.x + 28, lawn.x + lawn.w - 28);
            bear.y = clamp(bear.y + (dy / len) * 12, lawn.y + 42, lawn.y + lawn.h - 18);
          }
        } else {
          a.state = 'wander';
        }
      }

      // Farm producers AI: bear avoidance, hunger, eat-to-produce cycle
      if (def.role === 'producer') {
        if (!demoMode && this.bonuses.super_feed <= 0) {
          a.fullness = Math.max(0, a.fullness - (def.hungerDrain ?? 2.3) * dt);
        } else if (demoMode) {
          a.fullness = 90;
        }

        // Balanced fear/avoidance radius around ALL bears (both free and caged)
        let evadeX = 0;
        let evadeY = 0;
        let threatened = false;
        if (!demoMode) {
          for (const b of this.bears) {
            const radius = this.getBearDangerRadius(b);
            const d = dist(a.x, a.y, b.x, b.y);
            if (d < radius) {
              threatened = true;
              const len = Math.max(1, d);
              const weight = (radius - d) / radius + 0.3;
              evadeX += ((a.x - b.x) / len) * weight;
              evadeY += ((a.y - b.y) / len) * weight;
            }
          }
        }

        if (threatened) {
          // Interrupt eating and retreat calmly away from bear/cage
          a.targetId = null;
          a.eatConsumed = 0;
          const cx = lawn.x + lawn.w * 0.5;
          const cy = lawn.y + lawn.h * 0.62;
          const edgeX = 48;
          if (a.x < lawn.x + edgeX || a.x > lawn.x + lawn.w - edgeX) {
            evadeX += Math.sign(cx - a.x) * 0.55;
            evadeY += (a.y < cy ? 1 : -1) * 0.35;
          }
          if (a.y < lawn.y + 62 || a.y > lawn.y + lawn.h - 30) {
            evadeY += Math.sign(cy - a.y) * 0.55;
            evadeX += (a.x < cx ? 1 : -1) * 0.35;
          }
          const elen = Math.max(0.01, Math.hypot(evadeX, evadeY));
          a.targetX = clamp(a.x + (evadeX / elen) * 86, lawn.x + 22, lawn.x + lawn.w - 22);
          a.targetY = clamp(a.y + (evadeY / elen) * 86, lawn.y + 40, lawn.y + lawn.h - 14);
          a.state = 'evade';
        } else if (a.state === 'eating') {
          const g = this.grass.find((p) => p.id === a.targetId);
          if (!g || g.amount <= 0.05) {
            a.eatConsumed = 0;
            a.state = 'wander';
            a.targetId = null;
          } else {
            a.vx = 0;
            a.vy = 0;
            const bite = Math.min(g.amount, dt * 0.42);
            g.amount = Math.max(0, g.amount - bite);
            a.eatConsumed += bite;
            a.fullness = Math.min(100, a.fullness + dt * 34);
            if (Math.random() < dt * 4) {
              this.spawnBurst(g.x, g.y - 8, 1, 'leaf', '#4ADE80', 30);
            }
            if (a.fullness >= 95 || g.amount <= 0.08) {
              if (g.amount <= 0.08) {
                g.amount = Math.min(g.amount, 0.07);
              }
              if (a.eatConsumed >= 0.25 || a.fullness >= 85) {
                a.canProduce = true;
                if (a.produceTimer <= 0) {
                  a.produceTimer = (def.produceTime ?? 22) * randRange(0.92, 1.12);
                }
              }
              a.eatConsumed = 0;
              a.state = 'wander';
              a.targetId = null;
            }
          }
        } else if (a.fullness < 68 || (!a.canProduce && a.fullness < 88)) {
          // Seek nearest grass patch outside bear danger radius
          const patches = this.grass.filter(
            (p) =>
              p.growth >= 0.45 &&
              p.amount > 0.12 &&
              (demoMode || !this.isPointNearBear(p.x, p.y, true))
          );
          if (patches.length > 0) {
            patches.sort((p, q) => dist(a.x, a.y, p.x, p.y) - dist(a.x, a.y, q.x, q.y));
            const g = patches[0];
            a.targetId = g.id;
            a.targetX = g.x;
            a.targetY = g.y;
            a.state = 'seek_grass';
            if (dist(a.x, a.y, g.x, g.y) < 18) {
              a.eatConsumed = 0;
              a.state = 'eating';
            }
          } else {
            a.state = 'wander';
          }
        } else {
          a.state = 'wander';
        }

        // Strict eat-to-produce: only produce after eating grass, then reset
        if (!demoMode && a.canProduce && a.fullness >= 22 && def.product) {
          a.produceTimer -= dt * prodBoost;
          if (a.produceTimer <= 0) {
            a.squash = 1;
            this.spawnItem(def.product, a.x, a.y + 4, true);
            sound.animalProduce(a.type as 'chicken' | 'pig' | 'cow' | 'ostrich');
            this.spawnBurst(a.x, a.y - 8, 5, 'spark', '#FEF08A', 45);
            this.checkCampaignVictory();
            a.canProduce = false;
            a.produceTimer = 0;
            a.fullness = Math.max(18, a.fullness - 26);
          }
        }
      }

      // Movement toward target
      if (a.state !== 'eating') {
        const d = dist(a.x, a.y, a.targetX, a.targetY);
        if (a.state === 'evade') {
          if (d > 2) {
            const evadeMult = a.type === 'cat' ? 1.05 : 1.12;
            const spd = def.speed * speedBoost * evadeMult;
            const dx = a.targetX - a.x;
            const dy = a.targetY - a.y;
            a.vx = (dx / d) * spd;
            a.vy = (dy / d) * spd;
            a.x += a.vx * dt;
            a.y += a.vy * dt;
            if (Math.abs(a.vx) > 2) a.facing = a.vx > 0 ? 1 : -1;
            a.walkPhase += dt * (spd * 0.24);
          }
        } else if (d < 10 || (a.state === 'wander' && a.idleTimer <= 0 && d < 20)) {
          a.vx = 0;
          a.vy = 0;
          a.idleTimer -= dt;
          if (a.state === 'wander' && a.idleTimer <= 0) {
            const p = demoMode ? this.randomLawnPoint() : this.randomSafeLawnPoint(true);
            a.targetX = p.x;
            a.targetY = p.y;
            a.idleTimer = randRange(0.8, 2.2);
          }
        } else {
          const hungerSlow = def.role === 'producer' && a.fullness < 26 ? 0.55 : 1;
          const spd = def.speed * speedBoost * hungerSlow;
          const dx = a.targetX - a.x;
          const dy = a.targetY - a.y;
          a.vx = (dx / d) * spd;
          a.vy = (dy / d) * spd;
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          if (Math.abs(a.vx) > 2) a.facing = a.vx > 0 ? 1 : -1;
          a.walkPhase += dt * (spd * 0.22);
        }

        // Keep inside lawn & gently away from well
        a.x = clamp(a.x, lawn.x + 22, lawn.x + lawn.w - 22);
        a.y = clamp(a.y, lawn.y + 40, lawn.y + lawn.h - 14);
        const dw = dist(a.x, a.y, well.cx, well.cy);
        if (dw < well.r * 1.25 && dw > 0.1) {
          a.x += ((a.x - well.cx) / dw) * (well.r * 1.25 - dw);
          a.y += ((a.y - well.cy) / dw) * (well.r * 1.25 - dw);
        }
      }
    }
  }

  private updateBears(dt: number) {
    const { lawn } = this.layout;
    for (let i = this.bears.length - 1; i >= 0; i--) {
      const b = this.bears[i];
      const def = BEAR_DEFS[b.type];

      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 4.5);
      if (b.cageShake > 0) b.cageShake = Math.max(0, b.cageShake - dt * 3.8);
      if (b.slowTimer > 0) b.slowTimer = Math.max(0, b.slowTimer - dt);

      if (b.state === 'falling') {
        b.fallY -= 125 * dt;
        if (b.fallY <= 0) {
          b.fallY = 0;
          b.state = 'roam';
          this.shake(5, 0.22);
          this.spawnBurst(b.x, b.y + 6, 12, 'dust', '#D6B98C', 85);
        }
        continue;
      }

      if (b.state === 'caged') {
        b.cageEscapeTimer -= dt;
        if (b.cageEscapeTimer < 3.5) {
          b.cageShake = Math.max(b.cageShake, 0.45);
        }
        if (b.cageEscapeTimer <= 0) {
          // Break free if ignored too long
          b.state = 'roam';
          b.taps = 0;
          sound.bearRoar();
          this.spawnBurst(b.x, b.y - 24, 14, 'spark', '#94A3B8', 110);
          this.addFloatText(b.x, b.y - 54, 'СБЕЖАЛ!', '#F87171', 1.1);
        }
        continue;
      }

      if (b.state === 'roar') {
        b.roarTimer -= dt;
        if (b.roarTimer <= 0) b.state = 'roam';
        continue;
      }

      // Roam & look for farm animals to toss
      b.attackCooldown = Math.max(0, b.attackCooldown - dt);
      const targets = this.animals.filter(
        (a) => a.state !== 'tossed' && (a.type === 'chicken' || a.type === 'pig' || a.type === 'cow' || a.type === 'ostrich')
      );
      if (targets.length > 0) {
        targets.sort((p, q) => dist(b.x, b.y, p.x, p.y) - dist(b.x, b.y, q.x, q.y));
        b.targetX = targets[0].x;
        b.targetY = targets[0].y;

        if (dist(b.x, b.y, targets[0].x, targets[0].y) < 38 && b.attackCooldown <= 0) {
          // Toss animal off farm!
          const victim = targets[0];
          victim.state = 'tossed';
          victim.tossTimer = 0;
          victim.vx = (victim.x >= lawn.x + lawn.w / 2 ? 1 : -1) * 190;
          victim.vy = -240;
          b.state = 'roar';
          b.roarTimer = 0.75;
          b.attackCooldown = 2.6;
          sound.bearRoar();
          sound.toss();
          this.shake(6, 0.22);
          this.spawnBurst(victim.x, victim.y - 12, 10, 'dust', '#FFFFFF', 95);
          this.addFloatText(victim.x, victim.y - 40, 'Ой!', '#FCA5A5', 1.05);
          continue;
        }
      } else if (dist(b.x, b.y, b.targetX, b.targetY) < 16) {
        const p = this.randomLawnPoint();
        b.targetX = p.x;
        b.targetY = p.y;
      }

      const d = dist(b.x, b.y, b.targetX, b.targetY);
      if (d > 4) {
        const spd = def.speed * (b.slowTimer > 0 ? 0.42 : 1);
        const dx = b.targetX - b.x;
        const dy = b.targetY - b.y;
        b.x = clamp(b.x + (dx / d) * spd * dt, lawn.x + 28, lawn.x + lawn.w - 28);
        b.y = clamp(b.y + (dy / d) * spd * dt, lawn.y + 42, lawn.y + lawn.h - 18);
        b.facing = dx >= 0 ? 1 : -1;
        b.walkPhase += dt * (spd * 0.16);
      }
    }
  }

  private updateItems(dt: number) {
    const wh = this.layout.warehouse;
    const whCx = wh.x + wh.w / 2;
    const whCy = wh.y + wh.h * 0.65;

    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (it.collecting) {
        it.collectProgress += dt * 3.8;
        const t = Math.min(1, it.collectProgress);
        const ease = 1 - Math.pow(1 - t, 3);
        it.x = it.startX + (whCx - it.startX) * ease;
        it.y = it.startY + (whCy - it.startY) * ease;
        it.z = Math.sin(t * Math.PI) * 58;
        if (t >= 1) {
          this.items.splice(i, 1);
        }
        continue;
      }

      it.age += dt;
      if (it.z > 0 || it.vz !== 0) {
        it.x = clamp(it.x + it.vx * dt, this.layout.lawn.x + 22, this.layout.lawn.x + this.layout.lawn.w - 22);
        it.y = clamp(it.y + it.vy * dt, this.layout.lawn.y + 42, this.layout.lawn.y + this.layout.lawn.h - 16);
        it.vz -= 390 * dt;
        it.z += it.vz * dt;
        if (it.z <= 0) {
          it.z = 0;
          if (Math.abs(it.vz) > 70) {
            it.vz = -it.vz * 0.36;
            it.vx *= 0.4;
            it.vy *= 0.4;
          } else {
            it.vz = 0;
            it.vx = 0;
            it.vy = 0;
          }
        }
      }

      if (it.age >= it.lifeTime) {
        this.items.splice(i, 1);
      }
    }
  }

  private updateFactories(dt: number) {
    const mult = this.getFactorySpeedMult();
    FACTORY_ORDER.forEach((fid) => {
      const f = this.factories[fid];
      if (f.bounce > 0) f.bounce = Math.max(0, f.bounce - dt * 3);
      if (!f.active) return;

      f.elapsed += dt * mult;
      f.progress = Math.min(1, f.elapsed / f.duration);
      f.smokeTimer -= dt;
      if (f.smokeTimer <= 0) {
        f.smokeTimer = 0.28;
        const rect = this.layout.factories[fid];
        this.spawnBurst(rect.x + rect.w * 0.79, rect.y + 2, 1, 'smoke', 'rgba(241,245,249,0.8)', 18);
      }
      if (f.elapsed >= f.duration) {
        this.completeFactory(f);
      }
    });
  }

  private updateTruck(dt: number) {
    const t = this.truck;
    const offscreenDist = this.layout.w - this.layout.truckParkedX + this.layout.truckW + 40;

    if (t.status === 'leaving') {
      const spd = Math.max(210, offscreenDist * 0.9);
      t.x += spd * dt;
      t.wheelAngle += dt * 11;
      t.dustTimer -= dt;
      if (t.dustTimer <= 0) {
        t.dustTimer = 0.08;
        this.spawnBurst(
          this.layout.truckParkedX + t.x + 12,
          this.layout.truckY + this.layout.truckH * 0.26,
          2,
          'dust',
          '#D6C6B2',
          38
        );
      }
      if (t.x >= offscreenDist) {
        t.status = 'away';
        t.tripElapsed = 0;
      }
    } else if (t.status === 'away') {
      t.tripElapsed += dt;
      if (t.tripElapsed >= t.tripDuration) {
        t.status = 'returning';
        t.x = offscreenDist;
      }
    } else if (t.status === 'returning') {
      const spd = Math.max(220, offscreenDist * 0.95);
      t.x -= spd * dt;
      t.wheelAngle -= dt * 11;
      t.dustTimer -= dt;
      if (t.dustTimer <= 0) {
        t.dustTimer = 0.09;
        this.spawnBurst(
          this.layout.truckParkedX + t.x + this.layout.truckW - 8,
          this.layout.truckY + this.layout.truckH * 0.26,
          2,
          'dust',
          '#D6C6B2',
          35
        );
      }
      if (t.x <= 0) {
        t.x = 0;
        t.status = 'parked';
        const gain = t.pendingCoins;
        t.pendingCoins = 0;
        t.cargo = {};
        if (gain > 0) {
          this.coins += gain;
          this.totalEarned += gain;
          sound.coin(true);
          const cx = this.layout.truckParkedX + this.layout.truckW * 0.45;
          const cy = this.layout.truckY - 26;
          this.spawnBurst(cx, cy, 18, 'coin', '#FACC15', 110);
          this.addFloatText(cx, cy - 18, `+${gain.toLocaleString('ru-RU')}`, '#FDE047', 1.3);
          this.showToast(`Грузовик вернулся: +${gain.toLocaleString('ru-RU')} монет!`);
          this.checkCampaignVictory();
          this.persistSave();
        }
        this.emitSnapshot();
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      if (p.kind === 'smoke') p.size += dt * 11;
      if (p.kind === 'ring') p.size += dt * 105;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  // ----- Render -----
  private render() {
    const ctx = this.ctx;
    const dpr = this.canvas.width / Math.max(1, this.layout.w);
    ctx.save();
    ctx.scale(dpr, dpr);

    // Subtle impact shake
    if (this.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * this.shakeMag * 2;
      const sy = (Math.random() - 0.5) * this.shakeMag * 2;
      ctx.translate(sx, sy);
    }

    drawBackground(ctx, this.layout, this.worldTime);

    // 5 Factories along upper terrace
    FACTORY_ORDER.forEach((fid) => {
      const def = FACTORY_DEFS[fid];
      const hasInput = (this.warehouse[def.input] ?? 0) > 0;
      drawFactory(ctx, this.layout.factories[fid], this.factories[fid], hasInput, this.worldTime);
    });

    // Well at top-center of lawn
    drawWell(
      ctx,
      this.layout,
      this.water,
      this.getWaterMax(),
      this.getWellCost(),
      this.coins,
      this.worldTime
    );

    // Grass patches
    this.grass.forEach((g) => drawGrass(ctx, g, this.worldTime));

    // Depth-sorted entities (animals, bears, ground items)
    const drawList: { y: number; fn: () => void }[] = [];
    this.animals.forEach((a) =>
      drawList.push({
        y: a.state === 'tossed' ? 9999 : a.y,
        fn: () => drawAnimal(ctx, a, this.worldTime, this.layout.scale),
      })
    );
    this.bears.forEach((b) =>
      drawList.push({
        y: b.y + 4,
        fn: () => drawBear(ctx, b, this.worldTime, this.layout.scale),
      })
    );
    this.items.forEach((it) =>
      drawList.push({
        y: it.collecting ? 9998 : it.y + 2,
        fn: () => drawGroundItem(ctx, it, this.worldTime, this.layout.scale),
      })
    );
    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach((d) => d.fn());

    // Warehouse & Road Truck
    drawWarehouse(ctx, this.layout.warehouse, this.getWarehouseUsed(), this.getWarehouseCap());
    drawTruck(ctx, this.layout, this.truck, this.worldTime);

    // Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'coin') {
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating score / status popups
    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ft.x, ft.y);
      ctx.scale(ft.scale, ft.scale);
      ctx.font = '900 15px Rubik, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#2B180A';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  private emitSnapshot() {
    const animalCounts: Record<AnimalType, number> = {
      chicken: 0,
      pig: 0,
      cow: 0,
      ostrich: 0,
      cat: 0,
      dog: 0,
    };
    this.animals.forEach((a) => {
      if (a.state !== 'tossed') animalCounts[a.type] += 1;
    });

    const lvl = LEVEL_DEFS.find((l) => l.id === this.levelId) ?? LEVEL_DEFS[0];
    const goals =
      this.mode === 'campaign'
        ? lvl.goals.map((g) => {
            const current = this.getGoalProgress(g);
            return {
              label: g.label,
              current,
              target: g.target,
              done: current >= g.target,
              kind: g.kind,
              item: g.item,
            };
          })
        : [];

    const factoryReadyCount = FACTORY_ORDER.filter(
      (fid) => !this.factories[fid].active && (this.warehouse[FACTORY_DEFS[fid].input] ?? 0) > 0
    ).length;

    this.onSnapshot({
      screen: this.screen,
      mode: this.mode,
      levelId: this.levelId,
      coins: Math.floor(this.coins),
      totalEarned: Math.floor(this.totalEarned),
      elapsed: this.elapsed,
      water: this.water,
      waterMax: this.getWaterMax(),
      wellCost: this.getWellCost(),
      warehouse: { ...this.warehouse },
      warehouseUsed: this.getWarehouseUsed(),
      warehouseCap: this.getWarehouseCap(),
      truck: { ...this.truck, cargo: { ...this.truck.cargo } },
      truckCargoCap: this.getTruckCargoCap(),
      truckSpeedMode: this.saveData.truckSpeedMode,
      truckTripSeconds: this.getTruckTripDuration(),
      upgrades: { ...this.saveData.upgrades },
      bonuses: { ...this.bonuses },
      animalCounts,
      bearsActive: this.bears.length,
      bearsCaught: this.bearsCaught,
      itemsProduced: { ...this.itemsProduced },
      goals,
      unlockedLevel: this.saveData.unlockedLevel,
      levelStars: { ...this.saveData.levelStars },
      lastStars: this.lastStars,
      soundEnabled: this.saveData.soundEnabled,
      toast: this.toast,
      endlessBestCoins: this.saveData.endlessBestCoins,
      hasEndlessSave: Boolean(this.saveData.endlessSnapshot),
      factoryReadyCount,
    });
  }
}
