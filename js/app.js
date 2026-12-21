// Modern Machiavelli app. Plain script, no build step. Data comes from papers.json and data/*.json.
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('mm.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mm.' + k, JSON.stringify(v)); } catch {} }
};
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const dmy = d => { const [y, m, dd] = d.split('-').map(Number); return `${dd} ${MONTHS[m - 1]} ${y}`; };
const dm = d => { const [, m, dd] = d.split('-').map(Number); return `${dd} ${MONTHS[m - 1].slice(0, 3)}`; };
const mins = w => Math.max(1, Math.round(w / 230)) + ' min';
const inline = s => DOMPurify.sanitize(marked.parseInline(String(s ?? '')), {ALLOWED_TAGS: ['em', 'strong', 'i', 'b']});
const plain = s => String(s ?? '').replace(/[*_]/g, '');
const TAGS = {VF:'Verified fact', CR:'Credibly reported', AA:'Attributed allegation', AI:'Analytical inference', H:'Hypothesis or scenario'};
const ev = t => `<span class="ev ${t}" title="${TAGS[t]}">${t}</span>`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const ICON = {
  home:'<path d="M3 9.5 10 3.5l7 6V17H3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 17v-5h4v5" fill="none" stroke="currentColor" stroke-width="1.7"/>',
  lib:'<path d="M4 3v14M8 3v14M12 4l4 13" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  news:'<rect x="3" y="4" width="14" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 8h8M6 11h8M6 14h5" stroke="currentColor" stroke-width="1.4"/>',
  globe:'<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 10h14M10 3c-3 3-3 11 0 14M10 3c3 3 3 11 0 14" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  folder:'<path d="M2.5 5.5h5l1.5 2h8.5v8.5h-15z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  money:'<path d="M3 14c4 0 4-8 8-8h6M13 3l4 3-4 3" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  move:'<path d="M3 16l4-5 3 3 7-9" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  ship:'<path d="M3 13h14l-2 4H5zM6 13V8h8v5M10 8V4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  ban:'<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 5l10 10" stroke="currentColor" stroke-width="1.6"/>',
  back:'<path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  share:'<path d="M10 3v10M6 7l4-4 4 4M4 12v5h12v-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  play:'<path d="M6 4l10 6-10 6z" fill="currentColor"/>',
  stop:'<rect x="5" y="5" width="10" height="10" fill="currentColor"/>',
  gear:'<circle cx="10" cy="10" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 2v3M10 15v3M2 10h3M15 10h3M4.3 4.3l2.1 2.1M13.6 13.6l2.1 2.1M4.3 15.7l2.1-2.1M13.6 6.4l2.1-2.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  dl:'<path d="M10 3v10M6 9l4 4 4-4M4 17h12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'
};
const ic = n => `<svg viewBox="0 0 20 20" aria-hidden="true">${ICON[n]}</svg>`;

// Preview links: ?skip opens without the welcome slides, ?theme=N previews a theme.
{ const q = new URLSearchParams(location.search); if (q.has('skip')) localStorage.setItem('mm.onboarded', 'true'); if (q.has('theme')) localStorage.setItem('mm.theme', q.get('theme')); }
let D = {};                       // all data
let theme = store.get('theme', 0), fs = store.get('fs', 17);
let read = store.get('read', {}), calls = store.get('calls', {}), follow = store.get('follow', ['ZA', 'IR', 'iran-war']);
let paperTab = 'summary', briefSeg = 'read', briefTag = 'All', newsTopic = null, sanctFilter = 'All', worldAll = false;
let deferredInstall = null;
const backend = () => window.MMBackend && window.MMBackend.ready ? window.MMBackend : null;

applyTheme(theme);
const applyFs = () => document.documentElement.style.setProperty('--fs', fs + 'px');
applyFs();
if (!store.get('tags', true)) document.body.classList.add('notags');

function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status');
  document.body.appendChild(t); setTimeout(() => t.remove(), 2400);
}
function sheet(html) {
  closeSheet();
  const s = document.createElement('div'); s.className = 'scrim'; s.id = 'scrim';
  const p = document.createElement('div'); p.className = 'sheet'; p.id = 'sheet'; p.setAttribute('role', 'dialog');
  p.innerHTML = '<div class="grab"></div>' + html;
  s.addEventListener('click', closeSheet);
  document.body.append(s, p);
  return p;
}
function closeSheet() { $('#scrim')?.remove(); $('#sheet')?.remove(); }
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

/* ---------- shared pieces ---------- */
const paperById = id => D.papers.find(p => p.id === id);
const fcById = id => D.forecasts.find(f => f.id === id);
const country = iso => D.countries.find(c => c.iso === iso);
const header = (title, opts = {}) => `${opts.banner ? '<div class="ban">OPEN-SOURCE BRIEFING</div>' : '<div style="height:env(safe-area-inset-top,0px)"></div>'}
  <div class="wrap top">${opts.back ? `<a class="ib" href="${opts.back}" aria-label="Back">${ic('back')}</a>` : '<span class="logo" aria-hidden="true">♞&#xFE0E;</span>'}
  <h1>${title}</h1>${deferredInstall ? '<button class="btn" id="inst" style="min-height:38px;padding:0 12px">Install</button>' : ''}<a class="ib" href="#settings" aria-label="Settings">${ic('gear')}</a></div>`;

function brier(p, o) { return (p / 100 - o) ** 2; }
function callCard(f, opts = {}) {
  if (!f) return '';
  const mine = calls[f.id];
  const resolved = f.outcome === 0 || f.outcome === 1;
  let body;
  if (resolved) {
    const res = f.outcome ? 'It happened.' : 'It did not happen.';
    const mm = Math.round((1 - brier(f.p, f.outcome)) * 100);
    const you = mine == null ? null : Math.round((1 - brier(mine, f.outcome)) * 100);
    body = `<p style="margin:6px 0"><b>${res}</b> Resolved ${esc(f.resolved || '')}</p><div class="k">Modern Machiavelli scored ${mm} points${you == null ? '' : `, you scored <b style="color:var(--acc)">${you}</b>`} (100 is a perfect call).</div>`;
  } else {
    body = `<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:8px"><span class="k">Modern Machiavelli</span><b>${f.p}%</b></div><div class="bar"><i style="width:${f.p}%"></i></div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:12px"><label class="k" for="call-${esc(f.id)}">Your call</label><b class="big" id="cv-${esc(f.id)}" style="color:var(--acc)">${mine == null ? '–' : mine + '%'}</b></div>
      <input type="range" min="0" max="100" step="5" value="${mine ?? 50}" id="call-${esc(f.id)}" data-call="${esc(f.id)}" aria-label="Your probability for this forecast">
      <div class="k">${mine == null ? 'Slide to make your call. You get scored when it resolves.' : 'Saved. You can change it until the deadline.'} Due ${esc(f.dueText || f.due || 'tbc')}.</div>`;
  }
  return `<div class="card call" style="${opts.flat ? '' : 'margin-top:12px'}"><div class="k" style="color:var(--acc);font-weight:600">${resolved ? 'Resolved forecast' : 'Make your call'}</div><b style="display:block;margin-top:4px;line-height:1.35">${esc(f.q)}?</b>${body}
    ${opts.link && paperById(f.paper) ? `<a class="k" href="#p-${esc(f.paper)}" style="display:inline-block;margin-top:8px;color:var(--acc)">From the ${esc(dm(f.paper))} briefing ›</a>` : ''}</div>`;
}

/* ---------- map ---------- */
function mapSvg(vb, opts = {}) {
  const paths = D.world.c.map(([d, bl, iso, name]) => `<path class="${opts.flat || !bl ? '' : 'bl-' + bl}${iso && !opts.flat ? ' cf' : ''}" d="${d}" data-n="${esc(name)}" data-b="${bl}"${iso ? ` data-iso="${iso}"` : ''}/>`).join('');
  return `<svg class="map" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(opts.label || 'World map')}">${paths}${opts.extra || ''}</svg>`;
}
const BLOC = {b:'BRICS', s:'SCO', a:'Alliance of Sahel States (military governments)', n:'NATO', '':'Not in these blocs'};
const legend = () => `<div class="lg"><span><i style="background:var(--acc)"></i>BRICS</span><span><i style="background:var(--al-s)"></i>SCO only</span><span><i style="background:var(--al-a)"></i>Sahel juntas</span><span><i style="background:var(--al-n)"></i>NATO</span><span><i style="background:transparent;border:1.5px solid var(--ink)"></i>Country file</span></div>`;

/* ---------- views ---------- */
function vHome() {
  const p = D.papers[0];
  if (!p) return header('Modern Machiavelli', {banner: true}) + '<div class="wrap empty">No briefings yet. The first arrives on Wednesday.</div>';
  const isNew = !read[p.id];
  const nextFc = D.forecasts.filter(f => f.outcome == null && f.due && f.due >= today()).sort((a, b) => a.due.localeCompare(b.due))[0];
  const c = (p.countries || []).map(country).find(Boolean);
  const topic = D.news.topics.find(t => follow.includes(t.id) && t.items.length) || D.news.topics.find(t => t.items.length);
  const fc = fcById(p.forecast);
  return header('Modern Machiavelli', {banner: true}) + `<div class="wrap">
    <div class="k" style="margin:2px 0 10px">Latest briefing · ${esc(dmy(p.date))}</div>
    <span class="ftab">FILE ${String(D.papers.length).padStart(2, '0')}${c ? ' · ' + esc(c.name.toUpperCase()) : ''}</span>
    <div class="card file">${isNew ? '<span class="stamp">NEW</span>' : ''}
      <h2 class="title">${inline(p.title.split(':')[0])}</h2>
      <div class="bluf"><b>Bottom line up front</b><p>${esc(p.summary.bluf || plain(p.summary.bluf))}</p></div>
      <div class="btns"><a class="btn p" href="#p-${p.id}" data-tab="full">Read · ${mins(p.words)}</a><a class="btn" href="#p-${p.id}" data-tab="summary">2-min</a><button class="btn" data-listen="${p.id}" aria-label="Listen to the 2-minute summary">${ic('play')}</button></div>
    </div>
    ${fc && calls[fc.id] == null ? callCard(fc) : ''}
    <div class="lbl">ALSO IN TODAY'S BRIEFING</div>
    ${nextFc ? `<a class="row" href="#forecasts"><span class="t"><span class="k">Next forecast due · ${esc(nextFc.dueText)}</span><b>${esc(nextFc.q)}</b></span><b style="color:var(--acc)">${nextFc.p}%</b></a>` : ''}
    ${c ? `<a class="row" href="#c-${c.iso}"><span class="t"><span class="k">Country file</span><b>${esc(c.name)}: ${c.papers.length} briefings, ${c.forecasts.length} open forecast${c.forecasts.length === 1 ? '' : 's'}</b></span><span class="chev">›</span></a>` : ''}
    ${topic ? `<a class="row" href="#news" data-topic="${topic.id}"><span class="t"><span class="k">News</span><b>${topic.items.length} free articles on ${esc(topic.name)}</b></span><span class="chev">›</span></a>` : ''}
    <a class="row" href="#briefings"><span class="t"><span class="k">Archive</span><b>All ${D.papers.length} briefings</b></span><span class="chev">›</span></a>
    <p class="k" style="margin:18px 0">New briefings every Wednesday and Sunday.</p></div>`;
}

function vBriefings() {
  let list = D.papers;
  if (briefTag !== 'All') list = list.filter(p => (p.tags || []).includes(briefTag) || p.region === briefTag);
  const q = ($('#q')?.value || '').toLowerCase();
  if (q) list = list.filter(p => (p.title + ' ' + p.summary.bluf + ' ' + p.region + ' ' + p.body).toLowerCase().includes(q));
  const listen = briefSeg === 'listen';
  return header('Briefings') + `<div class="wrap">
    <div class="seg" role="group" aria-label="Read or listen"><button data-seg="read" aria-pressed="${!listen}">Read</button><button data-seg="listen" aria-pressed="${listen}">Listen</button></div>
    ${listen ? vListen() : `
    <input type="search" id="q" placeholder="Search briefings, countries, people" value="${esc($('#q')?.value || '')}" aria-label="Search briefings">
    <div class="pills">${['All', 'Geopolitics', 'Money', 'Forecasts', 'Africa', 'Middle East', 'Europe', 'Asia'].map(t => `<button class="pill" data-btag="${t}" aria-pressed="${t === briefTag}">${t}</button>`).join('')}</div>
    <div id="blist">${list.length ? list.map(p => `<a class="row" href="#p-${p.id}" style="align-items:flex-start"><span style="width:50px;flex:none;font:700 14px/1.3 var(--fl);color:var(--acc)">${esc(dm(p.date))}</span><span class="t"><b>${inline(p.title.split(':')[0])}</b><span class="k" style="display:block;margin-top:3px">${esc(p.summary.bluf || '').slice(0, 120)}…</span><span class="k" style="display:block;margin-top:4px">${esc([p.region, mins(p.words), read[p.id] ? 'Read ✓' : ''].filter(Boolean).join(' · '))}</span></span></a>`).join('') : '<p class="empty">No briefings match.</p>'}</div>`}
    <div style="height:16px"></div></div>`;
}

function vListen() {
  return `<div class="lbl">NARRATED BRIEFINGS · 2-MINUTE SUMMARIES</div>
    ${D.papers.map(p => `<div class="row"><button class="ib" data-listen="${p.id}" aria-label="Play summary of ${esc(plain(p.title))}" style="background:var(--acc);color:var(--on);border-radius:50%">${ic('play')}</button><span class="t"><b>${inline(p.title.split(':')[0])}</b><span class="k">${esc(dm(p.date))} · about 2 min</span></span></div>`).join('')}
    <div class="lbl">PODCAST · RED LINES, FAULT LINES, AND FRONT LINES</div>
    <audio id="pod" controls preload="none" hidden></audio>
    ${D.podcast.map(e => `<button class="row" data-ep="${e.n}"><b style="width:28px;flex:none;color:var(--acc);font-family:var(--fl)">${e.n}</b><span class="t">${esc(e.t)}<span class="k" style="display:block">${esc(dm(e.d))} 2025${e.len ? ' · ' + esc(e.len) : ''}</span></span>${ic('play').replace('<svg', '<svg style="width:18px;height:18px;color:var(--acc)"')}</button>`).join('')}`;
}

function decorate(html) {
  return html.replace(/\((VF|CR|AA|AI|H)((?:[;,]| that| for| on)[^()<]*)?\)/g, (m, t, rest) => `<span class="ev ${t}" title="${TAGS[t]}">${t}${rest || ''}</span>`)
    .replace(/\[(\d{1,3})\]/g, '<a class="cite" data-n="$1" href="#src" role="button">[$1]</a>');
}
function linkGlossary(root) {
  const terms = Object.keys(D.glossary).sort((a, b) => b.length - a.length);
  const used = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => n.parentElement.closest('a,h2,h3,.ev,.gl,.srcs') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    for (const term of terms) {
      if (used.has(term)) continue;
      const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`, term === term.toUpperCase() ? '' : 'i');
      const m = node.nodeValue.match(re);
      if (!m) continue;
      used.add(term);
      const span = document.createElement('span'); span.className = 'gl'; span.dataset.term = term; span.tabIndex = 0; span.setAttribute('role', 'button');
      const after = node.splitText(m.index); after.nodeValue = after.nodeValue.slice(m[0].length);
      span.textContent = m[0]; node.parentNode.insertBefore(span, after);
      break;
    }
  }
}

function vPaper(id) {
  const p = paperById(id);
  if (!p) return header('Not found', {back: '#briefings'}) + '<div class="wrap empty">That briefing could not be found.</div>';
  const [main, ...rest] = p.body.split(/\n(?=## Sources)/);
  const sum = p.summary || {};
  const fc = fcById(p.forecast);
  return `<div class="rbar"><div class="wrap top"><a class="ib" href="#briefings" aria-label="Back to briefings">${ic('back')}</a><span class="tt">${esc(plain(p.title.split(':')[0]))}</span>
    <button class="ib" data-listen="${p.id}" aria-label="Listen to the 2-minute summary">${ic('play')}</button><button class="ib" id="share" aria-label="Share this briefing">${ic('share')}</button>
    <button class="ib" id="smaller" aria-label="Smaller text">A−</button><button class="ib" id="bigger" aria-label="Larger text">A+</button></div><div class="prog" id="prog"></div></div>
    <div class="wrap" style="padding-top:14px"><div class="k">${esc(dmy(p.date))} · ${mins(p.words)} read${p.region ? ' · ' + esc(p.region) : ''}</div>
    <h1 class="ptitle">${inline(p.title)}</h1>
    ${p.quote ? `<p class="quote">${inline(p.quote)}</p><p class="qby">${inline(p.quoteBy)}</p>` : ''}
    ${p.note || sum.note ? `<p class="card" style="border-left:3px solid var(--r);font-size:15px">${esc(p.note || sum.note)}</p>` : ''}
    <div class="seg" role="group" aria-label="Summary or full briefing"><button data-ptab="summary" aria-pressed="${paperTab === 'summary'}">2-minute summary</button><button data-ptab="full" aria-pressed="${paperTab === 'full'}">Full briefing</button></div>
    ${paperTab === 'summary' ? `
      <div class="card bluf"><b>Bottom line up front</b><p style="margin:0">${esc(sum.bluf || plain(p.summary))}</p></div>
      ${sum.points?.length ? `<div class="lbl">KEY POINTS</div><ol class="pts">${sum.points.map(t => `<li><span>${esc(t)}</span></li>`).join('')}</ol>` : ''}
      ${sum.watch ? `<div class="lbl">WHAT TO WATCH</div><p style="margin:0">${esc(sum.watch)}</p>` : ''}
      ${callCard(fc)}
      <div class="btns" style="margin:18px 0"><button class="btn p" data-ptab="full">Read the full briefing · ${mins(p.words)}</button></div>`
    : `<div class="prose" id="prose">${decorate(DOMPurify.sanitize(marked.parse(main)))}<div class="srcs" id="srcs">${rest.length ? DOMPurify.sanitize(marked.parse(rest.join('\n'))) : ''}</div></div>
      ${callCard(fc)}`}
    ${(() => { const i = D.papers.indexOf(p), older = D.papers[i + 1], newer = D.papers[i - 1];
      return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:24px 0">${older ? `<a class="card" href="#p-${older.id}" style="text-decoration:none;color:var(--ink)"><span class="k">‹ Previous</span><b style="display:block">${inline(older.title.split(':')[0])}</b></a>` : '<span></span>'}${newer ? `<a class="card" href="#p-${newer.id}" style="text-decoration:none;color:var(--ink);text-align:right"><span class="k">Next ›</span><b style="display:block">${inline(newer.title.split(':')[0])}</b></a>` : ''}</div>`; })()}
    </div>`;
}

// Automatic headlines for any topic, from a fixed list of free-to-read outlets, via the GDELT news search.
const FREE = ['aljazeera.com', 'apnews.com', 'bbc.com', 'bbc.co.uk', 'theguardian.com', 'france24.com', 'dw.com', 'npr.org', 'euronews.com', 'rferl.org', 'voanews.com', 'theconversation.com', 'crisisgroup.org', 'eurasiareview.com', 'newarab.com', 'middleeasteye.net', 'therecord.media', 'coindesk.com', '38north.org', 'news.un.org'];
const OUTLET = {'aljazeera.com': 'Al Jazeera', 'apnews.com': 'AP', 'bbc.com': 'BBC', 'bbc.co.uk': 'BBC', 'theguardian.com': 'The Guardian', 'france24.com': 'France 24', 'dw.com': 'DW', 'npr.org': 'NPR', 'euronews.com': 'Euronews', 'rferl.org': 'RFE/RL', 'voanews.com': 'VOA', 'theconversation.com': 'The Conversation', 'crisisgroup.org': 'Crisis Group', 'eurasiareview.com': 'Eurasia Review', 'newarab.com': 'The New Arab', 'middleeasteye.net': 'Middle East Eye', 'therecord.media': 'The Record', 'coindesk.com': 'CoinDesk', '38north.org': '38 North', 'news.un.org': 'UN News'};
let myTopics = store.get('mytopics', []), newsCache = {}, newsBusy = null, newsNext = 0;
const topicKey = t => 'my:' + t.toLowerCase();
// Headlines on a topic: first from data/autonews.json (collected every 6 hours from free outlets by tools/fetch_news.py),
// then, if that finds nothing, a live GDELT search limited to the same kind of free outlets.
let autoNews = null;
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
async function fetchTopic(name) {
  const words = norm(name).replace(/["()]/g, ' ').split(/\s+/).filter(w => w.length > 1);
  if (!words.length) { newsCache[name] = {at: Date.now(), items: [], err: 'Use a longer word for this topic.'}; return; }
  try { if (!autoNews) { const r = await fetch('data/autonews.json', {cache: 'no-cache'}); autoNews = r.ok ? (await r.json()).items || [] : []; } } catch { autoNews = []; }
  const hit = it => { const t = ' ' + norm(it.h + ' ' + it.s).replace(/[^a-z0-9]+/g, ' ') + ' '; return words.every(w => t.includes(' ' + w.replace(/[^a-z0-9]+/g, ' ').trim())); };
  const local = autoNews.filter(hit).slice(0, 30);
  if (local.length) { newsCache[name] = {at: Date.now(), items: local}; return; }
  const q = `${words.filter(w => w.length > 2).join(' ') || name} (${FREE.map(d => 'domainis:' + d).join(' OR ')}) sourcelang:english`;
  const url = 'https://api.gdeltproject.org/api/v2/doc/doc?' + new URLSearchParams({query: q, mode: 'artlist', format: 'json', maxrecords: '30', sort: 'datedesc', timespan: '1month'});
  const wait = newsNext - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait));   // the service allows one search every 5 seconds
  newsNext = Date.now() + 5500;
  try {
    const r = await fetch(url); if (!r.ok) throw new Error(r.status);
    const txt = await r.text(); const j = txt.trim().startsWith('{') ? JSON.parse(txt) : {articles: []};
    const seen = new Set();
    const items = (j.articles || []).filter(x => /^https?:\/\//.test(x.url) && FREE.some(d => x.domain === d || x.domain?.endsWith('.' + d)))
      .filter(x => { const k = x.title.toLowerCase().slice(0, 60); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 15)
      .map(x => ({src: OUTLET[FREE.find(d => x.domain === d || x.domain.endsWith('.' + d))] || x.domain, d: `${x.seendate.slice(0, 4)}-${x.seendate.slice(4, 6)}-${x.seendate.slice(6, 8)}`, h: x.title, u: x.url}));
    newsCache[name] = {at: Date.now(), items};
  } catch { newsCache[name] = {at: Date.now(), items: []}; }
}
function ensureTopic(name) {
  const c = newsCache[name];
  if ((c && Date.now() - c.at < (c.err ? 60e3 : 3600e3)) || newsBusy === name) return;   // retry a failed search after a minute
  newsBusy = name;
  fetchTopic(name).finally(() => { newsBusy = null; if (route()[0] === 'news') render(true); });
}
const autoRow = n => `<a class="row" href="${esc(/^https:\/\//.test(n.u) ? n.u : '#news')}" target="_blank" rel="noopener" style="display:block;text-decoration:none;color:inherit"><span class="k">${esc(n.src)} · ${esc(dm(n.d))}</span><b style="display:block;margin-top:3px">${esc(n.h)}</b>${n.s ? `<span style="display:block;color:var(--mute);font-size:15px;margin-top:2px">${esc(n.s)}</span>` : ''}<span style="font-size:14px;font-weight:600;color:var(--acc)">Open original ↗</span></a>`;

function vNews() {
  const mine = [...D.news.topics.filter(t => follow.includes(t.id)), ...myTopics.map(t => ({id: topicKey(t), name: t, own: true, items: []}))];
  const topics = mine.length ? mine : D.news.topics;
  const cur = topics.find(t => t.id === newsTopic) || topics[0];
  if (cur) ensureTopic(cur.name);
  const auto = cur && newsCache[cur.name];
  const autoHtml = !auto ? '<p class="empty">Finding headlines…</p>'
    : auto.err ? `<p class="empty">${esc(auto.err)}</p>`
    : auto.items.length ? auto.items.map(autoRow).join('')
    : `<p class="empty">No recent headlines on ${esc(cur.name)} from free outlets. Try a shorter or broader topic, such as one country or one name.</p>`;
  return header('News') + `<div class="wrap"><p class="sub">Other outlets' reporting on topics you follow, from free-to-read sources only. Add any topic you like.</p>
    <div class="pills">${topics.map(t => `<button class="pill" data-topic="${esc(t.id)}" aria-pressed="${t === cur}">${esc(t.name)}</button>`).join('')}<button class="pill" id="add-topic">+ Add topic</button><button class="pill" id="edit-topics">Edit</button></div>
    ${cur && cur.items.length ? `<div class="lbl">PICKED FOR YOU</div>` + cur.items.map(n => `<div class="row" style="display:block"><span class="k">${esc(n.src)} · ${esc(dm(n.d))}</span><b style="margin:3px 0">${esc(n.h)}</b><span style="color:var(--mute);font-size:15px">${esc(n.s)}</span><br><a href="${esc(n.u)}" target="_blank" rel="noopener" style="font-size:14px;font-weight:600">Open original ↗</a></div>`).join('') + '<div class="lbl">LATEST HEADLINES</div>' : ''}
    ${cur ? autoHtml : ''}
    ${cur?.own ? `<button class="btn" data-untopic="${esc(cur.name)}" style="margin-top:14px">Stop following ${esc(cur.name)}</button>` : ''}
    <p class="k" style="margin:16px 0">Latest headlines come from free-to-read outlets only, such as Al Jazeera, BBC, The Guardian, DW and France 24, refreshed every 6 hours. Each links to the original article.</p></div>`;
}
function addTopicSheet() {
  const s = sheet(`<h3>Follow a topic</h3><p class="k" style="margin-top:-6px">A country, a conflict, a company, a person in the news. Short topics find the most, for example "Taiwan", "Wagner" or "Lazarus hackers".</p>
    <form id="topic-form"><input type="text" id="topic-in" maxlength="40" placeholder="Type a topic" autocomplete="off" style="margin:6px 0 12px"><button class="btn p" type="submit" style="width:100%">Follow</button></form>`);
  const inp = s.querySelector('#topic-in'); setTimeout(() => inp.focus(), 50);
  s.querySelector('#topic-form').addEventListener('submit', ev => {
    ev.preventDefault();
    const t = inp.value.trim().replace(/\s+/g, ' ');
    if (!t) return;
    if (!myTopics.some(x => x.toLowerCase() === t.toLowerCase())) { myTopics = [...myTopics, t]; store.set('mytopics', myTopics); }
    newsTopic = topicKey(t); closeSheet();
    if (route()[0] === 'news') render(); else location.hash = '#news';
  });
}

function vExplore() {
  const tools = [['#map', 'globe', 'World map', 'Who is allied with whom, and every country we keep a file on'], ['#countries', 'folder', 'Country files', 'One page per country: timeline, open forecasts, briefings, what to watch'], ['#trails', 'money', 'Money trails', 'How money and goods move around sanctions'], ['#sanctions', 'ban', 'Sanctions tracker', 'Who has been sanctioned, by whom, and why'], ['#fleet', 'ship', 'Shadow fleet tracker', "Russia's tankers: the route they sail and every boarding"], ['#forecasts', 'move', 'Forecasts', 'What we expect next. Make your own call and get scored']];
  return header('Explore') + `<div class="wrap"><p class="sub">Tools for seeing how power works, built from the briefings.</p>
    ${tools.map(([h, i, t, d]) => `<a class="card tool" href="${h}"><span class="ic">${ic(i)}</span><span style="flex:1"><b style="display:block">${t}</b><span class="k">${d}</span></span><span class="chev">›</span></a>`).join('')}</div>`;
}

function vMap() {
  return header('World map', {back: '#explore'}) + `<div class="wrap"><p class="sub">Countries coloured by alliance. Tap an outlined country to open its file, or any country to see its bloc.</p>
    <div class="pills"><button class="pill" id="wz" aria-pressed="${!worldAll}">Europe, Africa and Asia</button><button class="pill" id="ww" aria-pressed="${worldAll}">Whole world</button></div>
    ${mapSvg(worldAll ? '0 0 1000 520' : '400 30 470 350', {label: 'World map coloured by alliance bloc'})}
    ${legend()}
    <div class="lbl">COUNTRY FILES</div>${countryRows()}</div>`;
}
const countryRows = () => D.countries.map(c => `<a class="row" href="#c-${c.iso}"><span class="t"><b>${esc(c.name)}</b><span class="k">${esc(c.line)}</span></span><span class="k" style="color:var(--acc);white-space:nowrap">${esc(c.bloc)}</span><span class="chev">›</span></a>`).join('');
function vCountries() { return header('Country files', {back: '#explore'}) + `<div class="wrap"><p class="sub">Everything Modern Machiavelli has on each country.</p>${countryRows()}</div>`; }

function vCountry(iso) {
  const c = country(iso);
  if (!c) return header('Not found', {back: '#countries'}) + '<div class="wrap empty">No file for that country yet.</div>';
  const on = follow.includes(c.iso);
  return header('Country file', {back: '#countries'}) + `<div class="wrap">
    <div style="display:flex;align-items:center;gap:10px"><h2 class="pg" style="flex:1">${esc(c.name)}</h2><button class="btn" data-follow="${c.iso}" style="min-height:38px">${on ? 'Following ✓' : 'Follow'}</button></div>
    <div class="k" style="color:var(--acc);font-weight:600">${esc(c.bloc)}</div><p style="margin:8px 0 0">${esc(c.line)}</p>
    <div class="lbl">TIMELINE</div><div class="tl">${c.timeline.map(([d, t, e]) => `<div><span class="k" style="font-weight:600">${esc(d)}</span><br>${esc(t)} ${ev(e)}</div>`).join('')}</div>
    ${c.forecasts.length ? '<div class="lbl">OPEN FORECASTS</div>' + c.forecasts.map(fcById).map(f => callCard(f, {link: true})).join('') : ''}
    <div class="lbl">BRIEFINGS</div>${c.papers.map(paperById).filter(Boolean).map(p => `<a class="row" href="#p-${p.id}"><span class="t"><b>${inline(p.title.split(':')[0])}</b><span class="k">${esc(dm(p.date))}</span></span><span class="chev">›</span></a>`).join('')}
    <div class="lbl">WHAT TO WATCH</div><p style="margin:0 0 20px">${esc(c.watch)} ${ev('AI')}</p></div>`;
}

function routeIran() {
  const P = D.world.pins, [ix, iy] = P.IR, [hx, hy] = P.HORMUZ, [mx, my] = P.MY, sx = 812, sy = 145;
  return `<path d="M${ix} ${iy} Q${hx} ${hy} ${hx + 6} ${hy + 8} T ${mx - 30} ${my - 6} L${mx} ${my}" style="fill:none;stroke:var(--acc);stroke-width:3"/>
    <path d="M${mx} ${my} Q ${mx + 26} ${my - 50} ${sx} ${sy}" style="fill:none;stroke:var(--acc);stroke-width:3"/>
    <path d="M${sx} ${sy} Q ${sx - 70} ${sy - 40} ${ix + 8} ${iy - 6}" style="fill:none;stroke:var(--ink);stroke-width:2;stroke-dasharray:5 4"/>
    ${[[ix, iy], [mx, my], [sx, sy]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" style="fill:var(--acc);stroke:var(--bg);stroke-width:2"/>`).join('')}
    <text x="${ix - 4}" y="${iy + 20}" font-size="12" font-weight="700" style="fill:var(--ink)">Iran</text>
    <text x="${mx - 66}" y="${my + 4}" font-size="11" font-weight="700" style="fill:var(--ink)">Ship-to-ship</text>
    <text x="${sx - 46}" y="${sy - 12}" font-size="11" font-weight="700" style="fill:var(--ink)">Shandong</text>
    <text x="${ix + 40}" y="${iy - 30}" font-size="10" style="fill:var(--ink)">money back</text>`;
}
function vTrails() {
  return header('Money trails', {back: '#explore'}) + `<div class="wrap"><p class="sub">Who pays whom, through which channels, from the briefings. Documented links only.</p>
    ${D.trails.map(t => `<a class="row" href="#t-${t.id}"><span class="t"><b>${esc(t.title)}</b><span class="k">From the ${esc(dm(t.paper))} briefing</span></span><span class="chev">›</span></a>`).join('')}</div>`;
}
function vTrail(id) {
  const t = D.trails.find(x => x.id === id);
  if (!t) return header('Not found', {back: '#trails'}) + '';
  const step = arr => arr.map(([s, e]) => `<li>${esc(s)} ${ev(e)}</li>`).join('');
  return header('Money trail', {back: '#trails'}) + `<div class="wrap"><h2 class="pg">${esc(t.title)}</h2>
    ${t.map ? `<p class="k">Solid line: the goods. Dashed line: the money.</p>${mapSvg('610 115 230 160', {flat: true, extra: routeIran(), label: 'Map of the oil route from Iran to China and the payment back'})}` : ''}
    ${t.goods.length ? `<div class="lbl">THE GOODS</div><ul class="flow">${step(t.goods)}</ul>` : ''}
    <div class="lbl">THE MONEY</div><ul class="flow dash">${step(t.money)}</ul>
    ${t.figure ? `<div class="card" style="margin-top:12px"><div class="k">${esc(t.figure.label)}</div>${t.figure.rows.map(([m, v, l]) => `<div style="display:flex;gap:8px;align-items:center;margin-top:8px"><span style="width:32px">${esc(m)}</span><div class="bar" style="flex:1;height:12px"><i style="width:${v / 20}%"></i></div><span style="width:74px;text-align:right;font-weight:600">${esc(l)}</span></div>`).join('')}<div class="k" style="margin-top:8px">${esc(t.figure.source)} ${ev(t.figure.tag)}</div></div>` : ''}
    ${t.note ? `<p class="k" style="margin-top:14px">${esc(t.note)}</p>` : ''}
    <a class="btn" href="#p-${t.paper}" style="margin:16px 0">Read the briefing</a></div>`;
}

function vFleet() {
  const P = D.world.pins, pt = n => P[n].join(' ');
  const route = `<path d="M${pt('PRIM')} L${pt('GOF')} Q 540 74 ${pt('DKS')} Q 510 84 ${pt('CHAN')} Q 488 120 ${pt('GIB')} Q 520 150 ${pt('MED')} Q 570 150 ${pt('SUEZ')} L ${pt('RED')}" style="fill:none;stroke:var(--acc);stroke-width:2.5;stroke-dasharray:6 4"/>`
    + [['GOF', 'Kiwala', -40, -7], ['FR', 'Boracay', 7, 3], ['MED', 'Sun, MIDAG', -22, 16]].map(([n, l, dx, dy]) => `<circle cx="${P[n][0]}" cy="${P[n][1]}" r="4.5" style="fill:var(--ink);stroke:var(--bg);stroke-width:1.5"/><text x="${P[n][0] + dx}" y="${P[n][1] + dy}" font-size="8" font-weight="700" style="fill:var(--ink)">${l}</text>`).join('');
  return header('Shadow fleet tracker', {back: '#explore'}) + `<div class="wrap"><p class="sub">The typical export route from Russia's Baltic ports, and where European forces have boarded tankers. The route is schematic.</p>
    ${mapSvg('458 52 172 143', {flat: true, extra: route, label: 'Map of the shadow fleet route with boardings marked'})}
    <div class="lbl">BOARDINGS</div>${D.fleet.boardings.map(([d, t, e]) => `<div class="row" style="align-items:flex-start"><b style="width:92px;flex:none">${esc(d)}</b><span class="t">${esc(t)} ${ev(e)}</span></div>`).join('')}
    <a class="btn" href="#p-${D.fleet.paper}" style="margin:16px 0">Read the briefing</a></div>`;
}

function vSanctions() {
  const items = D.sanctions.items.filter(i => sanctFilter === 'All' || i[4].includes(sanctFilter));
  return header('Sanctions tracker', {back: '#explore'}) + `<div class="wrap"><p class="sub">Designations covered in the briefings, newest first.</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${D.sanctions.stats.map(([n, l]) => `<div class="card" style="padding:12px"><b class="big">${esc(n)}</b><div class="k">${esc(l)}</div></div>`).join('')}</div>
    <div class="pills">${['All', 'Iran', 'Russia'].map(t => `<button class="pill" data-sf="${t}" aria-pressed="${t === sanctFilter}">${t}</button>`).join('')}</div>
    ${items.map(([d, w, t, e, tag]) => `<div class="row" style="display:block"><span class="k">${esc(d)} · ${esc(w)} · ${esc(tag)}</span><div style="margin-top:3px">${esc(t)} ${ev(e)}</div></div>`).join('')}</div>`;
}

function score() {
  const res = D.forecasts.filter(f => (f.outcome === 0 || f.outcome === 1) && calls[f.id] != null);
  if (!res.length) return null;
  return Math.round(res.reduce((s, f) => s + (1 - brier(calls[f.id], f.outcome)) * 100, 0) / res.length);
}
function vForecasts() {
  const open = D.forecasts.filter(f => f.outcome == null).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
  const done = D.forecasts.filter(f => f.outcome != null);
  const made = Object.keys(calls).filter(id => fcById(id)).length, sc = score();
  return header('Forecasts', {back: '#explore'}) + `<div class="wrap"><p class="sub">What Modern Machiavelli expects next, with odds and a deadline. Make your own call on each one; when it resolves, you both get scored.</p>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${[[open.length, 'Open'], [made, 'Your calls'], [sc == null ? '–' : sc, 'Your score']].map(([n, l]) => `<div class="card" style="padding:12px"><b class="big">${n}</b><div class="k">${l}</div></div>`).join('')}</div>
    ${open.map(f => callCard(f, {link: true})).join('')}
    ${done.length ? '<div class="lbl">RESOLVED</div>' + done.map(f => callCard(f, {link: true})).join('') : ''}
    <div class="lbl">LEADERBOARD</div><div id="board">${backend() ? '<p class="k">Loading…</p>' : '<div class="card"><b>Friends leaderboard</b><p class="k" style="margin:4px 0 0">Switches on when the app goes online with its free backend. Your calls are already saved on this phone and will count.</p></div>'}</div>
    <p class="k" style="margin:16px 0">Scoring: 100 is a perfect call, 75 is what you get for always saying 50%, and confident wrong calls score lowest (a Brier score).</p></div>`;
}

function vMe() {
  const name = store.get('name', '');
  const made = Object.keys(calls).filter(id => fcById(id)).length;
  return header('My file') + `<div class="wrap">
    <label class="k" for="name">Your name on the leaderboard</label><input type="text" id="name" value="${esc(name)}" placeholder="For example, Niccolò" maxlength="30" style="margin:6px 0 4px">
    <div class="lbl">FOLLOWING</div><p class="k" style="margin:-4px 0 8px">Countries and news topics you follow. Alerts and the News tab use these.</p>
    <div class="pills">${D.countries.map(c => `<button class="pill" data-follow="${c.iso}" aria-pressed="${follow.includes(c.iso)}">${esc(c.name)}</button>`).join('')}</div>
    <div class="pills">${D.news.topics.map(t => `<button class="pill" data-follow="${t.id}" aria-pressed="${follow.includes(t.id)}">${esc(t.name)}</button>`).join('')}${myTopics.map(t => `<button class="pill" data-untopic="${esc(t)}" aria-pressed="true" aria-label="Stop following ${esc(t)}">${esc(t)} ✕</button>`).join('')}<button class="pill" id="add-topic">+ Add topic</button></div>
    <div class="lbl">YOUR CALLS</div><a class="row" href="#forecasts"><span class="t"><b>${made} of ${D.forecasts.length} forecasts called</b><span class="k">Score: ${score() ?? 'appears once a forecast resolves'}</span></span><span class="chev">›</span></a>
    <div class="lbl">APP</div>
    <a class="row" href="#settings"><span class="t"><b>Settings and themes</b><span class="k">12 themes, text size, alerts</span></span><span class="chev">›</span></a>
    <button class="row" id="about"><span class="t"><b>About Modern Machiavelli</b><span class="k">What this is and how the briefings are made</span></span><span class="chev">›</span></button>
    ${installRow()}</div>`;
}
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const installRow = () => standalone() ? '' : `<button class="row" id="install-row"><span class="t"><b>Install the app</b><span class="k">${deferredInstall ? 'Add Modern Machiavelli to your home screen' : 'How to add it to your home screen'}</span></span><span class="chev">›</span></button>`;

function vSettings() {
  const alertsOn = store.get('alerts', false);
  return header('Settings', {back: '#me'}) + `<div class="wrap">
    <div class="lbl">THEME</div><div class="tgrid">${THEMES.map((t, i) => `<button data-theme="${i}" aria-pressed="${i === theme}"><span class="sw">${[t.v.bg, t.v.ink, t.v.acc].map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${t.name}</b><span class="k">${t.note}</span></button>`).join('')}</div>
    <div class="lbl">READING AND ALERTS</div>
    <label class="tog"><span>New briefing alerts (Wednesday and Sunday, 8:00 Amsterdam time)</span><input type="checkbox" id="alerts" ${alertsOn ? 'checked' : ''}></label>
    <label class="tog"><span>Show evidence tags</span><input type="checkbox" id="tags" ${store.get('tags', true) ? 'checked' : ''}></label>
    <div class="tog"><span>Text size</span><button class="btn" id="smaller" style="min-height:38px" aria-label="Smaller text">A−</button><b style="width:28px;text-align:center">${fs}</b><button class="btn" id="bigger" style="min-height:38px" aria-label="Larger text">A+</button></div>
    ${installRow()}
    <div class="lbl">ABOUT</div>
    <div class="card"><b>Modern Machiavelli</b><p class="k" style="margin:2px 0 10px">See the board. Follow the money. Anticipate the move.</p>
    <p style="margin:0 0 10px"><b>How these briefings are made.</b> Each briefing is researched and drafted with AI assistance (Claude), following the Modern Machiavelli research method and a realist reading of international politics. Every factual claim links to a numbered source and carries an evidence tag, so you can see what is established and what is argued.</p>
    <p class="k" style="margin:0">${Object.entries(TAGS).map(([k, v]) => `${ev(k)} ${v.toLowerCase()}`).join(' · ')}</p></div>
    <button class="btn" id="replay" style="margin:16px 0">Show the welcome again</button></div>`;
}

/* ---------- onboarding / about ---------- */
const OB = [
  ['Welcome to Modern Machiavelli', 'Short briefings on how power really works: geopolitics, sanctions, illicit money and the incentives behind them. A new one lands every Wednesday and Sunday.'],
  ['Five tabs, one job each', '<b>Home</b> has the newest briefing. <b>Briefings</b> holds everything we publish, to read or listen to. <b>News</b> collects free articles on your topics. <b>Explore</b> has the tools: map, country files, money trails, sanctions, shadow fleet and forecasts. <b>My file</b> is yours.'],
  ['Know what is proven', 'Every claim carries a tag: ' + Object.entries(TAGS).map(([k, v]) => `${ev(k)} ${v.toLowerCase()}`).join(', ') + '. Tap a [number] to see its source, and a dotted word for a quick definition.'],
  ['Make your call', 'Each briefing ends with a forecast. Make your own call, and when it resolves you are scored against Modern Machiavelli and your friends. Pick a theme in Settings to make the app your own.']
];
function onboarding(i = 0) {
  $('#ob')?.remove();
  const o = document.createElement('div'); o.className = 'ob'; o.id = 'ob'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Welcome');
  o.innerHTML = `<div class="in"><span class="logo" style="font-size:40px">♞&#xFE0E;</span><div class="k" style="margin-top:8px">${i + 1} of ${OB.length}</div><h2>${OB[i][0]}</h2><p>${OB[i][1]}</p></div>
    <div class="dots">${OB.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="btns"><button class="btn" id="ob-skip">Skip</button><button class="btn p" id="ob-next">${i < OB.length - 1 ? 'Next' : 'Start reading'}</button></div>`;
  document.body.appendChild(o);
  const done = () => { store.set('onboarded', true); o.remove(); };
  o.querySelector('#ob-skip').onclick = done;
  o.querySelector('#ob-next').onclick = () => i < OB.length - 1 ? onboarding(i + 1) : done();
  o.querySelector('#ob-next').focus();
}

/* ---------- audio (2-minute summary, read aloud) ---------- */
let speaking = null;
function listen(id) {
  const p = paperById(id);
  if (!('speechSynthesis' in window)) return toast('Audio is not available in this browser.');
  if (speaking === id) { speechSynthesis.cancel(); speaking = null; return render(); }
  speechSynthesis.cancel();
  const s = p.summary || {};
  const text = `${plain(p.title)}. Bottom line up front. ${s.bluf || ''} Key points. ${(s.points || []).join(' ')} What to watch. ${s.watch || ''}`;
  const u = new SpeechSynthesisUtterance(text);
  const v = speechSynthesis.getVoices(); u.voice = v.find(x => /en-GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null;
  u.rate = 0.98; u.onend = u.onerror = () => { if (speaking === id) { speaking = null; render(); } };
  speaking = id; speechSynthesis.speak(u); render(); toast('Playing the 2-minute summary');
}

/* ---------- share ---------- */
function shareLink(p) { return location.href.split('#')[0] + '#p-' + p.id; }
async function shareCard(p) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d'), cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  x.fillStyle = v('--bg'); x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = v('--acc'); x.fillRect(0, 0, 1080, 70);
  x.fillStyle = v('--on'); x.font = '600 30px monospace'; x.textAlign = 'center'; x.fillText('OPEN-SOURCE BRIEFING', 540, 46);
  x.textAlign = 'left'; x.fillStyle = v('--mute'); x.font = '500 34px sans-serif'; x.fillText('Modern Machiavelli · ' + dmy(p.date), 80, 170);
  const wrap = (text, font, lh, y, max, color) => { x.font = font; x.fillStyle = color; let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > 920 && line) { x.fillText(line, 80, y); y += lh; line = w; if (--max === 0) return y; } else line = t; } x.fillText(line, 80, y); return y + lh; };
  let y = wrap(plain(p.title.split(':')[0]), '700 84px Georgia, serif', 96, 290, 4, v('--ink'));
  x.fillStyle = v('--acc'); x.font = '600 32px monospace'; x.fillText('BOTTOM LINE UP FRONT', 80, y + 40);
  wrap(p.summary.bluf || '', '400 42px sans-serif', 60, y + 110, 9, v('--ink'));
  x.strokeStyle = v('--acc'); x.lineWidth = 6; x.save(); x.translate(820, 1230); x.rotate(-0.05); x.strokeRect(-150, -50, 300, 90); x.fillStyle = v('--acc'); x.font = '700 40px monospace'; x.textAlign = 'center'; x.fillText('READ IT', 0, 10); x.restore();
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'modern-machiavelli.png', {type: 'image/png'});
  if (navigator.canShare?.({files: [file]})) { try { await navigator.share({files: [file], title: plain(p.title), text: shareLink(p)}); return; } catch {} }
  sheet(`<h3>Share as image</h3><p class="k">Press and hold the image to save or share it.</p><img src="${URL.createObjectURL(blob)}" alt="Share card for ${esc(plain(p.title))}" style="width:100%;border-radius:8px;border:1px solid var(--line)">`);
}
function shareSheet(p) {
  const s = sheet(`<h3>Share this briefing</h3><p class="k" style="margin:0 0 12px">${esc(plain(p.title))}</p><div class="btns"><button class="btn p" id="sh-link">${ic('share')} Share link</button><button class="btn" id="sh-img">Share as image</button></div>`);
  s.querySelector('#sh-link').onclick = async () => {
    const url = shareLink(p);
    if (navigator.share) { try { await navigator.share({title: plain(p.title), text: p.summary.bluf, url}); closeSheet(); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast('Link copied'); closeSheet(); } catch { s.insertAdjacentHTML('beforeend', `<p style="word-break:break-all;margin-top:12px">${esc(url)}</p>`); }
  };
  s.querySelector('#sh-img').onclick = () => shareCard(p);
}

/* ---------- install ---------- */
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; render(); });
addEventListener('appinstalled', () => { deferredInstall = null; toast('Installed. Find Modern Machiavelli on your home screen.'); render(); });
async function install() {
  if (deferredInstall) { deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch {} deferredInstall = null; render(); return; }
  sheet(`<h3>Add to your home screen</h3><p><b>Android (Chrome):</b> tap the ⋮ menu at the top right, then <b>Install app</b> or <b>Add to Home screen</b>.</p><p><b>iPhone (Safari):</b> tap the Share button, then <b>Add to Home Screen</b>.</p><p class="k">Installing works once the app is online at its own address.</p>`);
}

/* ---------- router ---------- */
const TAB = {home:'Home', briefings:'Briefings', p:'Briefings', news:'News', explore:'Explore', map:'Explore', countries:'Explore', c:'Explore', trails:'Explore', t:'Explore', fleet:'Explore', sanctions:'Explore', forecasts:'Explore', me:'My file', settings:'My file'};
function route() {
  const h = location.hash.slice(1) || 'home';
  let m;
  if ((m = h.match(/^p-(\d{4}-\d{2}-\d{2})$/))) return ['p', m[1]];
  if ((m = h.match(/^c-([A-Z]{2})$/))) return ['c', m[1]];
  if ((m = h.match(/^t-([a-z0-9-]+)$/))) return ['t', m[1]];
  return [TAB[h] ? h : 'home'];
}
function render(keepScroll) {
  const [r, arg] = route();
  const V = {home: vHome, briefings: vBriefings, p: () => vPaper(arg), news: vNews, explore: vExplore, map: vMap, countries: vCountries, c: () => vCountry(arg), trails: vTrails, t: () => vTrail(arg), fleet: vFleet, sanctions: vSanctions, forecasts: vForecasts, me: vMe, settings: vSettings};
  const y = scrollY;
  $('#main').innerHTML = V[r]();
  document.querySelectorAll('nav.tabs a').forEach(a => a.toggleAttribute('aria-current', false) || (a.dataset.nav === TAB[r] && a.setAttribute('aria-current', 'page')));
  document.querySelectorAll(`[data-listen="${speaking}"]`).forEach(b => b.innerHTML = ic('stop'));
  if (r === 'p' && paperTab === 'full' && $('#prose')) {
    linkGlossary($('#prose'));
    $('#srcs')?.querySelectorAll('ol > li').forEach((li, k) => li.id = 'src-' + (k + 1));
    $('#prose').querySelectorAll('a[href^="http"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
  }
  if (r === 'p') { const p = paperById(arg); document.title = p ? plain(p.title.split(':')[0]) + ' · Modern Machiavelli' : 'Modern Machiavelli'; }
  else document.title = 'Modern Machiavelli';
  if (r === 'forecasts' && backend()) loadBoard();
  window.scrollTo(0, keepScroll ? y : (r === 'p' ? store.get('pos', {})[arg + paperTab] || 0 : 0));
  onScroll();
}
let lastRoute = '';
addEventListener('hashchange', () => { const h = location.hash; if (!h.startsWith('#p-') || h !== lastRoute) { if (!h.startsWith('#p-')) paperTab = 'summary'; } lastRoute = h; closeSheet(); render(); });

let saveT;
function onScroll() {
  const [r, arg] = route();
  if (r !== 'p') return;
  const h = document.documentElement.scrollHeight - innerHeight, f = h > 0 ? Math.min(1, scrollY / h) : 1;
  const pr = $('#prog'); if (pr) pr.style.width = f * 100 + '%';
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const pos = store.get('pos', {}); pos[arg + paperTab] = Math.round(scrollY); store.set('pos', pos);
    if (paperTab === 'full' && f > 0.8 && !read[arg]) { read[arg] = Date.now(); store.set('read', read); }
  }, 300);
}
addEventListener('scroll', onScroll, {passive: true});

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-ptab],[data-seg],[data-btag],[data-topic],[data-follow],[data-theme],[data-sf],[data-listen],[data-ep],.cite,.gl,#add-topic,[data-untopic],#share,#smaller,#bigger,#edit-topics,#about,#install-row,#inst,#replay,#wz,#ww,svg.map path');
  if (!t) return;
  if (t.matches('[data-tab]')) { paperTab = t.dataset.tab; return; }
  if (t.matches('[data-ptab]')) { paperTab = t.dataset.ptab; render(); return; }
  if (t.matches('[data-seg]')) { briefSeg = t.dataset.seg; render(); return; }
  if (t.matches('[data-btag]')) { briefTag = t.dataset.btag; render(true); return; }
  if (t.matches('[data-topic]')) { newsTopic = t.dataset.topic; if (t.matches('button')) render(true); return; }
  if (t.matches('[data-follow]')) { const k = t.dataset.follow; follow = follow.includes(k) ? follow.filter(x => x !== k) : [...follow, k]; store.set('follow', follow); render(true); return; }
  if (t.matches('[data-theme]')) { theme = +t.dataset.theme; store.set('theme', theme); applyTheme(theme); render(true); return; }
  if (t.matches('[data-sf]')) { sanctFilter = t.dataset.sf; render(true); return; }
  if (t.matches('[data-listen]')) { listen(t.dataset.listen); return; }
  if (t.matches('[data-ep]')) { const ep = D.podcast.find(x => x.n === +t.dataset.ep), a = $('#pod'); a.hidden = false; a.src = ep.u; a.play().catch(() => toast('Could not play this episode here.')); toast('Playing #' + ep.n); return; }
  if (t.matches('.cite')) { e.preventDefault(); const li = $('#src-' + t.dataset.n); if (li) sheet(`<div class="k" style="color:var(--acc);font-weight:600">Source ${esc(t.dataset.n)}</div><div class="srcs" style="margin-top:6px">${li.innerHTML}</div>`).querySelectorAll('a').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; }); return; }
  if (t.matches('.gl')) { sheet(`<div class="k" style="color:var(--acc);font-weight:600">Glossary</div><h3 style="text-transform:capitalize">${esc(t.dataset.term)}</h3><p style="margin:0">${esc(D.glossary[t.dataset.term])}</p>`); return; }
  if (t.matches('#add-topic')) { addTopicSheet(); return; }
  if (t.matches('[data-untopic]')) { const n = t.dataset.untopic; myTopics = myTopics.filter(x => x !== n); store.set('mytopics', myTopics); if (newsTopic === topicKey(n)) newsTopic = null; toast('Stopped following ' + n); render(true); return; }
  if (t.matches('#share')) { shareSheet(paperById(route()[1])); return; }
  if (t.matches('#smaller,#bigger')) { fs = Math.max(14, Math.min(24, fs + (t.id === 'bigger' ? 1 : -1))); store.set('fs', fs); applyFs(); if (route()[0] === 'settings') render(true); return; }
  if (t.matches('#edit-topics')) { location.hash = '#me'; toast('Choose your topics under Following'); return; }
  if (t.matches('#about')) { onboarding(0); return; }
  if (t.matches('#install-row,#inst')) { install(); return; }
  if (t.matches('#replay')) { onboarding(0); return; }
  if (t.matches('#wz,#ww')) { worldAll = t.id === 'ww'; render(true); return; }
  if (t.matches('svg.map path')) { const iso = t.dataset.iso; if (iso && country(iso)) { location.hash = '#c-' + iso; return; } if (t.dataset.n) toast(`${t.dataset.n}: ${BLOC[t.dataset.b || '']}`); }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.gl')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('input', e => {
  if (e.target.matches('[data-call]')) { const id = e.target.dataset.call, v = +e.target.value; calls[id] = v; store.set('calls', calls); const o = $('#cv-' + CSS.escape(id)); if (o) o.textContent = v + '%'; clearTimeout(e.target._t); e.target._t = setTimeout(() => { backend()?.saveProfile(store.get('name', ''), calls); toast('Call saved'); }, 600); }
  if (e.target.id === 'q') { const y = scrollY, pos = e.target.selectionStart; render(true); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); window.scrollTo(0, y); }
  if (e.target.id === 'name') { store.set('name', e.target.value.trim()); backend()?.saveProfile(e.target.value.trim(), calls); }
});
document.addEventListener('change', async e => {
  if (e.target.id === 'tags') { store.set('tags', e.target.checked); document.body.classList.toggle('notags', !e.target.checked); }
  if (e.target.id === 'alerts') {
    const on = e.target.checked;
    if (!on) { store.set('alerts', false); backend()?.disablePush?.(); return; }
    if (!('Notification' in window)) { e.target.checked = false; return toast('Alerts are not supported in this browser.'); }
    const perm = await Notification.requestPermission().catch(() => 'denied');
    if (perm !== 'granted') { e.target.checked = false; return toast('Alerts were not allowed. You can allow them in your browser settings.'); }
    store.set('alerts', true);
    if (backend()) { try { await backend().enablePush(); toast('Alerts on'); } catch { toast('Alerts are on here, but could not register with the server yet.'); } }
    else toast('Alerts saved. They start when the app goes online.');
  }
});

async function loadBoard() {
  const el = $('#board'); if (!el) return;
  try {
    const players = await backend().leaderboard();
    const resolved = D.forecasts.filter(f => f.outcome === 0 || f.outcome === 1);
    const rows = players.map(pl => { const r = resolved.filter(f => pl.calls?.[f.id] != null); return {name: pl.name || 'Anonymous', n: Object.keys(pl.calls || {}).length, s: r.length ? Math.round(r.reduce((a, f) => a + (1 - brier(pl.calls[f.id], f.outcome)) * 100, 0) / r.length) : null}; })
      .sort((a, b) => (b.s ?? -1) - (a.s ?? -1) || b.n - a.n);
    el.innerHTML = rows.length ? rows.map((r, i) => `<div class="row"><b style="width:24px;color:var(--acc)">${i + 1}</b><span class="t">${esc(r.name)}<span class="k" style="display:block">${r.n} calls</span></span><b>${r.s ?? '–'}</b></div>`).join('') : '<p class="k">No players yet. Make a call to join.</p>';
  } catch { el.innerHTML = '<p class="k">The leaderboard could not be loaded. Check your connection.</p>'; }
}

/* ---------- start ---------- */
async function start() {
  const files = {papers: 'papers.json', forecasts: 'data/forecasts.json', glossary: 'data/glossary.json', countries: 'data/countries.json', trails: 'data/trails.json', sanctions: 'data/sanctions.json', fleet: 'data/fleet.json', news: 'data/news.json', podcast: 'data/podcast.json', world: 'data/world.json'};
  try {
    const got = await Promise.all(Object.entries(files).map(async ([k, f]) => { const r = await fetch(f, {cache: 'no-cache'}); if (!r.ok) throw new Error(f); return [k, await r.json()]; }));
    D = Object.fromEntries(got);
    D.papers.sort((a, b) => b.date.localeCompare(a.date));
  } catch (err) {
    $('#main').innerHTML = '<div class="wrap empty">The briefings could not be loaded. Check your connection and try again.</div>';
    return;
  }
  render();
  if (!store.get('onboarded', false)) onboarding(0);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  window.MMBackend?.init?.().then(() => { if (route()[0] === 'forecasts') loadBoard(); }).catch(() => {});
}
start();
}
