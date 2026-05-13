const PLAT = {
  youtube:   { name:'YouTube',    emoji:'▶️', opts:{ hideShorts:'Hide Shorts', hideSuggestions:'No Suggestions', hideComments:'Hide Comments', hideHomeFeed:'Hide Home Feed', blockEntireSite:'Block Entire Site' }},
  twitter:   { name:'X / Twitter',emoji:'𝕏',  opts:{ hideExplore:'Hide Explore', hideTrending:'Hide Trending', hideWhoToFollow:'No Suggestions', blockEntireSite:'Block Entire Site' }},
  instagram: { name:'Instagram',  emoji:'📸', opts:{ hideReels:'Hide Reels', hideExplore:'Hide Explore', hideSuggested:'Hide Suggested', hideStories:'Hide Stories', blockEntireSite:'Block Entire Site' }},
  facebook:  { name:'Facebook',   emoji:'👥', opts:{ hideFeed:'Hide Home Feed', hideReels:'Hide Reels', hideSuggested:'Hide Suggested', hideStories:'Hide Stories', blockEntireSite:'Block Entire Site' }},
  reddit:    { name:'Reddit',     emoji:'🤖', opts:{ hidePromoted:'Hide Promoted', hideSuggested:'Hide Suggested', hideHomeFeed:'Hide Home Feed', blockEntireSite:'Block Entire Site' }},
  quora:     { name:'Quora',      emoji:'❓', opts:{ hideSuggested:'Hide Suggested', hideRelated:'Hide Related', blockEntireSite:'Block Entire Site' }},
  tiktok:    { name:'TikTok',     emoji:'🎵', opts:{ blockEntireSite:'Block Entire Site' }}
};

const QUICK = [
  { p:'youtube',   o:'hideShorts',      l:'YT Shorts'      },
  { p:'youtube',   o:'hideSuggestions', l:'YT Suggestions' },
  { p:'youtube',   o:'hideComments',    l:'Comments'       },
  { p:'instagram', o:'hideReels',       l:'IG Reels'       },
  { p:'instagram', o:'hideStories',     l:'IG Stories'     },
  { p:'facebook',  o:'hideFeed',        l:'FB Home Feed'   },
  { p:'facebook',  o:'hideStories',     l:'FB Stories'     },
  { p:'twitter',   o:'hideExplore',     l:'X Explore'      },
  { p:'reddit',    o:'hidePromoted',    l:'Promoted Posts' },
];

const LIMS = [
  { k:'youtube',   d:'youtube.com',   e:'▶️' },
  { k:'twitter',   d:'x.com',         e:'𝕏'  },
  { k:'instagram', d:'instagram.com', e:'📸' },
  { k:'facebook',  d:'facebook.com',  e:'👥' },
  { k:'reddit',    d:'reddit.com',    e:'🤖' },
  { k:'tiktok',    d:'tiktok.com',    e:'🎵' },
];

let S = null;

const getS = () => new Promise(r =>
  chrome.runtime.sendMessage({ type:'GET_SETTINGS' }, res => { S = res.settings; r(); }));
const saveS = () => new Promise(r =>
  chrome.runtime.sendMessage({ type:'SAVE_SETTINGS', settings:S }, r));

async function init() {
  await getS();
  draw();
  tickTimer();
}

function draw() {
  drawMaster();
  drawQuick();
  drawPlatforms();
  drawBlockList();
  drawLimits();
  drawStats();
  updateSB();
}

function drawMaster() {
  const el = document.getElementById('masterToggle');
  el.checked = S.focusMode;
  el.onchange = async () => {
    S.focusMode = el.checked;
    if (S.focusMode) {
      Object.keys(S.platforms).forEach(k => { S.platforms[k].enabled = true; });
    } else {
      Object.keys(S.platforms).forEach(k => { S.platforms[k].enabled = false; });
    }
    await saveS();
    draw();
  };
}

function drawQuick() {
  const c = document.getElementById('quickShields');
  c.innerHTML = QUICK.map(q => {
    const v = S.platforms[q.p]?.[q.o] ?? false;
    return `<label class="mt" data-p="${q.p}" data-o="${q.o}">
      <span>${q.l}</span>
      <input type="checkbox" ${v?'checked':''}><div class="mtr"></div>
    </label>`;
  }).join('');
  c.querySelectorAll('.mt input').forEach(inp => inp.addEventListener('change', async e => {
    const l = e.target.closest('.mt');
    S.platforms[l.dataset.p] = S.platforms[l.dataset.p] || {};
    S.platforms[l.dataset.p][l.dataset.o] = e.target.checked;
    await saveS();
  }));
}

function drawPlatforms() {
  const g = document.getElementById('pgrid');
  g.innerHTML = Object.entries(PLAT).map(([k, p]) => {
    const ps = S.platforms[k] || {};
    const on = ps.enabled;
    const opts = Object.entries(p.opts).map(([ok, ol]) =>
      `<label class="mt" data-p="${k}" data-o="${ok}">
        <span>${ol}</span>
        <input type="checkbox" class="popt" data-p="${k}" data-o="${ok}" ${ps[ok]?'checked':''}>
        <div class="mtr"></div>
      </label>`
    ).join('');
    return `<div class="pc ${on?'on':''}" id="pc-${k}">
      <div class="pc-top">
        <span class="pe">${p.emoji}</span>
        <div><div class="pn">${p.name}</div><div class="ps">${on?'ACTIVE':'OFF'}</div></div>
        <label class="sw pmsw" style="margin-left:auto;width:32px;height:18px">
          <input type="checkbox" class="pmast" data-p="${k}" ${on?'checked':''}>
          <div class="sw-t"></div>
          <div class="sw-k" style="width:12px;height:12px;top:3px;left:3px;"></div>
        </label>
      </div>
      <div>${opts}</div>
    </div>`;
  }).join('');

  g.querySelectorAll('.pmsw').forEach(lbl => lbl.addEventListener('click', e => e.stopPropagation()));

  g.querySelectorAll('.pmast').forEach(inp => inp.addEventListener('change', async e => {
    const k = e.target.dataset.p;
    S.platforms[k] = S.platforms[k] || {};
    S.platforms[k].enabled = e.target.checked;
    document.getElementById(`pc-${k}`).classList.toggle('on', e.target.checked);
    document.querySelector(`#pc-${k} .ps`).textContent = e.target.checked ? 'ACTIVE' : 'OFF';
    await saveS(); updateSB();
  }));

  g.querySelectorAll('.popt').forEach(inp => inp.addEventListener('change', async e => {
    const { p, o } = e.target.dataset;
    S.platforms[p] = S.platforms[p] || {};
    S.platforms[p][o] = e.target.checked;
    await saveS();
  }));
}

function drawBlockList() {
  const list = document.getElementById('blList');
  const sites = S.blockedSites || [];
  if (!sites.length) {
    list.innerHTML = `<div class="empty">🚧<br>No blocked sites yet.<br>Add a domain above.</div>`;
    return;
  }
  list.innerHTML = sites.map((s, i) =>
    `<div class="bli"><span class="blu">${s}</span><button class="blx" data-i="${i}">✕</button></div>`
  ).join('');
  list.querySelectorAll('.blx').forEach(b => b.addEventListener('click', async () => {
    S.blockedSites.splice(+b.dataset.i, 1);
    await saveS(); drawBlockList();
  }));
}

function drawLimits() {
  const c = document.getElementById('limList');
  c.innerHTML = LIMS.map(d => {
    const v = S.dailyLimits?.[d.d] || '';
    return `<div class="lr">
      <span class="le">${d.e}</span>
      <span class="ln2">${d.k.charAt(0).toUpperCase()+d.k.slice(1)}</span>
      <input class="li2" type="number" min="1" max="1440" placeholder="∞" value="${v}" data-domain="${d.d}">
      <span class="lu">MIN/DAY</span>
    </div>`;
  }).join('');
  c.querySelectorAll('.li2').forEach(inp => inp.addEventListener('change', async e => {
    S.dailyLimits = S.dailyLimits || {};
    const v = parseInt(e.target.value);
    if (v > 0) S.dailyLimits[e.target.dataset.domain] = v;
    else delete S.dailyLimits[e.target.dataset.domain];
    await saveS();
  }));
}

function drawStats() {
  chrome.storage.local.get(['stats'], ({ stats = {} }) => {
    const t = stats[new Date().toDateString()] || { sessions:0, mins:0, blocked:0 };
    document.getElementById('statRow').innerHTML = `
      <div class="sc"><div class="sn">${t.sessions}</div><div class="sl">Sessions</div></div>
      <div class="sc"><div class="sn">${t.mins}</div><div class="sl">Mins</div></div>
      <div class="sc"><div class="sn">${t.blocked}</div><div class="sl">Blocked</div></div>`;
    const active = Object.entries(S.platforms).filter(([,p])=>p.enabled).map(([k])=>PLAT[k]?.name).join(', ') || 'None';
    document.getElementById('statDetail').innerHTML =
      `<span style="color:var(--ac)">SHIELDS :</span> ${active}<br>
       <span style="color:var(--ac)">BLOCKED :</span> ${(S.blockedSites||[]).length} sites<br>
       <span style="color:var(--ac)">LIMITS  :</span> ${Object.keys(S.dailyLimits||{}).length} set<br>
       <span style="color:var(--ac)">FOCUS   :</span> ${S.focusMode?'<span style="color:#00ffb3">ON</span>':'<span style="color:#4d7060">OFF</span>'}`;
  });
}

function updateSB() {
  const dot = document.getElementById('sbDot');
  const txt = document.getElementById('sbTxt');
  const right = document.getElementById('sbRight');
  dot.classList.toggle('on', S.focusMode);
  txt.textContent = S.focusMode ? 'FOCUS ACTIVE' : 'STANDBY';
  const n = Object.values(S.platforms).filter(p=>p.enabled).length;
  right.textContent = `${n} shield${n!==1?'s':''} active`;
}

function tickTimer() { checkSes(); setInterval(checkSes, 1000); }

async function checkSes() {
  const d = await new Promise(r => chrome.runtime.sendMessage({ type:'GET_SESSION' }, r));
  const { sessionEnd, sessionStart, sessionActive } = d || {};
  const setup = document.getElementById('timerSetup');
  const ring  = document.getElementById('ringWrap');
  const acts  = document.getElementById('sesActs');
  const dot   = document.getElementById('sesDot');
  const badge = document.getElementById('sesBadge');
  const card  = document.getElementById('sesCard');

  if (sessionActive && sessionEnd && sessionEnd > Date.now()) {
    const rem = sessionEnd - Date.now();
    setup.style.display = 'none';
    ring.style.display  = 'block';
    acts.style.display  = 'flex';
    dot.classList.remove('off');
    badge.textContent = 'ACTIVE'; badge.className = 'badge bon';
    card.classList.add('pulse');
    const total = sessionEnd - (sessionStart || Date.now());
    const pct = Math.max(0, 1 - rem / total);
    document.getElementById('rArc').style.strokeDashoffset = 170 - 170 * pct;
    const m = Math.floor(rem/60000), s = Math.floor((rem%60000)/1000);
    document.getElementById('rTime').textContent =
      String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0');
    return;
  }
  setup.style.display = 'block';
  ring.style.display  = 'none';
  acts.style.display  = 'none';
  dot.classList.add('off');
  badge.textContent = 'IDLE'; badge.className = 'badge bof';
  card.classList.remove('pulse');
}

document.addEventListener('DOMContentLoaded', async () => {
  await init();

  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.remove('on'));
    document.querySelectorAll('.panel').forEach(x => x.classList.remove('on'));
    t.classList.add('on');
    document.getElementById('tab-' + t.dataset.tab).classList.add('on');
    if (t.dataset.tab === 'stats') drawStats();
  }));

  document.querySelectorAll('.pb').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.pb').forEach(x => x.classList.remove('sel'));
    b.classList.add('sel');
    document.getElementById('customMin').value = b.dataset.m;
  }));

  document.getElementById('startBtn').addEventListener('click', async () => {
    const mins = parseInt(document.getElementById('customMin').value);
    if (!mins || mins < 1) return;
    chrome.runtime.sendMessage({ type:'START_SESSION', minutes:mins }, async () => {
      await getS(); draw();
    });
  });

  document.getElementById('stopBtn').addEventListener('click', () => {
    chrome.runtime.sendMessage({ type:'STOP_SESSION' }, async () => {
      await getS(); draw();
    });
  });

  document.getElementById('extBtn').addEventListener('click', async () => {
    const d = await new Promise(r => chrome.runtime.sendMessage({ type:'GET_SESSION' }, r));
    if (d.sessionEnd) await chrome.storage.local.set({ sessionEnd: d.sessionEnd + 900000 });
  });

  document.getElementById('blAdd').addEventListener('click', async () => {
    const raw = document.getElementById('blInp').value.trim().toLowerCase()
      .replace(/^https?:\/\//,'').replace(/^www\./,'').split('/')[0];
    if (!raw) return;
    S.blockedSites = S.blockedSites || [];
    if (!S.blockedSites.includes(raw)) {
      S.blockedSites.push(raw);
      await saveS(); drawBlockList();
      document.getElementById('blInp').value = '';
    }
  });
  document.getElementById('blInp').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('blAdd').click();
  });

  document.getElementById('resetBtn').addEventListener('click', async () => {
    await new Promise(r => chrome.storage.local.set({ stats:{} }, r));
    drawStats();
  });
});
