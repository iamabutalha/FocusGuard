(function () {
  var settings = null;

  var STYLE_RULES = {
    hideExplore: [
      'a[href="/explore"]',
      'a[data-testid="AppTabBar_Explore_Link"]',
      'nav a[href="/search"]'
    ],
    hideTrending: [
      '[aria-label="Timeline: Trending now"]',
      '[data-testid="trend"]'
    ],
    hideWhoToFollow: [
      'aside[aria-label="Who to follow"]',
      '[data-testid="UserCell"]'
    ]
  };

  var styleEl = document.createElement('style');
  styleEl.id = 'fg-tw';
  (document.head || document.documentElement).appendChild(styleEl);

  function buildCSS(p, focusMode) {
    if (!p || (!p.enabled && !focusMode)) return '';
    var r = '';
    Object.keys(STYLE_RULES).forEach(function(key) {
      if (p[key]) r += STYLE_RULES[key].join(',') + '{display:none!important}\n';
    });
    return r;
  }

  function shouldHide(n, p, focusMode) {
    if (!n || n.nodeType !== 1) return false;
    if (!p || (!p.enabled && !focusMode)) return false;

    var ariaLabel = (n.getAttribute('aria-label') || '').toLowerCase();
    var testid = n.getAttribute('data-testid') || '';
    var href = n.getAttribute('href') || '';
    var tag = (n.tagName || '').toLowerCase();

    if (p.hideExplore) {
      if (testid === 'AppTabBar_Explore_Link') return true;
      if (href === '/explore' || href === '/search') return true;
    }

    if (p.hideTrending) {
      if (ariaLabel.includes('trending')) return true;
      if (testid === 'trend') return true;
      if (n.querySelector && n.querySelector('[data-testid="trend"]')) return true;
      if (tag === 'section' && n.querySelector && n.querySelector('[aria-label*="trending" i]')) return true;
    }

    if (p.hideWhoToFollow) {
      if (tag === 'aside' && ariaLabel.includes('who to follow')) return true;
      if (testid === 'UserCell') return true;
      if (n.querySelector && n.querySelector('aside[aria-label*="follow" i]')) return true;
      if (ariaLabel.includes('you might like')) return true;
    }

    return false;
  }

  function sweepNode(n, p, focusMode) {
    if (!n || n.nodeType !== 1) return;
    if (shouldHide(n, p, focusMode)) {
      n.style.setProperty('display', 'none', 'important');
      return;
    }
    for (var i = 0; i < n.children.length; i++) {
      sweepNode(n.children[i], p, focusMode);
    }
  }

  function apply(s) {
    settings = s;
    var p = s && s.platforms && s.platforms.twitter;
    var focusMode = s && s.focusMode;
    styleEl.textContent = buildCSS(p, focusMode);
    if (!document.getElementById('fg-tw'))
      (document.head || document.documentElement).appendChild(styleEl);
    if (document.body) sweepNode(document.body, p, focusMode);
  }

  var obs = new MutationObserver(function(mutations) {
    if (!settings) return;
    var p = settings.platforms && settings.platforms.twitter;
    var focusMode = settings.focusMode;
    if (!p || (!p.enabled && !focusMode)) return;
    if (!document.getElementById('fg-tw') && document.head)
      document.head.appendChild(styleEl);
    mutations.forEach(function(m) {
      m.addedNodes.forEach(function(n) { sweepNode(n, p, focusMode); });
    });
  });

  obs.observe(document.documentElement, { childList: true, subtree: true });

  chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, function(r) {
    if (r && r.settings) apply(r.settings);
  });
  chrome.runtime.onMessage.addListener(function(m) {
    if (m.type === 'SETTINGS_UPDATED') apply(m.settings);
  });
})();
