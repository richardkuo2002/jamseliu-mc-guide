// 選單、複製位址、伺服器狀態、玩法篩選。不使用任何追蹤或 cookie。
document.addEventListener('DOMContentLoaded', () => {
  const btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
  if (btn) btn.addEventListener('click', () => { const o = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', o); });

  document.querySelectorAll('.copy').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = '已複製！'; }
    catch { b.textContent = '請手動選取'; }
    setTimeout(() => (b.textContent = '複製位址'), 2000);
  }));

  const st = document.getElementById('status');
  if (st) {
    fetch('https://api.mcsrvstat.us/3/' + st.dataset.host)
      .then(r => r.json())
      .then(d => {
        if (d.online) {
          st.className = 'status on';
          const p = d.players || {};
          st.innerHTML = '<span class="dot"></span>Java 版伺服器在線上・目前 ' + (p.online ?? '?') + ' / ' + (p.max ?? '?') + ' 人';
        } else {
          st.className = 'status off';
          st.innerHTML = '<span class="dot"></span>Java 版伺服器目前查不到（可能正在重開機或維修，稍後再試）';
        }
      })
      .catch(() => { st.innerHTML = '<span class="dot"></span>暫時查不到伺服器狀態'; });
  }

  const q = document.getElementById('q');
  if (q) {
    const chips = [...document.querySelectorAll('.chip')];
    let cat = '';
    const apply = () => {
      const s = q.value.trim().toLowerCase();
      let shown = 0;
      document.querySelectorAll('.cat[data-cat]').forEach(sec => {
        let n = 0;
        sec.querySelectorAll('.card').forEach(c => {
          const ok = (!cat || c.dataset.cat === cat) && (!s || c.dataset.search.includes(s) || c.textContent.toLowerCase().includes(s));
          c.hidden = !ok; if (ok) n++;
        });
        sec.hidden = n === 0; shown += n;
      });
      document.getElementById('empty').hidden = shown > 0;
    };
    q.addEventListener('input', apply);
    chips.forEach(ch => ch.addEventListener('click', () => {
      chips.forEach(c => c.setAttribute('aria-pressed', c === ch));
      cat = ch.dataset.cat; apply();
    }));
    if (location.hash) { const el = document.querySelector(location.hash + ' details'); if (el) el.open = true; }
  }
});
