const Game = {
  state: null,
  keys: {},
  pointer: { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 },

  startRun() {
    AudioSys.init();
    AudioSys.startMusic();
    const s = SaveSys.data;
    const hero = CHARS_DB.find(c => c.id === s.selectedHero) || CHARS_DB[0];
    const lvlCfg = getLevelConfig(s.selectedLevel);
    const b = CombatEngine.calcPlayerBonuses(s, hero);

    const maxHp = Math.round(hero.hp + b.hp);
    const maxEs = Math.round(hero.es + b.es);
    const startSpellIdx = HERO_UNIQUE_MAP[hero.skill] || 0;

    const obstacles = new Array();
    const shapes = Array(lvlCfg.obsType, 'rock', 'wall');
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2, d = 240 + Math.random() * 2200;
      const sh = i % 3 === 0 ? lvlCfg.obsType : shapes[i % shapes.length];
      obstacles.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: 22 + Math.random() * 14, shape: sh });
    }

    const props = new Array();
    const propKinds = Array('barrel', 'urn', 'altar');
    for (let i = 0; i < 36; i++) {
      const a = Math.random() * Math.PI * 2, d = 200 + Math.random() * 2000;
      props.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, kind: propKinds[i % 3], broken: false });
    }

    this.state = {
      running: true, paused: false, victory: false, endless: false,
      time: 0, elapsed: 0, timeLeft: 180, shake: 0,
      kills: 0, blood: 0, shards: 0, xp: 0, nextXp: 25, lvl: 1, rerolls: 1, revived: false,
      bossPhase: false, bossArena: null, boss: null, portal: null, lvlCfg, hero,
      leechCd: 0, magnetAllTimer: 0, pickupSpawnTimer: 14, ultMeteorTimer: 0,
      dpsLog: {}, synergies: {}, lastLoot: { blood: 0, shards: 0, doubled: false },
      mults: {
        dmg: 1 + b.dmg / 100, cd: Math.max(0.35, 1 - b.cd / 100), crit: b.crit,
        aoe: b.aoe / 100, greed: 1 + b.greed / 100, ult: 1 + b.ult / 100,
        leech: b.leech, proj: 0, bounce: 0, pierce: 0, bossDmg: 0, echo: 0
      },
      player: {
        x: 0, y: 0, r: 16, hp: maxHp, maxHp, es: maxEs, maxEs, esDelay: 0,
        armor: Math.max(0, hero.armor + b.armor - lvlCfg.darkPressure),
        speed: hero.speed * (1 + b.speed / 100), magnet: 100 * (1 + b.magnet / 100),
        invuln: 0, slowTimer: 0, dashCd: 0, dashTime: 0, dashDx: 1, dashDy: 0,
        flasks: 3, ultCharge: 0, ultActive: 0,
        ultName: hero.ultName, color: hero.color, cape: hero.cape
      },
      spells: Array({ idx: startSpellIdx, lvl: 1, timer: 0 }),
      mutators: {}, fusions: {},
      enemies: new Array(), enemyBullets: new Array(), bullets: new Array(),
      auras: new Array(), orbitals: new Array(), lightnings: new Array(),
      spikes: new Array(), minions: new Array(), blastWaves: new Array(), hazards: new Array(),
      gems: new Array(), pickups: new Array(), particles: new Array(),
      obstacles, props, activeEvent: null, eventTimer: 22, eventBuff: 0, spawnTimer: 0
    };

    this.recalcSynergies();
    document.getElementById('eventBanner').style.display = 'none';
    document.getElementById('citadelModal').classList.remove('active');
    document.getElementById('endModal').classList.remove('active');
    document.getElementById('bossHud').style.display = 'none';
    this.updateHUD();
  },
  triggerDash() {
    const st = this.state;
    if (!st || !st.running || st.paused || st.player.dashCd > 0) return;
    st.player.dashCd = 3.5; st.player.dashTime = 0.22;
    st.player.invuln = Math.max(st.player.invuln, 0.35);
    AudioSys.play(420, 'sine', 0.14, 0.04);
    RenderEngine.addText(st.player.x, st.player.y - 22, '💨 РЫВОК!', '#38bdf8', 13);
  },

  recalcSynergies() {
    const st = this.state, counts = {};
    st.spells.forEach(slot => { const sc = (SPELLS_DB[slot.idx] || SPELLS_DB[0]).school; counts[sc] = (counts[sc] || 0) + 1; });
    st.synergies = counts;
    const bar = document.getElementById('synergyBar'); bar.innerHTML = '';
    const labels = {
      blood: '🩸 Сет Крови (3): +25% Урона', flame: '🔥 Сет Пламени (3): Взрыв врагов',
      frost: '❄️ Сет Мороза (3): Замедление врагов', storm: '⚡ Сет Грозы (3): +20% Скорости',
      steel: '🗡️ Сет Стали (3): +15 Брони', venom: '🧪 Сет Яда (3): Распад душ', astral: '🌌 Сет Астрала (3): +25% Опыта'
    };
    Object.keys(counts).forEach(k => { if (counts[k] >= 3 && labels[k]) bar.innerHTML += `<div class="syn-badge">${labels[k]}</div>`; });
  },

  executeBossSkill(st, e) {
    const sk = e.bossSkill;
    if (sk === 'summon') {
      const pool = ENEMIES_DB.filter(m => m.epoch === st.lvlCfg.epochIdx);
      for (let i = 0; i < 4; i++) {
        const p = pool[i % pool.length], a = (i * Math.PI) / 2;
        st.enemies.push({ ...p, x: e.x + Math.cos(a) * 55, y: e.y + Math.sin(a) * 55, hp: p.hp * st.lvlCfg.hpMult, maxHp: p.hp * st.lvlCfg.hpMult, speed: p.spd, dmg: p.dmg * st.lvlCfg.dmgMult, frozen: 0, flash: 0 });
      }
    } else if (sk === 'nova' || sk === 'beam_spin' || sk === 'multi_chaos') {
      for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI * 2) / 14 + st.time;
        st.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, dmg: e.dmg * 0.85, life: 3.0 });
      }
    } else if (sk === 'web_trap') {
      st.hazards.push({ x: st.player.x, y: st.player.y, r: 44, dmg: e.dmg * 0.6, life: 6.0, isWeb: true });
    } else if (sk === 'charge') {
      const a = Math.atan2(st.player.y - e.y, st.player.x - e.x);
      e.x += Math.cos(a) * 145; e.y += Math.sin(a) * 145; st.shake = 0.3;
    } else if (sk === 'sniper_volley') {
      const base = Math.atan2(st.player.y - e.y, st.player.x - e.x);
      for (let i = -2; i <= 2; i++) {
        const a = base + i * 0.14;
        st.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, dmg: e.dmg, life: 2.5 });
      }
    } else if (sk === 'teleport_slash') {
      e.x = st.player.x + (Math.random() - 0.5) * 90; e.y = st.player.y + (Math.random() - 0.5) * 90;
      st.blastWaves.push({ x: e.x, y: e.y, r: 10, maxR: 80, color: e.color, life: 0.28 });
    } else if (sk === 'meteor_rain') {
      for (let i = 0; i < 3; i++) {
        const mx = st.player.x + (Math.random() - 0.5) * 220, my = st.player.y + (Math.random() - 0.5) * 220;
        st.blastWaves.push({ x: mx, y: my, r: 10, maxR: 90, color: '#f97316', life: 0.35, meteor: true });
        if (Math.hypot(st.player.x - mx, st.player.y - my) < 95 && st.player.invuln <= 0) this.hurtPlayer(e.dmg * 1.2);
      }
    } else if (sk === 'frost_nova') {
      st.blastWaves.push({ x: e.x, y: e.y, r: 10, maxR: 150, color: '#38bdf8', life: 0.35 });
      if (Math.hypot(st.player.x - e.x, st.player.y - e.y) < 155) st.player.slowTimer = 2.5;
    }
  },
  openLevelUp() {
    const st = this.state;
    st.paused = true; this.pointer.active = false; this.pointer.id = null;
    AudioSys.play(540, 'triangle', 0.25, 0.04);

    const pool = new Array();
    FUSIONS_DB.forEach(f => {
      const spSlot = st.spells.find(x => SPELLS_DB[x.idx].id === f.reqSpell);
      if (!st.fusions[f.id] && spSlot && spSlot.lvl >= 5 && (st.mutators[f.reqMut] || 0) >= 1) {
        pool.push({ type: 'fusion', id: f.id, name: f.name, icon: f.icon, tag: 'СЛИЯНИЕ РУН', desc: f.desc });
      }
    });
    SPELLS_DB.forEach(sp => {
      const existing = st.spells.find(x => x.idx === sp.idx);
      if (existing && existing.lvl < sp.maxLvl) pool.push({ type: 'spell', idx: sp.idx, name: sp.name, icon: sp.icon, tag: `Руна • Ур.${existing.lvl + 1}`, desc: sp.desc });
      else if (!existing && st.spells.length < 8) pool.push({ type: 'spell', idx: sp.idx, name: sp.name, icon: sp.icon, tag: 'Новая Руна', desc: sp.desc });
    });
    MUTATORS_DB.forEach(m => {
      const cur = st.mutators[m.id] || 0;
      if (cur < m.maxLvl) pool.push({ type: 'mut', id: m.id, name: m.name, icon: m.icon, tag: `Мутатор • Ур.${cur + 1}`, desc: m.desc });
    });

    pool.sort(() => Math.random() - 0.5);
    const chosen = pool.slice(0, 3);
    const fallbacks = Array(
      { type: 'heal', name: 'Кровавый Нектар', icon: '🍷', tag: 'БОНУС', desc: 'Восстанавливает 25% HP и Барьер' },
      { type: 'blood', name: 'Сокровище Бездны', icon: '🩸', tag: 'БОНУС', desc: '+40 Крови в копилку забега' },
      { type: 'power', name: 'Печать Ярости', icon: '⚔️', tag: 'БОНУС', desc: '+15% ко всему урону в этом забеге' }
    );
    let fb = 0; while (chosen.length < 3) chosen.push(fallbacks[fb++ % fallbacks.length]);

    const grid = document.getElementById('rewardGrid'); grid.innerHTML = '';
    chosen.forEach(c => {
      const el = document.createElement('div');
      el.className = 'card' + (c.type === 'fusion' ? ' evo' : (c.type === 'mut' ? ' mut' : ''));
      el.innerHTML = `<div class="card-icon">${c.icon}</div><div class="card-name">${c.name}</div><div class="card-lvl">${c.tag}</div><div class="card-desc">${c.desc}</div>`;
      el.onclick = () => this.applyReward(c);
      grid.appendChild(el);
    });

    const rBtn = document.getElementById('rerollBtn');
    rBtn.textContent = st.rerolls > 0 ? `🔄 Обновить выбор (${st.rerolls})` : '📺 Обновить выбор (за рекламу)';
    rBtn.disabled = false;
    document.getElementById('rewardModal').classList.add('active');
  },
  applyReward(c) {
    const st = this.state;
    if (c.type === 'spell') {
      const ex = st.spells.find(x => x.idx === c.idx);
      if (ex) ex.lvl++; else st.spells.push({ idx: c.idx, lvl: 1, timer: 0 });
      this.recalcSynergies();
    } else if (c.type === 'mut') {
      st.mutators[c.id] = (st.mutators[c.id] || 0) + 1;
      const m = MUTATORS_DB.find(x => x.id === c.id);
      if (m.stat === 'cd') st.mults.cd = Math.max(0.25, st.mults.cd * (1 - m.val));
      else st.mults[m.stat] = (st.mults[m.stat] || 0) + m.val;
    } else if (c.type === 'fusion') st.fusions[c.id] = true;
    else if (c.type === 'heal') { st.player.hp = Math.min(st.player.maxHp, st.player.hp + st.player.maxHp * 0.25); st.player.es = st.player.maxEs; }
    else if (c.type === 'blood') st.blood += 40;
    else if (c.type === 'power') st.mults.dmg += 0.15;

    AudioSys.play(720, 'sine', 0.14, 0.04);
    document.getElementById('rewardModal').classList.remove('active');
    st.paused = false; this.updateHUD();
  },

  useFlask() {
    const st = this.state;
    if (!st || !st.running || st.paused || st.player.flasks <= 0 || st.player.hp >= st.player.maxHp) return;
    st.player.flasks--; st.player.hp = Math.min(st.player.maxHp, st.player.hp + st.player.maxHp * 0.30);
    AudioSys.play(620, 'sine', 0.18, 0.04); RenderEngine.addText(st.player.x, st.player.y - 25, '+30% HP', '#22c55e', 14);
    this.updateHUD();
  },

  renderDpsTable(st) {
    const box = document.getElementById('dpsBox');
    const entries = Object.entries(st.dpsLog).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) { box.innerHTML = ''; return; }
    let html = '<div style="font-weight:900;color:#fde047;margin-bottom:5px;">📊 СТАТИСТИКА УРОНА ЗА ЗАБЕГ:</div>';
    entries.forEach(([name, dmg]) => { html += `<div class="dps-row"><span>${name}</span><strong style="color:#f87171;">${dmg.toLocaleString()} ед.</strong></div>`; });
    box.innerHTML = html;
  },

  finishRun(win) {
    const st = this.state;
    st.running = false; st.activeEvent = null;
    document.getElementById('eventBanner').style.display = 'none';
    document.getElementById('tutorialBanner').style.display = 'none';

    const s = SaveSys.data;
    const endlessBonus = st.endless ? 1.5 : 1;
    const finalBlood = Math.round(st.blood * (win ? 1 : 0.5) * endlessBonus);
    const finalShards = st.shards + (win ? 1 : 0);
    st.lastLoot = { blood: finalBlood, shards: finalShards, doubled: false };

    s.blood += finalBlood; s.shards += finalShards; s.stats.kills += st.kills;
    const relBanner = document.getElementById('newRelicBanner');
    relBanner.style.display = 'none';

    if (win) {
      s.stats.bosses++; s.stats.maxLvl = Math.max(s.stats.maxLvl, st.lvlCfg.id);
      if (s.heroProgress[st.hero.id] === st.lvlCfg.id) { s.heroProgress[st.hero.id]++; s.selectedLevel = s.heroProgress[st.hero.id]; }
      if (Math.random() < 0.15 && s.relics.length < RELICS_DB.length) {
        const newRel = RELICS_DB[s.relics.length];
        s.relics.push(newRel.id);
        relBanner.style.display = 'block';
        relBanner.textContent = `🏺 НАЙДЕНА ДРЕВНЯЯ РЕЛИКВИЯ: ${newRel.icon} ${newRel.name} (+5% УРОНА НАВСЕГДА)!`;
      }
    }
    SaveSys.save();

    document.getElementById('endTitle').textContent = win ? '🏆 ХРАНИТЕЛЬ ПОВЕРЖЕН!' : '💀 ТЬМА ПОГЛОТИЛА ГЕРОЯ';
    document.getElementById('endStats').textContent = `Убито: ${st.kills} • Кровь: +🩸 ${finalBlood} • Осколки: +💎 ${finalShards}`;
    document.getElementById('pauseBuildBox').innerHTML = '';
    this.renderDpsTable(st);

    const dblBtn = document.getElementById('doubleLootBtn');
    dblBtn.style.display = (finalBlood > 0 || finalShards > 0) ? 'inline-block' : 'none';
    dblBtn.disabled = false;

    document.getElementById('reviveBtn').style.display = (!win && !st.revived) ? 'inline-block' : 'none';
    document.getElementById('resumeBtn').style.display = 'none';
    document.getElementById('endModal').classList.add('active');
  },
  update(dt) {
    const st = this.state;
    if (!st || !st.running || st.paused) return;

    st.time += dt;
    if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 1.8);
    if (st.player.invuln > 0) st.player.invuln -= dt;
    if (st.player.ultActive > 0) st.player.ultActive -= dt;
    if (st.player.dashCd > 0) st.player.dashCd = Math.max(0, st.player.dashCd - dt);
    if (st.player.dashTime > 0) st.player.dashTime -= dt;
    if (st.player.slowTimer > 0) st.player.slowTimer -= dt;
    if (st.eventBuff > 0) st.eventBuff -= dt;
    if (st.leechCd > 0) st.leechCd -= dt;
    if (st.magnetAllTimer > 0) st.magnetAllTimer -= dt;

    const tutB = document.getElementById('tutorialBanner');
    if (!SaveSys.data.tutorialDone && st.time < 18) {
      tutB.style.display = 'block';
      if (st.time < 6) tutB.textContent = '💡 Двигайся клавишами WASD / Стрелками или тяни стик мышью/пальцем';
      else if (st.time < 12) tutB.textContent = '💡 Жми [Shift] или правую кнопку мыши для Рывка с неуязвимостью!';
      else tutB.textContent = '💡 Копи шкалу Ультимейта и жми [Пробел] для сокрушительной атаки!';
    } else {
      tutB.style.display = 'none';
      if (st.time >= 18 && !SaveSys.data.tutorialDone) { SaveSys.data.tutorialDone = true; SaveSys.save(); }
    }

    if (st.ultMeteorTimer > 0) {
      st.ultMeteorTimer -= dt;
      if (Math.random() < 0.35 && st.enemies.length > 0) {
        const t = st.enemies[Math.floor(Math.random() * st.enemies.length)];
        st.blastWaves.push({ x: t.x, y: t.y, r: 10, maxR: 115, color: st.hero.color, life: 0.3, meteor: true });
        CombatEngine.damageEnemy(st, t, (110 + st.lvl * 15) * st.mults.dmg, true, true, 'Ультимейт');
      }
    }

    if (st.player.esDelay > 0) st.player.esDelay -= dt;
    else if (st.player.es < st.player.maxEs) st.player.es = Math.min(st.player.maxEs, st.player.es + (st.player.maxEs * 0.06) * dt);

    if ((st.pickupSpawnTimer -= dt) <= 0) {
      const ang = Math.random() * Math.PI * 2, dist = 160 + Math.random() * 240;
      st.pickups.push({ x: st.player.x + Math.cos(ang) * dist, y: st.player.y + Math.sin(ang) * dist, type: Math.random() < 0.6 ? 'heart' : 'magnet', life: 35 });
      st.pickupSpawnTimer = 18 + Math.random() * 8;
    }

    if (st.portal && !st.endless) { st.endless = true; st.bossPhase = false; }

    if (!st.bossPhase) {
      st.elapsed += dt;
      if (!st.endless) {
        st.timeLeft = Math.max(0, 180 - st.elapsed);
        if (st.timeLeft <= 0) CombatEngine.spawnGuardian(st, st.lvlCfg);
      }
      if ((st.spawnTimer -= dt) <= 0) {
        CombatEngine.spawnWave(st, st.lvlCfg);
        st.spawnTimer = Math.max(0.35, 1.2 - st.elapsed * 0.004);
      }
    }

    if (!st.bossPhase && !st.activeEvent && (st.eventTimer -= dt) <= 0) {
      const tpl = ARENA_EVENTS_DB[Math.floor(Math.random() * ARENA_EVENTS_DB.length)], a = Math.random() * Math.PI * 2;
      st.activeEvent = { ...tpl, x: st.player.x + Math.cos(a) * 260, y: st.player.y + Math.sin(a) * 260, timer: tpl.duration };
      st.eventTimer = 38;
    }
    if (st.activeEvent) {
      const ev = st.activeEvent, banner = document.getElementById('eventBanner');
      banner.style.display = 'block'; banner.textContent = `${ev.name} • Осталось: ${Math.ceil(ev.timer)}с`;
      if (Math.hypot(st.player.x - ev.x, st.player.y - ev.y) <= ev.radius && (ev.timer -= dt) <= 0) {
        if (ev.id === 'obelisk') st.blood += 30;
        else if (ev.id === 'rift') st.shards += 1;
        else if (ev.id === 'shrine_power') st.eventBuff = 15;
        else if (ev.id === 'shrine_heal') st.player.hp = Math.min(st.player.maxHp, st.player.hp + st.player.maxHp * 0.35);
        else if (ev.id === 'goblin') st.blood += 45;
        AudioSys.play(820, 'triangle', 0.25, 0.04); RenderEngine.addText(st.player.x, st.player.y - 30, 'СОБЫТИЕ ВЫПОЛНЕНО!', '#facc15', 16);
        st.activeEvent = null; banner.style.display = 'none';
      }
    }

    let mx = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) - (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
    let my = (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) - (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0);
    if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; st.player.dashDx = mx; st.player.dashDy = my; }
    else if (this.pointer.active) { mx = this.pointer.dx; my = this.pointer.dy; if (mx || my) { st.player.dashDx = mx; st.player.dashDy = my; } }

    const stormSpeed = st.synergies.storm >= 3 ? 1.2 : 1;
    const slowMult = st.player.slowTimer > 0 ? 0.65 : 1;
    const curSpeed = st.player.dashTime > 0 ? st.player.speed * 3.4 : st.player.speed * stormSpeed * slowMult;
    const moveX = st.player.dashTime > 0 ? st.player.dashDx : mx;
    const moveY = st.player.dashTime > 0 ? st.player.dashDy : my;
    st.player.x += moveX * curSpeed * dt; st.player.y += moveY * curSpeed * dt;

    if (st.portal && Math.hypot(st.player.x - st.portal.x, st.player.y - st.portal.y) < st.portal.r + st.player.r) {
      this.finishRun(true); return;
    }

    if (st.bossArena) {
      const bd = Math.hypot(st.player.x - st.bossArena.x, st.player.y - st.bossArena.y) || 1;
      if (bd > st.bossArena.r - st.player.r) {
        st.player.x = st.bossArena.x + ((st.player.x - st.bossArena.x) / bd) * (st.bossArena.r - st.player.r);
        st.player.y = st.bossArena.y + ((st.player.y - st.bossArena.y) / bd) * (st.bossArena.r - st.player.r);
      }
    }

    st.obstacles.forEach(o => {
      const d = Math.hypot(st.player.x - o.x, st.player.y - o.y) || 1;
      if (d < st.player.r + o.r) { st.player.x = o.x + ((st.player.x - o.x) / d) * (st.player.r + o.r); st.player.y = o.y + ((st.player.y - o.y) / d) * (st.player.r + o.r); }
    });
    CombatEngine.castSpells(st, dt);

    for (let i = st.hazards.length - 1; i >= 0; i--) {
      const hz = st.hazards[i];
      if ((hz.life -= dt) <= 0) { st.hazards.splice(i, 1); continue; }
      if (Math.hypot(st.player.x - hz.x, st.player.y - hz.y) < hz.r + st.player.r) {
        if (hz.isWeb) st.player.slowTimer = 0.5;
        else if (st.player.invuln <= 0) this.hurtPlayer(hz.dmg);
      }
    }

    for (let i = st.minions.length - 1; i >= 0; i--) {
      const m = st.minions[i];
      if ((m.life -= dt) <= 0) { st.minions.splice(i, 1); continue; }
      if (m.hitCd > 0) m.hitCd -= dt;
      const target = st.enemies[i % st.enemies.length];
      if (target) {
        const d = Math.hypot(target.x - m.x, target.y - m.y) || 1;
        m.x += ((target.x - m.x) / d) * 260 * dt; m.y += ((target.y - m.y) / d) * 260 * dt;
        if (d < target.r + 12 && m.hitCd <= 0) { CombatEngine.damageEnemy(st, target, m.dmg, false, true, 'Призванные миньоны'); m.hitCd = 0.45; }
      }
    }

    for (let i = st.bullets.length - 1; i >= 0; i--) {
      const b = st.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (let p = 0; p < st.props.length; p++) {
        const pr = st.props[p];
        if (!pr.broken && Math.hypot(pr.x - b.x, pr.y - b.y) < 18) { CombatEngine.breakProp(st, pr); b.life = 0; break; }
      }
      for (let j = 0; j < st.enemies.length; j++) {
        const e = st.enemies[j];
        if (!e.dead && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 7) {
          CombatEngine.damageEnemy(st, e, b.dmg, false, false, b.srcName || 'Руна');
          if ((b.bounce || 0) > 0) {
            b.bounce--;
            const nxt = st.enemies.find(x => !x.dead && x !== e);
            if (nxt) { const a = Math.atan2(nxt.y - b.y, nxt.x - b.x); b.vx = Math.cos(a) * 520; b.vy = Math.sin(a) * 520; b.angle = a; break; }
          }
          if (--b.pierce <= 0) { b.life = 0; break; }
        }
      }
      if (b.life <= 0) st.bullets.splice(i, 1);
    }
    const frostSlow = st.synergies.frost >= 3 ? 0.72 : 1;
    for (let i = st.enemies.length - 1; i >= 0; i--) {
      const e = st.enemies[i];
      if (e.dead) { st.enemies.splice(i, 1); continue; }
      if (e.flash > 0) e.flash -= dt;
      if (e.frozen > 0) { e.frozen -= dt; continue; }

      if (e.isChampion && (e.champTimer -= dt) <= 0) {
        e.champTimer = 2.8;
        if (e.mod === 'Огненный след') st.hazards.push({ x: e.x, y: e.y, r: 26, dmg: e.dmg * 0.5, life: 4.5 });
        else if (e.mod === 'Призыватель' && st.enemies.length < 130) {
          st.enemies.push({ ...ENEMIES_DB[0], x: e.x + 25, y: e.y, hp: e.maxHp * 0.2, maxHp: e.maxHp * 0.2, speed: 155, dmg: e.dmg * 0.5, xp: 2, frozen: 0, flash: 0 });
        }
      }

      const d = Math.hypot(st.player.x - e.x, st.player.y - e.y) || 1;
      e.x += ((st.player.x - e.x) / d) * e.speed * frostSlow * dt;
      e.y += ((st.player.y - e.y) / d) * e.speed * frostSlow * dt;
      if (e.ranged && d < 460 && (e.shootTimer -= dt) <= 0) {
        const ang = Math.atan2(st.player.y - e.y, st.player.x - e.x);
        st.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * 250, vy: Math.sin(ang) * 250, dmg: e.dmg * 0.9, life: 2.5 });
        e.shootTimer = 2.6 + Math.random();
      }
      if (e.isBoss) {
        e.attackTimer -= dt;
        if (e.attackTimer <= 0.8 && !e.telegraph) e.telegraph = { dx: st.player.x - e.x, dy: st.player.y - e.y, r: 95 };
        if (e.attackTimer <= 0) {
          if (e.telegraph && Math.hypot(st.player.x - (e.x + e.telegraph.dx), st.player.y - (e.y + e.telegraph.dy)) <= e.telegraph.r && st.player.invuln <= 0) this.hurtPlayer(e.dmg * 1.45);
          this.executeBossSkill(st, e);
          e.telegraph = null; e.attackTimer = 2.8;
        }
      }
      if (d < st.player.r + e.r && st.player.invuln <= 0) {
        if (e.mod === 'Морозный') st.player.slowTimer = 2.0;
        this.hurtPlayer(e.dmg);
      }
    }

    for (let i = st.enemyBullets.length - 1; i >= 0; i--) {
      const eb = st.enemyBullets[i];
      eb.x += eb.vx * dt; eb.y += eb.vy * dt; eb.life -= dt;
      if (Math.hypot(st.player.x - eb.x, st.player.y - eb.y) < st.player.r + 6 && st.player.invuln <= 0) { this.hurtPlayer(eb.dmg); eb.life = 0; }
      if (eb.life <= 0) st.enemyBullets.splice(i, 1);
    }

    for (let i = st.pickups.length - 1; i >= 0; i--) {
      const pk = st.pickups[i]; pk.life -= dt;
      if (Math.hypot(st.player.x - pk.x, st.player.y - pk.y) < st.player.r + 18) {
        if (pk.type === 'heart') { const h = Math.round(st.player.maxHp * 0.18); st.player.hp = Math.min(st.player.maxHp, st.player.hp + h); RenderEngine.addText(st.player.x, st.player.y - 25, `+${h} HP ❤️`, '#ef4444', 15); }
        else if (pk.type === 'chest') {
          st.blood += 25;
          st.player.ultCharge = Math.min(100, st.player.ultCharge + 15);
          const gotShard = Math.random() < 0.05;
          if (gotShard) st.shards += 1;
          AudioSys.play(880, 'triangle', 0.3, 0.05);
          RenderEngine.addText(st.player.x, st.player.y - 30, gotShard ? '🧰 СУНДУК: +25 🩸 +15% УЛЬТЫ +1 💎!' : '🧰 СУНДУК: +25 🩸 И +15% УЛЬТЫ!', '#facc15', 15);
        } else { st.magnetAllTimer = 3.5; RenderEngine.addText(st.player.x, st.player.y - 25, 'МАГНИТ! 🧲', '#38bdf8', 15); }
        st.pickups.splice(i, 1);
      } else if (pk.life <= 0) st.pickups.splice(i, 1);
    }

    const astralExp = st.synergies.astral >= 3 ? 1.25 : 1;
    for (let i = st.gems.length - 1; i >= 0; i--) {
      const g = st.gems[i], d = Math.hypot(st.player.x - g.x, st.player.y - g.y) || 1;
      if (d < (st.magnetAllTimer > 0 ? 99999 : st.player.magnet)) {
        const spd = st.magnetAllTimer > 0 ? 780 : 430;
        g.x += ((st.player.x - g.x) / d) * spd * dt; g.y += ((st.player.y - g.y) / d) * spd * dt;
      }
      if (d < st.player.r + 11) {
        if (g.type === 'shard') st.shards += g.val;
        else if ((st.xp += g.val * astralExp) >= st.nextXp) { st.xp -= st.nextXp; st.lvl++; st.nextXp = Math.floor(st.nextXp * 1.28 + 14); this.openLevelUp(); }
        st.gems.splice(i, 1);
      }
    }

    st.particles = st.particles.filter(p => { p.x += p.vx * dt; p.y += p.vy * dt; return (p.life -= dt) > 0; });
    RenderEngine.floatingTexts = RenderEngine.floatingTexts.filter(ft => { ft.y -= 28 * dt; return (ft.life -= dt) > 0; });
    this.updateHUD();
  },
  hurtPlayer(rawDmg) {
    const st = this.state, steelArmor = st.synergies.steel >= 3 ? 15 : 0;
    const reduced = Math.max(2, rawDmg - (st.player.armor + steelArmor));
    st.player.invuln = 0.25; st.player.esDelay = 4.5; st.shake = Math.max(st.shake, 0.22);
    AudioSys.play(130, 'sawtooth', 0.12, 0.03);
    if (st.player.es > 0) { const abs = Math.min(st.player.es, reduced); st.player.es -= abs; st.player.hp -= (reduced - abs); }
    else st.player.hp -= reduced;
    if (st.player.hp <= 0) { st.player.hp = 0; this.finishRun(false); }
  },

  updateHUD() {
    const st = this.state; if (!st) return;
    document.getElementById('xpFill').style.width = Math.min(100, (st.xp / st.nextXp) * 100) + '%';
    document.getElementById('xpText').textContent = `УР. ${st.lvl} • ${Math.floor(st.xp)} / ${st.nextXp} ОПЫТА`;
    document.getElementById('hpFill').style.width = Math.max(0, (st.player.hp / st.player.maxHp) * 100) + '%';
    document.getElementById('hpText').textContent = `${Math.ceil(st.player.hp)} / ${st.player.maxHp} HP`;
    document.getElementById('esFill').style.width = st.player.maxEs > 0 ? Math.max(0, (st.player.es / st.player.maxEs) * 100) + '%' : '0%';
    document.getElementById('esText').textContent = `${Math.ceil(st.player.es)} / ${st.player.maxEs} БАРЬЕР`;
    document.getElementById('actLocBox').textContent = st.lvlCfg.name;

    if (st.endless) {
      const m = String(Math.floor(st.elapsed / 60)).padStart(2, '0'), sec = String(Math.floor(st.elapsed % 60)).padStart(2, '0');
      document.getElementById('timerBox').textContent = `♾ БЕЗДНА ${m}:${sec} (🌀 Портал)`;
    } else {
      const m = String(Math.floor(st.timeLeft / 60)).padStart(2, '0'), sec = String(Math.floor(st.timeLeft % 60)).padStart(2, '0');
      document.getElementById('timerBox').textContent = st.bossPhase ? '👑 БОЙ С ХРАНИТЕЛЕМ' : `⏱ ${m}:${sec}`;
    }

    document.getElementById('killsBox').textContent = `💀 ${st.kills}`;
    document.getElementById('lootBox').textContent = `🩸 ${st.blood} • 💎 ${st.shards}`;

    const dBtn = document.getElementById('dashBtn');
    dBtn.textContent = st.player.dashCd > 0 ? `💨 Рывок (${st.player.dashCd.toFixed(1)}с)` : '💨 Рывок [Shift]';
    dBtn.disabled = st.player.dashCd > 0;

    document.getElementById('flaskBtn').textContent = `🧪 Флакон (${st.player.flasks})`;
    const uBtn = document.getElementById('ultBtn');
    uBtn.textContent = `🔥 УЛЬТА (${Math.floor(st.player.ultCharge)}%)`;
    uBtn.disabled = st.player.ultCharge < 100 || st.player.ultActive > 0;

    const gBar = document.getElementById('gemBar'); gBar.innerHTML = '';
    st.spells.forEach(slot => { const sp = SPELLS_DB[slot.idx], fused = !!st.fusions[sp.id]; gBar.innerHTML += `<div class="gem-slot ${fused ? 'evo' : ''}">${sp.icon}<span>${slot.lvl}</span></div>`; });
    if (st.boss) { document.getElementById('bossHud').style.display = 'block'; document.getElementById('bossName').textContent = st.boss.name; document.getElementById('bossHpFill').style.width = Math.max(0, (st.boss.hp / st.boss.maxHp) * 100) + '%'; }
    else document.getElementById('bossHud').style.display = 'none';
  }
};
window.addEventListener('keydown', e => {
  Game.keys[e.code] = true;
  if (e.code === 'Space' && Game.state) CombatEngine.triggerUltimate(Game.state);
  if (e.code === 'KeyQ') Game.useFlask();
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') Game.triggerDash();
});
window.addEventListener('keyup', e => { Game.keys[e.code] = false; });

canvas.addEventListener('pointerdown', e => {
  if (e.button === 2) { Game.triggerDash(); return; }
  if (Game.state && Game.state.running && !Game.state.paused && !Game.pointer.active) {
    Game.pointer.active = true;
    Game.pointer.id = e.pointerId;
    Game.pointer.sx = e.clientX;
    Game.pointer.sy = e.clientY;
    Game.pointer.dx = 0;
    Game.pointer.dy = 0;
  }
});
window.addEventListener('pointermove', e => {
  if (!Game.pointer.active || e.pointerId !== Game.pointer.id) return;
  const vx = e.clientX - Game.pointer.sx, vy = e.clientY - Game.pointer.sy, len = Math.hypot(vx, vy);
  Game.pointer.dx = len > 8 ? vx / len : 0;
  Game.pointer.dy = len > 8 ? vy / len : 0;
});
const stopMovePointer = e => {
  if (Game.pointer.active && e.pointerId === Game.pointer.id) {
    Game.pointer.active = false;
    Game.pointer.id = null;
    Game.pointer.dx = 0;
    Game.pointer.dy = 0;
  }
};
window.addEventListener('pointerup', stopMovePointer);
window.addEventListener('pointercancel', stopMovePointer);

const bindTap = (id, fn) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.onpointerdown = e => { e.stopPropagation(); fn(); };
  el.onclick = e => { e.stopPropagation(); };
};

document.getElementById('startRunBtn').onclick = () => Game.startRun();
bindTap('dashBtn', () => Game.triggerDash());
bindTap('flaskBtn', () => Game.useFlask());
bindTap('ultBtn', () => { if (Game.state) CombatEngine.triggerUltimate(Game.state); });
bindTap('pauseBtn', () => {
  const st = Game.state; if (!st || !st.running) return;
  st.paused = true;
  document.getElementById('endTitle').textContent = '⏸ ПАУЗА • СВОДКА ГЕРОЯ';
  document.getElementById('endStats').textContent = `${st.lvlCfg.name} • Убито: ${st.kills}`;
  document.getElementById('pauseBuildBox').innerHTML = `<strong>Параметры:</strong> Урон x${st.mults.dmg.toFixed(2)} • Крит ${Math.round(st.mults.crit)}% • Броня ${st.player.armor} • Скорость ${Math.round(st.player.speed)} • Перезарядка x${st.mults.cd.toFixed(2)}`;
  Game.renderDpsTable(st);
  document.getElementById('doubleLootBtn').style.display = 'none';
  document.getElementById('reviveBtn').style.display = 'none';
  document.getElementById('resumeBtn').style.display = 'inline-block';
  document.getElementById('endModal').classList.add('active');
});

document.getElementById('rerollBtn').onclick = () => {
  const st = Game.state; if (!st) return;
  if (st.rerolls > 0) { st.rerolls--; Game.openLevelUp(); }
  else { PlatformSDK.showRewarded(() => Game.openLevelUp()); }
};
document.getElementById('doubleLootBtn').onclick = () => {
  const st = Game.state; if (!st || st.lastLoot.doubled) return;
  PlatformSDK.showRewarded(() => {
    st.lastLoot.doubled = true;
    SaveSys.data.blood += st.lastLoot.blood; SaveSys.data.shards += st.lastLoot.shards;
    SaveSys.save(); AudioSys.play(840, 'triangle', 0.25);
    document.getElementById('doubleLootBtn').disabled = true;
    document.getElementById('endStats').textContent = `Убито: ${st.kills} • Кровь: +🩸 ${st.lastLoot.blood * 2} (x2!) • Осколки: +💎 ${st.lastLoot.shards * 2} (x2!)`;
  });
};
document.getElementById('reviveBtn').onclick = () => {
  const st = Game.state; if (!st || st.revived) return;
  PlatformSDK.showRewarded(() => {
    st.revived = true; st.player.hp = st.player.maxHp; st.player.es = st.player.maxEs; st.player.invuln = 2.5; st.running = true;
    document.getElementById('endModal').classList.remove('active');
  });
};
document.getElementById('toCitadelBtn').onclick = () => {
  PlatformSDK.showInterstitial(() => {
    document.getElementById('endModal').classList.remove('active');
    MetaUI.refreshAll();
    document.getElementById('citadelModal').classList.add('active');
  });
};
document.getElementById('resumeBtn').onclick = () => { if (Game.state) Game.state.paused = false; document.getElementById('endModal').classList.remove('active'); };

PlatformSDK.init();
SaveSys.load();
MetaUI.init();
let lastFrame = performance.now();
function mainLoop(now) { const dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now; if (Game.state && Game.state.running) { Game.update(dt); RenderEngine.drawWorld(Game.state, Game.state.lvlCfg); } requestAnimationFrame(mainLoop); }
requestAnimationFrame(mainLoop);
