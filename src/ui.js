(function () {
  const C = window.Core, $ = document.getElementById('screen'), KEY = 'od-lore-save-v1';
  let save = (() => { try { return C.migrate(JSON.parse(localStorage.getItem(KEY)) || C.newSave()); } catch (e) { return C.newSave(); } })();
  const persist = () => localStorage.setItem(KEY, JSON.stringify(save));
  let skI = 0, B = null, sel = null, mode = null, auto = false, speed = 1, reach = [], tgts = [], busy = false, canvas, ctx, msg = '';
  let OX = 298, CW = 596, CH = 458; const TW = 72, TH = 41, HZ = 21, SIDE = 42, SPH = 83, OY = 76, PLAIN = location.hash.indexOf('plain') >= 0;
  const h = (s) => { $.innerHTML = s; };

  const THBG = { grass: 'autumn_top', autumn: 'autumn_top', swamp: 'swamp_top', dungeon: 'dungeon_top', snow: 'snow_top', desert: 'desert_top', lava: 'lava_top' };
  const CHAP = ['제1장 · 재기의 서막', '제2장 · 어둠의 잔재', '제3장 · 균열의 땅', '제4장 · 불과 서리', '제5장 · 최후의 시련'];
  const pt = (id) => `assets/sprites/${C.CLASSES[id].sprite}_p.png`;
  const res = () => `<div class="top"><div class="st"><b>${save.gold.toLocaleString()} G</b><span>골드</span></div><div class="st"><b>랭크 ${save.rank || 0}</b><span>${save.rp || 0} / ${C.rankNeed(save.rank || 0)} RP</span></div><div class="st"><b>${C.squadCost(save.squad)} / ${save.costCap}</b><span>코스트</span></div><span class="sp"></span>`;
  function foes(s) {
    const m = {}; s.enemy.forEach((e) => { m[e[0]] = m[e[0]] || [0, 0]; m[e[0]][0]++; m[e[0]][1] = Math.max(m[e[0]][1], e[1]); });
    return '적 ' + Object.keys(m).slice(0, 3).map((k) => `${C.CLASSES[k].name}×${m[k][0]}`).join(' ') + (Object.keys(m).length > 3 ? ' 외' : '') + ` · Lv${Math.max(...Object.values(m).map((v) => v[1]))}`;
  }
  const sv = () => (save.story = save.story || { seen: {}, pend: null });
  function gate(i, fn) {
    const s = sv(), keys = [];
    if (i === 0 && !s.seen.prologue) keys.push('prologue');
    if (i % 8 === 0 && !s.seen['ch' + (i / 8 + 1)]) keys.push('ch' + (i / 8 + 1));
    if (!keys.length || !window.Story) return fn();
    keys.forEach((k) => { s.seen[k] = true; }); persist(); Story.play(keys, fn);
  }
  function replayStory() { const s = sv(); const keys = Story.ORDER.filter((k) => s.seen[k]); if (!keys.length) { msg = '아직 열린 스토리가 없습니다. 출전하면 스토리가 시작됩니다.'; return menu(); } Story.play(keys, menu); }
  function menu() {
    if (window.Snd) Snd.music('menu');
    if (save.story && save.story.pend && window.Story) { const k = save.story.pend; save.story.pend = null; save.story.seen[k] = true; persist(); setTimeout(() => Story.play([k]), 400); }
    let stages = '';
    C.STAGES.forEach((s, i) => {
      if (i % 8 === 0) stages += `${i ? '</div>' : ''}<div class="chap">${CHAP[i / 8]}</div><div class="sgrid">`;
      const done = save.cleared[i], nm = s.name.replace(/^\d+\.\s*/, ''), w = s.h[0].length, hh = s.h.length;
      if (!(i === 0 || done || save.cleared[i - 1])) { stages += `<div class="stile lock" style="background-image:url(assets/tex/themes/${THBG[s.theme] || 'autumn_top'}.jpg)"><span class="no">${i + 1}</span><div class="nm">미개방 지역</div><div class="foes">${i}번 스테이지를 클리어하면 열립니다</div><div class="meta"><span>잠김</span><span class="sz">${w}×${hh}</span></div></div>`; return; }
      stages += `<div class="stile ${done ? 'done' : ''}" style="background-image:url(assets/tex/themes/${THBG[s.theme] || 'autumn_top'}.jpg)"><span class="no">${i + 1}</span><div class="nm">${nm}</div><div class="foes">${foes(s)}</div><div class="meta"><span class="${done ? 'ok' : ''}">${done ? '클리어' + ((save.best || {})[i] ? ' · 최단 ' + save.best[i] + '턴' : '') + ' · 도전 ' + Math.round(s.gold * 0.8) + 'G' : '보상 ' + s.gold + 'G'}</span><span class="sz">${w}×${hh}${(s.map.join("").indexOf("f") >= 0 ? " 숲" : "") + (s.map.join("").indexOf("~") >= 0 ? (s.map.join("").indexOf("f") >= 0 ? "·" : " ") + "물" : "")}</span></div><div class="bt"><button class="pri" data-st3="${i}">출전</button><button data-st="${i}">2D</button>${done ? `<button data-ch3="${i}">도전</button>` : ''}</div></div>`;
    });
    stages += '</div>';
    h(`<div class="top"><div class="st"><b>${save.gold.toLocaleString()} G</b><span>골드</span></div><div class="st"><b>랭크 ${save.rank || 0}</b><span>${save.rp || 0} / ${C.rankNeed(save.rank || 0)} RP</span></div><div class="st"><b>${C.squadCost(save.squad)} / ${save.costCap}</b><span>코스트</span></div><span class="sp"></span><button id="grow">클래스 육성</button><button id="form">부대 편성</button><button id="howto">게임 방법</button><button id="colo">투기장</button><button id="codex">몬스터 도감</button><button id="story">스토리</button><button id="ach">업적 ${C.achDone(save).length}/${C.ACH.length}</button><button id="bk">백업</button><button id="reset">초기화</button></div>${msg ? `<div class="notice">${msg}</div>` : ''}<h3>출전 지역</h3>${stages}`);
    $.querySelector('#grow').onclick = grow; $.querySelector('#form').onclick = form; $.querySelector('#howto').onclick = howto; $.querySelector('#colo').onclick = colo; $.querySelector('#codex').onclick = codex; $.querySelector('#ach').onclick = ach; $.querySelector('#story').onclick = replayStory;
    $.querySelector('#bk').onclick = backup; $.querySelector('#reset').onclick = () => { if (confirm('저장 데이터를 지울까요?')) { save = C.newSave(); persist(); menu(); } };
    $.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => { if (!C.squadValid(save)) return start(+b.dataset.st); gate(+b.dataset.st, () => start(+b.dataset.st)); }));
    $.querySelectorAll('[data-ch]').forEach((b) => (b.onclick = () => start(+b.dataset.ch, true)));
    $.querySelectorAll('[data-ch3]').forEach((b) => (b.onclick = () => { if (!C.squadValid(save)) { msg = '편성이 올바르지 않습니다. 코스트 상한과 클래스 레벨을 확인하세요.'; return menu(); } location.href = 'view3d.html#s=' + b.dataset.ch3 + '&ch=1'; }));
    $.querySelectorAll('[data-st3]').forEach((b) => (b.onclick = () => { if (!C.squadValid(save)) { msg = '편성이 올바르지 않습니다. 코스트 상한과 클래스 레벨을 확인하세요.'; return menu(); } gate(+b.dataset.st3, () => { location.href = 'view3d.html#s=' + b.dataset.st3; }); }));
  }
  const c0 = (id) => C.CLASSES[id].name[0];
  function req(u) { return Object.keys(u).map((k) => (k === 'rank' ? `랭크 ${u[k]}` : `${C.CLASSES[k].name} Lv${u[k]}`)).join(' + '); }
  const GRP = { M: '근접', A: '궁병', G: '마법', R: '도적', H: '신성' };
  function grow() {
    const rows = C.PLAYABLE.map((id) => {
      const c = C.CLASSES[id], un = C.isUnlocked(save, id), lv = save.levels[id] || 0;
      return `<div class="cc ${un ? (lv ? '' : 'avail') : 'lock'}"><div class="pt" style="background-image:url(${pt(id)})"><i>Lv ${lv} / ${C.MAXLV}</i></div><div class="bd"><div class="nm">${c.name}<em>${'★'.repeat(c.tier)}</em></div><div class="stat"><span><b>HP</b>${c.hp}</span><span><b>공</b>${c.atk}</span><span><b>방</b>${c.def}</span><span><b>이동</b>${c.mov}</span><span><b>사거리</b>${c.rmin}-${c.rmax}</span><span><b>코스트</b>${c.cost}</span></div><div class="sk">${(c.skills || []).map((s) => s.name).join(" · ") || "특수 스킬 없음"}</div>${un ? '' : `<div class="sk rq">해금: ${req(c.unlock)}</div>`}<div class="ft"><div class="bar"><i style="width:${lv / C.MAXLV * 100}%"></i></div><button data-g="${id}" ${un && lv < C.MAXLV && save.gold >= C.levelCost(save, id) ? '' : 'disabled'}>${lv ? '강화' : '해금'} ${C.levelCost(save, id)}G</button></div></div></div>`;
    }).join('');
    h(`<div class="top"><button id="back">← 돌아가기</button><span class="sp"></span><div class="st"><b>${save.gold.toLocaleString()} G</b><span>골드</span></div></div><h3>클래스 육성</h3><div class="cgrid">${rows}</div>`);
    $.querySelector('#back').onclick = menu;
    $.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => { const y = scrollY; C.levelUp(save, b.dataset.g); persist(); grow(); scrollTo(0, y); }));
  }
  function backup() {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(save))));
    h(`<div class="top"><button id="back">← 돌아가기</button></div><h3>세이브 백업</h3><p class="muted">아래 코드를 복사해 두면 다른 브라우저에서 이어서 할 수 있습니다. 불러오기는 코드를 붙여넣고 버튼을 누르세요. 현재 저장은 덮어씌워집니다.</p><textarea id="bkc" style="width:100%;height:140px;background:#0e0b09;color:#e9dfc8;border:1px solid #4a3b2a;font:11px monospace;padding:8px">${code}</textarea><p><button id="cp">복사</button> <button id="ld">불러오기</button></p><p class="muted" id="bkm"></p>`);
    $.querySelector('#back').onclick = menu;
    $.querySelector('#cp').onclick = () => { const t = $.querySelector('#bkc'); t.select(); try { navigator.clipboard.writeText(t.value); $.querySelector('#bkm').textContent = '복사했습니다.'; } catch (e) { document.execCommand('copy'); } };
    $.querySelector('#ld').onclick = () => {
      try { const o = JSON.parse(decodeURIComponent(escape(atob($.querySelector('#bkc').value.trim())))); if (!o || typeof o.gold !== 'number' || !o.levels || !o.cleared) throw 0; save = C.migrate(o); persist(); menu(); } catch (e) { $.querySelector('#bkm').textContent = '코드가 올바르지 않습니다.'; }
    };
  }
  function howto() {
    const T = [['목표', '적을 전부 쓰러뜨리면 승리합니다. 아군과 적이 한 유닛씩 번갈아 행동합니다.'], ['조작', '아군을 클릭해 선택, 이동할 칸 클릭, 이어서 적을 클릭해 공격합니다. 스킬은 선택한 유닛 패널에서 고릅니다. 3D 화면은 드래그로 회전, 휠로 확대합니다.'], ['상성', '근접 > 궁병 > 마법 > 근접, 도적 > 신성 > 도적 순으로 유리합니다. 유리한 상대에게는 주는 피해 +25%, 불리한 상대에게는 주는 피해 -15%입니다.'], ['지형', '숲은 방어 +20%이고 이동이 2칸 듭니다. 물은 지나갈 수 없습니다. 한 단계 높은 곳으로 오르면 이동이 1 더 들고, 높은 곳에서 공격하면 단차당 +10%(최대 ±20%) 피해를 줍니다. 칸에 마우스를 올리면 지형과 고도를 볼 수 있습니다.'], ['OD 게이지', '공격하고 맞을수록 쌓입니다. 스킬은 OD를 소모하므로 아껴 쓰다 결정적인 순간에 쓰세요.'], ['클래스 육성', '골드로 클래스 레벨을 올리고, 조건을 채우면 상위 클래스가 해금됩니다. 상위 클래스일수록 코스트가 높습니다.'], ['부대 편성', '코스트 상한 안에서 4명을 고릅니다. 상한은 랭크가 오를 때마다 늘어납니다.'], ['위임 / 속도', '위임을 켜면 아군도 자동으로 싸웁니다. 속도 버튼으로 전투를 빠르게 볼 수 있습니다.'], ['도전 / 투기장', '클리어한 스테이지는 더 강한 적과 다시 도전할 수 있습니다. 투기장은 10단계 시련입니다.'], ['소리', '좌하단 스피커 버튼 또는 M 키로 음소거합니다.']];
    h(`<div class="top"><button id="back">← 돌아가기</button></div><h3>게임 방법</h3><div class="cgrid" style="grid-template-columns:1fr">${T.map((t) => `<div class="cc" style="padding:10px 14px"><div class="bd"><div class="nm">${t[0]}</div><div class="sk" style="font-size:13px;white-space:normal">${t[1]}</div></div></div>`).join('')}</div>`);
    $.querySelector('#back').onclick = menu;
  }
  function colo() {
    const done = save.colo || {}, n = Object.keys(done).length;
    const rows = C.COLO.map((c) => {
      const s = C.STAGES[c.stage], ok = done[c.round], open = c.round === 1 || done[c.round - 1], nm = s.name.replace(/^\d+\.\s*/, '');
      return `<div class="cc ${open ? '' : 'lock'} ${ok ? 'achok' : ''}" style="padding:10px 12px"><div class="bd"><div class="nm">${ok ? '◆ ' : ''}${c.round}단계 · ${nm}</div><div class="sk">적 레벨 +${c.bonus} · ${s.h[0].length}x${s.h.length} 맵 · ${ok ? '최단 ' + ((save.coloBest || {})[c.round] || '-') + '턴 · 재도전 ' + Math.round(s.gold * 0.6) : '첫 돌파 ' + s.gold * 2}G</div><div class="ft">${open ? `<button data-co="${c.round}">${ok ? '재도전' : '도전'}</button>` : '<span class="muted">이전 단계를 돌파하세요</span>'}</div></div></div>`;
    }).join('');
    let nx = 11; while (done[nx]) nx++;
    const unlocked = !!done[10], recent = [];
    for (let r = Math.max(11, nx - 2); r < nx; r++) recent.push(r);
    const erow = (r, open, ok) => {
      const c = C.coloRound(r), s = C.STAGES[c.stage], mu = C.coloMult(r), nm = s.name.replace(/^\d+\.\s*/, '');
      const fg = Math.round(s.gold * 2 * mu) + (r % 5 === 0 ? r * 100 : 0);
      return `<div class="cc ${open ? '' : 'lock'} ${ok ? 'achok' : ''}" style="padding:10px 12px"><div class="bd"><div class="nm">${ok ? '◆ ' : ''}${r}단계 · ${nm}${r % 5 === 0 ? ' ★' : ''}</div><div class="sk">적 레벨 +${c.bonus} · ${s.h[0].length}x${s.h.length} 맵 · ${ok ? '최단 ' + ((save.coloBest || {})[r] || '-') + '턴 · 재도전 ' + Math.round(s.gold * 0.6 * mu) : '첫 돌파 ' + fg}G</div><div class="ft">${open ? `<button data-co="${r}">${ok ? '재도전' : '도전'}</button>` : '<span class="muted">이전 단계를 돌파하세요</span>'}</div></div></div>`;
    };
    const endless = `<h3 style="margin-top:22px">무한 투기장 <span class="muted" style="font-size:13px">최고 ${Math.max(save.coloMax || 0, 10)}단계</span></h3><p class="muted">10단계 이후는 끝이 없습니다. 단계마다 적 레벨이 1씩 오르고 보상은 25%씩 늘어나며, 5단계마다 ★ 보너스 골드가 붙습니다.</p><div class="cgrid">${recent.map((r) => erow(r, unlocked, true)).join('')}${erow(nx, unlocked, false)}${erow(nx + 1, false, false)}</div>`;
    h(`<div class="top"><button id="back">← 돌아가기</button><span class="sp"></span><div class="st"><b>${n}</b><span>돌파</span></div></div><h3>투기장</h3><p class="muted">내 부대로 강화된 적과 싸우는 10단계 시련. 순서대로 열리고, 첫 돌파 보상이 큽니다.</p><div class="cgrid">${rows}</div>${endless}`);
    $.querySelector('#back').onclick = menu;
    $.querySelectorAll('[data-co]').forEach((b) => (b.onclick = () => { if (!C.squadValid(save)) { msg = '편성이 올바르지 않습니다.'; return menu(); } const c = C.coloRound(+b.dataset.co); location.href = 'view3d.html#s=' + c.stage + '&co=' + c.bonus; }));
  }
  function codex() {
    const seen = save.seen || {}, kills = save.kills || {}, ids = Object.keys(C.MONSTERS).sort((a, b) => C.MONSTERS[a].tier - C.MONSTERS[b].tier);
    const met = ids.filter((k) => seen[k]).length, beat = ids.filter((k) => kills[k]).length;
    const where = {}; C.STAGES.forEach((stg, i) => (stg.enemy || []).forEach((e) => { (where[e[0]] = where[e[0]] || new Set()).add(i + 1); }));
    const cards = ids.map((id) => {
      const c = C.MONSTERS[id], sn = seen[id], kl = kills[id] || 0;
      const img = `assets/sprites/${c.sprite}_e.png`;
      return `<div class="cc ${sn ? '' : 'lock'}"><div class="pt" style="background-image:url(${sn ? img : 'none'});${sn ? '' : 'filter:brightness(0)'}"><i>${sn ? '처치 ' + kl : '미조우'}</i></div><div class="bd"><div class="nm">${sn ? c.name : '???'}<em>${'★'.repeat(c.tier)}</em></div>${kl ? `<div class="stat"><span><b>HP</b>${c.hp}</span><span><b>공</b>${c.atk}</span><span><b>방</b>${c.def}</span><span><b>이동</b>${c.mov}</span><span><b>사거리</b>${c.rmin}-${c.rmax}</span></div><div class="sk">${(c.skills || []).map((s) => s.name).join(" · ") || "특수 스킬 없음"}${sn && where[id] ? `<br><span style="color:#b9ab8a">출현: ${[...where[id]].slice(0, 8).join(', ')}${where[id].size > 8 ? ' 외 ' + (where[id].size - 8) : ''}스테이지</span>` : ''}</div>` : `<div class="sk">${sn ? '처치하면 능력치와 스킬이 기록됩니다.' : '아직 만나지 못했습니다.'}${sn && where[id] ? `<br><span style="color:#b9ab8a">출현: ${[...where[id]].slice(0, 8).join(', ')}${where[id].size > 8 ? ' 외 ' + (where[id].size - 8) : ''}스테이지</span>` : ''}</div>`}</div></div>`;
    }).join('');
    h(`<div class="top"><button id="back">← 돌아가기</button><span class="sp"></span><div class="st"><b>${met} / ${ids.length}</b><span>조우</span></div><div class="st"><b>${beat} / ${ids.length}</b><span>처치 기록</span></div></div><h3>몬스터 도감</h3><div class="cgrid">${cards}</div>`);
    $.querySelector('#back').onclick = menu;
  }
  function ach() {
    const done = C.achDone(save);
    const rows = C.ACH.map((a) => { const [c, g] = a.prog(save), ok = done.includes(a.id); return `<div class="cc ${ok ? 'achok' : ''}" style="padding:10px 12px"><div class="bd"><div class="nm">${ok ? '◆ ' : '◇ '}${a.name}</div><div class="sk">${a.desc}</div><div class="ft"><div class="bar"><i style="width:${Math.min(100, c / g * 100)}%"></i></div><span class="muted">${Math.min(c, g).toLocaleString()} / ${g.toLocaleString()}</span></div></div></div>`; }).join('');
    h(`<div class="top"><button id="back">← 돌아가기</button><span class="sp"></span><div class="st"><b>${done.length} / ${C.ACH.length}</b><span>달성</span></div></div><h3>업적</h3><div class="cgrid">${rows}</div>`);
    $.querySelector('#back').onclick = menu;
  }
  function form() {
    const avail = C.PLAYABLE.filter((id) => C.isUnlocked(save, id) && (save.levels[id] || 0) >= 1);
    let slots = ''; for (let i = 0; i < 4; i++) { const id = save.squad[i]; slots += id ? `<div class="slot" data-rm="${i}" style="background-image:url(${pt(id)})"><span>${C.CLASSES[id].name} Lv${save.levels[id] || 0} · 코스트 ${C.CLASSES[id].cost}<br>HP ${Math.round(C.CLASSES[id].hp * (1 + ((save.levels[id] || 1) - 1) * 0.08))} · 공 ${Math.round(C.CLASSES[id].atk * (1 + ((save.levels[id] || 1) - 1) * 0.08))} · ✕</span></div>` : '<div class="slot empty">빈 슬롯</div>'; }
    const add = avail.map((id) => { const c = C.CLASSES[id], full = C.squadCost(save.squad) + c.cost > save.costCap || save.squad.length >= 4; return `<div class="cc ${full ? 'lock' : ''}"><div class="pt" style="background-image:url(${pt(id)})"><i>Lv ${save.levels[id]}</i></div><div class="bd"><div class="nm">${c.name}<em>${'★'.repeat(c.tier)}</em></div><div class="stat"><span><b>HP</b>${c.hp}</span><span><b>공</b>${c.atk}</span><span><b>방</b>${c.def}</span></div><div class="sk">${(c.skills || []).map((s) => s.name).join(" · ") || "특수 스킬 없음"}</div><div class="ft"><span class="muted" style="flex:1">코스트 ${c.cost}</span><button data-ad="${id}" ${full ? 'disabled' : ''}>${full ? (save.squad.length >= 4 ? '슬롯 가득' : '코스트 부족') : '편성'}</button></div></div></div>`; }).join('');
    h(`<div class="top"><button id="back">← 돌아가기</button><button id="auto4" title="해금/레벨 상태와 코스트 상한을 고려해 가장 강한 조합을 자동으로 구성">자동 편성</button><span class="sp"></span><div class="st"><b${C.squadCost(save.squad) > save.costCap ? ' style="color:#ff8a7a"' : ''}>${C.squadCost(save.squad)} / ${save.costCap}</b><span>코스트 · 남은 ${Math.max(0, save.costCap - C.squadCost(save.squad))} · 최대 4기</span></div></div><h3>현재 부대</h3><div class="slots">${slots}</div><h3>출전 가능 클래스</h3><div class="cgrid">${add}</div><p class="muted">승리하면 랭크 포인트(RP)를 얻고, 랭크가 오를 때마다 코스트 상한이 1 늘어납니다.</p>`);
    $.querySelector('#back').onclick = menu;
    $.querySelector('#auto4').onclick = () => { save.squad = C.autoSquad(save); persist(); form(); };
    $.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { save.squad.splice(+b.dataset.rm, 1); persist(); form(); }));
    $.querySelectorAll('[data-ad]').forEach((b) => (b.onclick = () => { save.squad.push(b.dataset.ad); persist(); form(); }));
  }

  function start(i, ch) {
    if (!C.squadValid(save)) { msg = '편성이 올바르지 않습니다. 코스트 상한과 클래스 레벨을 확인하세요.'; return menu(); }
    if (window.Snd) Snd.music(i >= 29 ? 'boss' : 'battle'); msg = ''; B = C.newBattle(save, i, ch); B.theme = C.STAGES[i].theme; OX = B.H * 36 + 10; CW = (B.W + B.H) * 36 + 20; CH = 76 + (B.W + B.H - 2) * 20.5 + 83 + 12; sel = null; mode = null; auto = false; busy = false;
    h(`<div class="card row"><span id="info"></span><span style="flex:1"></span><button id="auto">위임 OFF</button><button id="spd">속도 x1</button><button id="quit">포기</button></div><canvas id="cv" width="${CW}" height="${CH}"></canvas><div class="card row" id="acts"></div><div id="log" class="card"></div>`);
    canvas = document.getElementById('cv'); ctx = canvas.getContext('2d');
    canvas.onclick = onClick; canvas.onpointermove = onHover; canvas.onpointerup = (e) => { if (e.pointerType === 'touch') { onHover({ clientX: Math.min(e.clientX, innerWidth - 190), clientY: Math.max(10, e.clientY - 90) }); clearTimeout(window.__tipT); window.__tipT = setTimeout(() => { if (window.__tip2) window.__tip2.style.display = 'none'; }, 2500); } }; canvas.onpointerleave = () => { if (window.__tip2) window.__tip2.style.display = 'none'; }; document.getElementById('quit').onclick = () => { auto = false; B = null; menu(); };
    document.getElementById('auto').onclick = (e) => { auto = !auto; e.target.textContent = '위임 ' + (auto ? 'ON' : 'OFF'); e.target.classList.toggle('on', auto); loop(); };
    document.getElementById('spd').onclick = (e) => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; e.target.textContent = '속도 x' + speed; };
    draw(); loop();
  }
  function loop() {
    if (!B || busy) return; if (B.over) return end();
    if (B.turn === 'E' || auto) { busy = true; setTimeout(() => { if (!B) return; C.aiStep(B); busy = false; sel = null; mode = null; draw(); loop(); }, 500 / speed); }
  }
  function end() {
    const a0 = C.achDone(save), kd = B.units.filter((u) => u.team === 'E' && u.hp <= 0).length, al = B.units.filter((u) => u.team === 'P' && u.hp > 0).length, tot = B.units.filter((u) => u.team === 'P').length, turns = B.count;
    const r = C.finish(save, B), win = B.over === 'win'; persist();
    const newA = C.ACH.filter((a) => C.achDone(save).includes(a.id) && !a0.includes(a.id)).map((a) => a.name);
    B = null; auto = false; if (window.__tip2) window.__tip2.style.display = 'none';
    const d = document.createElement('div');
    d.style.cssText = "position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#000a,#000d);z-index:9";
    d.innerHTML = `<div style="background:linear-gradient(#251d17,#17120f);color:#e9dfc8;padding:30px 48px;border:1px solid #c9a24a;border-radius:4px;text-align:center;font:500 15px 'Noto Sans KR',system-ui;box-shadow:0 10px 40px #000,inset 0 0 0 4px #120f0d,inset 0 0 0 5px #8f6f2c"><div style="font:700 38px 'Gowun Batang',serif;letter-spacing:.25em;margin-bottom:10px;color:${win ? '#f1d98f' : '#c0675d'}">${win ? '승 리' : '패 배'}</div><div>${win ? r.gold + 'G 획득 · RP +' + r.rp + (r.rankUp ? ' · 랭크업! 코스트 상한 +' + r.rankUp : '') : '위로금 ' + r.gold + 'G · RP +' + r.rp}</div><div style="font-size:13px;color:#b9ab8a;margin-top:6px">${turns}턴 · 처치 ${kd} · 생존 ${al}/${tot}</div>${newA.length ? `<div style="margin-top:8px;color:#f1d98f">◆ 업적 달성: ${newA.join(', ')}</div>` : ''}${win ? '' : '<div style="font-size:13px;color:#b9ab8a;margin-top:6px">클래스를 육성하고 다시 도전하세요.</div>'}<button id="endok" style="margin-top:18px;background:linear-gradient(#b3862f,#7d5a17);color:#1a1209;border:1px solid #e0bd68;border-radius:3px;padding:9px 26px;font:800 14px 'Noto Sans KR';cursor:pointer">로비로 돌아가기</button></div>`;
    document.body.appendChild(d); d.querySelector('#endok').onclick = () => { d.remove(); menu(); };
  }
  function draw0() { if (ctx) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(msg.split('!')[0].split('.')[0], canvas.width / 2, canvas.height / 2); } }

  function onHover(e) {
    let t = window.__tip2;
    if (!t) { t = window.__tip2 = document.createElement('div'); t.style.cssText = "position:fixed;z-index:25;pointer-events:none;display:none;background:rgba(22,17,13,.94);border:1px solid #8f6f2c;border-radius:3px;padding:6px 9px;font:12px 'Noto Sans KR',sans-serif;color:#e9dfc8;line-height:1.5"; document.body.appendChild(t); }
    if (!B) { t.style.display = 'none'; return; }
    const r = canvas.getBoundingClientRect(), p = pick((e.clientX - r.left) / r.width * CW, (e.clientY - r.top) / r.height * CH);
    if (!p) { t.style.display = 'none'; return; }
    const u = C.at(B, p[0], p[1]), TN = C.TERRAIN[B.map[p[1]][p[0]]], tl = `${TN.name}${TN.def ? ' · 방어 +' + Math.round(TN.def * 100) + '%' : ''} · 고도 ${B.hm[p[1]][p[0]]}`;
    if (u) { const c = C.CLASSES[u.id]; t.innerHTML = `<b style="color:${u.team === 'P' ? '#8fc3ff' : '#ff9a8a'}">${c.name}</b> Lv${u.lv}<br>HP ${u.hp}/${u.maxhp} · 공 ${u.atk} · 방 ${u.def} · 이동 ${u.mov}<br><span style="color:#b9ab8a">${tl}</span>`; 
      if (sel && sel.unit && (mode === 'atk' || mode === 'skill') && tgts.includes(u)) { const S = mode === 'skill' ? C.getSkill(sel.unit, skI) : null, di = C.dmgInfo(B, sel.unit, u, S ? S.mult : 1); if (!S || !C.isHeal(S)) t.innerHTML += `<br><b style="color:#ffd34d">예상 피해 ${di.dmg}${di.kill ? ' (처치)' : ''}</b>${di.notes.length ? ' <span style="color:#b9ab8a">' + di.notes.join(' · ') + '</span>' : ''}`; } }
    else t.innerHTML = `<span style="color:#b9ab8a">${tl}</span>`;
    t.style.left = Math.min(innerWidth - 190, e.clientX + 14) + 'px'; t.style.top = (e.clientY + 14) + 'px'; t.style.display = 'block';
  }
  document.addEventListener('pointermove', (e) => { if (window.__tip2 && e.target.id !== 'cv') window.__tip2.style.display = 'none'; });
  function onClick(e) {
    if (!B || B.turn !== 'P' || auto || busy) return;
    const r = canvas.getBoundingClientRect(), p = pick((e.clientX - r.left) / r.width * CW, (e.clientY - r.top) / r.height * CH);
    if (!p) { sel = null; mode = null; return draw(); }
    const x = p[0], y = p[1], u = C.at(B, x, y);
    if (mode === 'move') {
      if (reach.some(([a, b]) => a === x && b === y)) { sel.to = [x, y]; sel.ux = sel.unit.x; sel.uy = sel.unit.y; mode = 'choose'; ghostMove(); }
      else if (u && u.team === 'P' && !u.done) pickUnit(u); else { sel = null; mode = null; }
    } else if (mode === 'atk' || mode === 'skill') {
      if (u && tgts.includes(u)) { C.act(B, { unit: sel.unit, to: null, kind: mode === 'atk' ? 'attack' : 'skill', skill: skI, target: u }); sel = null; mode = null; draw(); return loop(); }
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
    c.skills.forEach((S, i) => {
      const okSk = u.lv >= S.lv && B.od.P >= S.od && C.targets(B, u, S).length;
      mk(`${S.name} (OD${S.od})`, () => { skI = i; tgts = C.targets(B, u, S); mode = 'skill'; draw(); }, !okSk);
    });
    mk('대기', () => { C.act(B, { unit: u, to: null, kind: 'wait' }); sel = null; mode = null; draw(); loop(); });
    mk('이동 취소', () => { u.x = sel.ux; u.y = sel.uy; sel = null; mode = null; draw(); });
  }
  const sp = (x, y) => [OX + (x - y) * TW / 2, OY + (x + y) * TH / 2 - B.hm[y][x] * HZ - (B.map[y][x] === '~' ? -8 : 0)];
  const order = () => { const l = []; for (let y = 0; y < B.H; y++) for (let x = 0; x < B.W; x++) l.push([x, y]); return l.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1])); };
  const IMG = {}; ['55', '53', '24'].forEach((k) => { const i = new Image(); i.onload = () => { IMG[k] = i; if (B) draw(); }; i.src = 'assets/tiles/voxelTile_' + k + '.png'; });
  function poly(g, pts, fill, stroke) { g.beginPath(); pts.forEach((q, k) => (k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.stroke(); } }
  function inPoly(px, py, pts) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > py) !== (b[1] > py) && px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function hexOf(x, y) { const [sx, sy] = sp(x, y), d = B.hm[y][x] * HZ + SIDE; return [[sx, sy], [sx + TW / 2, sy + TH / 2], [sx + TW / 2, sy + TH / 2 + d], [sx, sy + TH + d], [sx - TW / 2, sy + TH / 2 + d], [sx - TW / 2, sy + TH / 2]]; }
  function pick(px, py) {
    const o = order().reverse();
    for (const [x, y] of o) { const u = C.at(B, x, y); if (u) { const [sx, sy] = sp(x, y); if (Math.hypot(px - sx, py - (sy + TH / 2 - 22)) < 26) return [x, y]; } }
    for (const [x, y] of o) if (inPoly(px, py, hexOf(x, y))) return [x, y];
    return null;
  }
  const TP = { grass: { t: [95, 38, 30], s: [28, 30, 34], w: [210, 55, 38] }, autumn: { t: [30, 50, 33], s: [22, 30, 30], w: [205, 45, 36] }, swamp: { t: [105, 28, 24], s: [80, 18, 22], w: [100, 35, 28] }, dungeon: { t: [225, 12, 33], s: [230, 10, 26], w: [215, 40, 28] }, snow: { t: [200, 35, 74], s: [205, 25, 58], w: [200, 50, 55] }, desert: { t: [40, 55, 58], s: [32, 40, 42], w: [190, 40, 45] }, lava: { t: [12, 25, 24], s: [10, 20, 18], w: [16, 95, 50] } };
  const SPR = {}; const spr = (u) => { const c = C.CLASSES[u.id], k = c.sprite + (u.team === 'P' ? '_p' : '_e'); if (!SPR[k]) { const im = new Image(); im.onload = () => draw(); im.src = 'assets/sprites/' + k + '.png'; SPR[k] = im; } return SPR[k]; };
  function draw() {
    if (!B) return; const g = ctx; g.clearRect(0, 0, CW, CH);
    const hl = {}; const mark = (list, col) => list.forEach(([x, y]) => (hl[x + ',' + y] = col));
    if (mode === 'move') mark(reach, 'rgba(80,160,255,.55)');
    if (mode === 'atk' || mode === 'skill') mark(tgts.map((t) => [t.x, t.y]), 'rgba(255,70,70,.6)');
    for (const [x, y] of order()) {
      const t = B.map[y][x], hh = B.hm[y][x], [sx, sy] = sp(x, y), d = hh * HZ + 8, water = t === '~';
      const P2 = TP[B.theme] || TP.grass, base = water ? P2.w : t === 'f' ? [P2.t[0], P2.t[1], P2.t[2] - 6] : P2.t;
      const L = (k) => `hsl(${base[0]},${base[1]}%,${base[2] + k}%)`;
      const top = water ? L(0) : L(hh * 6), left = water ? L(-8) : `hsl(${P2.s[0]},${P2.s[1]}%,${P2.s[2] + hh * 3}%)`, right = water ? L(-12) : `hsl(${P2.s[0]},${P2.s[1]}%,${P2.s[2] - 10 + hh * 2}%)`;
      const useImg = false;
      if (useImg) {
        if (water) g.drawImage(IMG['24'], sx - TW / 2, sy, TW, SPH);
        else { for (let k = 0; k < hh; k++) g.drawImage(IMG['53'], sx - TW / 2, sy + (hh - k) * HZ, TW, SPH); g.drawImage(IMG['55'], sx - TW / 2, sy, TW, SPH); }
      } else {
        poly(g, [[sx - TW / 2, sy + TH / 2], [sx, sy + TH], [sx, sy + TH + d], [sx - TW / 2, sy + TH / 2 + d]], left, 'rgba(0,0,0,.35)'); poly(g, [[sx + TW / 2, sy + TH / 2], [sx, sy + TH], [sx, sy + TH + d], [sx + TW / 2, sy + TH / 2 + d]], right, 'rgba(0,0,0,.35)');
        poly(g, [[sx, sy], [sx + TW / 2, sy + TH / 2], [sx, sy + TH], [sx - TW / 2, sy + TH / 2]], top, 'rgba(0,0,0,.35)');
      }
      if (useImg) { const dm = [[sx, sy], [sx + TW / 2, sy + TH / 2], [sx, sy + TH], [sx - TW / 2, sy + TH / 2]]; if (!water && hh) poly(g, dm, 'rgba(255,255,255,' + hh * 0.07 + ')'); poly(g, dm, null, 'rgba(0,0,0,.28)'); }
      if (hl[x + ',' + y]) poly(g, [[sx, sy], [sx + TW / 2, sy + TH / 2], [sx, sy + TH], [sx - TW / 2, sy + TH / 2]], hl[x + ',' + y]);
      if (t === 'f') { g.fillStyle = '#1f4d25'; poly(g, [[sx, sy - 8], [sx + 16, sy + 26], [sx - 16, sy + 26]], '#1f5a2a'); poly(g, [[sx, sy - 22], [sx + 12, sy + 8], [sx - 12, sy + 8]], '#2a7a38'); }
      const u = C.at(B, x, y);
      if (u) {
        const c = PLAIN ? { icon: c0(u.id) } : C.CLASSES[u.id], cx = sx, cy = sy + TH / 2 - 22;
        g.globalAlpha = u.done && u.team === 'P' ? 0.5 : 1;
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(cx, sy + TH / 2 + 2, 18, 8, 0, 0, 7); g.fill();
        const im = PLAIN ? null : spr(u), ok = im && im.complete && im.naturalWidth;
        g.strokeStyle = u.team === 'P' ? '#6fb0ff' : '#ff6b5e'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, sy + TH / 2 + 2, 22, 10, 0, 0, 7); g.stroke(); g.lineWidth = 1;
        if (ok) { const ih = 78, iw = ih * 2 / 3; g.drawImage(im, cx - iw / 2, sy + TH / 2 + 6 - ih, iw, ih); }
        else { g.fillStyle = u.team === 'P' ? '#2d6fd6' : '#c0392b'; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill(); g.font = '24px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(c.icon, cx, cy + 8); }
        if (sel && sel.unit === u) { g.strokeStyle = '#ffd34d'; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, sy + TH / 2 + 2, 24, 11, 0, 0, 7); g.stroke(); g.lineWidth = 1; }
        g.fillStyle = '#222'; g.fillRect(cx - 20, cy - 50, 40, 6); g.fillStyle = u.team === 'P' ? '#4fc27a' : '#d9534f'; g.fillRect(cx - 20, cy - 50, 40 * u.hp / u.maxhp, 6);
        g.font = '11px sans-serif'; g.fillStyle = '#fff'; g.fillText('Lv' + u.lv + ' ' + u.hp, cx, cy - 54); g.globalAlpha = 1;
      }
    }
    document.getElementById('info').innerHTML = `<span class="hudt">제 ${B.count} 턴</span> <span class="hudside ${B.turn}">${B.turn === 'P' ? (auto ? '아군 · 위임' : '아군 차례') : '적 차례'}</span> <span class="muted">아군 OD <b>${B.od.P}</b> · 적 OD <b>${B.od.E}</b></span>`;
    document.getElementById('log').textContent = B.log.slice(-6).join(' | '); actions();
  }
  if (!save.stats && !localStorage.getItem('od-lore-howto-v1')) { try { localStorage.setItem('od-lore-howto-v1', '1'); } catch (e) { /* ignore */ } howto(); } else menu();
  const mm = location.hash.match(/map(\d)/); if (mm) start(+mm[1]);
  { const et = location.hash.match(/endtest=(win|lose)/); if (et) { start(0); B.over = et[1]; end(); } }
  if (/tipdemo/.test(location.hash)) setTimeout(() => { // 캡처 검증용: 2D 예상 피해 툴팁
    start(0); const pu = C.alive(B, 'P')[0], en = C.alive(B, 'E')[0]; sel = { unit: pu, to: null }; mode = 'atk'; tgts = [en]; draw();
    const r = canvas.getBoundingClientRect();
    for (let y = 0; y < CH; y += 3) for (let x = 0; x < CW; x += 3) { const q = pick(x, y); if (q && q[0] === en.x && q[1] === en.y) { onHover({ clientX: r.left + x / CW * r.width, clientY: r.top + (y - 20) / CH * r.height }); return; } }
  }, 600);
  if (location.hash === '#demo') { start(0); document.getElementById('auto').click(); }
})();
