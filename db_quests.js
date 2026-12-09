const ARENA_EVENTS_DB = [
  { id: 'obelisk', name: '🩸 Обелиск Крови', desc: 'Удерживай круг 12 сек: +50 Крови и взрыв врагов!', duration: 12, radius: 95, color: '#ef4444' },
  { id: 'rift', name: '🌌 Разлом Пустоты', desc: 'Зачисти портал за 15 сек: +3 Осколка Звезд!', duration: 15, radius: 105, color: '#a855f7' },
  { id: 'shrine_power', name: '⚔️ Святилище Ярости', desc: 'Войди в круг: +50% урона на 15 сек!', duration: 3, radius: 75, color: '#f59e0b' },
  { id: 'shrine_heal', name: '💚 Источник Жизни', desc: 'Войди в круг: полное исцеление HP и Барьера!', duration: 3, radius: 75, color: '#22c55e' },
  { id: 'goblin', name: '💰 Кладоискатель Бездны', desc: 'Поймай беглеца за 14 сек: двойной сундук ресурсов!', duration: 14, radius: 60, color: '#facc15' }
];

const QUESTS_DB = [];
for (let i = 1; i <= 30; i++) {
  const type = i % 3;
  if (type === 1) {
    const target = i * 150;
    QUESTS_DB.push({
      id: `q_kills_${i}`, type: 'kills', target, rewardBlood: i * 60, rewardShards: Math.ceil(i / 2),
      name: `Истребитель Тьмы #${i}`, desc: `Повергнуть ${target} монстров за все забеги`
    });
  } else if (type === 2) {
    const target = Math.min(100, i * 3);
    QUESTS_DB.push({
      id: `q_lvl_${i}`, type: 'maxLvl', target, rewardBlood: i * 80, rewardShards: i,
      name: `Покоритель Эпох #${i}`, desc: `Пройти локацию ${target}-го уровня`
    });
  } else {
    const target = i * 2;
    QUESTS_DB.push({
      id: `q_boss_${i}`, type: 'bosses', target, rewardBlood: i * 90, rewardShards: i,
      name: `Охотник на Хранителей #${i}`, desc: `Победить ${target} Хранителей локаций`
    });
  }
}

