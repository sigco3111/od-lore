// 오드 로어: 재기의 부대 - 핵심 규칙 (DOM 없음, node에서 테스트 가능)
(function (root) {
  const W = 8, H = 8;
  const MAXLV = 30;
  const CLASSES = {
    soldier: { name: '병사', icon: '🗡️', grp: 'M', cost: 2, hp: 60, atk: 14, def: 6, mov: 3, rmin: 1, rmax: 1, magic: false, tier: 1, sprite: 'soldier',
      skills: [{ name: '강타', od: 3, mult: 1.8, lv: 2, kind: 'dmg' }, { name: '탐색', od: 2, mult: 1.3, lv: 6, kind: 'dmg', rmaxBonus: 1 }, { name: '자가치유', od: 3, mult: 0.3, lv: 12, kind: 'selfheal' }], unlock: null },
    archer: { name: '궁수', icon: '🏹', grp: 'R', cost: 2, hp: 44, atk: 13, def: 3, mov: 3, rmin: 2, rmax: 3, magic: false, tier: 1, sprite: 'archer',
      skills: [{ name: '속사', od: 2, mult: 1.5, lv: 2, kind: 'dmg' }, { name: '독화살', od: 3, mult: 1.9, lv: 6, kind: 'dmg' }, { name: '불화살', od: 4, mult: 1.7, lv: 12, kind: 'aoe' }], unlock: null },
    scout: { name: '척후병', icon: '🎯', grp: 'R', cost: 3, hp: 48, atk: 15, def: 3, mov: 3, rmin: 2, rmax: 4, magic: false, tier: 2, sprite: 'ranger',
      skills: [{ name: '회심', od: 3, mult: 1.8, lv: 2, kind: 'dmg' }, { name: '다리 조준', od: 3, mult: 1.9, lv: 6, kind: 'dmg' }, { name: '멀티샷', od: 5, mult: 1.6, lv: 12, kind: 'aoe' }], unlock: { archer: 2 } },
    rogue: { name: '도적', icon: '🗝️', grp: 'A', cost: 3, hp: 46, atk: 16, def: 3, mov: 5, rmin: 1, rmax: 1, magic: false, tier: 2, sprite: 'rogue',
      skills: [{ name: '모래뿌리기', od: 2, mult: 1.5, lv: 2, kind: 'dmg' }, { name: '급소찌르기', od: 3, mult: 2.2, lv: 6, kind: 'dmg' }, { name: '혼란', od: 4, mult: 1.8, lv: 12, kind: 'aoe' }], unlock: { soldier: 2, archer: 2 } },
    healer: { name: '치유사', icon: '✚', grp: 'H', cost: 3, hp: 42, atk: 8, def: 3, mov: 3, rmin: 1, rmax: 2, magic: true, tier: 2, sprite: 'healer',
      skills: [{ name: '치유', od: 3, mult: 0.45, lv: 2, kind: 'heal' }, { name: '마법 치유', od: 4, mult: 0.6, lv: 6, kind: 'heal' }, { name: '집단 치유', od: 6, mult: 0.35, lv: 12, kind: 'aoeheal' }], unlock: { soldier: 2, archer: 2, rogue: 2 } },
    brave: { name: '용사', icon: '⚔️', grp: 'M', cost: 3, hp: 70, atk: 16, def: 7, mov: 3, rmin: 1, rmax: 1, magic: false, tier: 2, sprite: 'lancer',
      skills: [{ name: '치명타', od: 3, mult: 2.0, lv: 2, kind: 'dmg' }, { name: '밀치기', od: 3, mult: 1.8, lv: 6, kind: 'dmg' }, { name: '본능 방어', od: 3, mult: 0.4, lv: 12, kind: 'selfheal' }], unlock: { soldier: 2 } },
    sniper: { name: '저격수', icon: '🔭', grp: 'R', cost: 4, hp: 52, atk: 18, def: 4, mov: 3, rmin: 2, rmax: 5, magic: false, tier: 3, sprite: 'sniper',
      skills: [{ name: '탄약 수집', od: 2, mult: 1.4, lv: 2, kind: 'dmg' }, { name: '정밀 사격', od: 4, mult: 2.3, lv: 6, kind: 'dmg', rmaxBonus: 1 }, { name: '헤드샷', od: 6, mult: 3.2, lv: 12, kind: 'dmg' }], unlock: { archer: 4, scout: 3 } },
    mage: { name: '마법사', icon: '🔮', grp: 'G', cost: 4, hp: 38, atk: 18, def: 2, mov: 3, rmin: 2, rmax: 3, magic: true, tier: 3, sprite: 'mage',
      skills: [{ name: '번개', od: 3, mult: 1.6, lv: 2, kind: 'dmg' }, { name: '얼음', od: 4, mult: 1.5, lv: 6, kind: 'aoe' }, { name: '화염구', od: 5, mult: 1.9, lv: 12, kind: 'aoe' }], unlock: { healer: 2 } },
    knight: { name: '기사', icon: '🛡️', grp: 'M', cost: 4, hp: 90, atk: 15, def: 12, mov: 2, rmin: 1, rmax: 2, magic: false, tier: 3, sprite: 'knight',
      skills: [{ name: '본능 방어', od: 3, mult: 0.4, lv: 2, kind: 'selfheal' }, { name: '돌진', od: 3, mult: 1.9, lv: 6, kind: 'dmg' }, { name: '번개 찌르기', od: 5, mult: 2.5, lv: 12, kind: 'dmg' }], unlock: { soldier: 12, brave: 5 } },
    ninja: { name: '닌자', icon: '🥷', grp: 'A', cost: 4, hp: 50, atk: 19, def: 3, mov: 6, rmin: 1, rmax: 1, magic: false, tier: 3, sprite: 'ninja',
      skills: [{ name: '독검', od: 3, mult: 1.9, lv: 2, kind: 'dmg' }, { name: '표창', od: 3, mult: 1.7, lv: 6, kind: 'dmg', rmaxBonus: 2 }, { name: '그림자 붙잡기', od: 5, mult: 2.4, lv: 12, kind: 'dmg' }], unlock: { rogue: 3, scout: 2 } },
    alchemist: { name: '연금술사', icon: '⚗️', grp: 'H', cost: 4, hp: 46, atk: 16, def: 3, mov: 3, rmin: 2, rmax: 4, magic: true, tier: 3, sprite: 'alchemist',
      skills: [{ name: '독약', od: 3, mult: 1.7, lv: 2, kind: 'dmg' }, { name: '냉기약', od: 4, mult: 1.5, lv: 6, kind: 'aoe' }, { name: '회복약', od: 5, mult: 0.4, lv: 12, kind: 'aoeheal' }], unlock: { healer: 8 } },
    templar: { name: '신전기사', icon: '⛪', grp: 'M', cost: 5, hp: 100, atk: 19, def: 11, mov: 3, rmin: 1, rmax: 1, magic: false, tier: 4, sprite: 'templar',
      skills: [{ name: '자기 치유', od: 3, mult: 0.4, lv: 2, kind: 'selfheal' }, { name: '회오리 베기', od: 5, mult: 1.6, lv: 6, kind: 'aoe' }, { name: '죽음의 숨결', od: 6, mult: 2.8, lv: 12, kind: 'dmg' }], unlock: { soldier: 17, brave: 8, knight: 4, healer: 7 } },
    gunner: { name: '포수', icon: '💣', grp: 'R', cost: 5, hp: 56, atk: 22, def: 5, mov: 3, rmin: 2, rmax: 5, magic: false, tier: 4, sprite: 'gunner',
      skills: [{ name: '연발 사격', od: 3, mult: 1.8, lv: 2, kind: 'dmg' }, { name: '독포', od: 4, mult: 1.8, lv: 6, kind: 'dmg' }, { name: '융단폭격', od: 7, mult: 2.0, lv: 12, kind: 'aoe', r: 1 }], unlock: { archer: 8, scout: 8, sniper: 6 } },
    necromancer: { name: '강령술사', icon: '💀', grp: 'G', cost: 5, hp: 46, atk: 24, def: 3, mov: 3, rmin: 2, rmax: 3, magic: true, tier: 4, sprite: 'warlock',
      skills: [{ name: '해골 소환', od: 3, mult: 1.7, lv: 2, kind: 'dmg' }, { name: '좀비 소환', od: 5, mult: 2.0, lv: 6, kind: 'aoe' }, { name: '악마 소환', od: 7, mult: 3.2, lv: 12, kind: 'dmg' }], unlock: { mage: 13 } },
    nightmare: { name: '악몽', icon: '👁️', grp: 'G', cost: 6, hp: 62, atk: 23, def: 5, mov: 4, rmin: 2, rmax: 3, magic: true, tier: 5, sprite: 'nightmare',
      skills: [{ name: '죽음의 촉수', od: 4, mult: 2.1, lv: 2, kind: 'dmg' }, { name: '흡수', od: 4, mult: 1.6, lv: 6, kind: 'drain' }, { name: '죽음', od: 7, mult: 3.4, lv: 12, kind: 'dmg' }], unlock: { knight: 8, necromancer: 9 } },
    assassin: { name: '암살자', icon: '🗡️', grp: 'A', cost: 5, hp: 54, atk: 24, def: 4, mov: 6, rmin: 1, rmax: 1, magic: false, tier: 4, sprite: 'assassin',
      skills: [{ name: '그림자 붙잡기', od: 4, mult: 2.3, lv: 2, kind: 'dmg' }, { name: '칼춤', od: 5, mult: 2.0, lv: 6, kind: 'aoe' }, { name: '은신 일격', od: 6, mult: 3.2, lv: 12, kind: 'dmg' }], unlock: { rogue: 14, scout: 13, ninja: 8 } },
    divine: { name: '신관', icon: '🕊️', grp: 'H', cost: 5, hp: 60, atk: 12, def: 5, mov: 3, rmin: 1, rmax: 2, magic: true, tier: 4, sprite: 'divine',
      skills: [{ name: '총 치유', od: 4, mult: 0.5, lv: 2, kind: 'heal' }, { name: '마법 수호', od: 5, mult: 0.3, lv: 6, kind: 'aoeheal' }, { name: '부활의 마법', od: 7, mult: 0.7, lv: 12, kind: 'heal' }], unlock: { healer: 14, alchemist: 5 } },
    paladin: { name: '성기사', icon: '⚜️', grp: 'M', cost: 6, hp: 96, atk: 20, def: 12, mov: 3, rmin: 1, rmax: 1, magic: false, tier: 5, sprite: 'paladin',
      skills: [{ name: '광역 치유', od: 5, mult: 0.3, lv: 2, kind: 'aoeheal' }, { name: '광역 돌격', od: 5, mult: 1.8, lv: 6, kind: 'aoe' }, { name: '광역 보호', od: 4, mult: 0.35, lv: 12, kind: 'selfheal' }], unlock: { templar: 5, divine: 7 } },
    engineer: { name: '공성병', icon: '🏗️', grp: 'M', cost: 6, hp: 90, atk: 24, def: 8, mov: 3, rmin: 1, rmax: 2, magic: false, tier: 5, sprite: 'engineer',
      skills: [{ name: '지뢰', od: 3, mult: 1.7, lv: 2, kind: 'dmg' }, { name: '포탑', od: 5, mult: 2.2, lv: 6, kind: 'dmg', rmaxBonus: 1 }, { name: '요새', od: 6, mult: 2.0, lv: 12, kind: 'aoe' }], unlock: { archer: 22, scout: 18, sniper: 15, gunner: 14 } },
    summoner: { name: '소환사', icon: '🧚', grp: 'G', cost: 6, hp: 50, atk: 26, def: 4, mov: 3, rmin: 2, rmax: 4, magic: true, tier: 5, sprite: 'summoner',
      skills: [{ name: '요정 소환', od: 4, mult: 1.8, lv: 2, kind: 'dmg' }, { name: '여왕 소환', od: 6, mult: 2.2, lv: 6, kind: 'aoe' }, { name: '용 소환', od: 8, mult: 3.8, lv: 12, kind: 'dmg' }], unlock: { mage: 17, alchemist: 11 } },
    holyknight: { name: '신성기사', icon: '☀️', grp: 'M', cost: 7, hp: 100, atk: 26, def: 11, mov: 4, rmin: 1, rmax: 2, magic: false, tier: 6, sprite: 'holyknight',
      skills: [{ name: '화려한 일격', od: 4, mult: 2.4, lv: 2, kind: 'dmg' }, { name: '천상의 숨결', od: 6, mult: 0.4, lv: 6, kind: 'aoeheal' }, { name: '천사 강림', od: 8, mult: 2.6, lv: 12, kind: 'aoe' }], unlock: { paladin: 6, divine: 14 } },
    shadowknight: { name: '그림자 기사', icon: '🌑', grp: 'A', cost: 7, hp: 66, atk: 28, def: 6, mov: 5, rmin: 2, rmax: 4, magic: false, tier: 6, sprite: 'shadowknight',
      skills: [{ name: '그림자 붙잡기', od: 4, mult: 2.4, lv: 2, kind: 'dmg' }, { name: '게 끌기', od: 5, mult: 2.2, lv: 6, kind: 'dmg' }, { name: '천사 추락', od: 8, mult: 3.6, lv: 12, kind: 'dmg' }], unlock: { nightmare: 23 } },
    highpriest: { name: '대사제', icon: '👑', grp: 'H', cost: 7, hp: 68, atk: 14, def: 6, mov: 3, rmin: 1, rmax: 3, magic: true, tier: 6, sprite: 'highpriest',
      skills: [{ name: '신의 축복', od: 5, mult: 0.4, lv: 2, kind: 'aoeheal' }, { name: '설득', od: 4, mult: 1.6, lv: 6, kind: 'dmg' }, { name: '기적', od: 8, mult: 0.8, lv: 12, kind: 'aoeheal' }], unlock: { healer: 19, alchemist: 13, divine: 11 } },
    royalguard: { name: '왕실 근위대', icon: '🏰', grp: 'M', cost: 8, hp: 130, atk: 28, def: 16, mov: 3, rmin: 1, rmax: 2, magic: false, tier: 7, sprite: 'royalguard',
      skills: [{ name: '전송', od: 3, mult: 1.6, lv: 2, kind: 'dmg' }, { name: '수호 방패', od: 5, mult: 0.4, lv: 6, kind: 'selfheal' }, { name: '마법 반사', od: 6, mult: 2.6, lv: 12, kind: 'dmg' }], unlock: { soldier: 30, brave: 22, knight: 22, nightmare: 22, templar: 22, paladin: 22, shadowknight: 22 } },
    wizard: { name: '위저드', icon: '🧙', grp: 'G', cost: 8, hp: 54, atk: 34, def: 4, mov: 3, rmin: 2, rmax: 4, magic: true, tier: 7, sprite: 'wizard',
      skills: [{ name: '지진', od: 5, mult: 2.2, lv: 2, kind: 'aoe' }, { name: '기습', od: 4, mult: 2.4, lv: 6, kind: 'dmg' }, { name: '유성우', od: 9, mult: 3.4, lv: 12, kind: 'aoe', r: 2 }], unlock: { healer: 30, mage: 30, alchemist: 22, divine: 18, necromancer: 18, summoner: 18, highpriest: 18 } },
  };
  // 몬스터 35종: 적 전용(편성/육성 불가). sprite = m_<id>
  const MON_RAW = [
    // id, 이름, 그룹, hp, atk, def, mov, rmin, rmax, magic, 티어, [스킬1, 스킬2] (이름, od, mult, kind)
    ['slime', '슬라임', 'G', 40, 10, 2, 2, 1, 1, false, 1, ['흡착', 2, 1.4, 'dmg'], ['재생', 3, 0.3, 'selfheal']],
    ['bat', '박쥐', 'A', 30, 11, 1, 5, 1, 1, false, 1, ['흡혈', 2, 1.3, 'drain'], ['급강하', 3, 1.7, 'dmg']],
    ['wolf', '늑대', 'A', 44, 13, 3, 5, 1, 1, false, 1, ['물어뜯기', 2, 1.6, 'dmg'], ['하울링', 4, 1.3, 'aoe']],
    ['goblin', '고블린', 'M', 42, 12, 3, 3, 1, 1, false, 1, ['난타', 2, 1.5, 'dmg'], ['훔치기', 3, 1.7, 'dmg']],
    ['skeleton', '스켈레톤', 'M', 50, 13, 5, 3, 1, 1, false, 2, ['뼈베기', 2, 1.6, 'dmg'], ['방패치기', 3, 1.8, 'dmg']],
    ['zombie', '좀비', 'M', 70, 12, 3, 2, 1, 1, false, 2, ['악취', 3, 1.3, 'aoe'], ['썩은손', 3, 1.8, 'drain']],
    ['ghost', '유령', 'G', 40, 14, 2, 4, 1, 2, true, 2, ['원한', 3, 1.7, 'dmg'], ['영혼흡수', 4, 1.5, 'drain']],
    ['spider', '독거미', 'A', 46, 14, 3, 4, 1, 1, false, 2, ['독니', 3, 1.8, 'dmg'], ['거미줄', 4, 1.4, 'aoe']],
    ['boar', '멧돼지', 'M', 72, 15, 5, 4, 1, 1, false, 2, ['돌진', 3, 1.9, 'dmg'], ['들이받기', 4, 2.1, 'dmg']],
    ['orc', '오크', 'M', 86, 17, 6, 3, 1, 1, false, 3, ['강타', 3, 1.9, 'dmg'], ['전투함성', 5, 1.5, 'aoe']],
    ['harpy', '하피', 'A', 52, 17, 3, 5, 1, 2, false, 3, ['발톱', 2, 1.6, 'dmg'], ['깃털폭풍', 5, 1.5, 'aoe']],
    ['lizardman', '리저드맨', 'M', 80, 18, 6, 4, 1, 2, false, 3, ['창찌르기', 3, 1.8, 'dmg'], ['꼬리치기', 4, 1.6, 'aoe']],
    ['mushroom', '독버섯', 'G', 56, 15, 4, 2, 1, 3, true, 3, ['포자', 3, 1.5, 'aoe'], ['독안개', 5, 1.7, 'aoe']],
    ['golem', '골렘', 'M', 130, 18, 12, 2, 1, 1, false, 3, ['주먹질', 3, 2.0, 'dmg'], ['지진', 6, 1.6, 'aoe']],
    ['imp', '임프', 'G', 50, 18, 3, 4, 2, 3, true, 3, ['화염구', 3, 1.8, 'dmg'], ['유혹', 4, 1.5, 'drain']],
    ['mimic', '미믹', 'M', 90, 18, 8, 2, 1, 1, false, 3, ['깨물기', 3, 2.0, 'dmg'], ['혀 채찍', 4, 1.7, 'dmg']],
    ['scorpion', '전갈', 'A', 64, 20, 6, 4, 1, 1, false, 4, ['독침', 3, 2.0, 'dmg'], ['집게', 4, 1.8, 'dmg']],
    ['treant', '트렌트', 'M', 140, 19, 9, 2, 1, 2, false, 4, ['가지휘두르기', 3, 1.8, 'dmg'], ['광합성', 4, 0.35, 'selfheal']],
    ['minotaur', '미노타우로스', 'M', 120, 24, 8, 3, 1, 1, false, 4, ['도끼질', 3, 2.1, 'dmg'], ['분노', 5, 1.7, 'aoe']],
    ['gargoyle', '가고일', 'M', 100, 21, 11, 4, 1, 1, false, 4, ['석화', 3, 1.9, 'dmg'], ['급강하', 4, 2.1, 'dmg']],
    ['wraith', '레이스', 'G', 60, 23, 4, 4, 1, 3, true, 4, ['죽음의 손', 4, 2.0, 'drain'], ['공포', 5, 1.6, 'aoe']],
    ['ogre', '오거', 'M', 150, 25, 8, 3, 1, 1, false, 5, ['몽둥이', 3, 2.0, 'dmg'], ['대지강타', 6, 1.7, 'aoe']],
    ['werewolf', '늑대인간', 'A', 100, 26, 6, 5, 1, 1, false, 5, ['광폭', 3, 2.1, 'dmg'], ['월광', 5, 1.7, 'aoe']],
    ['lich', '리치', 'G', 78, 30, 5, 3, 2, 4, true, 5, ['죽음의 화살', 4, 2.1, 'dmg'], ['사령폭발', 6, 1.8, 'aoe']],
    ['salamander', '샐러맨더', 'G', 84, 28, 6, 4, 1, 3, true, 5, ['화염숨결', 4, 1.9, 'aoe'], ['불꽃', 3, 1.9, 'dmg']],
    ['ice_elemental', '얼음 정령', 'G', 90, 27, 7, 3, 2, 3, true, 5, ['빙창', 4, 2.0, 'dmg'], ['눈보라', 6, 1.6, 'aoe']],
    ['thunder_bird', '뇌조', 'R', 80, 29, 5, 5, 2, 4, true, 5, ['번개', 4, 2.1, 'dmg'], ['낙뢰', 6, 1.7, 'aoe']],
    ['naga', '나가', 'H', 100, 26, 7, 3, 1, 3, true, 6, ['삼지창', 3, 1.9, 'dmg'], ['물의 치유', 5, 0.4, 'aoeheal']],
    ['cyclops', '사이클롭스', 'M', 190, 32, 11, 3, 1, 3, false, 6, ['바위던지기', 4, 2.0, 'dmg'], ['지축', 6, 1.7, 'aoe']],
    ['chimera', '키메라', 'A', 150, 33, 8, 4, 1, 2, false, 6, ['삼중공격', 4, 2.0, 'dmg'], ['독 숨결', 6, 1.7, 'aoe']],
    ['wyvern', '와이번', 'A', 140, 34, 8, 5, 1, 2, false, 6, ['꼬리독침', 4, 2.1, 'dmg'], ['급습', 5, 2.2, 'dmg']],
    ['demon', '마족', 'G', 150, 38, 9, 4, 1, 4, true, 7, ['지옥불', 5, 2.1, 'aoe'], ['영혼약탈', 5, 2.0, 'drain']],
    ['hydra', '히드라', 'M', 230, 36, 10, 3, 1, 3, false, 7, ['세 머리 공격', 5, 1.9, 'aoe'], ['재생', 4, 0.35, 'selfheal']],
    ['dragon', '드래곤', 'G', 220, 42, 12, 4, 1, 4, true, 7, ['용의 숨결', 6, 2.0, 'aoe'], ['발톱', 4, 2.3, 'dmg']],
    ['behemoth', '베히모스', 'M', 320, 44, 16, 3, 1, 2, false, 7, ['짓밟기', 5, 2.2, 'dmg'], ['대지분쇄', 7, 1.8, 'aoe']]
  ];
  const MONSTERS = {};
  for (const m of MON_RAW) MONSTERS['m_' + m[0]] = { name: m[1], icon: '👹', grp: m[2], cost: 0, hp: m[3], atk: m[4], def: m[5], mov: m[6], rmin: m[7], rmax: m[8], magic: m[9], tier: m[10], sprite: 'm_' + m[0], mon: true,
    skills: [m[11], m[12]].map((s, i) => ({ name: s[0], od: s[1], mult: s[2], lv: i ? 4 : 1, kind: s[3] })), unlock: { rank: 999 } };
  Object.assign(CLASSES, MONSTERS);
  const PLAYABLE = Object.keys(CLASSES).filter((k) => !CLASSES[k].mon);
  for (const k in CLASSES) CLASSES[k].skill = CLASSES[k].skills[0];
  // 상성: 근접>민첩>마법>근접, 원거리<->치유
  const GSTRONG = { M: 'A', A: 'G', G: 'M', R: 'H', H: 'R' };
  const TERRAIN = { '.': { name: '평지', cost: 1, def: 0 }, 'f': { name: '숲', cost: 2, def: 0.2 }, '~': { name: '물', cost: 99, def: 0 } };

  const STAGES = [
    { name: '1. 초원의 첫 전투', h: ['00000000','00001100','00112110','01122210','01122210','00112110','00001100','00000000'], gold: 60, map: ['........', '........', '..f..f..', '........', '........', '..f..f..', '........', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['soldier', 1, 6, 1], ['soldier', 1, 6, 4], ['archer', 1, 7, 3]] },
    { name: '2. 숲길 매복', h: ['00001122','00001203','00011203','00112203','00112223','00011222','00001122','00000112'], gold: 90, map: ['..ff....', '..ff..~.', '......~.', '.f....~.', '.f......', '......f.', '..~~..f.', '........'],
      player: [[0, 0], [0, 2], [0, 4], [0, 6]], enemy: [['soldier', 2, 6, 0], ['archer', 2, 7, 2], ['rogue', 1, 7, 5], ['archer', 2, 7, 7]] },
    { name: '3. 강변의 수문장', h: ['00000011','00000022','00022022','00022022','00002022','00000011','00000000','00000000'], gold: 140, map: ['........', '..~~~~..', '..~..~..', '..~..~..', '..~~.~..', '.f....f.', '........', '........'],
      player: [[0, 6], [1, 6], [0, 7], [1, 7]], enemy: [['soldier', 2, 6, 2], ['mage', 2, 7, 3], ['healer', 1, 7, 5], ['archer', 2, 7, 1]] },
    { name: '4. 고지대 쟁탈전', h: ['00000000','00111100','01122210','01233210','01233210','01122210','00111100','00000000'], gold: 180, map: ['........', '..f..f..', '........', '...ff...', '...ff...', '........', '..f..f..', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['brave', 3, 6, 2], ['brave', 3, 6, 5], ['knight', 3, 7, 3], ['archer', 3, 7, 6]] },
    { name: '5. 늪지의 저격수', h: ['00000000','00000000','00110011','00110011','00110011','00110011','00000000','00000000'], gold: 220, map: ['........', '..~..~..', '..~..~..', '........', '........', '..~..~..', '..~..~..', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['sniper', 3, 7, 1], ['sniper', 3, 7, 6], ['soldier', 3, 6, 3], ['soldier', 3, 6, 4]] },
    { name: '6. 어둠의 의식', h: ['00000000','00011000','00122000','00122110','00122110','00022000','00011000','00000000'], gold: 260, map: ['....f...', '.f......', '........', '..f..f..', '..f..f..', '........', '......f.', '...f....'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['necromancer', 3, 6, 3], ['rogue', 3, 6, 6], ['rogue', 3, 7, 1], ['soldier', 3, 7, 4]] },
    { name: '7. 성기사의 시련', h: ['00000011','00000122','00001222','00012221','00012221','00001222','00000122','00000011'], gold: 300, map: ['........', '....f...', '........', '..f....f', '..f....f', '........', '....f...', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['paladin', 4, 7, 3], ['brave', 3, 6, 2], ['archer', 3, 6, 5]] },
    { name: '8. 재기의 관문', h: ['00111100','00122100','01222210','12233221','12233221','01222210','00122100','00111100'], gold: 400, map: ['........', '...ff...', '..f..f..', '........', '........', '..f..f..', '...ff...', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['necromancer', 5, 7, 3], ['knight', 4, 6, 3], ['sniper', 4, 7, 5], ['rogue', 4, 6, 4]] },
    { name: '9. 쌍봉 요새', h: ['00000000','00122100','01233210','00122100','00122100','01233210','00122100','00000000'], gold: 440, map: ['........', '........', '...ff...', '........', '........', '...ff...', '........', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['knight', 6, 6, 3], ['archer', 6, 7, 2], ['archer', 6, 7, 5], ['brave', 6, 6, 5]] },
    { name: '10. 물길 삼거리', h: ['00000111','00000111','00000122','00000122','00000122','00000111','00000111','00000000'], gold: 480, map: ['........', '...~~...', '...~~...', '........', '........', '...~~...', '...~~...', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['sniper', 5, 7, 2], ['mage', 5, 6, 3], ['soldier', 6, 6, 4], ['soldier', 6, 7, 5]] },
    { name: '11. 숲의 매복', h: ['00000011','00000111','00011122','00111122','00111122','00011122','00000111','00000011'], gold: 520, map: ['........', '.ff..ff.', '.ff..ff.', '........', '........', '.ff..ff.', '.ff..ff.', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['rogue', 6, 6, 2], ['rogue', 6, 6, 5], ['archer', 5, 7, 3], ['brave', 5, 7, 4]] },
    { name: '12. 재기의 성문', h: ['00011222','00112222','01122233','01122233','01122233','00112222','00011222','00000111'], gold: 600, map: ['........', '...ff...', '..f..f..', '........', '........', '..f..f..', '...ff...', '........'],
      player: [[0, 1], [0, 3], [0, 4], [0, 6]], enemy: [['necromancer', 6, 7, 3], ['knight', 6, 6, 3], ['brave', 6, 6, 5], ['archer', 6, 7, 5]] },
  ];
  STAGES.push(...[{"name":"13. 슬라임 늪","h":["00000000","00000000","00000000","00100111","01100111","11211210","11222110","01221100"],"gold":645,"map":["..ff~...","...~~...","...~~...","...~~...","...~~...","........","........","........"],"player":[[0,1],[1,3],[0,5],[1,7]],"enemy":[["m_slime",9,7,0],["m_slime",9,6,2],["m_slime",8,7,4],["m_goblin",8,6,5],["m_goblin",8,7,7]]},{"name":"14. 박쥐 동굴","h":["000112210","000122211","011212211","012321111","012321111","012221211","001112211","000012211"],"gold":690,"map":[".........",".........",".........",".........",".........",".........",".........","........."],"player":[[0,1],[1,3],[0,5],[1,7]],"enemy":[["m_bat",10,8,0],["m_bat",10,7,2],["m_bat",9,8,4],["m_wolf",9,7,5],["m_wolf",9,8,7]]},{"name":"15. 늑대 사냥터","h":["00000000","00011000","01122100","01232100","01232210","11121210","11111100","11111100","11100000"],"gold":735,"map":["........","........","........","........","........","....f...","........","........","..f~~..."],"player":[[0,1],[1,3],[0,5],[1,7]],"enemy":[["m_wolf",11,7,0],["m_wolf",11,6,2],["m_wolf",10,7,4],["m_wolf",10,6,6],["m_goblin",10,7,8]]},{"name":"16. 고블린 야영지","h":["00111100","01122210","01122111","01222211","11222110","01211110","01100100","00110000"],"gold":780,"map":["........","........","........","........","........","........","..f~~...","....~..."],"player":[[0,1],[1,3],[0,5],[1,7]],"enemy":[["m_goblin",11,7,0],["m_goblin",11,6,2],["m_goblin",10,7,4],["archer",10,6,5],["m_boar",10,7,7]]},{"name":"17. 해골 묘지","h":["000111111","000111111","000111211","000111211","000011211","000111111","001122211","001222211"],"gold":825,"map":[".........",".........",".........",".........",".........",".........",".........","........."],"player":[[0,1],[1,3],[0,5],[1,7]],"enemy":[["m_skeleton",12,8,0],["m_skeleton",12,7,2],["m_skeleton",11,8,4],["m_ghost",11,7,5],["m_zombie",11,8,7]]},{"name":"18. 좀비 마을","h":["11222100","11222100","11111100","01111000","01112100","01222210","11222100","11232110","11232110"],"gold":870,"map":["..f.f...","..f.....","........","....f...","........","........","........",".....f..","........"],"player":[[0,1],[1,3],[0,5],[1,7]],"enemy":[["m_zombie",13,7,0],["m_zombie",13,6,2],["m_zombie",12,7,4],["m_zombie",12,6,6],["healer",12,7,8]]},{"name":"19. 거미 숲","h":["00000000","00000111","00000111","00000111","01100111","11111111","11221211","11221211"],"gold":915,"map":["...~~...","...~~...","...~~...","...~~...","...~~...","........","........","........"],"player":[[0,1],[1,3],[0,5],[1,7]],"enemy":[["m_spider",14,7,0],["m_spider",14,6,2],["m_spider",13,7,4],["m_mushroom",13,6,5],["m_mushroom",13,7,7]]},{"name":"20. 오크 두목의 소굴","h":["0122232100","0122122100","0011011211","0011011211","0111111111","1111111111","1111111211","1111111211","1111111211"],"gold":960,"map":["..........","..........","..........","..........","..........","..........","..........","..........",".........."],"player":[[0,1],[1,3],[0,5],[1,7]],"enemy":[["m_orc",15,9,0],["m_orc",15,8,2],["m_orc",14,9,4],["m_goblin",14,8,6],["m_minotaur",17,9,8]]},{"name":"21. 독버섯 습지","h":["011222210","001222110","011111111","012210111","012100111","011100110","011100100","000000000","000000000","000000000"],"gold":1005,"map":["......f..",".........",".........",".....~...","....~~...","....~~...","....~~...","...~~~f..","...~~....","...~~~..."],"player":[[0,1],[1,3],[0,6],[1,8]],"enemy":[["m_mushroom",15,8,1],["m_mushroom",15,7,3],["m_slime",14,8,5],["m_spider",14,7,7],["m_zombie",14,8,9]]},{"name":"22. 멧돼지 돌격대","h":["000000000","000000000","001111110","011112211","111001211","111112211","012332211","001221211","001111111"],"gold":1050,"map":[".........",".....f...","....f....",".........","..f~~....",".........",".........","..f......","........."],"player":[[0,1],[1,3],[0,5],[1,7]],"enemy":[["m_boar",16,8,0],["m_boar",16,7,2],["m_boar",15,8,4],["m_wolf",15,7,6],["m_orc",15,8,8]]},{"name":"23. 하피의 절벽","h":["0001111111","0001111111","0112221211","1122321211","1123211211","1122111211","0111112211","0001122211","0000122211"],"gold":1095,"map":["..........","..........","..........","..........","..........","..........","..........","..........",".........."],"player":[[0,1],[1,3],[0,5],[1,7]],"enemy":[["m_harpy",17,9,0],["m_harpy",17,8,2],["m_harpy",16,9,4],["m_bat",16,8,6],["m_bat",16,9,8]]},{"name":"24. 리저드맨 전초기지","h":["011221111","012321111","012332111","012221111","012212211","001112211","000112211","000111211","000011100","000000000"],"gold":1140,"map":[".........",".........",".........",".........",".........",".........",".........",".........",".........","........."],"player":[[0,1],[1,3],[0,6],[1,8]],"enemy":[["m_lizardman",18,8,1],["m_lizardman",18,7,3],["m_lizardman",17,8,5],["m_scorpion",17,7,7],["m_imp",17,8,9]]},{"name":"25. 골렘 광산","h":["011121111","011222111","011222111","001112211","011112211","112212211","112321110","112321000","112211000"],"gold":1185,"map":[".........",".........",".........",".........",".........",".........",".........",".........","........."],"player":[[0,1],[1,3],[0,5],[1,7]],"enemy":[["m_golem",19,8,0],["m_golem",19,7,2],["m_mimic",18,8,4],["m_imp",18,7,6],["m_imp",18,8,8]]},{"name":"26. 임프의 장난","h":["0110000000","1110000110","1110000110","1110001210","1121112100","1123211100","0122110100","0011110100","0000110100"],"gold":1230,"map":["...~~~~...","...~~~~...","...~~~~...","...~~~....","..........","..........","......~...","......~...","......~..."],"player":[[0,1],[1,3],[0,5],[1,7]],"enemy":[["m_imp",19,9,0],["m_imp",19,8,2],["m_imp",18,9,4],["m_mimic",18,8,6],["m_gargoyle",18,9,8]]},{"name":"27. 사막의 전갈","h":["0000011110","0000011111","0000111210","0000122210","0011233210","0111122210","0111111100","1111111000","1111110000","1111110000","1111110000"],"gold":1275,"map":["..........",".....f....","..........","..........","..........","..........","..........","......f...","..........","..........",".........."],"player":[[0,1],[1,4],[0,6],[1,9]],"enemy":[["m_scorpion",20,9,1],["m_scorpion",20,8,3],["m_scorpion",19,9,5],["m_lizardman",19,8,7],["m_harpy",19,9,9]]},{"name":"28. 트렌트의 숲","h":["0112211000","0112221000","0122211000","0121110000","0110010000","0011010000","0012100000","0012110000","0121210000","1122210000"],"gold":1320,"map":[".....f.f..","..f.......","..........",".......f..","...~~.....","....~.....","..........","..........","......f...",".........."],"player":[[0,1],[1,3],[0,6],[1,8]],"enemy":[["m_treant",21,9,1],["m_treant",21,8,3],["m_spider",20,9,5],["m_mushroom",20,8,7],["m_mushroom",20,9,9]]},{"name":"29. 가고일 성당","h":["00000000000","00111110000","01222221110","01232332211","11233222211","01222111111","01221111111","01232211111","01222211111","01111111110"],"gold":1365,"map":["...........","...........","...........","...........","...........","...........","...........","...........","...........","..........."],"player":[[0,1],[1,3],[0,6],[1,8]],"enemy":[["m_gargoyle",22,10,1],["m_gargoyle",22,9,3],["m_wraith",21,10,5],["m_skeleton",21,9,7],["m_skeleton",21,10,9]]},{"name":"30. 레이스의 안개","h":["0001121100","0011222100","0011222100","0001111100","0000001100","0000000111","0010000111","0000000100","0000000000","0001111000","0001221100"],"gold":1410,"map":["..........","..........","..........","..........","...~~~....","...~~~~...","...~~~~...","...~~~~...","....~~~...","..........",".........."],"player":[[0,1],[1,4],[0,6],[1,9]],"enemy":[["m_wraith",23,9,1],["m_wraith",23,8,3],["m_ghost",22,9,5],["m_ghost",22,8,7],["m_gargoyle",22,9,9]]},{"name":"31. 오거 협곡","h":["0000112110","0111122211","1121123211","1122123211","1122122110","1122221111","1111222211","1111112211","0111112211","0011111111"],"gold":1455,"map":["..........",".......f..","..........","..........","..........","..........","..........","..........","..........",".........."],"player":[[0,1],[1,3],[0,6],[1,8]],"enemy":[["m_ogre",23,9,1],["m_ogre",23,8,3],["m_orc",22,9,5],["m_orc",22,8,7],["m_goblin",22,9,9]]},{"name":"32. 미노타우로스 미궁","h":["00011222211","00012333211","00012332211","00012222211","00001111111","00011001110","00111101110","01111111211","01111112211","00111111211"],"gold":1500,"map":["...........","...........","...........","...........","...........","...........","...........","...........","...........","..........."],"player":[[0,1],[1,3],[0,6],[1,8]],"enemy":[["m_minotaur",24,10,1],["m_minotaur",24,9,3],["m_golem",23,10,5],["m_mimic",23,9,7],["m_gargoyle",26,10,9]]},{"name":"33. 늑대인간의 달밤","h":["0001112100","0001122100","0001111110","0001111111","0011110110","0012211000","0012221000","0011111000","0001110000","0011110000","0011211000"],"gold":1545,"map":[".....f....","....ffff..","..........","..........","...f......",".......f..","..........",".....f....",".......f..","..........","..f...ff.."],"player":[[0,1],[1,4],[0,6],[1,9]],"enemy":[["m_werewolf",25,9,1],["m_werewolf",25,8,3],["m_wolf",24,9,5],["m_wolf",24,8,7],["m_wolf",24,9,9]]},{"name":"34. 불의 계곡","h":["00000012211","00000012211","00000012211","00011111111","00012221110","00001221100","00000111000","00000110000","00000111110","00000111211","00001110111"],"gold":1590,"map":["...........","...........","...........","...........","...........","...~.......","...~~......","...~~......","...~~......","...........",".......~..."],"player":[[0,1],[1,4],[0,6],[1,9]],"enemy":[["m_salamander",21,10,1],["m_salamander",21,9,3],["m_imp",20,10,5],["m_imp",20,9,7],["m_lizardman",20,10,9]]},{"name":"35. 얼음 동굴","h":["000112111100","000112212110","000011111110","000111011110","001222111110","001233211110","011233211110","001222111111","001111111211","000000012211","000000011211"],"gold":1635,"map":["............",".....f......","............","............","..f..f......","............","...f.....f..","............",".......f....","...~~~......","..f~~~~....."],"player":[[0,1],[1,4],[0,6],[1,9]],"enemy":[["m_ice_elemental",27,11,1],["m_ice_elemental",27,10,3],["m_wolf",26,11,5],["m_wolf",26,10,7],["m_ghost",26,11,9]]},{"name":"36. 뇌조의 둥지","h":["00000000000","00000000000","00000010000","00001111110","00012111110","00121000110","00121011000","01112111100","11221111110","11222111110","11222222100","01112332100"],"gold":1680,"map":["........f..","...........","...........","...........","...........","..f..~~f...",".....~.....","...........","......f....","...f.......",".....f.....","..........."],"player":[[0,1],[1,4],[0,7],[1,10]],"enemy":[["m_thunder_bird",22,10,1],["m_thunder_bird",22,9,3],["m_harpy",21,10,6],["m_harpy",21,9,8],["m_ice_elemental",21,10,10]]},{"name":"37. 리치의 서고","h":["011111100000","011111100000","011111100000","011111110000","011112211000","012222211000","012222211000","001112211100","000011111100","000001221000","000001221111","000001112211"],"gold":1725,"map":["............","............","............","............","............","............","............","............","............","............","............","............"],"player":[[0,1],[1,4],[0,7],[1,10]],"enemy":[["m_lich",28,11,1],["m_wraith",28,10,3],["m_skeleton",27,11,6],["m_skeleton",27,10,8],["m_zombie",27,11,10]]},{"name":"38. 나가의 신전","h":["000000000000","000000000000","000000000110","000000001111","000000111111","000000122111","000000012110","000000011100","000101111110","000111122211","000111122211","000001122211"],"gold":1770,"map":["............",".......~f...","......~~~...",".......~....",".......f....","............",".....~~.....","...~~~~.....","....~.......","..f.........","..f..f......","...~~......."],"player":[[0,1],[1,4],[0,7],[1,10]],"enemy":[["m_naga",29,11,1],["m_naga",29,10,3],["m_lizardman",28,11,6],["m_lizardman",28,10,8],["m_salamander",28,11,10]]},{"name":"39. 사이클롭스의 대장간","h":["000000011110","000000111211","000000122211","000001122211","000000112211","000000111111","000000011110","001000000000","011000000000","011000111110","012110001211","001100001211"],"gold":1815,"map":["............","............","............","............","............","............","...~~.......","...~........","...~~.......","...~~.......",".....~~~....",".....~~~...."],"player":[[0,1],[1,4],[0,7],[1,10]],"enemy":[["m_cyclops",30,11,1],["m_cyclops",30,10,3],["m_golem",29,11,6],["m_ogre",29,10,8],["m_gargoyle",29,11,10]]},{"name":"40. 키메라 연구소","h":["000000000100","000001011111","000000012211","001000013211","001000112211","001000122211","000000122211","000000111211","000000011111","000000000000","000000010000","000000010000"],"gold":1860,"map":["............","....~.......","...~~~~.....","...~~~~.....","...~~~......","...~~~......","...~~~......","...~~~......","....~~~.....","...~~~~.....","...~~~~.....","...~~~~....."],"player":[[0,1],[1,4],[0,7],[1,10]],"enemy":[["m_chimera",23,11,1],["m_chimera",23,10,3],["m_wyvern",22,11,6],["m_werewolf",22,10,8],["m_lich",22,11,10]]}]);
  { const A = { 35: -3, 37: -5, 38: -7, 39: -10 }; for (const k in A) STAGES[k].enemy.forEach((e) => { e[1] = Math.max(1, e[1] + A[k]); }); }


  { const TH = ["grass", "grass", "grass", "autumn", "swamp", "dungeon", "dungeon", "autumn", "grass", "swamp", "autumn", "dungeon", "swamp", "dungeon", "snow", "grass", "dungeon", "autumn", "swamp", "dungeon", "swamp", "grass", "desert", "desert", "dungeon", "lava", "desert", "grass", "dungeon", "swamp", "desert", "dungeon", "autumn", "lava", "snow", "snow", "dungeon", "swamp", "lava", "lava"]; STAGES.forEach((s, i) => { s.theme = TH[i]; }); }
  const lvScale = (lv) => 1 + (lv - 1) * 0.08;
  function newSave() {
    const levels = {}; for (const k in CLASSES) levels[k] = 0; levels.soldier = 1; levels.archer = 1;
    return { gold: 100, cleared: {}, rank: 0, rp: 0, costCap: 8, levels, squad: ['soldier', 'archer', 'soldier', 'archer'] };
  }
  function isUnlocked(save, id) {
    const u = CLASSES[id].unlock; if (!u) return true;
    return Object.keys(u).every((k) => (k === 'rank' ? (save.rank || 0) : (save.levels[k] || 0)) >= u[k]);
  }
  function levelCost(save, id) { const l = save.levels[id] || 0; return Math.round(30 + 4 * l + 0.1 * l * l); }
  function levelUp(save, id) {
    if (!isUnlocked(save, id)) return false;
    const c = levelCost(save, id); if (save.gold < c) return false;
    if ((save.levels[id] || 0) >= MAXLV) return false;
    save.gold -= c; save.levels[id] = (save.levels[id] || 0) + 1; return true;
  }
  function squadCost(squad) { return squad.reduce((s, id) => s + CLASSES[id].cost, 0); }
  function squadValid(save) {
    return save.squad.length > 0 && squadCost(save.squad) <= save.costCap && save.squad.every((id) => isUnlocked(save, id) && (save.levels[id] || 0) >= 1);
  }
  // 스킬 선택: false=일반공격, true=첫 스킬, 숫자=스킬 인덱스, 객체=스킬
  function getSkill(u, sk) {
    if (!sk && sk !== 0) return null; if (typeof sk === 'object') return sk;
    const s = CLASSES[u.id].skills; return sk === true ? s[0] : s[sk] || null;
  }
  const isHeal = (s) => s && (s.kind === 'heal' || s.kind === 'aoeheal');

  function makeUnit(id, lv, team, x, y) {
    const c = CLASSES[id], s = lvScale(lv);
    const hp = Math.round(c.hp * s);
    return { id, team, x, y, lv, hp, maxhp: hp, atk: Math.round(c.atk * s), def: Math.round(c.def * s), mov: c.mov, done: false };
  }
  function newBattle(save, stageIdx, challenge) {
    const st = STAGES[stageIdx], units = [];
    save.squad.forEach((id, i) => { const p = st.player[i]; if (p) units.push(makeUnit(id, save.levels[id], 'P', p[0], p[1])); });
    st.enemy.forEach((e) => units.push(makeUnit(e[0], challenge ? e[1] + 2 : e[1], 'E', e[2], e[3])));
    return { W: st.h[0].length, H: st.h.length, stage: stageIdx, challenge: !!challenge, map: st.map, hm: st.h.map((r) => r.split('').map(Number)), units, turn: 'P', od: { P: 0, E: 0 }, count: 1, over: null, log: [] };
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
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= b.W || ny >= b.H) continue;
        const o = at(b, nx, ny); if (o && o.team !== u.team) continue;
        const dh = hgt(b, nx, ny) - hgt(b, x, y); if (dh > 1 || dh < -2) continue; // 오르기 1칸, 내리기 2칸까지
        const c = best[key(x, y)] + TERRAIN[b.map[ny][nx]].cost + (dh > 0 ? 1 : 0); if (c > u.mov) continue;
        if (best[key(nx, ny)] === undefined || c < best[key(nx, ny)]) { best[key(nx, ny)] = c; q.push([nx, ny]); }
      }
    }
    return Object.keys(best).map((k) => k.split(',').map(Number)).filter(([x, y]) => !at(b, x, y) || (x === u.x && y === u.y));
  }
  function range(u, skill) {
    const c = CLASSES[u.id], s = getSkill(u, skill); return [c.rmin, c.rmax + (s && s.rmaxBonus ? s.rmaxBonus : 0)];
  }
  function targets(b, u, skill) {
    const s = getSkill(u, skill), [mn, mx0] = range(u, skill), heal = isHeal(s), melee = CLASSES[u.id].rmax <= 2 && CLASSES[u.id].rmin === 1 && CLASSES[u.id].rmax === 1;
    return b.units.filter((t) => {
      if (t.hp <= 0 || (heal ? t.team !== u.team : t.team === u.team)) return false;
      if (s && s.kind === 'selfheal') return t === u;
      const dh = hgt(b, u.x, u.y) - hgt(b, t.x, t.y), d = dist(u, t.x, t.y);
      if (!heal && melee && Math.abs(dh) > 1) return false; // 근접은 단차 2 이상이면 닿지 않음
      const mx = mx0 + (!heal && !melee && dh >= 1 ? 1 : 0); // 원거리는 고지에서 사거리 +1
      return d >= (heal ? 0 : mn) && d <= mx;
    });
  }
  function calcDmg(b, a, t, mult) {
    const c = CLASSES[a.id]; let d = (a.atk * mult) - t.def * 0.5 * (c.magic ? 0.5 : 1);
    if (GSTRONG[c.grp] === CLASSES[t.id].grp) d *= 1.25; if (GSTRONG[CLASSES[t.id].grp] === c.grp) d *= 0.85;
    d *= 1 - TERRAIN[b.map[t.y][t.x]].def;
    d *= 1 + 0.1 * Math.max(-2, Math.min(2, hgt(b, a.x, a.y) - hgt(b, t.x, t.y))); // 고지 +10%/단, 최대 ±20%
    return Math.max(1, Math.round(d));
  }
  function hit(b, a, t, mult) {
    const d = calcDmg(b, a, t, mult); t.hp = Math.max(0, t.hp - d);
    b.od[t.team] += Math.ceil(d / 10); // 피격 시 오드 충전
    b.log.push(`${CLASSES[a.id].name} -> ${CLASSES[t.id].name} ${d}`); return d;
  }
  // action: {unit, to:[x,y], kind:'attack'|'skill'|'wait', skill:index, target:unit}
  function act(b, a) {
    const u = a.unit; if (b.over || u.done || u.team !== b.turn) return false;
    if (a.to && !reachable(b, u).some(([x, y]) => x === a.to[0] && y === a.to[1])) return false;
    const c = CLASSES[u.id];
    if (a.kind === 'attack' || a.kind === 'skill') {
      const sk = a.kind === 'skill', S = sk ? getSkill(u, a.skill === undefined ? true : a.skill) : null;
      if (sk && !S) return false;
      const sx = u.x, sy = u.y; if (a.to) { u.x = a.to[0]; u.y = a.to[1]; }
      if (!a.target || !targets(b, u, sk ? S : false).includes(a.target)) { u.x = sx; u.y = sy; return false; }
      if (sk) { if (u.lv < S.lv || b.od[u.team] < S.od) { u.x = sx; u.y = sy; return false; } b.od[u.team] -= S.od; }
      if (sk && S.kind === 'selfheal') u.hp = Math.min(u.maxhp, u.hp + Math.round(u.maxhp * S.mult));
      else if (sk && S.kind === 'heal') { a.target.hp = Math.min(a.target.maxhp, a.target.hp + Math.round(a.target.maxhp * S.mult)); }
      else if (sk && S.kind === 'aoeheal') b.units.filter((t) => t.hp > 0 && t.team === u.team && dist(a.target, t.x, t.y) <= (S.r || 1)).forEach((t) => { t.hp = Math.min(t.maxhp, t.hp + Math.round(t.maxhp * S.mult)); });
      else if (sk && S.kind === 'aoe') b.units.filter((t) => t.hp > 0 && t.team !== u.team && dist(a.target, t.x, t.y) <= (S.r || 1)).forEach((t) => hit(b, u, t, S.mult));
      else if (sk && S.kind === 'drain') { const d = hit(b, u, a.target, S.mult); u.hp = Math.min(u.maxhp, u.hp + Math.round(d * 0.5)); }
      else hit(b, u, a.target, sk ? S.mult : 1);
    } else if (a.to) { u.x = a.to[0]; u.y = a.to[1]; }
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
  const _act = act;
  function actOne(b, a) { const ok = _act(b, a); if (ok && !b.over && b.turn === a.unit.team) endTurn(b); return ok; }

  function aiPick(b, team) {
    const mine = alive(b, team).filter((u) => !u.done); let best = null;
    for (const u of mine) {
      for (const [x, y] of reachable(b, u)) {
        const saved = [u.x, u.y]; u.x = x; u.y = y;
        const c = CLASSES[u.id];
        const opts = [{ kind: 'attack', skill: false }];
        c.skills.forEach((S, i) => { if (u.lv >= S.lv && b.od[team] >= S.od) opts.push({ kind: 'skill', skill: i, S }); });
        for (const o of opts) {
          for (const t of targets(b, u, o.kind === 'skill' ? o.S : false)) {
            let sc; const S = o.S;
            if (S && S.kind === 'selfheal') sc = (u.maxhp - u.hp) * 1.2 - 10;
            else if (S && S.kind === 'heal') sc = (t.maxhp - t.hp) * 1.2 - 10;
            else if (S && S.kind === 'aoeheal') sc = b.units.filter((v) => v.hp > 0 && v.team === team && dist(t, v.x, v.y) <= (S.r || 1)).reduce((s, v) => s + (v.maxhp - v.hp), 0) * 0.9 - 10;
            else {
              const m = S ? S.mult : 1; const d = Math.min(t.hp, calcDmg(b, u, t, m));
              sc = d + (d >= t.hp ? 40 : 0) - (S ? S.od * 2 : 0);
              if (S && S.kind === 'aoe') sc += 10 + 8 * b.units.filter((v) => v.hp > 0 && v.team !== team && v !== t && dist(t, v.x, v.y) <= (S.r || 1)).length;
              if (S && S.kind === 'drain') sc += 6;
            }
            if (!best || sc > best.sc) best = { sc, unit: u, to: [x, y], kind: o.kind, skill: o.skill, target: t };
          }
        }
        u.x = saved[0]; u.y = saved[1];
      }
    }
    if (best) return { unit: best.unit, to: best.to, kind: best.kind, skill: best.skill, target: best.target };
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

  root.Core = { PLAYABLE, MONSTERS, MAXLV, getSkill, isHeal, migrate, rankNeed, stageRp, W, H, CLASSES, TERRAIN, STAGES, newSave, isUnlocked, levelCost, levelUp, squadCost, squadValid, newBattle, reachable, targets, range, calcDmg, act: actOne, aiStep, aiPick, finish, alive, at, endTurn };
  if (typeof module !== 'undefined') module.exports = root.Core;
})(typeof window !== 'undefined' ? window : globalThis);
