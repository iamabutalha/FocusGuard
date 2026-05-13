(function () {
  chrome.runtime.sendMessage({ type:'GET_SETTINGS' }, function () {});
  chrome.runtime.onMessage.addListener(function () {});
})();
