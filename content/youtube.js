(function () {
  var el = document.createElement('style');
  el.id = 'fg-yt';
  (document.head || document.documentElement).appendChild(el);

  function css(s) {
    var p = s && s.platforms && s.platforms.youtube;
    if (!p || (!p.enabled && !s.focusMode)) return '';
    var r = '';
    if (p.hideShorts) r +=
      'ytd-rich-section-renderer,' +
      'ytd-reel-shelf-renderer,' +
      'ytd-guide-entry-renderer:has(a[href="/shorts"]),' +
      'ytd-mini-guide-entry-renderer:has(a[href="/shorts"]),' +
      'yt-chip-cloud-chip-renderer:has([title="Shorts"]),' +
      'a[href="/shorts"]{display:none!important}\n';
    if (p.hideSuggestions) r +=
      '#secondary,ytd-watch-next-secondary-results-renderer,#related{display:none!important}\n';
    if (p.hideComments) r +=
      'ytd-comments,#comments{display:none!important}\n';
    if (p.hideHomeFeed) r +=
      'ytd-rich-grid-renderer{display:none!important}\n';
    return r;
  }

  function apply(s) {
    el.textContent = css(s);
    if (!document.getElementById('fg-yt'))
      (document.head || document.documentElement).appendChild(el);
  }

  new MutationObserver(function () {
    if (!document.getElementById('fg-yt') && document.head)
      document.head.appendChild(el);
  }).observe(document.documentElement, { childList:true, subtree:false });

  chrome.runtime.sendMessage({ type:'GET_SETTINGS' }, function (r) { if (r && r.settings) apply(r.settings); });
  chrome.runtime.onMessage.addListener(function (m) { if (m.type === 'SETTINGS_UPDATED') apply(m.settings); });
})();
