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
  function btn() { if (!b) return; b.textContent = st.on ? '소리 ON' : '소리 OFF'; b.style.opacity = st.on ? 1 : 0.6; if (m) { m.textContent = st.on ? '🔊' : '🔇'; m.title = st.on ? '음소거 (M)' : '음소거 해제 (M)'; m.style.opacity = st.on ? 0.9 : 1; m.style.borderColor = st.on ? '#8f6f2c' : '#b33'; } }
  function mount() {
    b = document.createElement('button'); b.id = 'odsnd';
    b.style.cssText = "position:fixed;right:12px;top:12px;z-index:20;font:700 12px 'Noto Sans KR',system-ui,sans-serif;color:#e9dfc8;background:linear-gradient(#3a2f23,#2a2119);border:1px solid #8f6f2c;border-radius:3px;padding:5px 11px;cursor:pointer";
    b.onclick = (e) => { e.stopPropagation(); toggle(); sfx('click'); }; document.body.appendChild(b);
    m = document.createElement('button'); m.id = 'odmute';
    m.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:30;font-size:20px;line-height:1;color:#e9dfc8;background:rgba(26,20,15,.88);border:1px solid #8f6f2c;border-radius:50%;width:42px;height:42px;cursor:pointer";
    m.onclick = (e) => { e.stopPropagation(); toggle(); sfx('click'); }; document.body.appendChild(m); btn();
  }
  function unlock() { if (unlocked) return; unlocked = true; music(want); }
  addEventListener('pointerdown', unlock, { once: false, capture: true });
  addEventListener('keydown', unlock, { capture: true });
  addEventListener('keydown', (e) => { if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) toggle(); });
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button') && e.target.id !== 'odsnd' && e.target.id !== 'odmute') sfx('click', 0.7); }, true);
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
  window.Snd = { sfx, music, toggle };
})();
