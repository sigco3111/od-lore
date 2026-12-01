// 오드 로어: 재기의 부대 - 핵심 규칙 (DOM 없음, node에서 테스트 가능)
(function (root) {
  const W = 8, H = 8;
  const CLASSES = {
    soldier: { name: '병사', icon: '🗡️', cost: 2, hp: 60, atk: 14, def: 6, mov: 3, rmin: 1, rmax: 1, magic: false, tier: 1,
      skill: { name: '강타', od: 3, mult: 1.8, lv: 2, kind: 'dmg' }, unlock: null },
    archer: { name: '궁수', icon: '🏹', cost: 2, hp: 44, atk: 13, def: 3, mov: 3, rmin: 2, rmax: 3, magic: false, tier: 1,
      skill: { name: '관통사격', od: 3, mult: 1.7, lv: 2, kind: 'dmg', rmaxBonus: 1 }, unlock: null },
    rogue: { name: '도적', icon: '🗝️', cost: 3, hp: 46, atk: 16, def: 3, mov: 5, rmin: 1, rmax: 1, magic: false, tier: 2,
      skill: { name: '급소찌르기', od: 3, mult: 2.2, lv: 2, kind: 'dmg' }, unlock: { soldier: 3, archer: 2 } },
    healer: { name: '치유사', icon: '✚', cost: 3, hp: 42, atk: 8, def: 3, mov: 3, rmin: 1, rmax: 2, magic: true, tier: 2,
      skill: { name: '치유', od: 3, mult: 0.45, lv: 2, kind: 'heal' }, unlock: { soldier: 2 } },
    mage: { name: '마법사', icon: '🔮', cost: 4, hp: 38, atk: 18, def: 2, mov: 3, rmin: 2, rmax: 3, magic: true, tier: 2,
      skill: { name: '화염구', od: 4, mult: 1.5, lv: 2, kind: 'aoe' }, unlock: { archer: 3 } },
    knight: { name: '기사', icon: '🛡️', cost: 3, hp: 88, atk: 13, def: 12, mov: 2, rmin: 1, rmax: 1, magic: false, tier: 2,
      skill: { name: '방패강타', od: 3, mult: 1.7, lv: 2, kind: 'dmg' }, unlock: { soldier: 4 } },
    lancer: { name: '창기사', icon: '🔱', cost: 3, hp: 62, atk: 15, def: 6, mov: 3, rmin: 1, rmax: 2, magic: false, tier: 2,
      skill: { name: '관통찌르기', od: 3, mult: 1.9, lv: 2, kind: 'dmg' }, unlock: { soldier: 3, archer: 1 } },
    ranger: { name: '레인저', icon: '🦅', cost: 4, hp: 50, atk: 17, def: 4, mov: 4, rmin: 2, rmax: 4, magic: false, tier: 3,
      skill: { name: '저격', od: 4, mult: 2.4, lv: 2, kind: 'dmg', rmaxBonus: 1 }, unlock: { archer: 5 } },
    warlock: { name: '워록', icon: '🔯', cost: 5, hp: 44, atk: 22, def: 2, mov: 3, rmin: 2, rmax: 3, magic: true, tier: 3,
      skill: { name: '암흑폭발', od: 5, mult: 1.9, lv: 2, kind: 'aoe' }, unlock: { mage: 4, rank: 6 } },
    paladin: { name: '성기사', icon: '⚜️', cost: 5, hp: 76, atk: 15, def: 9, mov: 3, rmin: 1, rmax: 1, magic: false, tier: 3,
      skill: { name: '신성치유', od: 5, mult: 0.35, lv: 2, kind: 'heal' }, unlock: { soldier: 5, healer: 3, rank: 6 } },
  };
  // 클래스 상성: 키 클래스가 값 클래스에게 강함(+25%)
  const STRONG = { soldier: 'rogue', rogue: 'mage', mage: 'soldier', archer: 'healer', healer: 'archer', lancer: 'soldier', knight: 'lancer', ranger: 'mage', warlock: 'knight', paladin: 'warlock' };
  const TERRAIN = { '.': { name: '평지', cost: 1, def: 0 }, 'f': { name: '숲', cost: 2, def: 0.2 }, '~': { name: '물', cost: 99, def: 0 } };

  const STAGES = [
    { name: '1. 초원의 첫 전투', h: ['00000000','00001100','00112110','01122210','01122210','00112110','00001100','00000000'], gold: 60, map: ['........', '........', '..f..f..', '........', '........', '..f..f..', '........', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['soldier', 1, 6, 1], ['soldier', 1, 6, 4], ['archer', 1, 7, 3]] },
    { name: '2. 숲길 매복', h: ['00001122','00001203','00011203','00112203','00112223','00011222','00001122','00000112'], gold: 90, map: ['..ff....', '..ff..~.', '......~.', '.f....~.', '.f......', '......f.', '..~~..f.', '........'],
      player: [[0, 0], [0, 2], [0, 4], [0, 6]], enemy: [['soldier', 2, 6, 0], ['archer', 2, 7, 2], ['rogue', 1, 7, 5], ['archer', 2, 7, 7]] },
    { name: '3. 강변의 수문장', h: ['00000011','00000022','00022022','00022022','00002022','00000011','00000000','00000000'], gold: 140, map: ['........', '..~~~~..', '..~..~..', '..~..~..', '..~~.~..', '.f....f.', '........', '........'],
      player: [[0, 6], [1, 6], [0, 7], [1, 7]], enemy: [['soldier', 2, 6, 2], ['mage', 2, 7, 3], ['healer', 1, 7, 5], ['archer', 2, 7, 1]] },
    { name: '4. 고지대 쟁탈전', h: ['00000000','00111100','01122210','01233210','01233210','01122210','00111100','00000000'], gold: 180, map: ['........', '..f..f..', '........', '...ff...', '...ff...', '........', '..f..f..', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['lancer', 3, 6, 2], ['lancer', 3, 6, 5], ['knight', 3, 7, 3], ['archer', 3, 7, 6]] },
    { name: '5. 늪지의 저격수', h: ['00000000','00000000','00110011','00110011','00110011','00110011','00000000','00000000'], gold: 220, map: ['........', '..~..~..', '..~..~..', '........', '........', '..~..~..', '..~..~..', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['ranger', 3, 7, 1], ['ranger', 3, 7, 6], ['soldier', 3, 6, 3], ['soldier', 3, 6, 4]] },
    { name: '6. 어둠의 의식', h: ['00000000','00011000','00122000','00122110','00122110','00022000','00011000','00000000'], gold: 260, map: ['....f...', '.f......', '........', '..f..f..', '..f..f..', '........', '......f.', '...f....'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['warlock', 3, 6, 3], ['rogue', 3, 6, 6], ['rogue', 3, 7, 1], ['soldier', 3, 7, 4]] },
    { name: '7. 성기사의 시련', h: ['00000011','00000122','00001222','00012221','00012221','00001222','00000122','00000011'], gold: 300, map: ['........', '....f...', '........', '..f....f', '..f....f', '........', '....f...', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['paladin', 4, 7, 3], ['lancer', 3, 6, 2], ['archer', 3, 6, 5]] },
    { name: '8. 재기의 관문', h: ['00111100','00122100','01222210','12233221','12233221','01222210','00122100','00111100'], gold: 400, map: ['........', '...ff...', '..f..f..', '........', '........', '..f..f..', '...ff...', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['warlock', 5, 7, 3], ['knight', 4, 6, 3], ['ranger', 4, 7, 5], ['rogue', 4, 6, 4]] },
    { name: '9. 쌍봉 요새', h: ['00000000','00122100','01233210','00122100','00122100','01233210','00122100','00000000'], gold: 440, map: ['........', '........', '...ff...', '........', '........', '...ff...', '........', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['knight', 6, 6, 3], ['archer', 6, 7, 2], ['archer', 6, 7, 5], ['lancer', 6, 6, 5]] },
    { name: '10. 물길 삼거리', h: ['00000111','00000111','00000122','00000122','00000122','00000111','00000111','00000000'], gold: 480, map: ['........', '...~~...', '...~~...', '........', '........', '...~~...', '...~~...', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['ranger', 5, 7, 2], ['mage', 5, 6, 3], ['soldier', 6, 6, 4], ['soldier', 6, 7, 5]] },
    { name: '11. 숲의 매복', h: ['00000011','00000111','00011122','00111122','00111122','00011122','00000111','00000011'], gold: 520, map: ['........', '.ff..ff.', '.ff..ff.', '........', '........', '.ff..ff.', '.ff..ff.', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['rogue', 6, 6, 2], ['rogue', 6, 6, 5], ['archer', 5, 7, 3], ['lancer', 5, 7, 4]] },
    { name: '12. 재기의 성문', h: ['00011222','00112222','01122233','01122233','01122233','00112222','00011222','00000111'], gold: 600, map: ['........', '...ff...', '..f..f..', '........', '........', '..f..f..', '...ff...', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['warlock', 6, 7, 3], ['knight', 6, 6, 3], ['lancer', 6, 6, 5], ['archer', 6, 7, 5]] },
  ];

  const lvScale = (lv) => 1 + (lv - 1) * 0.1;
  function newSave() {
    return { gold: 100, cleared: {}, rank: 0, rp: 0, costCap: 8, levels: { soldier: 1, archer: 1, rogue: 0, healer: 0, mage: 0 }, squad: ['soldier', 'archer', 'soldier', 'archer'] };
  }
  function isUnlocked(save, id) {
    const u = CLASSES[id].unlock; if (!u) return true;
    return Object.keys(u).every((k) => (k === 'rank' ? (save.rank || 0) : (save.levels[k] || 0)) >= u[k]);
  }
  function levelCost(save, id) { return 40 + 30 * (save.levels[id] || 0); }
  function levelUp(save, id) {
    if (!isUnlocked(save, id)) return false;
    const c = levelCost(save, id); if (save.gold < c) return false;
    if ((save.levels[id] || 0) >= 10) return false;
    save.gold -= c; save.levels[id] = (save.levels[id] || 0) + 1; return true;
  }
  function squadCost(squad) { return squad.reduce((s, id) => s + CLASSES[id].cost, 0); }
  function squadValid(save) {
    return save.squad.length > 0 && squadCost(save.squad) <= save.costCap && save.squad.every((id) => isUnlocked(save, id) && (save.levels[id] || 0) >= 1);
  }

  function makeUnit(id, lv, team, x, y) {
    const c = CLASSES[id], s = lvScale(lv);
    const hp = Math.round(c.hp * s);
    return { id, team, x, y, lv, hp, maxhp: hp, atk: Math.round(c.atk * s), def: Math.round(c.def * s), mov: c.mov, done: false };
  }
  function newBattle(save, stageIdx, challenge) {
    const st = STAGES[stageIdx], units = [];
    save.squad.forEach((id, i) => { const p = st.player[i]; if (p) units.push(makeUnit(id, save.levels[id], 'P', p[0], p[1])); });
    st.enemy.forEach((e) => units.push(makeUnit(e[0], challenge ? e[1] + 2 : e[1], 'E', e[2], e[3])));
    return { stage: stageIdx, challenge: !!challenge, map: st.map, hm: st.h.map((r) => r.split('').map(Number)), units, turn: 'P', od: { P: 0, E: 0 }, count: 1, over: null, log: [] };
  }
  const at = (b, x, y) => b.units.find((u) => u.hp > 0 && u.x === x && u.y === y);
  const alive = (b, team) => b.units.filter((u) => u.hp > 0 && u.team === team);
  const hgt = (b, x, y) => b.hm[y][x];
  const dist = (a, x, y) => Math.abs(a.x - x) + Math.abs(a.y - y);

  function reachable(b, u) {
    const best = {}; const key = (x, y) => x + ',' + y; best[key(u.x, u.y)] = 0; const q = [[u.x, u.y]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const o = at(b, nx, ny); if (o && o.team !== u.team) continue;
        const dh = hgt(b, nx, ny) - hgt(b, x, y); if (dh > 1 || dh < -2) continue; // 오르기 1칸, 내리기 2칸까지
        const c = best[key(x, y)] + TERRAIN[b.map[ny][nx]].cost + (dh > 0 ? 1 : 0); if (c > u.mov) continue;
        if (best[key(nx, ny)] === undefined || c < best[key(nx, ny)]) { best[key(nx, ny)] = c; q.push([nx, ny]); }
      }
    }
    return Object.keys(best).map((k) => k.split(',').map(Number)).filter(([x, y]) => !at(b, x, y) || (x === u.x && y === u.y));
  }
  function range(u, skill) {
    const c = CLASSES[u.id]; return [c.rmin, c.rmax + (skill && c.skill.rmaxBonus ? c.skill.rmaxBonus : 0)];
  }
  function targets(b, u, skill) {
    const [mn, mx0] = range(u, skill), heal = skill && CLASSES[u.id].skill.kind === 'heal', melee = CLASSES[u.id].rmax === 1;
    return b.units.filter((t) => {
      if (t.hp <= 0 || (heal ? t.team !== u.team : t.team === u.team)) return false;
      const dh = hgt(b, u.x, u.y) - hgt(b, t.x, t.y), d = dist(u, t.x, t.y);
      if (!heal && melee && Math.abs(dh) > 1) return false; // 근접은 단차 2 이상이면 닿지 않음
      const mx = mx0 + (!heal && !melee && dh >= 1 ? 1 : 0); // 원거리는 고지에서 사거리 +1
      return d >= (heal ? 0 : mn) && d <= mx;
    });
  }
  function calcDmg(b, a, t, mult) {
    const c = CLASSES[a.id]; let d = (a.atk * mult) - t.def * 0.5 * (c.magic ? 0.5 : 1) - 0; // 마법은 방어 일부 무시
    if (STRONG[a.id] === t.id) d *= 1.25; if (STRONG[t.id] === a.id) d *= 0.85;
    d *= 1 - TERRAIN[b.map[t.y][t.x]].def;
    d *= 1 + 0.1 * Math.max(-2, Math.min(2, hgt(b, a.x, a.y) - hgt(b, t.x, t.y))); // 고지 +10%/단, 최대 ±20%
    return Math.max(1, Math.round(d));
  }
  function hit(b, a, t, mult) {
    const d = calcDmg(b, a, t, mult); t.hp = Math.max(0, t.hp - d);
    b.od[t.team] += Math.ceil(d / 10); // 피격 시 오드 충전
    b.log.push(`${CLASSES[a.id].name} -> ${CLASSES[t.id].name} ${d}`); return d;
  }
  // action: {unit, to:[x,y], kind:'attack'|'skill'|'wait', target:unit}
  function act(b, a) {
    const u = a.unit; if (b.over || u.done || u.team !== b.turn) return false;
    if (a.to && !reachable(b, u).some(([x, y]) => x === a.to[0] && y === a.to[1])) return false;
    if (a.to) { u.x = a.to[0]; u.y = a.to[1]; }
    const c = CLASSES[u.id];
    if (a.kind === 'attack' || a.kind === 'skill') {
      const sk = a.kind === 'skill'; if (!a.target || !targets(b, u, sk).includes(a.target)) return false;
      if (sk) { if (u.lv < c.skill.lv || b.od[u.team] < c.skill.od) return false; b.od[u.team] -= c.skill.od; }
      if (sk && c.skill.kind === 'heal') { const h = Math.round(a.target.maxhp * c.skill.mult); a.target.hp = Math.min(a.target.maxhp, a.target.hp + h); }
      else if (sk && c.skill.kind === 'aoe') b.units.filter((t) => t.hp > 0 && t.team !== u.team && dist(a.target, t.x, t.y) <= 1).forEach((t) => hit(b, u, t, c.skill.mult));
      else hit(b, u, a.target, sk ? c.skill.mult : 1);
    }
    u.done = true; checkOver(b);
    if (!b.over && alive(b, b.turn).every((x) => x.done)) endTurn(b);
    return true;
  }
  function checkOver(b) { if (!alive(b, 'E').length) b.over = 'win'; else if (!alive(b, 'P').length) b.over = 'lose'; }
  // 원작식: 양측이 번갈아 한 기씩 행동. 한 기가 행동하면 상대 차례.
  function endTurn(b) {
    if (b.over) return;
    const other = b.turn === 'P' ? 'E' : 'P';
    if (!alive(b, other).some((x) => !x.done)) b.units.forEach((x) => (x.done = false));
    b.turn = other; b.count++; b.od[other] += 1; // 턴마다 소량 충전
  }
  // 한 기만 행동 후 턴 교대
  const _act = act;
  function actOne(b, a) { const ok = _act(b, a); if (ok && !b.over && b.turn === a.unit.team) endTurn(b); return ok; }

  function aiPick(b, team) {
    const mine = alive(b, team).filter((u) => !u.done); let best = null;
    for (const u of mine) {
      for (const [x, y] of reachable(b, u)) {
        const saved = [u.x, u.y]; u.x = x; u.y = y;
        const c = CLASSES[u.id];
        const opts = [{ kind: 'attack' }];
        if (u.lv >= c.skill.lv && b.od[team] >= c.skill.od) opts.push({ kind: 'skill' });
        for (const o of opts) {
          for (const t of targets(b, u, o.kind === 'skill')) {
            let sc;
            if (o.kind === 'skill' && c.skill.kind === 'heal') sc = (t.maxhp - t.hp) * 1.2 - 10;
            else {
              const m = o.kind === 'skill' ? c.skill.mult : 1; const d = Math.min(t.hp, calcDmg(b, u, t, m));
              sc = d + (d >= t.hp ? 40 : 0) - (o.kind === 'skill' ? c.skill.od * 2 : 0);
              if (o.kind === 'skill' && c.skill.kind === 'aoe') sc += 10;
            }
            if (!best || sc > best.sc) best = { sc, unit: u, to: [x, y], kind: o.kind, target: t };
          }
        }
        u.x = saved[0]; u.y = saved[1];
      }
    }
    if (best) return { unit: best.unit, to: best.to, kind: best.kind, target: best.target };
    // 공격 불가: 가장 가까운 적에게 접근
    const foes = alive(b, team === 'P' ? 'E' : 'P'); let mv = null;
    for (const u of mine) for (const [x, y] of reachable(b, u)) {
      const d = Math.min(...foes.map((f) => Math.abs(f.x - x) + Math.abs(f.y - y)));
      if (!mv || d < mv.d) mv = { d, unit: u, to: [x, y], kind: 'wait' };
    }
    return mv && { unit: mv.unit, to: mv.to, kind: 'wait' };
  }
  function aiStep(b) { const a = aiPick(b, b.turn); if (!a) { endTurn(b); return false; } return actOne(b, a); }

  // 랭크 포인트(RP): 전투 결과로 쌓이고, 임계치를 넘으면 랭크업 -> 코스트 상한 +1. (원작 상세 수치는 추정치)
  const BASE_CAP = 8, MAX_RANK = 30;
  const rankNeed = (rank) => 30 + 10 * rank;
  function migrate(save) {
    if (save.rank === undefined) { save.rank = Math.max(0, (save.costCap || BASE_CAP) - BASE_CAP); save.rp = 0; }
    save.costCap = BASE_CAP + save.rank; return save;
  }
  function addRp(save, n) {
    migrate(save); let ranked = 0; save.rp += n;
    while (save.rank < MAX_RANK && save.rp >= rankNeed(save.rank)) { save.rp -= rankNeed(save.rank); save.rank++; ranked++; }
    if (save.rank >= MAX_RANK) save.rp = 0;
    save.costCap = BASE_CAP + save.rank; return ranked;
  }
  function stageRp(idx) { return 30 + 10 * idx; }
  function finish(save, b) {
    migrate(save);
    const st = STAGES[b.stage], rp0 = stageRp(b.stage);
    if (b.over !== 'win') { const g = Math.round(st.gold * 0.3), rp = Math.round(rp0 * 0.1); save.gold += g; const up = addRp(save, rp); return { gold: g, rp, rankUp: up, first: false }; }
    const first = !save.cleared[b.stage];
    const gold = first ? st.gold : (b.challenge ? Math.round(st.gold * 0.8) : Math.round(st.gold / 2));
    const rp = first ? rp0 : (b.challenge ? Math.round(rp0 * 0.6) : Math.round(rp0 * 0.3));
    save.gold += gold; if (first) save.cleared[b.stage] = true;
    const up = addRp(save, rp);
    return { gold, rp, rankUp: up, first };
  }

  root.Core = { migrate, rankNeed, stageRp, W, H, CLASSES, TERRAIN, STAGES, newSave, isUnlocked, levelCost, levelUp, squadCost, squadValid, newBattle, reachable, targets, range, calcDmg, act: actOne, aiStep, aiPick, finish, alive, at, endTurn };
  if (typeof module !== 'undefined') module.exports = root.Core;
})(typeof window !== 'undefined' ? window : globalThis);
