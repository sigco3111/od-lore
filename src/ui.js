(function () {
  const C = window.Core, $ = document.getElementById('screen'), KEY = 'od-lore-save-v1';
  let save = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || C.newSave(); } catch (e) { return C.newSave(); } })();
  const persist = () => localStorage.setItem(KEY, JSON.stringify(save));
  let B = null, sel = null, mode = null, auto = false, speed = 1, reach = [], tgts = [], busy = false, canvas, ctx, msg = '';
  const CS = 72, PLAIN = location.hash.indexOf('plain') >= 0;
  const h = (s) => { $.innerHTML = s; };

  function menu() {
    const stages = C.STAGES.map((s, i) => `<div class="card row"><b style="flex:1">${s.name}</b><span class="muted">${save.cleared[i] ? '클리어' : '보상 ' + s.gold + 'G'}</span><button class="pri" data-st="${i}">출전</button></div>`).join('');
    h(`<div class="card row"><span>💰 ${save.gold}G</span><span>코스트 ${C.squadCost(save.squad)}/${save.costCap}</span><span style="flex:1"></span><button id="grow">클래스 육성</button><button id="form">편성</button><button id="reset">초기화</button></div>${msg ? `<div class="card">${msg}</div>` : ''}<h3>스테이지 선택</h3>${stages}<p class="muted">프로토타입 1단계: 클래스 5개 · 스테이지 3개. 임시 그래픽.</p>`);
    $.querySelector('#grow').onclick = grow; $.querySelector('#form').onclick = form;
    $.querySelector('#reset').onclick = () => { if (confirm('저장 데이터를 지울까요?')) { save = C.newSave(); persist(); menu(); } };
    $.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => start(+b.dataset.st)));
  }
  function req(u) { return Object.keys(u).map((k) => `${C.CLASSES[k].name} Lv${u[k]}`).join(' + '); }
  function grow() {
    const rows = Object.keys(C.CLASSES).map((id) => {
      const c = C.CLASSES[id], un = C.isUnlocked(save, id), lv = save.levels[id] || 0;
      return `<div class="card row ${un ? '' : 'lock'}"><span style="font-size:22px">${c.icon}</span><b>${c.name}</b><span class="muted">Lv${lv} · 코스트 ${c.cost} · HP${c.hp} 공${c.atk} 방${c.def} 이동${c.mov} 사거리${c.rmin}-${c.rmax}</span><span class="muted" style="flex:1">${c.skill.name}(오드 ${c.skill.od}, Lv${c.skill.lv}~)${un ? '' : ' · 해금: ' + req(c.unlock)}</span><button data-g="${id}" ${un && lv < 10 && save.gold >= C.levelCost(save, id) ? '' : 'disabled'}>${lv ? '레벨업' : '해금'} ${C.levelCost(save, id)}G</button></div>`;
    }).join('');
    h(`<div class="card row"><button id="back">← 돌아가기</button><span>💰 ${save.gold}G</span></div><h3>클래스 육성</h3>${rows}`);
    $.querySelector('#back').onclick = menu;
    $.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => { C.levelUp(save, b.dataset.g); persist(); grow(); }));
  }
  function form() {
    const avail = Object.keys(C.CLASSES).filter((id) => C.isUnlocked(save, id) && (save.levels[id] || 0) >= 1);
    const cur = save.squad.map((id, i) => `<button data-rm="${i}">${C.CLASSES[id].icon}${C.CLASSES[id].name} ✕</button>`).join('') || '<span class="muted">비어 있음</span>';
    const add = avail.map((id) => `<button data-ad="${id}" ${C.squadCost(save.squad) + C.CLASSES[id].cost > save.costCap || save.squad.length >= 4 ? 'disabled' : ''}>${C.CLASSES[id].icon}${C.CLASSES[id].name} (코스트 ${C.CLASSES[id].cost})</button>`).join('');
    h(`<div class="card row"><button id="back">← 돌아가기</button><span>코스트 ${C.squadCost(save.squad)}/${save.costCap} · 최대 4기</span></div><h3>현재 편성</h3><div class="card">${cur}</div><h3>추가</h3><div class="card">${add}</div><p class="muted">스테이지를 처음 클리어할 때마다 코스트 상한이 1 늘어납니다.</p>`);
    $.querySelector('#back').onclick = menu;
    $.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { save.squad.splice(+b.dataset.rm, 1); persist(); form(); }));
    $.querySelectorAll('[data-ad]').forEach((b) => (b.onclick = () => { save.squad.push(b.dataset.ad); persist(); form(); }));
  }

  function start(i) {
    if (!C.squadValid(save)) { msg = '편성이 올바르지 않습니다. 코스트 상한과 클래스 레벨을 확인하세요.'; return menu(); }
    msg = ''; B = C.newBattle(save, i); sel = null; mode = null; auto = false; busy = false;
    h(`<div class="card row"><span id="info"></span><span style="flex:1"></span><button id="auto">위임 OFF</button><button id="spd">속도 x1</button><button id="quit">포기</button></div><canvas id="cv" width="${C.W * CS}" height="${C.H * CS}"></canvas><div class="card row" id="acts"></div><div id="log" class="card"></div>`);
    canvas = document.getElementById('cv'); ctx = canvas.getContext('2d');
    canvas.onclick = onClick; document.getElementById('quit').onclick = () => { auto = false; B = null; menu(); };
    document.getElementById('auto').onclick = (e) => { auto = !auto; e.target.textContent = '위임 ' + (auto ? 'ON' : 'OFF'); e.target.classList.toggle('on', auto); loop(); };
    document.getElementById('spd').onclick = (e) => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; e.target.textContent = '속도 x' + speed; };
    draw(); loop();
  }
  function loop() {
    if (!B || busy) return; if (B.over) return end();
    if (B.turn === 'E' || auto) { busy = true; setTimeout(() => { if (!B) return; C.aiStep(B); busy = false; sel = null; mode = null; draw(); loop(); }, 500 / speed); }
  }
  function end() {
    const r = C.finish(save, B), win = B.over === 'win'; persist();
    msg = win ? `승리! ${r.gold}G 획득${r.first ? ' · 코스트 상한 +1' : ''}` : `패배... 위로금 ${r.gold}G. 클래스를 육성하고 다시 도전하세요.`; B = null; auto = false; draw0(); setTimeout(menu, 600);
  }
  function draw0() { if (ctx) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(msg.split('!')[0].split('.')[0], canvas.width / 2, canvas.height / 2); } }

  function onClick(e) {
    if (!B || B.turn !== 'P' || auto || busy) return;
    const r = canvas.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * C.W), y = Math.floor((e.clientY - r.top) / r.height * C.H);
    const u = C.at(B, x, y);
    if (mode === 'move') {
      if (reach.some(([a, b]) => a === x && b === y)) { sel.to = [x, y]; sel.ux = sel.unit.x; sel.uy = sel.unit.y; mode = 'choose'; ghostMove(); }
      else if (u && u.team === 'P' && !u.done) pickUnit(u); else { sel = null; mode = null; }
    } else if (mode === 'atk' || mode === 'skill') {
      if (u && tgts.includes(u)) { C.act(B, { unit: sel.unit, to: null, kind: mode === 'atk' ? 'attack' : 'skill', target: u }); sel = null; mode = null; draw(); return loop(); }
      mode = 'choose';
    } else if (u && u.team === 'P' && !u.done) pickUnit(u);
    else { sel = null; mode = null; }
    draw();
  }
  function pickUnit(u) { sel = { unit: u, to: null }; mode = 'move'; reach = C.reachable(B, u); }
  function ghostMove() { sel.unit.x = sel.to[0]; sel.unit.y = sel.to[1]; sel.moved = true; }
  function actions() {
    const el = document.getElementById('acts'); if (!el) return; el.innerHTML = '';
    if (!sel || mode === 'move') return;
    const u = sel.unit, c = C.CLASSES[u.id], mk = (t, f, d) => { const b = document.createElement('button'); b.textContent = t; b.disabled = !!d; b.onclick = f; el.appendChild(b); };
    mk('공격', () => { tgts = C.targets(B, u, false); mode = 'atk'; draw(); }, !C.targets(B, u, false).length);
    const okSk = u.lv >= c.skill.lv && B.od.P >= c.skill.od && C.targets(B, u, true).length;
    mk(`${c.skill.name} (OD${c.skill.od})`, () => { tgts = C.targets(B, u, true); mode = 'skill'; draw(); }, !okSk);
    mk('대기', () => { C.act(B, { unit: u, to: null, kind: 'wait' }); sel = null; mode = null; draw(); loop(); });
    mk('이동 취소', () => { u.x = sel.ux; u.y = sel.uy; sel = null; mode = null; draw(); });
  }
  function draw() {
    if (!B) return; const g = ctx; g.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < C.H; y++) for (let x = 0; x < C.W; x++) {
      const t = B.map[y][x]; g.fillStyle = t === '~' ? '#2b5d8c' : t === 'f' ? '#2f6b34' : ((x + y) % 2 ? '#47703f' : '#4d7844'); g.fillRect(x * CS, y * CS, CS, CS);
      g.strokeStyle = 'rgba(0,0,0,.2)'; g.strokeRect(x * CS, y * CS, CS, CS); if (t === 'f') { g.font = '30px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#cfe8c0'; g.fillText(PLAIN ? 'T' : '🌲', x * CS + CS / 2, y * CS + CS / 2 + 10); }
    }
    const hl = (list, col) => list.forEach(([x, y]) => { g.fillStyle = col; g.fillRect(x * CS, y * CS, CS, CS); });
    if (mode === 'move') hl(reach, 'rgba(80,160,255,.4)');
    if (mode === 'atk' || mode === 'skill') hl(tgts.map((t) => [t.x, t.y]), 'rgba(255,80,80,.45)');
    B.units.filter((u) => u.hp > 0).forEach((u) => {
      const c = PLAIN ? { icon: { soldier: 'S', archer: 'A', rogue: 'R', healer: 'H', mage: 'M' }[u.id] } : C.CLASSES[u.id], cx = u.x * CS + CS / 2, cy = u.y * CS + CS / 2;
      g.globalAlpha = u.done && u.team === 'P' ? 0.5 : 1; g.fillStyle = u.team === 'P' ? '#2d6fd6' : '#c0392b'; g.beginPath(); g.arc(cx, cy, CS * 0.38, 0, 7); g.fill();
      if (sel && sel.unit === u) { g.strokeStyle = '#ffd34d'; g.lineWidth = 4; g.stroke(); g.lineWidth = 1; }
      g.font = '32px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(c.icon, cx, cy + 11);
      g.fillStyle = '#222'; g.fillRect(u.x * CS + 6, u.y * CS + CS - 10, CS - 12, 6); g.fillStyle = '#4fc27a'; g.fillRect(u.x * CS + 6, u.y * CS + CS - 10, (CS - 12) * u.hp / u.maxhp, 6);
      g.font = '12px sans-serif'; g.fillStyle = '#fff'; g.fillText('Lv' + u.lv + ' ' + u.hp, cx, u.y * CS + 14); g.globalAlpha = 1;
    });
    document.getElementById('info').textContent = `턴 ${B.count} · ${B.turn === 'P' ? (auto ? '아군(위임)' : '아군 차례') : '적 차례'} · 오드 ${B.od.P} (적 ${B.od.E})`;
    document.getElementById('log').textContent = B.log.slice(-6).join(' | '); actions();
  }
  menu();
  const mm = location.hash.match(/map(\d)/); if (mm) start(+mm[1]);
  if (location.hash === '#demo') { start(0); document.getElementById('auto').click(); }
})();
