(function () {
  var settings = null;

  var STYLE_RULES = {
    hideSuggested: [
      'div[class*="UserFollowWidget"]',
      'div[class*="SpacesSuggestionWidget"]',
      'div[class*="TopicsWidget"]',
      'div[class*="SuggestedTopics"]'
    ],
    hideRelated: [
      'div[class*="RelatedQuestions"]',
      'div[class*="MoreQuestionsFrom"]',
      'div[class*="AdsWidget"]',
      'div[class*="SidebarAd"]'
    ]
  };

  var styleEl = document.createElement('style');
  styleEl.id = 'fg-qr';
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

    var cls = (typeof n.className === 'string' ? n.className : '') + ' ' + (n.id || '');

    if (p.hideSuggested) {
      if (/UserFollow|SpacesSuggestion|TopicsWidget|SuggestedTopic/i.test(cls)) return true;
      if (n.getAttribute && n.getAttribute('data-testid') === 'sidebar-sections') return true;
    }

    if (p.hideRelated) {
      if (/RelatedQuestion|MoreQuestion|AdsWidget|SidebarAd/i.test(cls)) return true;
      if (n.getAttribute && n.getAttribute('data-ad')) return true;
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
    var p = s && s.platforms && s.platforms.quora;
    var focusMode = s && s.focusMode;
    styleEl.textContent = buildCSS(p, focusMode);
    if (!document.getElementById('fg-qr'))
      (document.head || document.documentElement).appendChild(styleEl);
    if (document.body) sweepNode(document.body, p, focusMode);
  }

  var obs = new MutationObserver(function(mutations) {
    if (!settings) return;
    var p = settings.platforms && settings.platforms.quora;
    var focusMode = settings.focusMode;
    if (!p || (!p.enabled && !focusMode)) return;
    if (!document.getElementById('fg-qr') && document.head)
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
