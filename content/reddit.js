(function () {
  var settings = null;

  var STYLE_RULES = {
    hidePromoted: [
      'shreddit-ad-post',
      '[data-adclicklocation]',
      'faceplate-batch[loading="lazy"]:has([data-adclicklocation])'
    ],
    hideSuggested: [
      'shreddit-recommended-communities-widget',
      'communities-widget',
      'trending-communities-widget'
    ],
    hideHomeFeed: [
      'shreddit-feed',
      'div.feed-unit-container'
    ]
  };

  var styleEl = document.createElement('style');
  styleEl.id = 'fg-rd';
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
    var testid = n.getAttribute('data-testid') || '';
    var adclick = n.getAttribute('data-adclicklocation');

    if (p.hidePromoted) {
      if (tag === 'shreddit-ad-post') return true;
      if (adclick) return true;
      if (testid.includes('ad')) return true;
      if (n.getAttribute('data-sponsored') !== null) return true;
      if (n.querySelector && n.querySelector('[aria-label*="Promoted" i]')) return true;
      if (n.querySelector && n.querySelector('span[class*="promoted" i]')) return true;
    }

    if (p.hideSuggested) {
      if (tag === 'shreddit-recommended-communities-widget') return true;
      if (tag === 'communities-widget') return true;
      if (tag === 'trending-communities-widget') return true;
      if (n.className && typeof n.className === 'string' && n.className.includes('recommended')) return true;
    }

    if (p.hideHomeFeed) {
      if (tag === 'shreddit-feed') return true;
      if (tag === 'div' && n.id === 'feed-unit-container') return true;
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
    var p = s && s.platforms && s.platforms.reddit;
    var focusMode = s && s.focusMode;
    styleEl.textContent = buildCSS(p, focusMode);
    if (!document.getElementById('fg-rd'))
      (document.head || document.documentElement).appendChild(styleEl);
    if (document.body) sweepNode(document.body, p, focusMode);
  }

  var obs = new MutationObserver(function(mutations) {
    if (!settings) return;
    var p = settings.platforms && settings.platforms.reddit;
    var focusMode = settings.focusMode;
    if (!p || (!p.enabled && !focusMode)) return;
    if (!document.getElementById('fg-rd') && document.head)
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
