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

// 物品連結（像 wiki）：點了跳到下方的合成卡並短暫高亮；滑鼠移上去或用鍵盤 focus 時浮出合成卡預覽。
// 觸控裝置不顯示預覽，點一下直接跳轉。
document.addEventListener('DOMContentLoaded', () => {
  const links = document.querySelectorAll('a.xl[data-card]');
  if (!links.length) return;
  const tip = document.createElement('div');
  tip.id = 'xprev'; tip.className = 'xprev'; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
  document.body.appendChild(tip);
  let cur = null;

  const hide = () => { if (cur) cur.removeAttribute('aria-describedby'); cur = null; tip.hidden = true; };
  let recipesDoc = null;   // 其他頁面：第一次需要預覽時才抓 recipes.html，之後重複使用
  const findCard = async id => {
    const here = document.getElementById(id);
    if (here) return here;
    if (!recipesDoc) recipesDoc = fetch('recipes.html').then(r => r.text()).then(t => new DOMParser().parseFromString(t, 'text/html')).catch(() => null);
    const d = await recipesDoc;
    return d && d.getElementById(id);
  };
  const show = async a => {
    cur = a;
    const card = await findCard(a.dataset.card);
    if (!card || cur !== a) return;
    const c = card.cloneNode(true);
    c.removeAttribute('id'); c.hidden = false; c.classList.remove('flash');
    tip.replaceChildren(c); tip.hidden = false; cur = a; a.setAttribute('aria-describedby', 'xprev');
    const r = a.getBoundingClientRect(), m = 8, vw = document.documentElement.clientWidth, vh = window.innerHeight;
    tip.style.left = '0px'; tip.style.top = '0px';
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = Math.min(Math.max(m, r.left), vw - w - m);
    let y = r.bottom + 6;
    if (y + h > vh - m) y = r.top - h - 6;          // 下面放不下就放上面
    if (y < m) y = Math.max(m, vh - h - m);          // 都放不下就貼齊畫面
    tip.style.left = Math.max(m, x) + 'px'; tip.style.top = y + 'px';
  };
  const showAllCards = () => {   // 篩選或搜尋把卡藏起來時，先恢復成「全部」
    const q = document.getElementById('q'), all = document.querySelector('.chip[data-cat=""]');
    if (q && q.value) { q.value = ''; q.dispatchEvent(new Event('input')); }
    if (all && all.getAttribute('aria-pressed') !== 'true') all.click();
  };
  const jump = (id, smooth) => {
    const card = document.getElementById(id);
    if (!card) return;
    if (card.hidden || card.closest('[hidden]')) showAllCards();
    card.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' });
    card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
    clearTimeout(card._ft); card._ft = setTimeout(() => card.classList.remove('flash'), 2500);
    card.setAttribute('tabindex', '-1'); card.focus({ preventScroll: true });
  };

  links.forEach(a => {
    a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(a); });
    a.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) show(a); });
    a.addEventListener('blur', hide);
    a.addEventListener('click', e => {
      if (!document.getElementById(a.dataset.card)) { hide(); return; }   // 卡片在別頁：照連結換頁，到了再高亮
      e.preventDefault(); hide();
      history.pushState(null, '', '#' + a.dataset.card);
      jump(a.dataset.card, !matchMedia('(prefers-reduced-motion: reduce)').matches);
    });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', hide, { passive: true });
  window.addEventListener('resize', hide);
  const fromHash = () => { const id = decodeURIComponent(location.hash.slice(1)); if (id.startsWith('card-')) jump(id, false); };
  window.addEventListener('popstate', fromHash);
  fromHash();
});

// 本頁目錄：寬螢幕固定在側邊並標亮目前段落（scroll spy）；窄螢幕用右下角按鈕開關底部抽屜。
document.addEventListener('DOMContentLoaded', () => {
  const toc = document.getElementById('toc');
  if (!toc) return;
  const links = [...toc.querySelectorAll('nav a')];
  const targets = links.map(a => document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))));
  const btn = document.querySelector('.toc-btn'), shade = document.querySelector('.toc-shade');
  const top = document.querySelector('.top'), root = document.documentElement;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const drawer = () => getComputedStyle(btn).display !== 'none';

  // 頂部導覽列＋（玩法、配方頁）黏在上面的搜尋列的高度，給 scroll-margin-top 用，避免標題被擋住
  // 搜尋列只有在「已經黏在上面」或「目標在搜尋列下方」時才算進去（配方頁的搜尋列在很下面）
  const stick = target => {
    let h = top ? top.getBoundingClientRect().height : 0;
    root.style.setProperty('--top-h', Math.round(h) + 'px');
    const f = document.querySelector('.filter');
    if (f && getComputedStyle(f).position === 'sticky') {
      const stuck = f.getBoundingClientRect().top <= h + 2;
      const below = target && (f.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (target ? below : stuck) h += f.getBoundingClientRect().height;
    }
    root.style.setProperty('--stick', Math.round(h) + 'px');
    return h;
  };
  const visible = t => t && t.getClientRects().length > 0;

  let cur = -1, pinUntil = 0;
  const mark = i => {
    if (i === cur) return;
    cur = i;
    links.forEach((a, j) => { a.classList.toggle('on', j === i); if (j === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    const a = links[i];
    if (a && toc.scrollHeight > toc.clientHeight) {   // 目前的項目捲到目錄看得到的地方（只捲目錄本身，不動頁面）
      const ar = a.getBoundingClientRect(), tr = toc.getBoundingClientRect();
      if (ar.top < tr.top + 40 || ar.bottom > tr.bottom - 40) toc.scrollTop += ar.top - tr.top - tr.height / 3;
    }
  };
  const spy = () => {
    links.forEach((a, j) => a.classList.toggle('gone', !visible(targets[j])));   // 被篩選藏起來的卡片也從目錄藏起來
    if (Date.now() < pinUntil) return;
    const line = stick() + 30;
    let idx = -1, first = -1, last = -1;
    targets.forEach((t, j) => {
      if (!visible(t)) return;
      if (first < 0) first = j;
      last = j;
      if (t.getBoundingClientRect().top <= line) idx = j;
    });
    if (innerHeight + scrollY >= root.scrollHeight - 4 && last >= 0) idx = last;   // 捲到底：最後一段
    mark(idx < 0 ? first : idx);
  };
  let raf = 0;
  const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; spy(); }); };
  addEventListener('scroll', later, { passive: true });
  addEventListener('resize', later);
  document.addEventListener('input', later);
  document.addEventListener('click', e => { if (e.target.closest('.chip, summary')) setTimeout(later, 0); });
  document.addEventListener('toggle', later, true);

  const open = o => {
    toc.classList.toggle('open', o);
    shade.hidden = !o;
    btn.setAttribute('aria-expanded', o);
    if (o) { (links[cur] && !links[cur].classList.contains('gone') ? links[cur] : toc.querySelector('nav a:not(.gone)'))?.focus({ preventScroll: true }); }
  };
  btn.addEventListener('click', () => open(!toc.classList.contains('open')));
  toc.querySelector('.toc-close').addEventListener('click', () => { open(false); btn.focus(); });
  shade.addEventListener('click', () => open(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && toc.classList.contains('open')) { open(false); btn.focus(); } });

  const showAll = () => {   // 玩法總覽：目標卡片被搜尋或分類藏起來時，先恢復成「全部」
    const q = document.getElementById('q'), all = document.querySelector('.chip[data-cat=""]');
    if (q && q.value) { q.value = ''; q.dispatchEvent(new Event('input')); }
    if (all && all.getAttribute('aria-pressed') !== 'true') all.click();
  };
  const go = (t, smooth) => {
    if (!visible(t)) showAll();
    const d = t.matches('article.card') && t.querySelector(':scope > details');
    if (d) d.open = true;   // 跳到玩法卡片時順便展開「怎麼玩」
    stick(t);
    t.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  };
  links.forEach((a, j) => a.addEventListener('click', e => {
    const t = targets[j];
    if (!t) return;
    e.preventDefault();
    const wasDrawer = drawer() && toc.classList.contains('open');
    if (wasDrawer) open(false);
    go(t, !reduce());
    history.pushState(null, '', a.getAttribute('href'));
    mark(j); pinUntil = Date.now() + 1200;   // 平滑捲動途中維持點到的那一項
    if (wasDrawer) btn.focus({ preventScroll: true });
  }));
  addEventListener('scrollend', () => { pinUntil = 0; later(); });

  stick();
  // 從別頁帶 #標題 進來：等高度算好再對齊一次（card- 開頭的配方卡交給上面的物品連結處理）
  const h = decodeURIComponent(location.hash.slice(1));
  const t0 = h && !h.startsWith('card-') && document.getElementById(h);
  if (t0) requestAnimationFrame(() => go(t0, false));
  spy();
});
