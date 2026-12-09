const GREAT_SIGNS = [
  ['Жертвенный Алтарь', '🔥', 'dmg', 30, 'Великий Знак: +30% к общему урону'],
  ['Ледяная Оболочка', '❄️', 'es', 110, 'Великий Знак: +110 к максимальному Барьеру'],
  ['Неотвратимый Удар', '⚔️', 'dmg', 25, 'Великий Знак: +25% базового урона всех умений'],
  ['Пакт Тени', '🦇', 'leech', 0.0025, 'Великий Знак: +0.25% вампиризма от урона'],
  ['Владыка Бури', '⚡', 'cd', 12, 'Великий Знак: -12% перезарядки всех заклинаний'],
  ['Каменный Колосс', '🛡️', 'armor', 16, 'Великий Знак: +16 Брони и +60 макс. HP'],
  ['Око Астрала', '🌌', 'aoe', 25, 'Великий Знак: +25% к радиусу всех областей и аур'],
  ['Гнев Сверхновой', '🌟', 'ult', 20, 'Великий Знак: Ультимейт заряжается на 20% быстрее'],
  ['Ловец Душ', '💎', 'greed', 20, 'Великий Знак: +20% добычи Крови в забегах'],
  ['Призрачный Шаг', '👟', 'speed', 18, 'Великий Знак: +18% к скорости движения героя']
];

const CONSTELLATION_NODES = [];
const CONSTELLATION_LINKS = [];

(function buildConstellations() {
  const cx = 1200, cy = 850;
  CONSTELLATION_NODES.push({
    id: 0, x: cx, y: cy, tier: 'root', icon: '☀️',
    name: 'Сердце Вечной Ночи', stat: 'dmg', val: 8, cost: 0,
    desc: 'Центр Небосвода Созвездий (+8% урона)'
  });

  const arms = 12;
  const perArm = 24;
  const minorStats = [
    ['dmg', 3, 'Звезда Силы (+3% урона)'],
    ['hp', 10, 'Звезда Крови (+10 макс. HP)'],
    ['es', 10, 'Звезда Эфира (+10 макс. Барьера)'],
    ['cd', 2, 'Звезда Ритма (-2% перезарядки)'],
    ['crit', 2, 'Звезда Точности (+2% шанса крита)'],
    ['aoe', 3, 'Звезда Простора (+3% радиуса умений)'],
    ['greed', 4, 'Звезда Жатвы (+4% добычи крови)']
  ];

  let idCounter = 1;
  for (let a = 0; a < arms; a++) {
    const baseAngle = (a / arms) * Math.PI * 2;
    let prevId = 0;
    for (let s = 1; s <= perArm; s++) {
      const dist = 75 + s * 34;
      const wave = Math.sin(s * 0.4 + a) * 0.14;
      const angle = baseAngle + wave;
      const x = Math.round(cx + Math.cos(angle) * dist);
      const y = Math.round(cy + Math.sin(angle) * dist * 0.72);

      const isGreat = (s === 8 || s === 16 || s === 24);
      const id = idCounter++;

      if (isGreat) {
        const gs = GREAT_SIGNS[(a + Math.floor(s / 8)) % GREAT_SIGNS.length];
        CONSTELLATION_NODES.push({
          id, x, y, tier: 'great', icon: gs[1],
          name: gs[0], stat: gs[2], val: gs[3], cost: 10 + Math.floor(s / 2),
          desc: gs[4]
        });
      } else {
        const ms = minorStats[(a + s) % minorStats.length];
        CONSTELLATION_NODES.push({
          id, x, y, tier: 'minor', icon: '✦',
          name: ms[2].split(' (')[0], stat: ms[0], val: ms[1], cost: 2 + Math.floor(s / 3),
          desc: ms[2]
        });
      }

      CONSTELLATION_LINKS.push([prevId, id]);
      if (s % 6 === 0 && a > 0) {
        CONSTELLATION_LINKS.push([id, id - perArm]);
      }
      prevId = id;
    }
  }
})();
