const EPOCHS_DB = [
  ['Проклятые Земли', '🪦', '#181424', '#261f38', '#4c1d95', 'grave', 'cemetery', 0],
  ['Шепчущий Лес', '🌲', '#0c2414', '#143820', '#15803d', 'tree', 'forest', 1],
  ['Гнилые Топи', '🧪', '#122410', '#1d3819', '#4d7c0f', 'swamp', 'swamp', 2],
  ['Забытые Катакомбы', '💀', '#1c1b22', '#2b2936', '#475569', 'wall', 'catacombs', 3],
  ['Ледяной Предел', '❄️', '#0b2236', '#133754', '#0369a1', 'ice', 'ice', 4],
  ['Пики Бурь', '⚡', '#111636', '#1b2352', '#3730a3', 'rock', 'storm', 5],
  ['Пепельная Бездна', '🌋', '#290c0c', '#3d1313', '#991b1b', 'lava_rock', 'abyss', 6],
  ['Кузница Демонов', '🔥', '#2b1109', '#421b0e', '#9a3412', 'anvil', 'forge', 7],
  ['Багровый Собор', '⛪', '#240b24', '#381238', '#701a75', 'pillar', 'cathedral', 8],
  ['Залы Инквизиции', '⚖️', '#29170a', '#3d2310', '#854d0e', 'wall', 'inquisition', 9],
  ['Затонувший Город', '🌊', '#08222b', '#0f3645', '#0e7490', 'coral', 'sunken', 10],
  ['Костяная Пустыня', '🏜️', '#291d0e', '#3d2c16', '#92400e', 'ribcage', 'desert', 11],
  ['Астральный Разлом', '🌌', '#180b30', '#27124d', '#5b21b6', 'crystal', 'astral', 12],
  ['Осколки Пустоты', '🌀', '#11092e', '#1c104a', '#312e81', 'crystal', 'void', 13],
  ['Внешний Бастион', '🏰', '#240d17', '#381524', '#9f1239', 'wall', 'bastion', 14],
  ['Трон Вечной Ночи', '👑', '#261807', '#3b260c', '#a16207', 'pillar', 'throne', 15]
];

const EPOCH_MOBS = [
  [['zombie', 'Восставший Мертвец', '#65a30d'], ['skeleton', 'Костяной Воин', '#e2e8f0'], ['ghost', 'Кладбищенский Дух', '#94a3b8'], ['hound', 'Могильный Пёс', '#7f1d1d'], ['necro', 'Гробокопатель', '#7e22ce']],
  [['wolf', 'Лютоволк Чащи', '#78350f'], ['ent', 'Гнилой Древень', '#15803d'], ['spider', 'Лесной Шелкопряд', '#4d7c0f'], ['swarm', 'Кровавый Нетопырь', '#991b1b'], ['witch', 'Ведьма Пустоши', '#a855f7']],
  [['slime', 'Болотная Слизь', '#84cc16'], ['toad', 'Ядовитый Жаболюд', '#3f6212'], ['ghost', 'Блуждающий Огонёк', '#2dd4bf'], ['bomber', 'Чумной Утопленник', '#65a30d'], ['mage', 'Шаман Топей', '#10b981']],
  [['skeleton', 'Страж Склепа', '#cbd5e1'], ['swarm', 'Пещерная Гаргулья', '#64748b'], ['knight', 'Проклятый Легионер', '#475569'], ['necro', 'Лич Катакомб', '#c084fc'], ['brute', 'Костяной Голем', '#94a3b8']],
  [['elemental', 'Ледяной Элементаль', '#38bdf8'], ['wolf', 'Снежный Барг', '#bae6fd'], ['ghost', 'Вьюжная Баньши', '#7dd3fc'], ['brute', 'Морозный Йети', '#0284c7'], ['mage', 'Криомант Севера', '#0ea5e9']],
  [['swarm', 'Грозовой Сокол', '#818cf8'], ['knight', 'Рыцарь Молний', '#6366f1'], ['elemental', 'Искровой Дух', '#a5b4fc'], ['mage', 'Жрец Бури', '#4f46e5'], ['brute', 'Громовой Титан', '#3730a3']],
  [['hound', 'Адская Гончая', '#ef4444'], ['bomber', 'Пепельный Смертник', '#f97316'], ['elemental', 'Лавовый Элементаль', '#dc2626'], ['mage', 'Пиромант Бездны', '#fb923c'], ['brute', 'Огненный Ифрит', '#b91c1c']],
  [['knight', 'Адский Кузнец', '#ea580c'], ['golem', 'Железный Автоматон', '#78716c'], ['hound', 'Огненный Вепрь', '#c2410c'], ['bomber', 'Живая Бомба', '#f59e0b'], ['brute', 'Демон Наковальни', '#9a3412']],
  [['knight', 'Храмовник Крови', '#e11d48'], ['ghost', 'Плачущая Статуя', '#f472b6'], ['mage', 'Кардинал Тьмы', '#c026d3'], ['swarm', 'Кровавый Серафим', '#fb7185'], ['brute', 'Палач Собора', '#9f1239']],
  [['knight', 'Охотник на Ведьм', '#d97706'], ['archer', 'Арбалетчик Ордена', '#f59e0b'], ['hound', 'Пёс Инквизиции', '#b45309'], ['mage', 'Судья Еретиков', '#fbbf24'], ['brute', 'Железная Дева', '#78350f']],
  [['slime', 'Глубоководный Полип', '#06b6d4'], ['knight', 'Утонувший Рыцарь', '#0891b2'], ['ghost', 'Сирена Бездны', '#22d3ee'], ['mage', 'Жрец Ктулху', '#0e7490'], ['brute', 'Краб-Левиафан', '#155e75']],
  [['spider', 'Песчаный Скорпион', '#d97706'], ['skeleton', 'Мумия Фараона', '#eab308'], ['swarm', 'Саранча Пустыни', '#ca8a04'], ['necro', 'Жрец Песков', '#f59e0b'], ['brute', 'Костяной Сфинкс', '#a16207']],
  [['ghost', 'Звёздный Фантом', '#c084fc'], ['elemental', 'Сгусток Эфира', '#a855f7'], ['mage', 'Астромант', '#e879f9'], ['knight', 'Страж Горизонта', '#9333ea'], ['brute', 'Астральный Колосс', '#6b21a8']],
  [['spider', 'Пожиратель Пустоты', '#6366f1'], ['ghost', 'Тень Безликого', '#818cf8'], ['bomber', 'Нестабильный Разлом', '#4f46e5'], ['mage', 'Вестник Хаоса', '#a78bfa'], ['brute', 'Порождение Бездны', '#312e81']],
  [['knight', 'Чёрный Гвардеец', '#f43f5e'], ['archer', 'Снайпер Цитадели', '#fb7185'], ['hound', 'Кровавый Цербер', '#e11d48'], ['necro', 'Архимаг Бастиона', '#be123c'], ['brute', 'Осадный Огр', '#881337']],
  [['knight', 'Лорд Вечной Ночи', '#facc15'], ['swarm', 'Дракон Затмения', '#eab308'], ['mage', 'Первородный Вампир', '#f59e0b'], ['ghost', 'Дух Древнего Короля', '#fde047'], ['brute', 'Аватар Тьмы', '#ca8a04']]
];

const ENEMIES_DB = new Array();
EPOCH_MOBS.forEach((list, eIdx) => {
  list.forEach((m, mIdx) => {
    const [kind, label, color] = m;
    const baseR = kind === 'brute' ? 22 : (kind === 'swarm' ? 11 : 15);
    const baseHp = kind === 'brute' ? 140 : (kind === 'knight' ? 105 : 44);
    const baseSpd = kind === 'swarm' || kind === 'wolf' || kind === 'hound' ? 148 : (kind === 'brute' ? 72 : 98);
    const ranged = kind === 'mage' || kind === 'necro' || kind === 'archer' || kind === 'witch';
    ENEMIES_DB.push({
      id: `mob_e${eIdx}_m${mIdx}`, epoch: eIdx, kind, name: label,
      r: baseR, hp: Math.round(baseHp * (1 + eIdx * 0.25)), spd: baseSpd,
      dmg: Math.round((16 + mIdx * 4) * (1 + eIdx * 0.22)),
      color, phase: kind === 'ghost', ranged, xp: 3 + Math.floor(eIdx * 0.8) + mIdx
    });
  });
});

const CHAMPION_MODS = [
  'Стремительный', 'Огненный след', 'Похититель жизни', 'Грозовой', 'Морозный', 'Каменная кожа',
  'Ядовитый', 'Берсерк', 'Телепортатор', 'Призыватель', 'Вампиризм', 'Шипастый'
];

const BOSS_ARCHETYPES = [
  ['lich', 'Архилич', 'summon', '#a855f7'],
  ['dragon', 'Древний Виверн', 'nova', '#ef4444'],
  ['spider_queen', 'Матриарх Пауков', 'web_trap', '#84cc16'],
  ['golem', 'Обсидиановый Колосс', 'charge', '#f97316'],
  ['seraph', 'Падший Серафим', 'beam_spin', '#facc15'],
  ['beholder', 'Око Бездны', 'sniper_volley', '#38bdf8'],
  ['reaper', 'Жнец Душ', 'teleport_slash', '#e11d48'],
  ['hydra', 'Трёхглавая Гидра', 'meteor_rain', '#10b981'],
  ['titan', 'Ледяной Титан', 'frost_nova', '#0ea5e9'],
  ['overlord', 'Владыка Затмения', 'multi_chaos', '#f43f5e']
];

const BOSS_EPITHETS = [
  'Кровавой Луны', 'Забытых Могил', 'Вечного Мрака', 'Пепельных Врат', 'Холодной Бездны',
  'Сломанных Цепей', 'Багрового Алтаря', 'Чёрного Солнца', 'Гнилых Костей', 'Разбитых Зеркал'
];

const LEVELS_DB = new Array();
const LOC_PREFIXES = ['Окраина', 'Тропа', 'Руины', 'Глубины', 'Алтарь', 'Сердце'];

for (let lvl = 1; lvl <= 100; lvl++) {
  const epochIdx = Math.min(15, Math.floor((lvl - 1) / 6.25));
  const ep = EPOCHS_DB[epochIdx];
  const sub = (lvl - 1) % 6;
  const bArch = BOSS_ARCHETYPES[(lvl * 3 + epochIdx) % BOSS_ARCHETYPES.length];
  const bEp = BOSS_EPITHETS[(lvl * 7 + sub) % BOSS_EPITHETS.length];

  LEVELS_DB.push({
    id: lvl, epochIdx, epochName: ep[0], icon: ep[1],
    name: `${lvl}. ${LOC_PREFIXES[sub]}: ${ep[0]}`,
    guardianName: `👑 ${bArch[1]} ${bEp} [Ур.${lvl}]`,
    bossShape: bArch[0],
    bossSkill: bArch[2],
    bossColor: bArch[3],
    hpMult: Number(Math.pow(1.34, lvl - 1).toFixed(2)),
    dmgMult: Number((1 + (lvl - 1) * 0.30).toFixed(2)),
    darkPressure: epochIdx * 8,
    lootMult: Number((1 + (lvl - 1) * 0.14).toFixed(2)),
    bg: ep[2], bgAlt: ep[3], obsColor: ep[4], obsType: ep[5], biome: ep[6], subIdx: sub
  });
}

function getLevelConfig(lvl) {
  if (lvl <= 100) return LEVELS_DB[lvl - 1];
  const ep = EPOCHS_DB[(lvl - 1) % 16];
  const bArch = BOSS_ARCHETYPES[lvl % BOSS_ARCHETYPES.length];
  return {
    id: lvl, epochIdx: (lvl - 1) % 16, epochName: 'Астральный Лабиринт', icon: '🌀',
    name: `${lvl}. Лабиринт: ${ep[0]}`, guardianName: `👑 ${bArch[1]} Бесконечности [Ур.${lvl}]`,
    bossShape: bArch[0], bossSkill: bArch[2], bossColor: bArch[3],
    hpMult: Number(Math.pow(1.34, lvl - 1).toFixed(2)),
    dmgMult: Number((1 + (lvl - 1) * 0.30).toFixed(2)),
    darkPressure: 110, lootMult: Number((1 + (lvl - 1) * 0.16).toFixed(2)),
    bg: ep[2], bgAlt: ep[3], obsColor: ep[4], obsType: ep[5], biome: ep[6], subIdx: lvl % 6
  };
}
