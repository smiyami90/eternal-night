const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const radarCanvas = document.getElementById('radarCanvas');
const rctx = radarCanvas ? radarCanvas.getContext('2d') : null;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const RenderEngine = {
  floatingTexts: new Array(),

  addText(x, y, text, color = '#fff', size = 13) {
    this.floatingTexts.push({ x, y, text, color, size, life: 0.75 });
  },

  drawWorld(state, lvlCfg) {
    ctx.fillStyle = lvlCfg.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * 14 * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * 14 * state.shake : 0;
    ctx.translate(canvas.width / 2 - state.player.x + shakeX, canvas.height / 2 - state.player.y + shakeY);

    const tile = 160;
    const sx = Math.floor((state.player.x - canvas.width / 2) / tile) * tile;
    const sy = Math.floor((state.player.y - canvas.height / 2) / tile) * tile;
    for (let x = sx; x < sx + canvas.width + tile; x += tile) {
      for (let y = sy; y < sy + canvas.height + tile; y += tile) {
        this.drawBiomeTile(x, y, tile, lvlCfg, state.time);
      }
    }

    if (state.bossArena) {
      ctx.beginPath(); ctx.arc(state.bossArena.x, state.bossArena.y, state.bossArena.r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)'; ctx.lineWidth = 8; ctx.stroke();
    }

    (state.hazards || new Array()).forEach(hz => {
      ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2);
      ctx.fillStyle = hz.isWeb ? 'rgba(132, 204, 22, 0.28)' : 'rgba(249, 115, 22, 0.35)'; ctx.fill();
      ctx.strokeStyle = hz.isWeb ? '#84cc16' : '#fb923c'; ctx.lineWidth = 2; ctx.stroke();
    });

    if (state.portal) {
      const pt = state.portal;
      ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(state.time * 2.5);
      ctx.beginPath(); ctx.arc(0, 0, pt.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(168, 85, 247, 0.35)'; ctx.fill();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4; ctx.setLineDash(Array(12, 8)); ctx.stroke();
      ctx.setLineDash(new Array());
      ctx.beginPath(); ctx.arc(0, 0, pt.r * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a'; ctx.fill(); ctx.restore();
    }
    (state.spikes || new Array()).forEach(sp => {
      ctx.save(); ctx.translate(sp.x, sp.y); ctx.fillStyle = sp.color;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(i * 11 - 5, 10); ctx.lineTo(i * 11, -24); ctx.lineTo(i * 11 + 5, 10); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    });

    state.obstacles.forEach(o => this.drawObstacle(o, lvlCfg));

    (state.props || new Array()).forEach(pr => {
      if (pr.broken) return;
      ctx.save(); ctx.translate(pr.x, pr.y);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(0, 10, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
      if (pr.kind === 'barrel') {
        ctx.fillStyle = '#b91c1c'; ctx.fillRect(-11, -12, 22, 24);
        ctx.fillStyle = '#ef4444'; ctx.fillRect(-11, -12, 22, 7);
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.strokeRect(-11, -12, 22, 24);
      } else if (pr.kind === 'urn') {
        ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(-3, -3, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2; ctx.stroke();
      } else {
        ctx.fillStyle = '#701a75'; ctx.fillRect(-12, -14, 24, 26);
        ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(0, -4, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });

    if (state.activeEvent) {
      const ev = state.activeEvent;
      ctx.beginPath(); ctx.arc(ev.x, ev.y, ev.radius, 0, Math.PI * 2);
      ctx.fillStyle = ev.color + '28'; ctx.fill(); ctx.strokeStyle = ev.color; ctx.lineWidth = 3; ctx.stroke();
    }

    (state.pickups || new Array()).forEach(pk => {
      const pulse = 1 + Math.sin(state.time * 8) * 0.16;
      ctx.save(); ctx.translate(pk.x, pk.y); ctx.scale(pulse, pulse);
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2);
      const bg = pk.type === 'chest' ? 'rgba(250, 204, 21, 0.4)' : (pk.type === 'heart' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(56, 189, 248, 0.3)');
      ctx.fillStyle = bg; ctx.fill();
      ctx.font = '20px Segoe UI'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const ico = pk.type === 'chest' ? '🧰' : (pk.type === 'heart' ? '❤️' : '🧲');
      ctx.fillText(ico, 0, 1); ctx.restore();
    });

    state.gems.forEach(g => {
      let col = '#38bdf8', sz = 5;
      if (g.type === 'shard') { col = '#facc15'; sz = 8; }
      else if (g.val >= 100) { col = '#facc15'; sz = 9; }
      else if (g.val >= 40) { col = '#c084fc'; sz = 8; }
      else if (g.val >= 15) { col = '#ef4444'; sz = 7; }
      else if (g.val >= 5) { col = '#22c55e'; sz = 6; }
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(g.x, g.y - sz - 2); ctx.lineTo(g.x + sz, g.y);
      ctx.lineTo(g.x, g.y + sz + 2); ctx.lineTo(g.x - sz, g.y); ctx.closePath(); ctx.fill();
    });

    (state.minions || new Array()).forEach(m => {
      ctx.save(); ctx.translate(m.x, m.y);
      ctx.fillStyle = m.color; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(-4, -3, 3, 3); ctx.fillRect(2, -3, 3, 3); ctx.restore();
    });

    state.enemies.forEach(e => {
      if (e.isBoss) this.drawBoss(e, state.time);
      else this.drawEnemy(e, state.time);
    });

    state.enemyBullets.forEach(eb => {
      ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(eb.x, eb.y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(eb.x - 1.5, eb.y - 1.5, 2.5, 0, Math.PI * 2); ctx.fill();
    });

    this.drawProjectiles(state);
    this.drawPlayer(state);

    state.particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life * 2.2); ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    });
    ctx.globalAlpha = 1;

    this.floatingTexts.forEach(ft => {
      ctx.globalAlpha = Math.max(0, ft.life * 1.3); ctx.font = `bold ${ft.size}px Segoe UI`;
      ctx.fillStyle = ft.color; ctx.textAlign = 'center'; ctx.fillText(ft.text, ft.x, ft.y);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
    this.drawRadar(state);
  },
  drawRadar(state) {
    if (!rctx) return;
    const w = radarCanvas.width, h = radarCanvas.height, cx = w / 2, cy = h / 2, scale = 0.042;
    rctx.clearRect(0, 0, w, h);
    rctx.strokeStyle = 'rgba(168, 85, 247, 0.35)'; rctx.lineWidth = 1;
    rctx.beginPath(); rctx.arc(cx, cy, cx - 16, 0, Math.PI * 2); rctx.stroke();
    const plot = (wx, wy, col, r) => {
      const dx = (wx - state.player.x) * scale, dy = (wy - state.player.y) * scale;
      if (Math.hypot(dx, dy) > cx - 6) return;
      rctx.fillStyle = col; rctx.beginPath(); rctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); rctx.fill();
    };
    state.enemies.forEach(e => { if (e.isBoss || e.isChampion) plot(e.x, e.y, e.isBoss ? '#facc15' : '#ef4444', e.isBoss ? 5 : 3); });
    (state.pickups || new Array()).forEach(pk => plot(pk.x, pk.y, pk.type === 'chest' ? '#facc15' : (pk.type === 'heart' ? '#f43f5e' : '#38bdf8'), 3));
    if (state.activeEvent) plot(state.activeEvent.x, state.activeEvent.y, '#fb923c', 4.5);
    if (state.portal) plot(state.portal.x, state.portal.y, '#a855f7', 5.5);
    rctx.fillStyle = '#22c55e'; rctx.beginPath(); rctx.arc(cx, cy, 3.5, 0, Math.PI * 2); rctx.fill();
  },

  drawBiomeTile(gx, gy, tile, lvlCfg, time) {
    const h1 = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233)) * 100;
    const h2 = Math.abs(Math.cos(gx * 45.123 + gy * 19.876)) * 100;
    const dx = gx + (h1 * 1.3) % 130 + 15, dy = gy + (h2 * 1.3) % 130 + 15;
    const b = lvlCfg.biome, sub = lvlCfg.subIdx || 0;

    if ((Math.floor(gx / tile) + Math.floor(gy / tile)) % 2 === 0) {
      ctx.fillStyle = lvlCfg.bgAlt; ctx.fillRect(gx, gy, tile, tile);
    }
    if (sub === 1 && Math.abs(gy - Math.sin(gx * 0.004) * 220) < 90) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(gx, gy, tile, tile);
    } else if (sub === 4 && h2 < 22) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(dx, dy, 22, 0, Math.PI * 2); ctx.stroke();
    } else if (sub === 5 && h1 < 35) {
      ctx.strokeStyle = lvlCfg.obsColor; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx, dy); ctx.lineTo(gx + tile, dy + 20); ctx.stroke();
    }

    if (b === 'forest') {
      ctx.fillStyle = 'rgba(34, 197, 94, 0.24)'; ctx.beginPath(); ctx.ellipse(dx, dy, 38, 22, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(dx - 5, dy); ctx.lineTo(dx - 10, dy - 12); ctx.moveTo(dx + 2, dy); ctx.lineTo(dx + 7, dy - 13); ctx.stroke();
      if (h1 < 28) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(dx + Math.sin(time * 2 + gx) * 14, dy + Math.cos(time * 2 + gy) * 10, 2.2, 0, Math.PI * 2); ctx.fill(); }
    } else if (b === 'cemetery') {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(dx - 14, dy); ctx.lineTo(dx, dy + 8); ctx.lineTo(dx + 16, dy - 5); ctx.stroke();
      if (h2 < 38) { ctx.fillStyle = 'rgba(226, 232, 240, 0.34)'; ctx.fillRect(dx - 8, dy - 1, 16, 3); }
    } else if (b === 'swamp') {
      ctx.fillStyle = 'rgba(132, 204, 22, 0.28)'; ctx.beginPath(); ctx.ellipse(dx, dy, 36, 17, 0, 0, Math.PI * 2); ctx.fill();
      if (h1 < 35) { ctx.strokeStyle = '#bef264'; ctx.beginPath(); ctx.arc(dx + 5, dy, 3 + Math.sin(time * 4 + gx) * 2, 0, Math.PI * 2); ctx.stroke(); }
    } else if (b === 'catacombs' || b === 'cathedral' || b === 'inquisition' || b === 'bastion') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'; ctx.lineWidth = 1.5; ctx.strokeRect(gx + 6, gy + 6, tile - 12, tile - 12);
      if (b === 'cathedral' && Math.abs(gx) < 220) { ctx.fillStyle = 'rgba(225, 29, 72, 0.25)'; ctx.fillRect(gx + 18, gy, tile - 36, tile); }
    } else if (b === 'ice') {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(dx - 22, dy - 10); ctx.lineTo(dx, dy + 8); ctx.lineTo(dx + 24, dy - 6); ctx.stroke();
      if (h1 < 38) { ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.arc(dx + Math.sin(time + gx) * 12, dy + (time * 18) % 30, 2.3, 0, Math.PI * 2); ctx.fill(); }
    } else if (b === 'abyss' || b === 'forge') {
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(dx - 24, dy); ctx.lineTo(dx, dy + 10); ctx.lineTo(dx + 26, dy - 6); ctx.stroke();
    } else if (b === 'sunken') {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)'; ctx.beginPath(); ctx.arc(dx, dy - (time * 15) % 25, 3.2, 0, Math.PI * 2); ctx.stroke();
    } else if (b === 'desert') {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.36)'; ctx.beginPath(); ctx.arc(dx, dy, 30, 0.2, 2.8); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(192, 132, 252, 0.38)'; ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  },
  drawObstacle(o, lvlCfg) {
    ctx.save(); ctx.translate(o.x, o.y);
    ctx.fillStyle = 'rgba(0,0,0,0.58)'; ctx.beginPath(); ctx.ellipse(6, 10, o.r * 1.05, o.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    if (o.shape === 'wall' || o.shape === 'anvil') {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(-o.r, -o.r * 0.4, o.r * 2, o.r * 1.1);
      ctx.fillStyle = '#475569'; ctx.fillRect(-o.r, -o.r * 0.85, o.r * 2, o.r * 0.55);
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5; ctx.strokeRect(-o.r, -o.r * 0.85, o.r * 2, o.r * 1.55);
    } else if (o.shape === 'tree' || o.shape === 'swamp') {
      ctx.fillStyle = '#451a03'; ctx.fillRect(-7, -6, 14, o.r * 1.05);
      ctx.fillStyle = o.shape === 'swamp' ? '#3f6212' : '#064e3b'; ctx.beginPath(); ctx.arc(0, -10, o.r * 1.0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = o.shape === 'swamp' ? '#65a30d' : '#16a34a'; ctx.beginPath(); ctx.arc(-5, -16, o.r * 0.72, 0, Math.PI * 2); ctx.fill();
    } else if (o.shape === 'grave' || o.shape === 'pillar') {
      ctx.fillStyle = '#27272a'; ctx.fillRect(-o.r * 0.65 + 4, -o.r + 3, o.r * 1.3, o.r * 1.8);
      ctx.fillStyle = '#52525b'; ctx.fillRect(-o.r * 0.65, -o.r, o.r * 1.3, o.r * 1.8);
      ctx.strokeStyle = '#e4e4e7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 6); ctx.moveTo(-6, -5); ctx.lineTo(6, -5); ctx.stroke();
    } else if (o.shape === 'crystal' || o.shape === 'ice') {
      ctx.fillStyle = lvlCfg.obsColor; ctx.beginPath(); ctx.moveTo(0, -o.r * 1.3); ctx.lineTo(o.r * 0.85, 0); ctx.lineTo(0, o.r); ctx.lineTo(-o.r * 0.85, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.moveTo(0, -o.r * 1.3); ctx.lineTo(0, o.r); ctx.lineTo(-o.r * 0.85, 0); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = lvlCfg.obsColor; ctx.beginPath(); ctx.arc(0, 0, o.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.arc(-o.r * 0.28, -o.r * 0.28, o.r * 0.52, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  },

  drawEnemy(e, time) {
    ctx.save(); ctx.translate(e.x, e.y);
    if (e.isChampion) {
      ctx.beginPath(); ctx.arc(0, 4, e.r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.52)'; ctx.beginPath(); ctx.ellipse(0, e.r * 0.88, e.r * 0.95, e.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();

    const stride = e.frozen > 0 ? 0 : Math.sin(time * 15 + e.x * 0.1) * 5;
    if (e.kind !== 'ghost' && e.kind !== 'swarm' && e.kind !== 'slime') {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(-e.r * 0.45, e.r * 0.78 + stride, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.45, e.r * 0.78 - stride, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    const col = e.flash > 0 ? '#ffffff' : e.color;
    ctx.fillStyle = col;

    if (e.kind === 'swarm') {
      const flap = e.frozen > 0 ? 0 : Math.sin(time * 26 + e.x) * 9;
      ctx.beginPath(); ctx.moveTo(-21, flap); ctx.lineTo(-6, -7); ctx.lineTo(0, -2); ctx.lineTo(6, -7); ctx.lineTo(21, flap); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
    } else if (e.kind === 'spider') {
      ctx.strokeStyle = col; ctx.lineWidth = 2.5;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-e.r * 1.4, k * 7 + stride); ctx.moveTo(0, 0); ctx.lineTo(e.r * 1.4, k * 7 - stride); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, e.r * 0.85, 0, Math.PI * 2); ctx.fill();
    } else if (e.kind === 'brute' || e.kind === 'knight' || e.kind === 'golem' || e.kind === 'ent') {
      ctx.beginPath(); ctx.roundRect(-e.r, -e.r, e.r * 2, e.r * 2, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.26)'; ctx.fillRect(-e.r + 2, -e.r + 2, e.r * 2 - 4, e.r * 0.55);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(-e.r - 4, -stride, 5.5, 0, Math.PI * 2); ctx.arc(e.r + 4, stride, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.moveTo(-e.r + 2, -e.r); ctx.lineTo(-e.r - 8, -e.r - 12); ctx.lineTo(-e.r + 8, -e.r);
      ctx.moveTo(e.r - 2, -e.r); ctx.lineTo(e.r + 8, -e.r - 12); ctx.lineTo(e.r - 8, -e.r); ctx.fill();
    } else if (e.kind === 'ghost' || e.kind === 'necro' || e.kind === 'witch') {
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(0, -3, e.r, Math.PI, 0); ctx.lineTo(e.r, e.r); ctx.lineTo(0, e.r - 6); ctx.lineTo(-e.r, e.r); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      if (e.kind === 'necro' || e.kind === 'witch') {
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(e.r + 4, -14 + stride * 0.5); ctx.lineTo(e.r + 4, 14); ctx.stroke();
      }
    } else {
      ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.arc(-e.r * 0.28, -e.r * 0.3, e.r * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(-e.r - 2, -stride * 0.8, 4, 0, Math.PI * 2); ctx.arc(e.r + 2, stride * 0.8, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-7, -e.r + 3); ctx.lineTo(-10, -e.r - 7); ctx.lineTo(-3, -e.r + 1);
      ctx.moveTo(7, -e.r + 3); ctx.lineTo(10, -e.r - 7); ctx.lineTo(3, -e.r + 1); ctx.fill();
    }

    if (e.frozen > 0) { ctx.fillStyle = 'rgba(56, 189, 248, 0.48)'; ctx.fillRect(-e.r - 4, -e.r - 4, (e.r + 4) * 2, (e.r + 4) * 2); }
    ctx.fillStyle = '#fef08a'; ctx.fillRect(-6, -4, 4, 3); ctx.fillRect(2, -4, 4, 3);
    ctx.fillStyle = '#fff'; ctx.fillRect(-4, 2, 2, 3); ctx.fillRect(2, 2, 2, 3);
    ctx.restore();
  },
  drawBoss(e, time) {
    ctx.save(); ctx.translate(e.x, e.y);
    if (e.telegraph) {
      ctx.beginPath(); ctx.arc(e.telegraph.dx, e.telegraph.dy, e.telegraph.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)'; ctx.fill(); ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.ellipse(0, e.r * 0.92, e.r * 1.15, e.r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    const stride = e.frozen > 0 ? 0 : Math.sin(time * 10) * 6;
    const col = e.flash > 0 ? '#ffffff' : e.color;
    const sh = e.bossShape;

    ctx.fillStyle = col;
    if (sh === 'spider_queen') {
      ctx.strokeStyle = col; ctx.lineWidth = 5;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-e.r * 1.5, k * 14 + stride); ctx.lineTo(-e.r * 1.7, k * 14 + 14);
        ctx.moveTo(0, 0); ctx.lineTo(e.r * 1.5, k * 14 - stride); ctx.lineTo(e.r * 1.7, k * 14 + 14); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, e.r * 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.arc(-10, -12, e.r * 0.45, 0, Math.PI * 2); ctx.fill();
    } else if (sh === 'dragon' || sh === 'seraph') {
      const wing = Math.sin(time * 10) * 20;
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-e.r * 2.1, -24 + wing); ctx.lineTo(-e.r * 1.4, 28); ctx.lineTo(0, 10);
      ctx.lineTo(e.r * 1.4, 28); ctx.lineTo(e.r * 2.1, -24 + wing); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, e.r * 0.85, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(-8, -10, e.r * 0.4, 0, Math.PI * 2); ctx.fill();
    } else if (sh === 'beholder') {
      ctx.strokeStyle = col; ctx.lineWidth = 4;
      for (let t = -2; t <= 2; t++) {
        ctx.beginPath(); ctx.moveTo(t * 12, e.r * 0.6); ctx.quadraticCurveTo(t * 18 + stride, e.r * 1.3, t * 14, e.r * 1.7); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -4, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(0, -4, 8, 0, Math.PI * 2); ctx.fill();
    } else if (sh === 'hydra') {
      for (let h = -1; h <= 1; h++) {
        const hx = h * 24, hy = -18 + Math.sin(time * 8 + h) * 7;
        ctx.beginPath(); ctx.arc(hx, hy, 17, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a'; ctx.fillRect(hx - 5, hy - 3, 3, 3); ctx.fillRect(hx + 2, hy - 3, 3, 3);
        ctx.fillStyle = col;
      }
      ctx.beginPath(); ctx.arc(0, 12, e.r * 0.9, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.roundRect(-e.r * 0.9, -e.r * 0.9, e.r * 1.8, e.r * 1.8, 12); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(-e.r * 0.8, -e.r * 0.8, e.r * 1.6, e.r * 0.5);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(-e.r - 8, -stride, 10, 0, Math.PI * 2); ctx.arc(e.r + 8, stride, 10, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.moveTo(-22, -e.r); ctx.lineTo(-11, -e.r - 20); ctx.lineTo(0, -e.r - 6);
    ctx.lineTo(11, -e.r - 20); ctx.lineTo(22, -e.r); ctx.fill();

    if (sh !== 'beholder' && sh !== 'hydra') {
      ctx.fillStyle = '#fef08a'; ctx.fillRect(-10, -6, 6, 4); ctx.fillRect(4, -6, 6, 4);
      ctx.fillStyle = '#fff'; ctx.fillRect(-7, 4, 3, 5); ctx.fillRect(4, 4, 3, 5);
    }
    ctx.restore();
  },
  drawProjectiles(state) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    state.auras.forEach(a => {
      const pulse = Math.sin(state.time * 8) * 5;
      ctx.beginPath(); ctx.arc(state.player.x, state.player.y, a.r + pulse, 0, Math.PI * 2);
      ctx.fillStyle = a.color + '22'; ctx.fill(); ctx.strokeStyle = a.color; ctx.lineWidth = a.fused ? 4 : 2.5; ctx.stroke();
    });

    (state.blastWaves || new Array()).forEach(w => {
      ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.strokeStyle = w.color; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = w.color + '33'; ctx.fill();
      if (w.meteor && w.life > 0.15) {
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(w.x + w.life * 260, w.y - w.life * 340); ctx.lineTo(w.x, w.y); ctx.stroke();
      }
    });

    state.orbitals.forEach(orb => {
      ctx.save(); ctx.translate(orb.x, orb.y); if (orb.fused) ctx.scale(1.45, 1.45);
      ctx.fillStyle = orb.color;
      if (orb.visType === 'bats') {
        const flap = Math.sin(state.time * 26 + orb.angle) * 7;
        ctx.beginPath(); ctx.moveTo(-16, flap); ctx.lineTo(-4, -5); ctx.lineTo(0, -1); ctx.lineTo(4, -5); ctx.lineTo(16, flap); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
      } else { ctx.rotate(state.time * 12); ctx.fillRect(-10, -4, 20, 8); ctx.fillRect(-4, -10, 8, 20); }
      ctx.restore();
    });

    state.bullets.forEach(b => {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle || 0); if (b.fused) ctx.scale(1.4, 1.4);
      ctx.fillStyle = b.color;
      if (b.visType === 'skull') {
        ctx.beginPath(); ctx.arc(2, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-5, 4, 10, 5);
        ctx.fillStyle = '#000'; ctx.fillRect(2, -3, 3, 3); ctx.fillRect(2, 2, 3, 3);
      } else if (b.visType === 'crescent') {
        ctx.beginPath(); ctx.arc(0, 0, 12, -Math.PI * 0.6, Math.PI * 0.6); ctx.lineWidth = 4; ctx.strokeStyle = b.color; ctx.stroke();
      } else if (b.visType === 'cross') {
        ctx.fillRect(-8, -2.5, 18, 5); ctx.fillRect(-1, -8, 5, 16);
      } else if (b.visType === 'crystal') {
        ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(0, -6); ctx.lineTo(-13, 0); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
      } else if (b.visType === 'star') {
        ctx.rotate(state.time * 16); ctx.fillRect(-7, -7, 14, 14); ctx.rotate(Math.PI / 4); ctx.fillRect(-7, -7, 14, 14);
      } else {
        ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-9, -6); ctx.lineTo(-5, 0); ctx.lineTo(-9, 6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(2, -1.5, 10, 3);
      }
      ctx.restore();
    });

    state.lightnings.forEach(l => {
      ctx.strokeStyle = l.color; ctx.lineWidth = l.width || 3.5;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1);
      if (l.school === 'beam') ctx.lineTo(l.x2, l.y2);
      else { ctx.lineTo((l.x1 + l.x2) / 2 + (Math.random() - 0.5) * 32, (l.y1 + l.y2) / 2 + (Math.random() - 0.5) * 32); ctx.lineTo(l.x2, l.y2); }
      ctx.stroke();
    });
    ctx.restore();
  },

  drawPlayer(state) {
    const p = state.player;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(0, p.r * 0.9, p.r * 1.1, p.r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    if (p.ultActive > 0) { ctx.beginPath(); ctx.arc(0, 0, 58 + Math.sin(state.time * 16) * 8, 0, Math.PI * 2); ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.stroke(); }
    const legSwing = Math.sin(state.time * 14) * 5;
    ctx.fillStyle = '#1e1b4b'; ctx.beginPath(); ctx.arc(-6, p.r * 0.78 + legSwing, 5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(6, p.r * 0.78 - legSwing, 5, 0, Math.PI * 2); ctx.fill();
    const sway = Math.sin(state.time * 10) * 5;
    ctx.fillStyle = p.cape; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-24 + sway, 22); ctx.lineTo(24 + sway, 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.dashTime > 0 ? '#38bdf8' : (p.invuln > 0 ? '#fca5a5' : '#f8fafc');
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = p.color; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(-p.r - 3, -legSwing * 0.8, 4.5, 0, Math.PI * 2); ctx.arc(p.r + 3, legSwing * 0.8, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.r + 7, legSwing * 0.8 - 6, 4, 0, Math.PI * 2); ctx.fill();
    if (p.es > 0) { ctx.beginPath(); ctx.arc(0, 0, p.r + 6, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = p.color; ctx.fillRect(-6, -4, 4, 4); ctx.fillRect(2, -4, 4, 4);
    if (state.portal) {
      const ang = Math.atan2(state.portal.y - p.y, state.portal.x - p.x);
      ctx.save(); ctx.translate(0, -p.r - 22); ctx.rotate(ang); ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -7); ctx.lineTo(-3, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }
};
