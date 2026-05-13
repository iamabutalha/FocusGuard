(function () {
  var settings = null;

  var STYLE_RULES = {
    hideReels: [
      'a[href="/reels/"]',
      'a[href^="/reels"]'
    ],
    hideExplore: [
      'a[href="/explore/"]'
    ],
    hideStories: [
      '[data-testid="story-seen-ring"]',
      '[aria-label*="story" i]',
      '[aria-label*="stories" i]'
    ],
    hideSuggested: [
      '[data-testid="suggested-users-follow"]'
    ]
  };

  var styleEl = document.createElement('style');
  styleEl.id = 'fg-ig';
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

    var tag = (n.tagName || '').toLowerCase();
    var role = n.getAttribute('role') || '';
    var ariaLabel = (n.getAttribute('aria-label') || '').toLowerCase();
    var href = n.getAttribute('href') || '';
    var testid = n.getAttribute('data-testid') || '';

    if (p.hideReels) {
      if (href.includes('/reels')) return true;
      if (ariaLabel === 'reels') return true;
      if (tag === 'article' && n.querySelector && n.querySelector('video')) {
        var inner = n.querySelector('[role="presentation"] video');
        if (inner && n.querySelector('a[href*="/reel/"]')) return true;
      }
    }

    if (p.hideExplore) {
      if (href === '/explore/' || href.startsWith('/explore/')) return true;
      if (ariaLabel === 'explore') return true;
    }

    if (p.hideStories) {
      if (ariaLabel.includes('stor')) return true;
      if (testid.includes('story')) return true;
      if (n.querySelector && n.querySelector('[data-testid*="story"]')) return true;
      if (n.querySelector && n.querySelector('[aria-label*="story" i]')) return true;
    }

    if (p.hideSuggested) {
      if (testid.includes('suggested')) return true;
      if (role === 'complementary') return true;
    }

    return false;
  }

  function sweepNode(n, p, focusMode) {
    if (!n || n.nodeType !== 1) return;
    if (shouldHide(n, p, focusMode)) {
      n.style.setProperty('display', 'none', 'important');
      return;
    }
    var children = n.children;
    if (children) {
      for (var i = 0; i < children.length; i++) {
        sweepNode(children[i], p, focusMode);
      }
    }
  }

  function apply(s) {
    settings = s;
    var p = s && s.platforms && s.platforms.instagram;
    var focusMode = s && s.focusMode;
    styleEl.textContent = buildCSS(p, focusMode);
    if (!document.getElementById('fg-ig'))
      (document.head || document.documentElement).appendChild(styleEl);
    if (document.body) sweepNode(document.body, p, focusMode);
  }

  var obs = new MutationObserver(function(mutations) {
    if (!settings) return;
    var p = settings.platforms && settings.platforms.instagram;
    var focusMode = settings.focusMode;
    if (!p || (!p.enabled && !focusMode)) return;
    if (!document.getElementById('fg-ig') && document.head)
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
