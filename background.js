const DEFAULTS = {
  focusMode: false,
  blockedSites: [],
  dailyLimits: {},
  platforms: {
    youtube:   { enabled:false, hideShorts:true,  hideSuggestions:true, hideComments:true,  hideHomeFeed:true,  blockEntireSite:false },
    twitter:   { enabled:false, hideExplore:true, hideTrending:true,    hideWhoToFollow:true, blockEntireSite:false },
    instagram: { enabled:false, hideReels:true,   hideExplore:true,     hideSuggested:true, hideStories:true,   blockEntireSite:false },
    facebook:  { enabled:false, hideFeed:true,    hideReels:true,       hideSuggested:true, hideStories:true,   blockEntireSite:false },
    reddit:    { enabled:false, hidePromoted:true, hideSuggested:true,  hideHomeFeed:true,  blockEntireSite:false },
    quora:     { enabled:false, hideSuggested:true, hideRelated:true,   blockEntireSite:false },
    tiktok:    { enabled:false, blockEntireSite:true }
  }
};

const DOMAINS = {
  'youtube.com':'youtube','twitter.com':'twitter','x.com':'twitter',
  'instagram.com':'instagram','facebook.com':'facebook',
  'reddit.com':'reddit','quora.com':'quora','tiktok.com':'tiktok'
};

const OVERRIDE_MS = 10 * 60 * 1000;

chrome.runtime.onInstalled.addListener(async () => {
  const { settings } = await chrome.storage.sync.get('settings');
  if (!settings) await chrome.storage.sync.set({ settings: DEFAULTS });
  chrome.alarms.create('midnightReset', { when: nextMidnight(), periodInMinutes:1440 });
});

function nextMidnight() {
  const d = new Date(); d.setHours(24,0,0,0); return d.getTime();
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'GET_SETTINGS') {
    chrome.storage.sync.get('settings').then(({ settings }) =>
      sendResponse({ settings: settings || DEFAULTS }));
    return true;
  }
  if (msg.type === 'SAVE_SETTINGS') {
    chrome.storage.sync.set({ settings: msg.settings }).then(() => {
      sendResponse({ ok:true });
      broadcast({ type:'SETTINGS_UPDATED', settings: msg.settings });
    });
    return true;
  }
  if (msg.type === 'START_SESSION') {
    startSession(msg.minutes).then(() => sendResponse({ ok:true }));
    return true;
  }
  if (msg.type === 'STOP_SESSION') {
    stopSession().then(() => sendResponse({ ok:true }));
    return true;
  }
  if (msg.type === 'GET_SESSION') {
    chrome.storage.local.get(['sessionEnd','sessionStart','sessionActive'])
      .then(d => sendResponse(d));
    return true;
  }
  if (msg.type === 'GRANT_OVERRIDE') {
    grantOverride(msg.tabId ?? (sender.tab && sender.tab.id), msg.site, msg.url).then(() =>
      sendResponse({ ok:true }));
    return true;
  }
});

async function startSession(mins) {
  const now = Date.now();
  await chrome.storage.local.set({ sessionEnd: now + mins*60000, sessionStart: now, sessionActive: true });
  await chrome.alarms.clear('sessionEnd');
  chrome.alarms.create('sessionEnd', { delayInMinutes: mins });

  const { settings } = await chrome.storage.sync.get('settings');
  settings.focusMode = true;
  Object.keys(settings.platforms).forEach(k => { settings.platforms[k].enabled = true; });
  await chrome.storage.sync.set({ settings });
  broadcast({ type:'SETTINGS_UPDATED', settings });

  const today = new Date().toDateString();
  const { stats = {} } = await chrome.storage.local.get('stats');
  if (!stats[today]) stats[today] = { sessions:0, mins:0, blocked:0 };
  stats[today].sessions++; stats[today].mins += mins;
  await chrome.storage.local.set({ stats });
}

async function stopSession() {
  await chrome.storage.local.set({ sessionEnd:null, sessionStart:null, sessionActive:false });
  await chrome.alarms.clear('sessionEnd');
  const { settings } = await chrome.storage.sync.get('settings');
  settings.focusMode = false;
  Object.keys(settings.platforms).forEach(k => { settings.platforms[k].enabled = false; });
  await chrome.storage.sync.set({ settings });
  broadcast({ type:'SETTINGS_UPDATED', settings });
}

chrome.alarms.onAlarm.addListener(async alarm => {
  if (alarm.name === 'sessionEnd') {
    await stopSession();
    chrome.notifications.create({
      type:'basic', iconUrl:'icons/icon128.png',
      title:'FocusGuard — Session Complete', message:'Great work! Session ended.'
    });
  }
  if (alarm.name === 'midnightReset') await chrome.storage.local.set({ dailyUsage:{} });
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'loading' || !tab.url) return;
  const url = tab.url.toLowerCase();
  if (url.startsWith('chrome') || url.startsWith('about:') || url.includes('focusguard')) return;

  const { settings } = await chrome.storage.sync.get('settings');
  if (!settings) return;

  for (const site of (settings.blockedSites || [])) {
    if (url.includes(site.toLowerCase())) {
      if (await hasOverride(tabId, site, tab.url)) return;
      redirectBlock(tabId, site, tab.url); return;
    }
  }

  for (const [domain, key] of Object.entries(DOMAINS)) {
    if (url.includes(domain)) {
      const p = settings.platforms[key];
      if (p && p.blockEntireSite && (p.enabled || settings.focusMode)) {
        if (await hasOverride(tabId, domain, tab.url)) return;
        redirectBlock(tabId, domain, tab.url); return;
      }
      break;
    }
  }
});

async function grantOverride(tabId, site, url) {
  if (tabId == null || !site || !url) return;
  const { overrides = {} } = await chrome.storage.local.get('overrides');
  overrides[tabId] = {
    site: site.toLowerCase(),
    host: getHost(url),
    expires: Date.now() + OVERRIDE_MS
  };
  await chrome.storage.local.set({ overrides });
}

async function hasOverride(tabId, site, url) {
  const { overrides = {} } = await chrome.storage.local.get('overrides');
  const override = overrides[tabId];
  if (!override) return false;

  if (override.expires <= Date.now()) {
    delete overrides[tabId];
    await chrome.storage.local.set({ overrides });
    return false;
  }

  const host = getHost(url);
  const target = (site || '').toLowerCase();
  return override.site === target && host && (host === override.host || host.endsWith('.' + override.host));
}

function getHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch (_) {
    return '';
  }
}

async function redirectBlock(tabId, site, origUrl) {
  const dest = chrome.runtime.getURL('pages/blocked.html')
    + '?site=' + encodeURIComponent(site) + '&url=' + encodeURIComponent(origUrl);
  chrome.tabs.update(tabId, { url: dest }).catch(() => {});
  const today = new Date().toDateString();
  const { stats = {} } = await chrome.storage.local.get('stats');
  if (!stats[today]) stats[today] = { sessions:0, mins:0, blocked:0 };
  stats[today].blocked++;
  await chrome.storage.local.set({ stats });
}

function broadcast(msg) {
  chrome.tabs.query({}, tabs => tabs.forEach(t => {
    if (t.id && t.url && !t.url.startsWith('chrome') && !t.url.includes('focusguard'))
      chrome.tabs.sendMessage(t.id, msg).catch(() => {});
  }));
}
