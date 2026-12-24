export type GameMode = 'campaign' | 'endless';
export type GameScreen = 'TITLE' | 'LEVEL_SELECT' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';
export type TruckSpeedMode = 'real' | 'fast';

export type AnimalType = 'chicken' | 'pig' | 'cow' | 'ostrich' | 'cat' | 'dog';
export type FarmAnimalType = 'chicken' | 'pig' | 'cow' | 'ostrich';
export type BearType = 'panda' | 'brown' | 'grizzly' | 'polar';

export type ItemType =
  | 'egg'
  | 'powder'
  | 'cake'
  | 'meat'
  | 'smoked_meat'
  | 'milk'
  | 'cheese'
  | 'feather'
  | 'fan'
  | 'bear_panda'
  | 'bear_brown'
  | 'bear_grizzly'
  | 'bear_polar';

export type FactoryId = 'powder' | 'bakery' | 'smokehouse' | 'cheese' | 'fan';
export type BonusId = 'fertilizer' | 'super_feed' | 'repair_kit';
export type UpgradeId = 'warehouse' | 'truck_speed' | 'truck_cargo' | 'well' | 'factories';

export interface AnimalDef {
  id: AnimalType;
  name: string;
  shortName: string;
  cost: number;
  product?: ItemType;
  produceTime?: number; // seconds
  hungerDrain?: number; // per second (0-100 scale)
  speed: number; // world units/sec (relative to logical lawn)
  radius: number;
  role: 'producer' | 'collector' | 'guard';
  description: string;
}

export interface ItemDef {
  id: ItemType;
  name: string;
  shortName: string;
  price: number;
  size: number; // warehouse / truck slots
  isBear?: boolean;
  bearType?: BearType;
}

export interface BearDef {
  id: BearType;
  name: string;
  tapsRequired: number;
  sellValue: number;
  itemType: ItemType;
  speed: number;
  size: number;
  cageEscapeTime: number; // seconds before caged bear breaks free if uncollected
  colorBody: string;
  colorBelly: string;
}

export interface FactoryDef {
  id: FactoryId;
  name: string;
  shortName: string;
  input: ItemType;
  output: ItemType;
  duration: number; // base seconds
  roofColor: string;
  wallColor: string;
  accentColor: string;
}

export interface BonusDef {
  id: BonusId;
  name: string;
  cost: number;
  duration: number;
  description: string;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  costs: number[];
  values: string[];
}

export interface LevelGoal {
  kind: 'coins' | 'item' | 'bears';
  item?: ItemType;
  target: number;
  label: string;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  startCoins: number;
  startAnimals: AnimalType[];
  goals: LevelGoal[];
  bearPool: BearType[];
  bearInterval: [number, number]; // min/max seconds
  parTime: number; // gold star time
  hasGoalTime?: number; // optional soft limit for stars
}

export interface UpgradesState {
  warehouse: number; // 0..7
  truck_speed: number; // 0..4
  truck_cargo: number; // 0..7
  well: number; // 0..7
  factories: number; // 0..4
}

export const ANIMAL_DEFS: Record<AnimalType, AnimalDef> = {
  chicken: {
    id: 'chicken',
    name: 'Курица',
    shortName: 'Кур.',
    cost: 100,
    product: 'egg',
    produceTime: 22,
    hungerDrain: 2.1,
    speed: 44,
    radius: 20,
    role: 'producer',
    description: 'Ест траву → яйцо (+10)',
  },
  pig: {
    id: 'pig',
    name: 'Свинья',
    shortName: 'Свин.',
    cost: 1000,
    product: 'meat',
    produceTime: 30,
    hungerDrain: 2.3,
    speed: 38,
    radius: 24,
    role: 'producer',
    description: 'Ест траву → мясо (+200)',
  },
  cow: {
    id: 'cow',
    name: 'Корова',
    shortName: 'Кор.',
    cost: 10000,
    product: 'milk',
    produceTime: 36,
    hungerDrain: 2.4,
    speed: 32,
    radius: 28,
    role: 'producer',
    description: 'Ест траву → молоко (+1 000)',
  },
  ostrich: {
    id: 'ostrich',
    name: 'Страус',
    shortName: 'Стр.',
    cost: 70000,
    product: 'feather',
    produceTime: 42,
    hungerDrain: 2.5,
    speed: 48,
    radius: 27,
    role: 'producer',
    description: 'Ест траву → перо (+7 000)',
  },
  cat: {
    id: 'cat',
    name: 'Кот-помощник',
    shortName: 'Кот',
    cost: 500,
    speed: 82,
    radius: 19,
    role: 'collector',
    description: 'Сам собирает продукты на склад',
  },
  dog: {
    id: 'dog',
    name: 'Собака-охранник',
    shortName: 'Пёс',
    cost: 1200,
    speed: 92,
    radius: 21,
    role: 'guard',
    description: 'Замедляет и отгоняет медведей',
  },
};

export const ITEM_DEFS: Record<ItemType, ItemDef> = {
  egg: { id: 'egg', name: 'Яйцо', shortName: 'Яйцо', price: 10, size: 1 },
  powder: { id: 'powder', name: 'Яичный порошок', shortName: 'Порош.', price: 50, size: 1 },
  cake: { id: 'cake', name: 'Кекс', shortName: 'Кекс', price: 160, size: 2 },
  meat: { id: 'meat', name: 'Мясо', shortName: 'Мясо', price: 200, size: 2 },
  smoked_meat: { id: 'smoked_meat', name: 'Копчёное мясо', shortName: 'Копч.', price: 450, size: 2 },
  milk: { id: 'milk', name: 'Молоко', shortName: 'Мол.', price: 1000, size: 2 },
  cheese: { id: 'cheese', name: 'Сыр', shortName: 'Сыр', price: 2400, size: 3 },
  feather: { id: 'feather', name: 'Перо страуса', shortName: 'Перо', price: 7000, size: 2 },
  fan: { id: 'fan', name: 'Веер', shortName: 'Веер', price: 16000, size: 3 },
  bear_panda: { id: 'bear_panda', name: 'Панда (клетка)', shortName: 'Панда', price: 60, size: 3, isBear: true, bearType: 'panda' },
  bear_brown: { id: 'bear_brown', name: 'Бурый (клетка)', shortName: 'Бурый', price: 110, size: 4, isBear: true, bearType: 'brown' },
  bear_grizzly: { id: 'bear_grizzly', name: 'Гризли (клетка)', shortName: 'Гризли', price: 180, size: 5, isBear: true, bearType: 'grizzly' },
  bear_polar: { id: 'bear_polar', name: 'Белый (клетка)', shortName: 'Белый', price: 260, size: 6, isBear: true, bearType: 'polar' },
};

export const BEAR_DEFS: Record<BearType, BearDef> = {
  panda: {
    id: 'panda',
    name: 'Панда',
    tapsRequired: 4,
    sellValue: 60,
    itemType: 'bear_panda',
    speed: 36,
    size: 3,
    cageEscapeTime: 14,
    colorBody: '#F4F4F0',
    colorBelly: '#242424',
  },
  brown: {
    id: 'brown',
    name: 'Бурый медведь',
    tapsRequired: 6,
    sellValue: 110,
    itemType: 'bear_brown',
    speed: 44,
    size: 4,
    cageEscapeTime: 12,
    colorBody: '#7D4B24',
    colorBelly: '#B57B48',
  },
  grizzly: {
    id: 'grizzly',
    name: 'Гризли',
    tapsRequired: 8,
    sellValue: 180,
    itemType: 'bear_grizzly',
    speed: 52,
    size: 5,
    cageEscapeTime: 10,
    colorBody: '#4F3523',
    colorBelly: '#7C5A3F',
  },
  polar: {
    id: 'polar',
    name: 'Белый медведь',
    tapsRequired: 10,
    sellValue: 260,
    itemType: 'bear_polar',
    speed: 58,
    size: 6,
    cageEscapeTime: 9,
    colorBody: '#EAF1F5',
    colorBelly: '#CFDCE5',
  },
};

export const FACTORY_DEFS: Record<FactoryId, FactoryDef> = {
  powder: {
    id: 'powder',
    name: 'Порошковая фабрика',
    shortName: 'Порошок',
    input: 'egg',
    output: 'powder',
    duration: 6,
    roofColor: '#D97B29',
    wallColor: '#F7E5C6',
    accentColor: '#FFD166',
  },
  bakery: {
    id: 'bakery',
    name: 'Пекарня',
    shortName: 'Пекарня',
    input: 'powder',
    output: 'cake',
    duration: 8,
    roofColor: '#C9444B',
    wallColor: '#FFF1E0',
    accentColor: '#FF9EBB',
  },
  smokehouse: {
    id: 'smokehouse',
    name: 'Коптильня',
    shortName: 'Коптил.',
    input: 'meat',
    output: 'smoked_meat',
    duration: 8.5,
    roofColor: '#6D4533',
    wallColor: '#DFC5A4',
    accentColor: '#E85D04',
  },
  cheese: {
    id: 'cheese',
    name: 'Сырзавод',
    shortName: 'Сырзавод',
    input: 'milk',
    output: 'cheese',
    duration: 9.5,
    roofColor: '#D49A1A',
    wallColor: '#FFF8D6',
    accentColor: '#FFE066',
  },
  fan: {
    id: 'fan',
    name: 'Веерная мастерская',
    shortName: 'Веерная',
    input: 'feather',
    output: 'fan',
    duration: 11,
    roofColor: '#2E7D8B',
    wallColor: '#E6F5F7',
    accentColor: '#72EFDD',
  },
};

export const FACTORY_ORDER: FactoryId[] = ['powder', 'bakery', 'smokehouse', 'cheese', 'fan'];

export const BONUS_DEFS: Record<BonusId, BonusDef> = {
  fertilizer: {
    id: 'fertilizer',
    name: 'Удобрение',
    cost: 120,
    duration: 25,
    description: 'Вырастит 4 куста травы и ускорит рост ×2 на 25 сек.',
  },
  super_feed: {
    id: 'super_feed',
    name: 'Супер-корм',
    cost: 250,
    duration: 25,
    description: 'Удваивает скорость производства и сытость на 25 сек.',
  },
  repair_kit: {
    id: 'repair_kit',
    name: 'Ремкомплект',
    cost: 200,
    duration: 25,
    description: 'Мгновенно завершает текущие заказы заводов и ускоряет ×2.5.',
  },
};

export const UPGRADE_VALUES = {
  warehouse: [20, 28, 38, 50, 65, 90, 120, 150],
  truck_speed: [45, 34, 25, 17, 11], // seconds for real tempo
  truck_cargo: [10, 15, 22, 30, 42, 58, 78, 100],
  well_cap: [5, 8, 12, 16, 20, 28, 38, 50],
  well_cost: [19, 14, 10, 6, 3, 2, 1, 1],
  factories: [1, 1.35, 1.75, 2.25, 3.0],
};

export const UPGRADE_DEFS: Record<UpgradeId, UpgradeDef> = {
  warehouse: {
    id: 'warehouse',
    name: 'Склад',
    description: 'Увеличивает вместимость склада для товаров и медведей.',
    maxLevel: 7,
    costs: [180, 480, 1200, 3500, 8000, 18000, 36000],
    values: ['20 мест', '28 мест', '38 мест', '50 мест', '65 мест', '90 мест', '120 мест', '150 мест'],
  },
  truck_speed: {
    id: 'truck_speed',
    name: 'Скорость грузовика',
    description: 'Сокращает время поездки на рынок (в реальном темпе).',
    maxLevel: 4,
    costs: [220, 600, 1500, 4000],
    values: ['45 сек', '34 сек', '25 сек', '17 сек', '11 сек'],
  },
  truck_cargo: {
    id: 'truck_cargo',
    name: 'Кузов грузовика',
    description: 'Позволяет загружать больше товаров за один рейс.',
    maxLevel: 7,
    costs: [200, 550, 1400, 3800, 9000, 20000, 40000],
    values: ['10 мест', '15 мест', '22 места', '30 мест', '42 места', '58 мест', '78 мест', '100 мест'],
  },
  well: {
    id: 'well',
    name: 'Колодец',
    description: 'Больше воды за раз и дешевле пополнение.',
    maxLevel: 7,
    costs: [150, 400, 1000, 2800, 6500, 14000, 28000],
    values: ['5 / 19м', '8 / 14м', '12 / 10м', '16 / 6м', '20 / 3м', '28 / 2м', '38 / 1м', '50 / 1м'],
  },
  factories: {
    id: 'factories',
    name: 'Заводы',
    description: 'Ускоряет переработку на всех пяти фабриках.',
    maxLevel: 4,
    costs: [260, 750, 2000, 5500],
    values: ['×1.0', '×1.35', '×1.75', '×2.25', '×3.0'],
  },
};

export const LEVEL_DEFS: LevelDef[] = [
  {
    id: 1,
    name: 'Утро на хуторе',
    subtitle: 'Посади траву, собери яйца и отправь грузовик на рынок.',
    startCoins: 180,
    startAnimals: ['chicken'],
    goals: [
      { kind: 'item', item: 'egg', target: 4, label: 'Яйца' },
      { kind: 'coins', target: 250, label: 'Монеты' },
    ],
    bearPool: ['panda'],
    bearInterval: [28, 40],
    parTime: 175,
  },
  {
    id: 2,
    name: 'Первая выпечка',
    subtitle: 'Переработай яйца в порошок и поймай озорную панду.',
    startCoins: 340,
    startAnimals: ['chicken', 'chicken'],
    goals: [
      { kind: 'item', item: 'powder', target: 2, label: 'Порошок' },
      { kind: 'bears', target: 1, label: 'Медведи' },
      { kind: 'coins', target: 600, label: 'Монеты' },
    ],
    bearPool: ['panda'],
    bearInterval: [22, 34],
    parTime: 220,
  },
  {
    id: 3,
    name: 'Свинарник и пекарня',
    subtitle: 'Вырасти свинью, испеки кекс и отбивайся от бурых.',
    startCoins: 1450,
    startAnimals: ['chicken', 'chicken'],
    goals: [
      { kind: 'item', item: 'meat', target: 2, label: 'Мясо' },
      { kind: 'item', item: 'cake', target: 1, label: 'Кекс' },
      { kind: 'bears', target: 2, label: 'Медведи' },
    ],
    bearPool: ['panda', 'brown'],
    bearInterval: [20, 32],
    parTime: 260,
  },
  {
    id: 4,
    name: 'Дымок коптильни',
    subtitle: 'Закопти мясо и накопи серьёзный капитал на корову.',
    startCoins: 2400,
    startAnimals: ['chicken', 'chicken', 'pig'],
    goals: [
      { kind: 'item', item: 'smoked_meat', target: 2, label: 'Копч. мясо' },
      { kind: 'bears', target: 2, label: 'Медведи' },
      { kind: 'coins', target: 4500, label: 'Монеты' },
    ],
    bearPool: ['brown', 'grizzly'],
    bearInterval: [19, 30],
    parTime: 290,
  },
  {
    id: 5,
    name: 'Сырная долина',
    subtitle: 'Сыроварня работает на полную — берегись гризли!',
    startCoins: 11800,
    startAnimals: ['cow', 'pig'],
    goals: [
      { kind: 'item', item: 'cheese', target: 1, label: 'Сыр' },
      { kind: 'bears', target: 3, label: 'Медведи' },
      { kind: 'coins', target: 18000, label: 'Монеты' },
    ],
    bearPool: ['brown', 'grizzly'],
    bearInterval: [18, 28],
    parTime: 320,
  },
  {
    id: 6,
    name: 'Страусиная империя',
    subtitle: 'Произведи роскошный веер и останови белых медведей.',
    startCoins: 76000,
    startAnimals: ['cow', 'ostrich'],
    goals: [
      { kind: 'item', item: 'fan', target: 1, label: 'Веер' },
      { kind: 'bears', target: 4, label: 'Медведи' },
      { kind: 'coins', target: 95000, label: 'Монеты' },
    ],
    bearPool: ['grizzly', 'polar'],
    bearInterval: [17, 26],
    parTime: 360,
  },
];

export interface GrassPatch {
  id: number;
  x: number;
  y: number;
  growth: number; // 0..1
  amount: number; // 0..1 remaining food
  swayPhase: number;
  hasFlower: boolean;
  flowerColor: string;
}

export interface AnimalEntity {
  id: number;
  type: AnimalType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number; // 1 right, -1 left
  targetX: number;
  targetY: number;
  state: 'wander' | 'seek_grass' | 'eating' | 'seek_item' | 'chase_bear' | 'evade' | 'tossed';
  fullness: number; // 0..100
  produceTimer: number;
  canProduce: boolean; // only true after eating grass for current cycle
  eatConsumed: number; // amount eaten in current meal
  walkPhase: number;
  blinkTimer: number;
  isBlinking: boolean;
  squash: number; // >0 squash/stretch hop animation
  eatTimer: number;
  targetId: number | null;
  tossTimer: number;
  tossSpin: number;
  barkCooldown: number;
  idleTimer: number;
}

export interface BearEntity {
  id: number;
  type: BearType;
  x: number;
  y: number;
  facing: number;
  state: 'falling' | 'roam' | 'roar' | 'caged' | 'escaping';
  fallY: number;
  taps: number;
  maxTaps: number;
  walkPhase: number;
  roarTimer: number;
  hitFlash: number;
  cageShake: number;
  cageEscapeTimer: number;
  slowTimer: number;
  attackCooldown: number;
  targetX: number;
  targetY: number;
}

export interface GroundItem {
  id: number;
  type: ItemType;
  x: number;
  y: number;
  z: number; // bounce height
  vz: number;
  vx: number;
  vy: number;
  age: number;
  lifeTime: number; // items gently expire after long time
  collecting: boolean;
  collectProgress: number;
  startX: number;
  startY: number;
}

export interface FactoryState {
  id: FactoryId;
  active: boolean;
  progress: number; // 0..1
  elapsed: number;
  duration: number;
  smokeTimer: number;
  bounce: number;
}

export interface TruckState {
  status: 'parked' | 'leaving' | 'away' | 'returning';
  x: number; // logical offset from parked position
  tripElapsed: number;
  tripDuration: number;
  cargo: Partial<Record<ItemType, number>>;
  pendingCoins: number;
  wheelAngle: number;
  dustTimer: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'water' | 'smoke' | 'dust' | 'spark' | 'coin' | 'leaf' | 'ring';
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface SaveData {
  unlockedLevel: number;
  levelStars: Record<number, number>;
  upgrades: UpgradesState;
  soundEnabled: boolean;
  truckSpeedMode: TruckSpeedMode;
  endlessBestCoins: number;
  endlessSnapshot?: {
    coins: number;
    elapsed: number;
    warehouse: Partial<Record<ItemType, number>>;
    animals: AnimalType[];
    totalEarned: number;
    bearsCaught: number;
  };
}

export interface UISnapshot {
  screen: GameScreen;
  mode: GameMode;
  levelId: number;
  coins: number;
  totalEarned: number;
  elapsed: number;
  water: number;
  waterMax: number;
  wellCost: number;
  warehouse: Partial<Record<ItemType, number>>;
  warehouseUsed: number;
  warehouseCap: number;
  truck: TruckState;
  truckCargoCap: number;
  truckSpeedMode: TruckSpeedMode;
  truckTripSeconds: number;
  upgrades: UpgradesState;
  bonuses: Record<BonusId, number>; // remaining seconds
  animalCounts: Record<AnimalType, number>;
  bearsActive: number;
  bearsCaught: number;
  itemsProduced: Partial<Record<ItemType, number>>;
  goals: { label: string; current: number; target: number; done: boolean; kind: LevelGoal['kind']; item?: ItemType }[];
  unlockedLevel: number;
  levelStars: Record<number, number>;
  lastStars: number;
  soundEnabled: boolean;
  toast: string | null;
  endlessBestCoins: number;
  hasEndlessSave: boolean;
  factoryReadyCount: number;
}

export function formatCoins(n: number): string {
  return Math.floor(n).toLocaleString('ru-RU');
}

export function formatShortCoins(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace('.0', '')}M`;
  if (n >= 10000) return `${Math.round(n / 1000)}к`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace('.0', '')}к`;
  return String(Math.floor(n));
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

export const DEFAULT_UPGRADES: UpgradesState = {
  warehouse: 0,
  truck_speed: 0,
  truck_cargo: 0,
  well: 0,
  factories: 0,
};

export const SAVE_KEY = 'farm_frenzy_2_mobile_save_v1';
