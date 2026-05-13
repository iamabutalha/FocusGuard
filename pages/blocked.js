var QUOTES = [
  { t: 'The successful warrior is the average person with laser-like focus.', a: 'Bruce Lee' },
  { t: 'Deep work is the superpower of the 21st century.', a: 'Cal Newport' },
  { t: 'Concentrate all your thoughts upon the work in hand. The sun\'s rays do not burn until brought to a focus.', a: 'Alexander Graham Bell' },
  { t: 'It is not that I\'m so smart. But I stay with the questions much longer.', a: 'Albert Einstein' },
  { t: 'The ability to focus is the ability to say no.', a: 'Steve Jobs' },
  { t: 'You will never reach your destination if you stop and throw stones at every dog that barks.', a: 'Winston Churchill' },
  { t: 'The key is not to prioritize what is on your schedule, but to schedule your priorities.', a: 'Stephen Covey' },
  { t: 'Where focus goes, energy flows.', a: 'Tony Robbins' },
  { t: 'Starve your distractions, feed your focus.', a: 'Anonymous' },
  { t: 'Knowledge is of no value unless you put it into practice.', a: 'Anton Chekhov' },
  { t: 'Your future is created by what you do today, not tomorrow.', a: 'Robert Kiyosaki' },
  { t: 'One reason so few of us achieve what we truly want is that we never direct our focus.', a: 'Tony Robbins' },
];

var params = new URLSearchParams(location.search);
document.getElementById('siteName').textContent = params.get('site') || 'this site';

var q = QUOTES[Math.floor(Math.random() * QUOTES.length)];
document.getElementById('quoteText').textContent = '\u201c' + q.t + '\u201d';
document.getElementById('quoteAuthor').textContent = '\u2014 ' + q.a;

document.getElementById('btnBack').addEventListener('click', function () {
  if (history.length > 1) { history.back(); } else { window.close(); }
});

document.getElementById('btnOver').addEventListener('click', function () {
  var btn = document.getElementById('btnOver');
  btn.disabled = true;
  document.getElementById('cdWrap').classList.add('show');
  var pbar = document.getElementById('pbar');
  var pfill = document.getElementById('pfill');
  pbar.style.display = 'block';
  var n = 5;
  document.getElementById('cdN').textContent = n;
  var iv = setInterval(function () {
    n--;
    document.getElementById('cdN').textContent = n;
    pfill.style.width = (n / 5 * 100) + '%';
    if (n <= 0) {
      clearInterval(iv);
      var u = params.get('url');
      var site = params.get('site');
      if (u) {
        chrome.tabs.getCurrent(function (tab) {
          chrome.runtime.sendMessage({ type: 'GRANT_OVERRIDE', site: site, url: u, tabId: tab && tab.id }, function () {
            location.href = u;
          });
        });
      }
    }
  }, 1000);
});
