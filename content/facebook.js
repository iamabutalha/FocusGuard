(function () {
  var settings = null;

  var STYLE_RULES = {
    hideFeed: [
      '[data-pagelet^="FeedUnit"]'
    ],
    hideStories: [
      '[data-pagelet="Stories"]',
      '[data-pagelet="StoriesBar"]',
      '[aria-label="Stories"]'
    ],
    hideReels: [
      'a[href="/reels/"]',
      'a[href*="facebook.com/reels"]',
      '[aria-label="Reels"]'
    ],
    hideSuggested: [
      '[data-pagelet="RightRail"]',
      '[data-pagelet^="Ads"]',
      '[data-pagelet="GroupsRightColumn"]'
    ]
  };

  var NODE_TESTS = {
    hideFeed: function(n) {
      if (n.nodeType !== 1) return false;
      var dp = n.getAttribute && n.getAttribute('data-pagelet');
      if (dp && dp.startsWith('FeedUnit')) return true;
      return false;
    },
    hideStories: function(n) {
      if (n.nodeType !== 1) return false;
      var dp = n.getAttribute && n.getAttribute('data-pagelet');
      if (dp && (dp === 'Stories' || dp === 'StoriesBar')) return true;
      var al = n.getAttribute && n.getAttribute('aria-label');
      if (al && al.toLowerCase().includes('stor')) return true;
      if (n.querySelector && n.querySelector('[aria-label*="story" i]')) return true;
      if (n.querySelector && n.querySelector('[data-pagelet="StoriesBar"]')) return true;
      return false;
    },
    hideReels: function(n) {
      if (n.nodeType !== 1) return false;
      var href = n.getAttribute && n.getAttribute('href');
      if (href && href.includes('reels')) return true;
      var al = n.getAttribute && n.getAttribute('aria-label');
      if (al && al.toLowerCase() === 'reels') return true;
      return false;
    },
    hideSuggested: function(n) {
      if (n.nodeType !== 1) return false;
      var dp = n.getAttribute && n.getAttribute('data-pagelet');
      if (dp && (dp === 'RightRail' || dp.startsWith('Ads') || dp === 'GroupsRightColumn')) return true;
      if (n.querySelector && n.querySelector('[aria-label*="Sponsored" i]')) return true;
      var al = n.getAttribute && n.getAttribute('aria-label');
      if (al && al.toLowerCase().includes('sponsored')) return true;
      return false;
    }
  };

  var styleEl = document.createElement('style');
  styleEl.id = 'fg-fb';
  (document.head || document.documentElement).appendChild(styleEl);

  function buildCSS(p, focusMode) {
    if (!p || (!p.enabled && !focusMode)) return '';
    var r = '';
    Object.keys(STYLE_RULES).forEach(function(key) {
      if (p[key]) r += STYLE_RULES[key].join(',') + '{display:none!important}\n';
    });
    return r;
  }

  function sweepNode(n, p, focusMode) {
    if (!p || (!p.enabled && !focusMode)) return;
    if (n.nodeType !== 1) return;
    Object.keys(NODE_TESTS).forEach(function(key) {
      if (p[key] && NODE_TESTS[key](n)) {
        n.style.setProperty('display', 'none', 'important');
      }
    });
    if (n.children) {
      Array.from(n.children).forEach(function(child) { sweepNode(child, p, focusMode); });
    }
  }

  function sweepAll(p, focusMode) {
    if (!p || (!p.enabled && !focusMode)) return;
    sweepNode(document.body || document.documentElement, p, focusMode);
  }

  function apply(s) {
    settings = s;
    var p = s && s.platforms && s.platforms.facebook;
    var focusMode = s && s.focusMode;
    styleEl.textContent = buildCSS(p, focusMode);
    if (!document.getElementById('fg-fb'))
      (document.head || document.documentElement).appendChild(styleEl);
    sweepAll(p, focusMode);
  }

  var obs = new MutationObserver(function(mutations) {
    if (!settings) return;
    var p = settings.platforms && settings.platforms.facebook;
    var focusMode = settings.focusMode;
    if (!p || (!p.enabled && !focusMode)) return;

    if (!document.getElementById('fg-fb') && document.head)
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
