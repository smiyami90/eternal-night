const PlatformSDK = {
  ysdk: null,
  isVK: false,
  runsCompleted: 0,
  lastInterstitialTime: 0,

  init() {
    if (window.YaGames) {
      window.YaGames.init().then(sdk => {
        this.ysdk = sdk;
        if (sdk.features && sdk.features.LoadingAPI) sdk.features.LoadingAPI.ready();
      }).catch(() => {});
    }
    if (window.vkBridge) {
      window.vkBridge.send('VKWebAppInit').then(() => { this.isVK = true; }).catch(() => {});
    }
  },

  setAdMute(isMuted) {
    if (typeof AudioSys !== 'undefined') {
      AudioSys.muted = isMuted;
      if (AudioSys.ctx) {
        if (isMuted) AudioSys.ctx.suspend();
        else if (!document.hidden) AudioSys.ctx.resume();
      }
    }
  },

  showInterstitial(onClosed) {
    this.runsCompleted++;
    const now = Date.now();
    if (this.runsCompleted % 3 !== 0 || (now - this.lastInterstitialTime) < 180000) {
      if (onClosed) onClosed();
      return;
    }
    this.lastInterstitialTime = now;
    this.setAdMute(true);

    if (this.ysdk && this.ysdk.adv) {
      this.ysdk.adv.showFullscreenAdv({
        callbacks: {
          onClose: () => { this.setAdMute(false); if (onClosed) onClosed(); },
          onError: () => { this.setAdMute(false); if (onClosed) onClosed(); }
        }
      });
    } else if (this.isVK && window.vkBridge) {
      window.vkBridge.send('VKWebAppShowNativeAds', { ad_format: 'interstitial' })
        .then(() => { this.setAdMute(false); if (onClosed) onClosed(); })
        .catch(() => { this.setAdMute(false); if (onClosed) onClosed(); });
    } else {
      this.setAdMute(false);
      if (onClosed) onClosed();
    }
  },

  showRewarded(onSuccess) {
    this.setAdMute(true);
    if (this.ysdk && this.ysdk.adv) {
      this.ysdk.adv.showRewardedVideo({
        callbacks: {
          onRewarded: () => onSuccess(),
          onClose: () => this.setAdMute(false),
          onError: () => { this.setAdMute(false); onSuccess(); }
        }
      });
    } else if (this.isVK && window.vkBridge) {
      window.vkBridge.send('VKWebAppShowNativeAds', { ad_format: 'reward' })
        .then(res => { this.setAdMute(false); if (res.result) onSuccess(); })
        .catch(() => { this.setAdMute(false); onSuccess(); });
    } else {
      this.setAdMute(false);
      onSuccess();
    }
  },

  submitScore(maxLvl) {
    if (this.ysdk && this.ysdk.getLeaderboards) {
      this.ysdk.getLeaderboards().then(lb => lb.setLeaderboardScore('eternal_night_lvl', maxLvl)).catch(() => {});
    }
  },

  shareRecord(maxLvl, kills) {
    const text = `Я прошёл до ${maxLvl} уровня и сразил ${kills} чудовищ в игре «Хроники Вечной Ночи»! Сможешь побить мой рекорд?`;
    if (this.isVK && window.vkBridge) {
      window.vkBridge.send('VKWebAppShowWallPostBox', { message: text }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      alert('Текст рекорда скопирован в буфер обмена! Поделись им с друзьями.');
    }
  }
};

const SaveSys = {
  data: null,
  load() {
    const raw = localStorage.getItem('eternal_night_save_v3');
    this.data = raw ? JSON.parse(raw) : {
      blood: 30, shards: 0, selectedHero: 'dracula', selectedArch: 'blood',
      selectedEpoch: 0, selectedLevel: 1, heroProgress: { dracula: 1 },
      heroTrees: {}, constellations: { 0: true }, equip: {}, gifts: {},
      relics: new Array(), questsClaimed: {}, stats: { kills: 0, bosses: 0, maxLvl: 1 },
      settings: { bgmVol: 0.5, sfxVol: 0.5, showDmg: true },
      daily: { day: 1, lastDate: '' }, tutorialDone: false
    };
    if (!this.data.settings) this.data.settings = { bgmVol: 0.5, sfxVol: 0.5, showDmg: true };
    if (!this.data.daily) this.data.daily = { day: 1, lastDate: '' };
    CHARS_DB.forEach(c => { if (!this.data.heroProgress[c.id]) this.data.heroProgress[c.id] = 1; });
    return this.data;
  },
  save() { localStorage.setItem('eternal_night_save_v3', JSON.stringify(this.data)); }
};
const MetaUI = {
  selectedNodeId: 0,
  treeCam: { x: -600, y: -500, drag: false, lx: 0, ly: 0 },

  init() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      if (!btn.dataset.tab) return;
      btn.onclick = () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.add('active');
        this.refreshAll();
      };
    });
    this.initSettingsUI();
    this.initDailyAndAds();
    this.initTreeCanvas();
    this.refreshAll();
  },

  initDailyAndAds() {
    document.getElementById('openDailyBtn').onclick = () => {
      this.renderDaily();
      document.getElementById('dailyModal').classList.add('active');
    };
    document.getElementById('closeDailyBtn').onclick = () => document.getElementById('dailyModal').classList.remove('active');

    const adBtn = document.getElementById('adChestBtn');
    adBtn.textContent = '📺 Сундук (+🩸50)';
    adBtn.onclick = () => {
      PlatformSDK.showRewarded(() => {
        SaveSys.data.blood += 50;
        SaveSys.save();
        AudioSys.play(780, 'triangle', 0.25);
        this.refreshAll();
      });
    };

    document.getElementById('shareVkBtn').onclick = () => {
      const st = SaveSys.data.stats;
      PlatformSDK.shareRecord(st.maxLvl || 1, st.kills || 0);
    };
  },

  renderDaily() {
    const s = SaveSys.data;
    const today = new Date().toDateString();
    const claimedToday = s.daily.lastDate === today;
    const rewards = [
      { d: 1, title: 'День 1', desc: '+50 Крови 🩸', blood: 50, shards: 0 },
      { d: 2, title: 'День 2', desc: '+1 Осколок Звёзд 💎', blood: 0, shards: 1 },
      { d: 3, title: 'День 3', desc: '+120 Крови 🩸', blood: 120, shards: 0 },
      { d: 4, title: 'День 4', desc: '+1 Осколок Звёзд 💎', blood: 0, shards: 1 },
      { d: 5, title: 'День 5', desc: '+220 Крови 🩸', blood: 220, shards: 0 },
      { d: 6, title: 'День 6', desc: '+2 Осколка Звёзд 💎', blood: 0, shards: 2 },
      { d: 7, title: 'День 7', desc: '🏺 Древняя Реликвия + 300 🩸', blood: 300, shards: 1, relic: true }
    ];
    const grid = document.getElementById('dailyGrid'); grid.innerHTML = '';
    rewards.forEach(r => {
      const isCur = r.d === s.daily.day;
      const el = document.createElement('div');
      el.className = 'card' + (isCur && !claimedToday ? ' selected' : (r.d < s.daily.day ? ' locked' : ''));
      el.innerHTML = `<div class="card-icon">${r.d === 7 ? '🏺' : '🎁'}</div><div class="card-name">${r.title}</div><div class="card-desc">${r.desc}</div>`;
      if (isCur && !claimedToday) {
        el.innerHTML += `<button class="btn alt" style="padding:4px 10px;font-size:11px;">Забрать</button>`;
        el.querySelector('button').onclick = () => {
          s.blood += r.blood; s.shards += r.shards;
          if (r.relic && s.relics.length < RELICS_DB.length) s.relics.push(RELICS_DB[s.relics.length].id);
          s.daily.lastDate = today;
          s.daily.day = s.daily.day >= 7 ? 1 : s.daily.day + 1;
          SaveSys.save(); AudioSys.play(840, 'triangle', 0.25);
          this.renderDaily(); this.refreshAll();
        };
      }
      grid.appendChild(el);
    });
  },
  initSettingsUI() {
    const s = SaveSys.data.settings;
    const bgmR = document.getElementById('bgmVolRange'), sfxR = document.getElementById('sfxVolRange'), dmgT = document.getElementById('dmgNumsToggle');
    bgmR.value = Math.round(s.bgmVol * 100); sfxR.value = Math.round(s.sfxVol * 100); dmgT.checked = s.showDmg;
    document.getElementById('openSettingsBtn').onclick = () => document.getElementById('settingsModal').classList.add('active');
    document.getElementById('closeSettingsBtn').onclick = () => {
      s.bgmVol = Number(bgmR.value) / 100; s.sfxVol = Number(sfxR.value) / 100; s.showDmg = dmgT.checked;
      SaveSys.save(); document.getElementById('settingsModal').classList.remove('active');
    };
  },

  refreshAll() {
    const s = SaveSys.data;
    document.getElementById('walletDisplay').textContent = `Кровь: 🩸 ${s.blood} • Осколки Звезд: 💎 ${s.shards} • Реликвий: 🏺 ${s.relics.length}/60`;
    this.renderCampaign(); this.renderCharTree(); this.drawConstellations();
    this.renderForge(); this.renderRelics(); this.renderQuests(); this.renderLeaders(); this.renderCodex();
  },

  renderCampaign() {
    const s = SaveSys.data;
    const archRow = document.getElementById('archFilter'); archRow.innerHTML = '';
    ARCHETYPES_DB.forEach(a => {
      const btn = document.createElement('button');
      btn.className = 'tab-btn' + (s.selectedArch === a.id ? ' active' : '');
      btn.textContent = a.name;
      btn.onclick = () => { s.selectedArch = a.id; SaveSys.save(); this.renderCampaign(); };
      archRow.appendChild(btn);
    });

    const cGrid = document.getElementById('charsGrid'); cGrid.innerHTML = '';
    CHARS_DB.filter(c => c.arch === s.selectedArch).forEach(ch => {
      const maxL = s.heroProgress[ch.id] || 1;
      const el = document.createElement('div');
      el.className = 'card' + (s.selectedHero === ch.id ? ' selected' : '');
      el.innerHTML = `<div class="card-icon">${ch.icon}</div><div class="card-name">${ch.name}</div><div class="card-lvl">Прогресс: Ур. ${maxL}</div><div class="card-desc">${ch.desc}</div>`;
      el.onclick = () => { s.selectedHero = ch.id; s.selectedLevel = Math.min(maxL, s.selectedLevel); s.selectedEpoch = Math.min(15, Math.floor((s.selectedLevel - 1) / 6.25)); SaveSys.save(); this.refreshAll(); };
      cGrid.appendChild(el);
    });

    const heroMax = s.heroProgress[s.selectedHero] || 1;
    const actRow = document.getElementById('actsFilter'); actRow.innerHTML = '';
    EPOCHS_DB.forEach((ep, idx) => {
      const btn = document.createElement('button');
      btn.className = 'tab-btn' + (s.selectedEpoch === idx ? ' active' : '');
      btn.textContent = `${ep[1]} Эпоха ${idx + 1}`;
      btn.onclick = () => { s.selectedEpoch = idx; SaveSys.save(); this.renderCampaign(); };
      actRow.appendChild(btn);
    });

    const lGrid = document.getElementById('levelsGrid'); lGrid.innerHTML = '';
    const startLvl = Math.floor(s.selectedEpoch * 6.25) + 1;
    const endLvl = s.selectedEpoch === 15 ? 105 : Math.floor((s.selectedEpoch + 1) * 6.25);
    for (let l = startLvl; l <= endLvl; l++) {
      const cfg = getLevelConfig(l), locked = l > heroMax;
      const el = document.createElement('div');
      el.className = 'card' + (locked ? ' locked' : (s.selectedLevel === l ? ' selected' : ''));
      el.innerHTML = `<div class="card-icon">${locked ? '🔒' : cfg.icon}</div><div class="card-name">${cfg.name}</div><div class="card-lvl">Награда x${cfg.lootMult}</div><div class="card-desc">${locked ? 'Пройди прошлый уровень этим героем' : cfg.guardianName}</div>`;
      if (!locked) el.onclick = () => { s.selectedLevel = l; SaveSys.save(); this.renderCampaign(); };
      lGrid.appendChild(el);
    }
  },
  renderCharTree() {
    const s = SaveSys.data, hero = CHARS_DB.find(c => c.id === s.selectedHero) || CHARS_DB[0];
    document.getElementById('charTreeHeader').textContent = `ЛИЧНОЕ ДРЕВО: ${hero.name.toUpperCase()} (Кровь: 🩸 ${s.blood})`;
    const grid = document.getElementById('charTreeGrid'); grid.innerHTML = '';
    hero.tree.forEach(node => {
      const bought = !!s.heroTrees[node.id];
      const prevId = `${hero.id}_b${['Ветка Ярости', 'Ветка Живучести', 'Ветка Мастерства'].indexOf(node.branch)}_s${node.step - 1}`;
      const canBuy = !bought && (node.step === 1 || !!s.heroTrees[prevId]);
      const el = document.createElement('div');
      el.className = 'card' + (bought ? ' selected' : (!canBuy ? ' locked' : ''));
      el.innerHTML = `<div class="card-icon">${bought ? '✅' : (canBuy ? '🔮' : '🔒')}</div><div class="card-name">${node.name}</div><div class="card-lvl">${bought ? 'ИЗУЧЕНО' : 'Цена: 🩸 ' + node.cost}</div><div class="card-desc">${node.desc}</div>`;
      if (canBuy && s.blood >= node.cost) el.onclick = () => { s.blood -= node.cost; s.heroTrees[node.id] = true; SaveSys.save(); AudioSys.play(680, 'triangle', 0.14); this.refreshAll(); };
      grid.appendChild(el);
    });
  },

  initTreeCanvas() {
    const vp = document.getElementById('treeViewport'), tc = document.getElementById('treeCanvas');
    vp.onpointerdown = e => { this.treeCam.drag = true; this.treeCam.lx = e.clientX; this.treeCam.ly = e.clientY; };
    window.addEventListener('pointermove', e => {
      if (!this.treeCam.drag) return;
      this.treeCam.x += e.clientX - this.treeCam.lx; this.treeCam.y += e.clientY - this.treeCam.ly;
      this.treeCam.lx = e.clientX; this.treeCam.ly = e.clientY; this.drawConstellations();
    });
    window.addEventListener('pointerup', () => { this.treeCam.drag = false; });
    tc.onclick = e => {
      const rect = tc.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (tc.width / rect.width) - this.treeCam.x;
      const my = (e.clientY - rect.top) * (tc.height / rect.height) - this.treeCam.y;
      let hit = null;
      CONSTELLATION_NODES.forEach(n => { if (Math.hypot(n.x - mx, n.y - my) < (n.tier === 'minor' ? 18 : 26)) hit = n; });
      if (hit) this.inspectNode(hit);
    };
  },

  inspectNode(node) {
    const s = SaveSys.data, owned = !!s.constellations[node.id];
    const adj = CONSTELLATION_LINKS.some(([a, b]) => (a === node.id && s.constellations[b]) || (b === node.id && s.constellations[a]));
    const box = document.getElementById('nodeInspector');
    box.innerHTML = `<strong>${node.icon} ${node.name}</strong> — ${node.desc} • ` + (owned ? '<span style="color:#22c55e;">[ИЗУЧЕНО]</span>' : (adj ? `<button class="btn" style="margin:0;padding:4px 12px;" id="buyStarBtn">Изучить за 💎 ${node.cost}</button>` : '<span style="color:#94a3b8;">[Открой соседнюю звезду]</span>'));
    const btn = document.getElementById('buyStarBtn');
    if (btn) { btn.disabled = s.shards < node.cost; btn.onclick = () => { if (s.shards >= node.cost) { s.shards -= node.cost; s.constellations[node.id] = true; SaveSys.save(); AudioSys.play(760, 'triangle', 0.16); this.refreshAll(); this.inspectNode(node); } }; }
  },

  drawConstellations() {
    const tc = document.getElementById('treeCanvas'); if (!tc) return;
    const tctx = tc.getContext('2d'), s = SaveSys.data;
    tctx.fillStyle = '#06030d'; tctx.fillRect(0, 0, tc.width, tc.height);
    tctx.save(); tctx.translate(this.treeCam.x, this.treeCam.y);
    const statStyle = { dmg: ['#ef4444', '⚔️'], hp: ['#22c55e', '❤️'], es: ['#38bdf8', '🛡️'], cd: ['#a855f7', '⏱️'], crit: ['#facc15', '🎯'], aoe: ['#f97316', '💥'], greed: ['#fbbf24', '🩸'], armor: ['#94a3b8', '🛡️'], speed: ['#2dd4bf', '👟'], ult: ['#f472b6', '🔥'], leech: ['#dc2626', '🦇'] };
    CONSTELLATION_LINKS.forEach(([a, b]) => {
      const na = CONSTELLATION_NODES[a], nb = CONSTELLATION_NODES[b];
      tctx.strokeStyle = (s.constellations[a] && s.constellations[b]) ? '#facc15' : 'rgba(148,163,184,0.28)';
      tctx.lineWidth = (s.constellations[a] && s.constellations[b]) ? 2.8 : 1.3;
      tctx.beginPath(); tctx.moveTo(na.x, na.y); tctx.lineTo(nb.x, nb.y); tctx.stroke();
    });
    tctx.textAlign = 'center'; tctx.textBaseline = 'middle';
    CONSTELLATION_NODES.forEach(n => {
      const owned = !!s.constellations[n.id], st = statStyle[n.stat] || ['#94a3b8', '✦'];
      const r = n.tier === 'root' ? 22 : (n.tier === 'great' ? 17 : 11);
      tctx.fillStyle = owned ? '#facc15' : st[0];
      tctx.beginPath(); tctx.arc(n.x, n.y, r, 0, Math.PI * 2); tctx.fill();
      tctx.strokeStyle = owned ? '#fff' : '#0f172a'; tctx.lineWidth = 2; tctx.stroke();
      tctx.font = n.tier === 'minor' ? '10px Segoe UI' : '15px Segoe UI';
      tctx.fillText(n.tier === 'minor' ? st[1] : n.icon, n.x, n.y + 1);
    });
    tctx.restore();
  },

  renderForge() {
    const s = SaveSys.data;
    const eqGrid = document.getElementById('equipGrid'); eqGrid.innerHTML = '';
    EQUIP_SLOTS.forEach(eq => {
      const lvl = s.equip[eq.id] || 0, cost = 180 + lvl * 140;
      const el = document.createElement('div'); el.className = 'card';
      el.innerHTML = `<div class="card-icon">${eq.icon}</div><div class="card-name">${eq.name} +${lvl}</div><div class="card-lvl">Бонус: +${lvl * eq.baseVal}${eq.unit}</div><button class="btn" style="padding:5px 12px;font-size:11px;" ${s.blood < cost ? 'disabled' : ''}>Улучшить (🩸 ${cost})</button>`;
      el.querySelector('button').onclick = () => { if (s.blood >= cost) { s.blood -= cost; s.equip[eq.id] = lvl + 1; SaveSys.save(); AudioSys.play(600, 'sine', 0.12); this.refreshAll(); } };
      eqGrid.appendChild(el);
    });
    const fGrid = document.getElementById('forgeGrid'); fGrid.innerHTML = '';
    CITADEL_GIFTS.forEach(g => {
      const lvl = s.gifts[g.id] || 0, cost = Math.floor((g.cost * 2.5) * Math.pow(1.45, lvl)), isMax = lvl >= g.max;
      const el = document.createElement('div'); el.className = 'card';
      el.innerHTML = `<div class="card-icon">${g.icon}</div><div class="card-name">${g.name}</div><div class="card-lvl">Ур. ${lvl}/${g.max}</div><div class="card-desc">${g.desc}</div><button class="btn alt" style="padding:5px 12px;font-size:11px;" ${isMax || s.blood < cost ? 'disabled' : ''}>${isMax ? 'МАКС' : '🩸 ' + cost}</button>`;
      el.querySelector('button').onclick = () => { if (!isMax && s.blood >= cost) { s.blood -= cost; s.gifts[g.id] = lvl + 1; SaveSys.save(); AudioSys.play(640, 'sine', 0.12); this.refreshAll(); } };
      fGrid.appendChild(el);
    });
  },

  renderRelics() {
    const s = SaveSys.data;
    document.getElementById('relicsHeader').textContent = `ВИТРИНА РЕЛИКВИЙ: ОТКРЫТО ${s.relics.length}/60 (ТЕКУЩИЙ БОНУС: +${s.relics.length * 5}% К УРОНУ)`;
    const grid = document.getElementById('relicsGrid'); grid.innerHTML = '';
    RELICS_DB.forEach(rel => {
      const owned = s.relics.includes(rel.id);
      const el = document.createElement('div');
      el.className = 'card' + (owned ? ' selected' : ' locked');
      el.innerHTML = `<div class="card-icon">${owned ? rel.icon : '❓'}</div><div class="card-name">${owned ? rel.name : 'Неизвестная реликвия'}</div><div class="card-lvl">${owned ? '+5% ко всему урону' : 'Трофей Хранителей'}</div><div class="card-desc">${owned ? rel.desc : 'Побеждай Хранителей локаций (шанс 15%)'}</div>`;
      grid.appendChild(el);
    });
  },

  renderQuests() {
    const s = SaveSys.data;
    const grid = document.getElementById('questsGrid'); grid.innerHTML = '';
    QUESTS_DB.forEach(q => {
      const cur = s.stats[q.type] || 0, claimed = !!s.questsClaimed[q.id], done = cur >= q.target;
      const el = document.createElement('div'); el.className = 'card' + (claimed ? ' selected' : '');
      el.innerHTML = `<div class="card-name">${q.name}</div><div class="card-lvl">${Math.min(cur, q.target)} / ${q.target}</div><div class="card-desc">${q.desc}</div><button class="btn alt" style="padding:5px 12px;font-size:11px;" ${claimed || !done ? 'disabled' : ''}>${claimed ? 'ПОЛУЧЕНО' : `Забрать: 🩸${q.rewardBlood} 💎${q.rewardShards}`}</button>`;
      el.querySelector('button').onclick = () => { if (!claimed && done) { s.questsClaimed[q.id] = true; s.blood += q.rewardBlood; s.shards += q.rewardShards; SaveSys.save(); AudioSys.play(820, 'triangle', 0.2); this.refreshAll(); } };
      grid.appendChild(el);
    });
  },

  renderLeaders() {
    const st = SaveSys.data.stats;
    const box = document.getElementById('leadersBox');
    const rivals = [
      { name: 'Влад Цепеш (Легенда)', lvl: 42, kills: 18400 },
      { name: 'Лилит Багровая', lvl: 28, kills: 11200 },
      { name: 'Ты (Твой рекорд)', lvl: st.maxLvl || 1, kills: st.kills || 0, me: true },
      { name: 'Инквизитор Маркус', lvl: 14, kills: 4900 },
      { name: 'Странник Бездны', lvl: 6, kills: 1500 }
    ].sort((a, b) => b.lvl - a.lvl || b.kills - a.kills);
    box.innerHTML = rivals.map((r, i) => `<div class="dps-row" style="${r.me ? 'color:#facc15;font-weight:900;' : ''}"><span>#${i + 1} ${r.name}</span><span>Ур. ${r.lvl} • 💀 ${r.kills}</span></div>`).join('');
  },

  renderCodex() {
    const grid = document.getElementById('codexGrid'); grid.innerHTML = '';
    ENEMIES_DB.slice(0, 30).forEach(m => {
      const el = document.createElement('div'); el.className = 'card';
      el.innerHTML = `<div class="card-name">${m.name}</div><div class="card-lvl">HP: ${m.hp} • Урон: ${m.dmg}</div><div class="card-desc">Архетип: ${m.kind.toUpperCase()}</div>`;
      grid.appendChild(el);
    });
  }
};
