const AudioSys = {
  ctx: null,
  bgmTimer: null,
  muted: false,
  epochTracks: [
    { tempo: 460, bass: [110, 82.4, 87.3, 82.4], lead: [220, 261.6, 246.9, 220, 164.8, 196, 220, 196] },
    { tempo: 440, bass: [146.8, 110, 130.8, 110], lead: [293.7, 349.2, 440, 392, 349.2, 329.6, 293.7, 261.6] },
    { tempo: 500, bass: [98, 73.4, 82.4, 73.4], lead: [196, 233.1, 207.7, 196, 146.8, 174.6, 196, 164.8] },
    { tempo: 430, bass: [123.5, 92.5, 98, 92.5], lead: [246.9, 293.7, 369.9, 329.6, 293.7, 246.9, 220, 246.9] },
    { tempo: 480, bass: [164.8, 130.8, 146.8, 123.5], lead: [329.6, 392, 493.9, 440, 392, 329.6, 293.7, 329.6] },
    { tempo: 390, bass: [130.8, 98, 116.5, 98], lead: [261.6, 311.1, 392, 466.2, 392, 311.1, 261.6, 233.1] },
    { tempo: 400, bass: [87.3, 65.4, 73.4, 65.4], lead: [174.6, 220, 261.6, 233.1, 174.6, 164.8, 146.8, 174.6] },
    { tempo: 380, bass: [82.4, 61.7, 73.4, 61.7], lead: [164.8, 196, 246.9, 220, 164.8, 146.8, 130.8, 164.8] },
    { tempo: 510, bass: [110, 87.3, 98, 110], lead: [220, 329.6, 293.7, 261.6, 246.9, 220, 196, 220] },
    { tempo: 420, bass: [146.8, 116.5, 130.8, 146.8], lead: [293.7, 440, 392, 349.2, 329.6, 293.7, 261.6, 293.7] },
    { tempo: 490, bass: [130.8, 103.8, 116.5, 103.8], lead: [261.6, 349.2, 311.1, 261.6, 207.7, 233.1, 261.6, 233.1] },
    { tempo: 450, bass: [110, 82.4, 92.5, 82.4], lead: [220, 277.2, 329.6, 349.2, 329.6, 277.2, 220, 185] },
    { tempo: 470, bass: [164.8, 123.5, 146.8, 123.5], lead: [329.6, 415.3, 493.9, 554.4, 493.9, 415.3, 329.6, 293.7] },
    { tempo: 460, bass: [98, 73.4, 87.3, 73.4], lead: [196, 246.9, 293.7, 369.9, 293.7, 246.9, 196, 185] },
    { tempo: 410, bass: [123.5, 98, 110, 98], lead: [246.9, 329.6, 293.7, 246.9, 196, 220, 246.9, 220] },
    { tempo: 440, bass: [110, 73.4, 82.4, 110], lead: [220, 329.6, 440, 392, 329.6, 293.7, 261.6, 220] }
  ],
  bossTrack: { tempo: 240, bass: [82.4, 82.4, 87.3, 82.4], lead: [164.8, 246.9, 329.6, 349.2, 329.6, 246.9, 174.6, 261.6] },
  init() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended' && !this.muted) this.ctx.resume();
  },
  play(freq, type = 'sine', dur = 0.08, vol = 0.02, isMusic = false) {
    if (this.muted || document.hidden) return;
    const mult = SaveSys.data && SaveSys.data.settings ? (isMusic ? SaveSys.data.settings.bgmVol * 2 : SaveSys.data.settings.sfxVol * 2) : 1;
    if (mult <= 0.01) return;
    this.init();
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(vol * mult, this.ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0005, this.ctx.currentTime + dur);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(); osc.stop(this.ctx.currentTime + dur);
  },
  playSchool(school) {
    const map = { blood: [190, 'triangle', 0.09, 0.012], steel: [620, 'sine', 0.07, 0.012], flame: [130, 'triangle', 0.14, 0.015], frost: [840, 'sine', 0.08, 0.01], storm: [480, 'triangle', 0.07, 0.01], venom: [230, 'sine', 0.1, 0.012], astral: [720, 'sine', 0.11, 0.012] };
    const s = map[school] || map.blood;
    this.play(s[0] + (Math.random() - 0.5) * 35, s[1], s[2], s[3], false);
  },
  startMusic() {
    if (this.bgmTimer) return;
    let step = 0;
    const tick = () => {
      const st = Game.state, isBoss = st && st.boss, epIdx = st && st.lvlCfg ? st.lvlCfg.epochIdx : 0;
      const tr = isBoss ? this.bossTrack : (this.epochTracks[epIdx] || this.epochTracks[0]);
      if (st && st.running && !st.paused && !this.muted && !document.hidden) {
        this.play(tr.lead[step % tr.lead.length], isBoss ? 'triangle' : 'sine', isBoss ? 0.32 : 0.52, 0.022, true);
        if (step % (isBoss ? 2 : 4) === 0) this.play(tr.bass[(step / (isBoss ? 2 : 4)) % tr.bass.length], isBoss ? 'sawtooth' : 'triangle', isBoss ? 0.45 : 0.9, isBoss ? 0.016 : 0.024, true);
        step++;
      }
      this.bgmTimer = setTimeout(tick, tr.tempo);
    };
    tick();
  }
};
document.addEventListener('visibilitychange', () => {
  if (!AudioSys.ctx) return;
  if (document.hidden) AudioSys.ctx.suspend();
  else if (!AudioSys.muted) AudioSys.ctx.resume();
});
const CombatEngine = {
  calcPlayerBonuses(save, hero) {
    const b = { dmg: 0, hp: 0, es: 0, armor: 0, speed: 0, cd: 0, crit: 5, aoe: 0, magnet: 0, greed: 0, ult: 0, leech: 0 };
    hero.tree.forEach(n => { if (save.heroTrees[n.id]) b[n.stat] = (b[n.stat] || 0) + n.val; });
    CONSTELLATION_NODES.forEach(n => { if (save.constellations[n.id]) b[n.stat] = (b[n.stat] || 0) + n.val; });
    EQUIP_SLOTS.forEach(eq => { const lvl = save.equip[eq.id] || 0; b[eq.stat] = (b[eq.stat] || 0) + lvl * eq.baseVal; });
    CITADEL_GIFTS.forEach(g => { const lvl = save.gifts[g.id] || 0; b[g.stat] = (b[g.stat] || 0) + lvl * g.val; });
    b.dmg += (save.relics.length || 0) * 5;
    return b;
  },

  spawnWave(state, lvlCfg) {
    if (state.enemies.length >= 135) return;
    const pool = ENEMIES_DB.filter(e => e.epoch === lvlCfg.epochIdx);
    const count = Math.min(8, 3 + Math.floor(state.elapsed / 22));
    const endlessMult = state.endless ? (1 + (state.elapsed - 180) * 0.015) : 1;
    const timeScale = (1 + (state.elapsed / 180) * 1.35) * endlessMult;

    for (let i = 0; i < count; i++) {
      const proto = pool[Math.floor(Math.random() * pool.length)];
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.hypot(canvas.width, canvas.height) * 0.55 + 45;
      const isChamp = state.elapsed > 15 && Math.random() < 0.13;
      const mod = isChamp ? CHAMPION_MODS[Math.floor(Math.random() * CHAMPION_MODS.length)] : null;
      const xpVal = Math.round((proto.xp + lvlCfg.id * 1.5) * (isChamp ? 6 : 1));

      state.enemies.push({
        ...proto,
        x: state.player.x + Math.cos(angle) * dist,
        y: state.player.y + Math.sin(angle) * dist,
        hp: proto.hp * lvlCfg.hpMult * timeScale * (isChamp ? 4.5 : 1),
        maxHp: proto.hp * lvlCfg.hpMult * timeScale * (isChamp ? 4.5 : 1),
        speed: proto.spd * (mod === 'Стремительный' ? 1.4 : 1),
        dmg: proto.dmg * lvlCfg.dmgMult * endlessMult * (isChamp ? 1.65 : 1),
        r: proto.r * (isChamp ? 1.35 : 1),
        xp: xpVal, isChampion: isChamp, mod, frozen: 0,
        champTimer: 2.5, shootTimer: 2.0 + Math.random() * 1.4, flash: 0
      });
    }
  },

  spawnGuardian(state, lvlCfg) {
    state.bossPhase = true;
    state.enemies = state.enemies.filter(e => e.isChampion);
    state.bossArena = { x: state.player.x, y: state.player.y, r: 460 };

    const hp = 14500 * lvlCfg.hpMult;
    const boss = {
      id: `guardian_${lvlCfg.id}`, kind: 'boss', name: lvlCfg.guardianName,
      bossShape: lvlCfg.bossShape || 'dragon', bossSkill: lvlCfg.bossSkill || 'nova',
      x: state.player.x + 260, y: state.player.y, r: 44, hp, maxHp: hp,
      speed: 102 + (lvlCfg.id % 15), dmg: 44 * lvlCfg.dmgMult,
      color: lvlCfg.bossColor || '#facc15', isBoss: true, xp: 180 + lvlCfg.id * 5,
      frozen: 0, attackTimer: 2.0, telegraph: null, flash: 0
    };
    state.boss = boss; state.enemies.push(boss); state.shake = 0.45;
    AudioSys.play(140, 'triangle', 0.4, 0.04);
  },
  triggerUltimate(state) {
    if (state.player.ultCharge < 100 || state.player.ultActive > 0) return;
    state.player.ultCharge = 0; state.player.ultActive = 5.0;
    state.player.invuln = Math.max(state.player.invuln, 2.0); state.shake = 0.45;
    const hid = state.hero.id, dmg = (150 + state.lvl * 20) * state.mults.dmg;
    AudioSys.play(480, 'sine', 0.35, 0.04);
    RenderEngine.addText(state.player.x, state.player.y - 34, `🔥 ${state.player.ultName}!`, '#fbbf24', 18);

    if (['malgor', 'vesper', 'erebus', 'morpheus'].includes(hid)) {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        state.minions.push({ x: state.player.x + Math.cos(a) * 45, y: state.player.y + Math.sin(a) * 45, dmg: dmg * 0.45, life: 10, color: state.hero.color, hitCd: 0 });
      }
    } else if (['vlad', 'goliath', 'bathory'].includes(hid)) {
      state.enemies.slice(0, 22).forEach(e => {
        state.spikes.push({ x: e.x, y: e.y, r: 34, life: 0.9, color: state.hero.color });
        this.damageEnemy(state, e, e.isBoss ? dmg * 0.5 : dmg * 1.15, true, true, 'Ультимейт');
      });
    } else if (['boreas', 'cassandra'].includes(hid)) {
      state.enemyBullets = new Array();
      state.enemies.forEach(e => {
        if (Math.hypot(e.x - state.player.x, e.y - state.player.y) < 650) { e.frozen = 4.5; this.damageEnemy(state, e, dmg * 0.65, false, true, 'Ультимейт'); }
      });
    } else if (['lilith', 'nyx', 'valkyrie', 'carmilla'].includes(hid)) {
      state.enemies.slice(0, 10).forEach(e => {
        state.lightnings.push({ x1: state.player.x, y1: state.player.y, x2: e.x, y2: e.y, color: state.hero.color, life: 0.35, width: 6, school: 'beam' });
        state.player.x = e.x + 12; state.player.y = e.y + 12;
        this.damageEnemy(state, e, e.isBoss ? dmg * 0.45 : dmg * 1.1, true, true, 'Ультимейт');
      });
    } else if (['morgana', 'ignis', 'nosferatu', 'aurelia', 'solaris', 'selena'].includes(hid)) {
      state.ultMeteorTimer = 4.5;
    } else {
      for (let i = 0; i < 36; i++) {
        const ang = (i * Math.PI * 2) / 36;
        state.bullets.push({ x: state.player.x, y: state.player.y, vx: Math.cos(ang) * 560, vy: Math.sin(ang) * 560, angle: ang, dmg: dmg * 0.55, pierce: 4, bounce: 2, visType: 'spear', color: state.hero.color, life: 1.5, srcName: 'Ультимейт' });
      }
    }
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + state.player.maxHp * 0.10);
  },

  getSpellVisual(sp) {
    const n = sp.name.toLowerCase();
    if (n.includes('мыш') || n.includes('рой') || n.includes('ворон')) return 'bats';
    if (n.includes('метеорит') || n.includes('ливень') || n.includes('взрыв') || n.includes('лава') || n.includes('пепел')) return 'meteor';
    if (n.includes('череп') || n.includes('прах') || n.includes('дух')) return 'skull';
    if (n.includes('серп') || n.includes('кольц') || n.includes('вихрь') || n.includes('лун')) return 'crescent';
    if (n.includes('молот') || n.includes('цеп') || n.includes('клинок') || n.includes('топор') || n.includes('меч')) return 'hammer';
    if (n.includes('паутин') || n.includes('облак') || n.includes('мрак') || n.includes('яд') || n.includes('чум')) return 'web';
    if (n.includes('крест') || n.includes('свет') || n.includes('солн')) return 'cross';
    if (sp.school === 'frost') return 'crystal';
    if (sp.school === 'astral') return 'star';
    return 'spear';
  },
  addXpGem(state, x, y, val) {
    if (state.gems.length >= 70) {
      const target = state.gems[Math.floor(Math.random() * 20)];
      if (target && target.type === 'xp') { target.val += val; return; }
    }
    state.gems.push({ x, y, val, type: 'xp' });
  },

  breakProp(state, prop) {
    if (prop.broken) return;
    prop.broken = true;
    AudioSys.play(220, 'triangle', 0.15, 0.04);
    if (prop.kind === 'barrel') {
      state.shake = 0.25;
      state.blastWaves.push({ x: prop.x, y: prop.y, r: 10, maxR: 125, color: '#f97316', life: 0.35 });
      state.enemies.forEach(e => { if (Math.hypot(e.x - prop.x, e.y - prop.y) < 135) this.damageEnemy(state, e, 160 * state.mults.dmg, true, true, 'Взрыв бочки'); });
    } else if (prop.kind === 'urn') {
      const r = Math.random();
      if (r < 0.35) state.pickups.push({ x: prop.x, y: prop.y, type: 'heart', life: 35 });
      else if (r < 0.55) state.pickups.push({ x: prop.x, y: prop.y, type: 'magnet', life: 35 });
      else state.blood += 12;
    } else {
      state.blood += 25;
      RenderEngine.addText(prop.x, prop.y - 15, '+25 🩸 Алтарь!', '#ef4444', 14);
    }
  },

  damageEnemy(state, e, rawDmg, isCrit = false, fromUlt = false, srcName = 'Руна') {
    if (e.dead) return;
    const critRoll = isCrit || (Math.random() * 100 < state.mults.crit);
    const bossBonus = (e.isBoss || e.isChampion) ? (1 + state.mults.bossDmg) : 1;
    const bossArmor = e.isBoss ? 0.70 : 1;
    const finalDmg = Math.round(rawDmg * (critRoll ? 2.5 : 1) * bossBonus * bossArmor);

    e.hp -= finalDmg; e.flash = 0.08;
    state.dpsLog[srcName] = (state.dpsLog[srcName] || 0) + finalDmg;

    if (state.mults.leech > 0 && !fromUlt && state.leechCd <= 0) {
      const heal = Math.min(2, Math.max(0.5, finalDmg * state.mults.leech));
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
      state.leechCd = 0.35;
    }
    const showDmg = !SaveSys.data.settings || SaveSys.data.settings.showDmg;
    if (showDmg && RenderEngine.floatingTexts.length < 35 && (Math.random() < 0.35 || critRoll || e.isBoss)) {
      RenderEngine.addText(e.x, e.y - e.r, critRoll ? `${finalDmg}!` : `${finalDmg}`, critRoll ? '#facc15' : '#e2e8f0', critRoll ? 15 : 11);
    }

    if (e.hp <= 0) {
      e.dead = true; state.kills++;
      if (state.synergies.flame >= 3) {
        state.blastWaves.push({ x: e.x, y: e.y, r: 8, maxR: 65, color: '#f97316', life: 0.22 });
        state.enemies.forEach(o => { if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) < 70) { o.hp -= finalDmg * 0.25; } });
      }
      if (!fromUlt && state.player.ultActive <= 0) state.player.ultCharge = Math.min(100, state.player.ultCharge + (e.isBoss ? 25 : 0.7) * state.mults.ult);
      if (state.kills % 45 === 0 && state.player.flasks < 3) state.player.flasks++;

      let bloodGain = e.isBoss ? Math.round(18 * state.lvlCfg.lootMult * state.mults.greed) : (e.isChampion ? Math.round(3 * state.lvlCfg.lootMult * state.mults.greed) : (Math.random() < 0.32 ? Math.max(1, Math.round(1 * state.lvlCfg.lootMult * state.mults.greed)) : 0));
      state.blood += bloodGain;
      this.addXpGem(state, e.x, e.y, e.xp);

      if (e.isChampion && Math.random() < 0.05) {
        state.pickups.push({ x: e.x, y: e.y, type: 'chest', life: 45 });
        RenderEngine.addText(e.x, e.y - 25, '🧰 СУНДУК ВОЖАКА!', '#facc15', 15);
      }

      if (e.isBoss) {
        state.boss = null; state.bossArena = null; state.shake = 0.5;
        state.gems.push({ x: e.x + 15, y: e.y, val: 1, type: 'shard' });
        state.portal = { x: e.x, y: e.y, r: 38 };
        RenderEngine.addText(e.x, e.y - 45, '🌀 ПОРТАЛ ОТКРЫТ (ИЛИ ОСТАНЬСЯ В БЕЗДНЕ)', '#facc15', 16);
        AudioSys.play(880, 'sine', 0.45, 0.05);
      }
    }
  },
  castSpells(state, dt) {
    state.auras = new Array(); state.orbitals = new Array();
    state.lightnings = state.lightnings.filter(l => (l.life -= dt) > 0);
    state.spikes = (state.spikes || new Array()).filter(s => (s.life -= dt) > 0);
    state.blastWaves = (state.blastWaves || new Array()).filter(w => { w.r += w.maxR * 3.5 * dt; return (w.life -= dt) > 0; });

    const bloodMult = state.synergies.blood >= 3 ? 1.25 : 1;
    state.spells.forEach((slot, sIdx) => {
      const sp = SPELLS_DB[slot.idx] || SPELLS_DB[0], visType = this.getSpellVisual(sp), fused = !!state.fusions[sp.id];
      const dmg = (sp.baseDmg + slot.lvl * 7) * state.mults.dmg * bloodMult * (fused ? 2.1 : 1) * (state.eventBuff > 0 ? 1.5 : 1);
      const area = (1 + slot.lvl * 0.08 + state.mults.aoe) * (fused ? 1.45 : 1);

      if (sp.mode === 'aura') {
        const rad = (82 + slot.lvl * 14) * area;
        state.auras.push({ r: rad, color: fused ? '#facc15' : sp.color, visType, fused });
        if ((slot.timer -= dt) <= 0) {
          state.enemies.forEach(e => { if (Math.hypot(e.x - state.player.x, e.y - state.player.y) <= rad + e.r) this.damageEnemy(state, e, dmg * 0.55, false, false, sp.name); });
          slot.timer = Math.max(0.24, 0.48 * state.mults.cd);
        }
        return;
      }

      if (sp.mode === 'orbit') {
        const count = 2 + Math.floor(slot.lvl / 2) + (fused ? 2 : 0), orbitR = (76 + slot.lvl * 7) * area, speed = (3.0 + slot.lvl * 0.25) * (fused ? 1.5 : 1);
        for (let k = 0; k < count; k++) {
          const ang = state.time * speed + (k * Math.PI * 2) / count + sIdx;
          const ox = state.player.x + Math.cos(ang) * orbitR, oy = state.player.y + Math.sin(ang) * orbitR;
          state.orbitals.push({ x: ox, y: oy, color: fused ? '#facc15' : sp.color, visType, angle: ang, fused });
          state.enemies.forEach(e => { if (Math.hypot(e.x - ox, e.y - oy) < e.r + 16) this.damageEnemy(state, e, dmg * dt * 4.8, false, false, sp.name); });
        }
        return;
      }

      if ((slot.timer -= dt) > 0 || state.enemies.length === 0) return;
      let near = null, minD = 720;
      state.enemies.forEach(e => { const d = Math.hypot(e.x - state.player.x, e.y - state.player.y); if (d < minD) { minD = d; near = e; } });
      if (!near) return;

      AudioSys.playSchool(sp.school);
      const repeats = Math.random() < state.mults.echo ? 2 : 1;
      for (let rep = 0; rep < repeats; rep++) {
        if (sp.idx === 2 || sp.idx === 3 || sp.idx === 14) {
          state.enemies.slice(0, 2 + Math.floor(slot.lvl / 2)).forEach(t => {
            state.spikes.push({ x: t.x, y: t.y, r: 26 * area, life: 0.45, color: fused ? '#facc15' : sp.color });
            this.damageEnemy(state, t, dmg * 1.15, false, false, sp.name);
          });
        } else if (sp.mode === 'chain') {
          const targets = Math.min(state.enemies.length, 3 + Math.floor(slot.lvl / 2) + state.mults.bounce);
          let prevX = state.player.x, prevY = state.player.y;
          for (let t = 0; t < targets; t++) {
            const rnd = state.enemies[Math.floor(Math.random() * state.enemies.length)];
            if (rnd && Math.hypot(rnd.x - prevX, rnd.y - prevY) < 440) {
              this.damageEnemy(state, rnd, dmg * 0.9, false, false, sp.name);
              state.lightnings.push({ x1: prevX, y1: prevY, x2: rnd.x, y2: rnd.y, color: fused ? '#facc15' : sp.color, life: 0.2, width: fused ? 5 : 3.5, school: sp.school });
              prevX = rnd.x; prevY = rnd.y;
            }
          }
        } else if (sp.mode === 'beam') {
          const ang = Math.atan2(near.y - state.player.y, near.x - state.player.x) + (rep * 0.25), len = 480 * area;
          const ex = state.player.x + Math.cos(ang) * len, ey = state.player.y + Math.sin(ang) * len;
          state.lightnings.push({ x1: state.player.x, y1: state.player.y, x2: ex, y2: ey, color: fused ? '#facc15' : sp.color, life: 0.25, width: fused ? 13 : 9, school: 'beam' });
          state.enemies.forEach(e => {
            const dLine = Math.abs((ey - state.player.y) * e.x - (ex - state.player.x) * e.y + ex * state.player.y - ey * state.player.x) / len;
            if (dLine < e.r + 20 && Math.hypot(e.x - state.player.x, e.y - state.player.y) <= len) this.damageEnemy(state, e, dmg * 1.15, false, false, sp.name);
          });
        } else if (sp.mode === 'aoe') {
          const blastR = 105 * area;
          state.shake = Math.max(state.shake, 0.12);
          state.blastWaves.push({ x: near.x, y: near.y, r: 10, maxR: blastR, color: fused ? '#facc15' : sp.color, life: 0.35, meteor: true });
          state.enemies.forEach(e => { if (Math.hypot(e.x - near.x, e.y - near.y) <= blastR + e.r) this.damageEnemy(state, e, dmg * 1.2, false, false, sp.name); });
        } else {
          const baseAng = Math.atan2(near.y - state.player.y, near.x - state.player.x);
          const count = 1 + Math.floor(slot.lvl / 3) + state.mults.proj + (fused ? 2 : 0);
          const bounceCount = (sp.idx === 11 || sp.idx === 20 ? 2 : 0) + state.mults.bounce;
          for (let c = 0; c < count; c++) {
            const ang = baseAng + (c - (count - 1) / 2) * 0.14;
            state.bullets.push({
              x: state.player.x, y: state.player.y, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520, angle: ang,
              dmg, pierce: 1 + state.mults.pierce + (fused ? 3 : 0), bounce: bounceCount,
              visType, fused, srcName: sp.name, color: fused ? '#facc15' : sp.color, life: 1.5
            });
          }
        }
      }
      slot.timer = Math.max(0.28, sp.baseCd * state.mults.cd * (fused ? 0.72 : 1));
    });
  }
};
