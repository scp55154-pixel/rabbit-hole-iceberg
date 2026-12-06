/* ============================================================
   中文兔子洞冰山图 · 补遗卷 —— 交互脚本（无依赖）
   ============================================================ */
(() => {
  'use strict';

  const CATEGORIES = {
    'urban-legend': { name: '都市传说・超自然事件', color: '#ff7a1a' },
    'haunted-place': { name: '鬼宅・异常地点', color: '#a78bfa' },
    'true-crime': { name: '真实犯罪・事故', color: '#f87171' },
    'cryptid': { name: '未确认生物', color: '#4ade80' },
    'folklore': { name: '民俗・信仰・方术', color: '#f5b93f' },
    'fringe-science': { name: '边缘科学・伪科学', color: '#2dd4bf' },
    'internet-oddity': { name: '网络怪谈・奇闻', color: '#60a5fa' },
    'hoax': { name: '骗局・营销・谣言', color: '#fb7185' },
    'mythology': { name: '神话・志怪・传奇', color: '#c084fc' },
    'prophecy': { name: '预言・谶纬', color: '#facc15' },
    'historical-mystery': { name: '历史疑案・假说', color: '#9db4cc' },
    'psycho-social': { name: '心理・社会现象', color: '#34d399' },
    'mystic-object': { name: '神秘内容・物件・现象', color: '#e879f9' },
    'conspiracy': { name: '阴谋论・边缘理论', color: '#fb923c' },
    'art-creation': { name: '艺术・创作物', color: '#38bdf8' }
  };

  const TIER_META = {
    1: { depth: '0 m', feel: '水面・还听得见人声', note: '近十年被正经媒体报道过、却仍是怪谈或未解之事：多数人只听过名字，没追过来源。' },
    2: { depth: '−120 m', feel: '浅层・熟悉又陌生', note: '上过电视、报纸、地方志，传播面比想象中窄，解释却比传闻长。' },
    3: { depth: '−400 m', feel: '中层・要查地名与行当', note: '区域性民俗、地方传说、行业里的规矩；不知道关键词就搜不到。' },
    4: { depth: '−900 m', feel: '深层・翻书才见', note: '要翻县志、考古报告、旧报刊与论文，才拼得出它原来的样子。' },
    5: { depth: '−1,600 m', feel: '暗层・古籍与残卷', note: '冷门志怪条目、释读不了的符号、仪式文献；连"它是否真的存在过"都要先论证。' },
    6: { depth: '−2,600 m', feel: '海沟・教门与秘传', note: '经卷、科仪、边缘理论体系；没有前置知识进不去这道门。' },
    7: { depth: '−4,000 m', feel: '海底・孤证', note: '往往只有一处来源，释读困难；知道的通常是圈内人。' },
    8: { depth: '−5,400 m', feel: '冰床・来源本身可疑', note: '私人印本、伪书托名、孤证与传闻；证据本身也未必被学界采信。' }
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const state = {
    data: null,
    index: new Map(),
    order: [],
    query: '',
    cat: 'all',
    read: new Set(),
    lastTier: 1,
    activeId: null,
    hoverTimer: 0
  };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  const catOf = (id) => CATEGORIES[id] || { name: id, color: '#9db4cc' };
  const tierDepth = (t) => (TIER_META[t] ? TIER_META[t].depth : '—');

  // ---------- 载入 ----------
  async function boot() {
    try {
      const res = await fetch('data/entries.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      state.data = await res.json();
    } catch (e) {
      $('#tiers').innerHTML = '<div class="empty-state">词条数据载入失败：<b>' + esc(e.message) +
        '</b><br/>请确认 app/data/entries.json 存在；本地预览可用 node server.js 启动。</div>';
      return;
    }
    buildIndex();
    renderMasthead();
    renderFilters();
    renderTiers();
    renderDepthRail();
    renderTierMenu();
    bindEvents();
    restoreUI();
    applyDeepLink();
  }

  function applyDeepLink() {
    const q = new URLSearchParams(location.search);
    const id = q.get('e');
    if (id && state.index.has(id)) openEntry(id);
  }

  function buildIndex() {
    state.order = [];
    state.index.clear();
    let n = 0;
    for (const tier of state.data.tiers) {
      tier.entries = (tier.entries || []).map((e) => {
        const id = 'e' + (++n);
        const item = { ...e, id, tier: tier.tier, tierName: tier.name, cat: catOf(e.category) };
        state.index.set(id, item);
        state.order.push(item);
        return item;
      });
    }
  }

  function renderMasthead() {
    const total = state.order.length;
    const cats = new Set(state.order.map((e) => e.category));
    const ev = state.order.reduce((a, e) => a + (e.evidence ? e.evidence.length : 0), 0);
    const domains = new Set();
    state.order.forEach((e) => (e.evidence || []).forEach((v) => { try { domains.add(new URL(v.url).hostname.replace(/^www\./, '')); } catch (_) {} }));
    $('#stats').innerHTML = [
      `<span><b>${total}</b>词条</span>`,
      `<span><b>${state.data.tiers.length}</b>层级</span>`,
      `<span><b>${cats.size}</b>分类</span>`,
      `<span><b>${ev}</b>条证据</span>`,
      `<span><b>${domains.size}</b>个来源站</span>`
    ].join('');
    $('#footmeta').textContent = `补遗 ${total} 条 · 证据 ${ev} 条 · 数据版本 ${(state.data.meta && state.data.meta.version) || '—'} · 纯静态站点，不采集任何访问数据。`;
  }

  function renderFilters() {
    const counts = {};
    state.order.forEach((e) => { counts[e.category] = (counts[e.category] || 0) + 1; });
    const items = [`<button class="chip on" data-cat="all" style="color:#eef2f8">全部 <span class="n">${state.order.length}</span></button>`];
    Object.entries(CATEGORIES).forEach(([k, c]) => {
      if (!counts[k]) return;
      items.push(`<button class="chip" data-cat="${k}" style="color:${c.color}"><i class="dot" style="background:${c.color}"></i>${esc(c.name)} <span class="n">${counts[k]}</span></button>`);
    });
    $('#filters').innerHTML = items.join('');
    $('#filters').addEventListener('click', (ev) => {
      const btn = ev.target.closest('.chip');
      if (!btn) return;
      state.cat = btn.dataset.cat;
      $$('#filters .chip').forEach((b) => b.classList.toggle('on', b === btn));
      applyFilter();
      saveUI();
    });
  }

  function renderTiers() {
    const html = state.data.tiers.map((tier) => {
      const meta = TIER_META[tier.tier] || { depth: '—', feel: tier.name, note: '' };
      const entries = tier.entries.map((e) => {
        const c = e.cat;
        return `<button class="entry" data-id="${e.id}" data-cat="${e.category}" style="--ec:${c.color}" aria-label="${esc(e.title)}（${esc(c.name)}）">
          <i class="mark"></i><span class="t">${esc(e.title)}</span>
        </button>`;
      }).join('');
      return `<section class="tier" id="tier-${tier.tier}" data-tier="${tier.tier}">
        <div class="tier-head">
          <div class="tn">LAYER ${tier.tier} · ${meta.depth}</div>
          <h2>${esc(tier.name)}　<span style="color:var(--fg-40);font-weight:400;font-size:12px">${esc(meta.feel)}</span></h2>
          <div class="meta"><span>${tier.entries.length} 条</span><span>${esc(meta.note)}</span></div>
        </div>
        <div class="wall">${entries}</div>
      </section>`;
    }).join('');
    $('#tiers').innerHTML = html;
  }

  function renderDepthRail() {
    $('#depth-rail').innerHTML = state.data.tiers.map((t) =>
      `<a href="#tier-${t.tier}" data-tier="${t.tier}" title="第 ${t.tier} 层 · ${esc(t.name)}（${esc((TIER_META[t.tier] || {}).depth || '')}）"></a>`).join('');
  }

  function renderTierMenu() {
    $('#tier-menu').innerHTML = state.data.tiers.map((t) => {
      const meta = TIER_META[t.tier] || { depth: '' };
      return `<button data-tier="${t.tier}"><span class="d">${esc(meta.depth)}</span>第 ${t.tier} 层 · ${esc(t.name)} <span style="margin-left:auto;color:var(--fg-40)">${t.entries.length}</span></button>`;
    }).join('');
  }

  // ---------- 过滤 ----------
  function matches(e, q) {
    if (!q) return true;
    const hay = [e.title, e.desc, (e.keywords || []).join(' '), (e.aliases || []).join(' '), catOf(e.category).name, e.tier + '层'].join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).filter(Boolean).every((t) => hay.includes(t));
  }

  function applyFilter() {
    const q = state.query.trim();
    let visible = 0;
    for (const tier of state.data.tiers) {
      const wall = $(`#tier-${tier.tier} .wall`);
      if (!wall) continue;
      let n = 0;
      for (const e of tier.entries) {
        const btn = wall.querySelector(`[data-id="${e.id}"]`);
        const okCat = state.cat === 'all' || e.category === state.cat;
        const okQ = matches(e, q);
        const show = okCat && okQ;
        btn.classList.toggle('is-hidden', !show);
        btn.classList.toggle('is-hit', !!q && okQ && okCat);
        if (show) n++;
      }
      const sec = $(`#tier-${tier.tier}`);
      sec.classList.toggle('is-collapsed', n === 0);
      const metaEl = sec.querySelector('.meta span:first-child');
      if (metaEl) metaEl.textContent = (n === tier.entries.length) ? `${n} 条` : `${n} / ${tier.entries.length} 条`;
      visible += n;
    }
    $('#empty').hidden = visible > 0;
    $('#search-clear').style.display = q ? 'block' : 'none';
  }

  // ---------- 悬浮卡 ----------
  function showHover(entry, rect) {
    const hc = $('#hovercard');
    const c = entry.cat;
    hc.style.setProperty('--hc', c.color);
    hc.innerHTML = `
      <div class="hc-cat"><i style="background:${c.color}"></i>${esc(c.name)}　·　L${entry.tier} ${esc(entry.tierName)}　${esc(tierDepth(entry.tier))}</div>
      <h3>${esc(entry.title)}</h3>
      <p>${esc(entry.desc)}</p>
      <div class="hc-foot"><span>点击查看释义与证据</span><b>${(entry.evidence || []).length} 条证据</b></div>`;
    hc.classList.add('show');
    const w = hc.offsetWidth, h = hc.offsetHeight;
    let x = rect.left + rect.width / 2 - w / 2;
    let y = rect.bottom + 10;
    if (y + h > window.innerHeight - 12) y = rect.top - h - 10;
    x = Math.max(12, Math.min(x, window.innerWidth - w - 12));
    y = Math.max(12, y);
    hc.style.left = x + 'px';
    hc.style.top = y + 'px';
  }

  function hideHover() {
    $('#hovercard').classList.remove('show');
    $$('.entry.tooltip-active').forEach((el) => el.classList.remove('tooltip-active'));
  }

  // ---------- 详情 ----------
  function openEntry(id) {
    const e = state.index.get(id);
    if (!e) return;
    state.activeId = id;
    hideHover();
    markRead(id);

    const c = e.cat;
    $('#drawer-head').style.setProperty('--dc', c.color);
    $('#drawer-crumbs').innerHTML = `
      <span class="badge">第 ${e.tier} 层 · ${esc(e.tierName)}</span>
      <span class="badge cat">${esc(c.name)}</span>
      <span class="badge">${esc(tierDepth(e.tier))}</span>
      <span class="badge proof">${(e.evidence || []).length} 条证据</span>`;
    $('#drawer-title').textContent = e.title;
    $('#drawer-kw').innerHTML = (e.keywords || []).map((k) => `<span class="kw">${esc(k)}</span>`).join('');

    const ev = (e.evidence || []).map((v, i) => {
      const host = (() => { try { return new URL(v.url).hostname.replace(/^www\./, ''); } catch (_) { return ''; } })();
      return `<li>
        <div class="ev-top"><span class="ev-label">${i + 1}. ${esc(v.label || host)}</span><span class="ev-type">${esc(v.type || 'web')}</span></div>
        ${v.quote ? `<p class="ev-quote">${esc(v.quote)}</p>` : ''}
        <a class="ev-link" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">↗ ${esc(v.url)}</a>
      </li>`;
    }).join('');

    $('#drawer-body').innerHTML = `
      <p class="section-title">释　义</p>
      <p class="desc">${esc(e.desc)}</p>
      <div class="depth-card">
        <div><div class="k">层级</div><div class="v">L${e.tier} ${esc(TIER_META[e.tier] ? TIER_META[e.tier].feel.split('・')[0] : '')}</div></div>
        <div><div class="k">深度</div><div class="v">${esc(tierDepth(e.tier))}</div></div>
        <div><div class="k">分类</div><div class="v" style="color:${c.color}">${esc(c.name)}</div></div>
      </div>
      ${e.tierWhy ? `<p class="section-title">为什么在这一层</p><div class="why">${esc(e.tierWhy)}</div>` : ''}
      <p class="section-title">证　据</p>
      <ul class="evidence">${ev || '<li><p class="ev-quote">暂无</p></li>'}</ul>
      ${(e.aliases && e.aliases.length) ? `<p class="section-title">别　名</p><p class="why" style="border-style:solid">${esc(e.aliases.join('、'))}</p>` : ''}
      <p class="section-title">关于这一层</p>
      <p style="font-size:12.5px;line-height:1.95;color:var(--fg-60);margin-top:0">${esc((TIER_META[e.tier] || {}).note || '')}</p>`;

    const visible = state.order.filter((x) => {
      const okCat = state.cat === 'all' || x.category === state.cat;
      return okCat && matches(x, state.query.trim());
    });
    const pos = visible.findIndex((x) => x.id === id);
    $('#drawer-pos').textContent = pos >= 0 ? `${pos + 1} / ${visible.length}` : `${visible.length} 条中`;
    $('#prev-btn').disabled = pos <= 0;
    $('#next-btn').disabled = pos < 0 || pos >= visible.length - 1;
    $('#prev-btn')._target = pos > 0 ? visible[pos - 1].id : null;
    $('#next-btn')._target = pos >= 0 && pos < visible.length - 1 ? visible[pos + 1].id : null;

    $('#drawer').classList.add('open');
    $('#backdrop').classList.add('open');
    document.documentElement.style.overflow = 'hidden';
    $('#drawer-body').scrollTop = 0;
    $('.close-btn').focus({ preventScroll: true });
  }

  function closeDrawer() {
    $('#drawer').classList.remove('open');
    $('#backdrop').classList.remove('open');
    document.documentElement.style.overflow = '';
    state.activeId = null;
  }

  function markRead(id) {
    if (state.read.has(id)) return;
    state.read.add(id);
    const el = $(`[data-id="${id}"]`);
    if (el) el.classList.add('is-read');
    saveUI();
  }

  // ---------- 持久化 ----------
  const LSKEY = 'iceberg-supplement-hxj-v1';
  function saveUI() {
    try { localStorage.setItem(LSKEY, JSON.stringify({ read: [...state.read], cat: state.cat })); } catch (_) {}
  }
  function restoreUI() {
    try {
      const s = JSON.parse(localStorage.getItem(LSKEY) || '{}');
      (s.read || []).forEach((id) => { state.read.add(id); const el = $(`[data-id="${id}"]`); if (el) el.classList.add('is-read'); });
      if (s.cat && s.cat !== 'all') {
        const btn = $(`#filters .chip[data-cat="${s.cat}"]`);
        if (btn) { state.cat = s.cat; $$('#filters .chip').forEach((b) => b.classList.toggle('on', b === btn)); applyFilter(); }
      }
    } catch (_) {}
  }

  // ---------- 事件 ----------
  function bindEvents() {
    const tiers = $('#tiers');

    tiers.addEventListener('mouseover', (ev) => {
      const btn = ev.target.closest('.entry');
      if (!btn) return;
      if (window.matchMedia('(hover: none)').matches) return;
      clearTimeout(state.hoverTimer);
      state.hoverTimer = setTimeout(() => {
        $$('.entry.tooltip-active').forEach((el) => el.classList.remove('tooltip-active'));
        btn.classList.add('tooltip-active');
        showHover(state.index.get(btn.dataset.id), btn.getBoundingClientRect());
      }, 110);
    });
    tiers.addEventListener('mouseout', (ev) => {
      const btn = ev.target.closest('.entry');
      if (!btn) return;
      clearTimeout(state.hoverTimer);
      state.hoverTimer = setTimeout(() => hideHover(), 140);
    });
    document.addEventListener('scroll', () => { if ($('#hovercard').classList.contains('show')) hideHover(); }, { passive: true });

    tiers.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.entry');
      if (!btn) return;
      openEntry(btn.dataset.id);
    });

    $('#drawer-close').addEventListener('click', closeDrawer);
    $('#backdrop').addEventListener('click', closeDrawer);
    $('#prev-btn').addEventListener('click', (ev) => { if (ev.currentTarget._target) openEntry(ev.currentTarget._target); });
    $('#next-btn').addEventListener('click', (ev) => { if (ev.currentTarget._target) openEntry(ev.currentTarget._target); });

    const si = $('#search');
    let t = 0;
    si.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => { state.query = si.value; applyFilter(); }, 110);
    });
    $('#search-clear').addEventListener('click', () => { si.value = ''; state.query = ''; applyFilter(); si.focus(); });

    $('#btn-random').addEventListener('click', () => {
      const pool = state.order.filter((x) => (state.cat === 'all' || x.category === state.cat) && matches(x, state.query.trim()));
      if (!pool.length) return toast('当前筛选下没有词条');
      openEntry(pool[Math.floor(Math.random() * pool.length)].id);
    });

    const tm = $('#tier-menu');
    $('#btn-tierjump').addEventListener('click', (ev) => { ev.stopPropagation(); tm.classList.toggle('open'); });
    tm.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-tier]');
      if (!b) return;
      tm.classList.remove('open');
      document.getElementById('tier-' + b.dataset.tier).scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    document.addEventListener('click', (ev) => { if (!ev.target.closest('.tierjump')) tm.classList.remove('open'); });

    $('#fab-top').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    document.addEventListener('keydown', (ev) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (ev.key === '/' && !typing) { ev.preventDefault(); si.focus(); return; }
      if (ev.key === 'Escape') {
        if ($('#drawer').classList.contains('open')) closeDrawer();
        else if (document.activeElement === si) si.blur();
        hideHover();
      }
      if (!$('#drawer').classList.contains('open')) return;
      if (ev.key === 'ArrowRight' && $('#next-btn')._target) openEntry($('#next-btn')._target);
      if (ev.key === 'ArrowLeft' && $('#prev-btn')._target) openEntry($('#prev-btn')._target);
    });

    const io = new IntersectionObserver((list) => {
      list.forEach((en) => {
        if (!en.isIntersecting) return;
        const t2 = Number(en.target.dataset.tier);
        state.lastTier = t2;
        $$('#depth-rail a').forEach((a) => a.classList.toggle('active', Number(a.dataset.tier) === t2));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('.tier').forEach((el) => io.observe(el));

    $$('#depth-rail a').forEach((a) => a.addEventListener('click', (ev) => {
      ev.preventDefault();
      document.getElementById('tier-' + a.dataset.tier).scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
  }

  boot();
})();
