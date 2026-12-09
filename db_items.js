const EQUIP_SLOTS = [
  { id: 'weapon', name: 'Оружие Бездны', icon: '⚔️', stat: 'dmg', baseVal: 12, unit: '% урона' },
  { id: 'offhand', name: 'Гримуар Ночи', icon: '📖', stat: 'cd', baseVal: 4, unit: '% скорости рун' },
  { id: 'armor', name: 'Доспех Тени', icon: '🛡️', stat: 'hp', baseVal: 30, unit: ' макс. HP' },
  { id: 'helm', name: 'Венец Мрака', icon: '👑', stat: 'es', baseVal: 25, unit: ' Барьера' },
  { id: 'gloves', name: 'Перчатки Когтя', icon: '🧤', stat: 'crit', baseVal: 3, unit: '% шанса крита' },
  { id: 'boots', name: 'Сапоги Ветра', icon: '👢', stat: 'speed', baseVal: 5, unit: '% скорости бега' },
  { id: 'ring', name: 'Перстень Крови', icon: '💍', stat: 'greed', baseVal: 10, unit: '% добычи крови' },
  { id: 'amulet', name: 'Талисман Звезд', icon: '📿', stat: 'ult', baseVal: 8, unit: '% заряда Ульты' }
];

const CITADEL_GIFTS = [
  { id: 'g_dmg', name: 'Алтарь Ярости', icon: '🔥', max: 25, cost: 40, stat: 'dmg', val: 8, desc: '+8% ко всему урону за уровень' },
  { id: 'g_hp', name: 'Источник Крови', icon: '❤️', max: 25, cost: 35, stat: 'hp', val: 25, desc: '+25 макс. HP за уровень' },
  { id: 'g_es', name: 'Купол Эфира', icon: '💠', max: 25, cost: 35, stat: 'es', val: 20, desc: '+20 макс. Барьера за уровень' },
  { id: 'g_armor', name: 'Панцирь Ночи', icon: '🛡️', max: 20, cost: 45, stat: 'armor', val: 2, desc: '+2 Брони (снижение урона) за уровень' },
  { id: 'g_spd', name: 'Крылья Тени', icon: '👟', max: 15, cost: 45, stat: 'speed', val: 5, desc: '+5% скорости бега за уровень' },
  { id: 'g_mag', name: 'Зов Бездны', icon: '🧲', max: 15, cost: 30, stat: 'magnet', val: 18, desc: '+18% радиуса сбора кристаллов' },
  { id: 'g_greed', name: 'Жатва Душ', icon: '🩸', max: 25, cost: 50, stat: 'greed', val: 12, desc: '+12% добычи Крови и Осколков' },
  { id: 'g_ult', name: 'Сердце Затмения', icon: '🌟', max: 15, cost: 60, stat: 'ult', val: 8, desc: '+8% скорости заряда Ультимейта' }
];

const RELICS_DB = [];
const RELIC_PREFIXES = ['Багровый', 'Теневой', 'Ледяной', 'Пепельный', 'Грозовой', 'Астральный', 'Костяной', 'Древний', 'Проклятый', 'Звездный'];
const RELIC_BASES = ['Кубок', 'Клинок', 'Светильник', 'Зеркало', 'Песочные Часы', 'Корона'];
for (let i = 0; i < 60; i++) {
  const pref = RELIC_PREFIXES[i % RELIC_PREFIXES.length];
  const base = RELIC_BASES[Math.floor(i / RELIC_PREFIXES.length) % RELIC_BASES.length];
  RELICS_DB.push({
    id: `relic_${i}`,
    name: `${pref} ${base}`,
    icon: '🏺',
    bonusDmg: 5 + (i % 10) * 2,
    desc: `Древняя реликвия: дает +${5 + (i % 10) * 2}% к общему урону при нахождении в сундуках Хранителей.`
  });
}

