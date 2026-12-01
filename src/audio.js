// 효과음/BGM. 브라우저 자동재생 제한 때문에 첫 클릭/터치 후 재생 시작.
(function () {
  const KEY = 'od-lore-sound-v1', base = 'assets/audio/';
  const st = (() => { try { return Object.assign({ on: true, music: 0.35, sfx: 0.6 }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { on: true, music: 0.35, sfx: 0.6 }; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
  const pool = {}; let bgm = null, want = null, unlocked = false;
  function sfx(name, vol) {
    if (!st.on || !unlocked) return;
    let a = pool[name]; if (!a) { a = pool[name] = new Audio(base + name + '.mp3'); }
    const n = a.paused ? a : a.cloneNode(); n.volume = Math.min(1, st.sfx * (vol || 1)); n.play().catch(() => {});
  }
  function music(track) {
    want = track;
    if (!unlocked) return;
    if (bgm && bgm.dataset.t === track) { bgm.volume = st.on ? st.music : 0; if (st.on && bgm.paused) bgm.play().catch(() => {}); return; }
    if (bgm) { bgm.pause(); bgm = null; }
    if (!track) return;
    bgm = new Audio(base + track + '.mp3'); bgm.dataset.t = track; bgm.loop = true; bgm.volume = st.on ? st.music : 0;
    if (st.on) bgm.play().catch(() => {});
  }
  function toggle() { st.on = !st.on; save(); if (bgm) { bgm.volume = st.on ? st.music : 0; if (st.on) bgm.play().catch(() => {}); else bgm.pause(); } btn(); }
  let b = null, m = null;
  function btn() { if (!b) return; b.textContent = st.on ? '소리 ON' : '소리 OFF'; b.style.opacity = st.on ? 1 : 0.6; if (m) { m.textContent = st.on ? '🔊' : '🔇'; m.title = '볼륨 설정 (음소거 M)'; m.style.opacity = st.on ? 0.9 : 1; m.style.borderColor = st.on ? '#8f6f2c' : '#b33'; } }
  function mount() {
    b = document.createElement('button'); b.id = 'odsnd';
    b.style.cssText = "position:fixed;right:12px;top:12px;z-index:20;font:700 12px 'Noto Sans KR',system-ui,sans-serif;color:#e9dfc8;background:linear-gradient(#3a2f23,#2a2119);border:1px solid #8f6f2c;border-radius:3px;padding:5px 11px;cursor:pointer";
    b.onclick = (e) => { e.stopPropagation(); panel(); sfx('click'); }; document.body.appendChild(b);
    m = document.createElement('button'); m.id = 'odmute';
    m.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:30;font-size:20px;line-height:1;color:#e9dfc8;background:rgba(26,20,15,.88);border:1px solid #8f6f2c;border-radius:50%;width:42px;height:42px;cursor:pointer";
    m.onclick = (e) => { e.stopPropagation(); panel(); sfx('click'); }; document.body.appendChild(m); btn();
  }
  let pn = null;
  function panel() {
    if (pn) { pn.remove(); pn = null; return; }
    pn = document.createElement('div'); pn.id = 'odvol';
    pn.style.cssText = "position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:40;width:min(300px,88vw);box-sizing:border-box;background:rgba(26,20,15,.96);border:1px solid #8f6f2c;border-radius:6px;padding:12px 14px;color:#e9dfc8;font:13px 'Noto Sans KR',system-ui,sans-serif;box-shadow:0 6px 24px #000a";
    const row = (lab, k) => `<label style="display:flex;align-items:center;gap:10px;margin:10px 0"><span style="width:52px">${lab}</span><input type="range" min="0" max="100" value="${Math.round(st[k] * 100)}" data-k="${k}" style="flex:1;height:28px;accent-color:#c9a14a"><span data-v="${k}" style="width:34px;text-align:right">${Math.round(st[k] * 100)}%</span></label>`;
    pn.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b style="color:#d9b45a">볼륨</b><span><button id="odvm" style="font:700 12px inherit;color:#e9dfc8;background:#3a2f23;border:1px solid #8f6f2c;border-radius:3px;padding:6px 12px;cursor:pointer"></button> <button id="odvx" style="font:700 12px inherit;color:#e9dfc8;background:#2a2119;border:1px solid #8f6f2c;border-radius:3px;padding:6px 12px;cursor:pointer">닫기</button></span></div>${row('음악', 'music')}${row('효과음', 'sfx')}`;
    const mb = () => { pn.querySelector('#odvm').textContent = st.on ? '음소거' : '소리 켜기'; };
    mb(); document.body.appendChild(pn);
    pn.addEventListener('pointerdown', (e) => e.stopPropagation());
    pn.addEventListener('click', (e) => e.stopPropagation());
    pn.querySelector('#odvm').onclick = () => { toggle(); mb(); };
    pn.querySelector('#odvx').onclick = () => { pn.remove(); pn = null; };
    pn.querySelectorAll('input').forEach((r) => {
      r.oninput = () => { const k = r.dataset.k; st[k] = r.value / 100; pn.querySelector(`[data-v="${k}"]`).textContent = r.value + '%'; if (!st.on && r.value > 0) { st.on = true; mb(); btn(); if (bgm && bgm.paused) bgm.play().catch(() => {}); } if (bgm) bgm.volume = st.on ? st.music : 0; save(); };
      r.onchange = () => { if (r.dataset.k === 'sfx') sfx('click'); };
    });
  }
  document.addEventListener('pointerdown', (e) => { if (pn && !pn.contains(e.target) && e.target.id !== 'odmute' && e.target.id !== 'odsnd') { pn.remove(); pn = null; } }, true);
  function unlock() { if (unlocked) return; unlocked = true; music(want); }
  addEventListener('pointerdown', unlock, { once: false, capture: true });
  addEventListener('keydown', unlock, { capture: true });
  addEventListener('keydown', (e) => { if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) toggle(); });
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button') && e.target.id !== 'odsnd' && e.target.id !== 'odmute') sfx('click', 0.7); }, true);
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
  window.Snd = { sfx, music, toggle, panel };
})();
