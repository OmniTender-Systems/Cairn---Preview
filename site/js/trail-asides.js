/**
 * Soft trail asides — Pebble voice for lost paths and not-yet links.
 * Register-safe: trail/world language only. CSP: load as script-src 'self'.
 */
(function () {
  'use strict';

  var LOST = [
    "I stacked these stones carefully, then walked the wrong way myself. Classic me.",
    "This clearing is empty on purpose — or I misread the map. Fifty-fifty.",
    "No cairn here yet. I checked under a leaf. Twice.",
    "If you meant to be somewhere else, no harm done. I get lost for sport.",
    "A path that ends in quiet is still a path. Shall we turn back together?"
  ];

  var SOON = [
    "That trail is still growing moss. The stones aren't ready to point yet.",
    "I'd lead you there, but I'd only walk us into a shrub. It's not open yet.",
    "Someone left a note: 'not yet — leave room for the traveler.' That someone was me.",
    "This fork is marked for later. Take what you need elsewhere; it'll keep.",
    "The waymark for this one is still a pebble in my pocket. Soon."
  ];

  var EARLY = [
    "You found the thank-you stone early — the email usually arrives first. No rush.",
    "If the letter's still unsent, that's fine. This page waits patiently.",
    "I put the kettle on before the mail left. Ambitious of me."
  ];

  var TIPS = {
    home: 'Find your trail = signup preview (privacy + arrival paths; no account yet). Playtest interest = short alpha try. Pseudonyms welcome.',
    playtest: 'First hand-raise? Email with subject Playtest — use a pseudonym. Nothing publishes publicly from this page.',
    register: 'This is a signup preview — nothing is stored. Walk the steps; raise a hand by email at the end if you like.'
  };

  var SOON_TITLES = {
    community: 'Community',
    discord: 'Community',
    donate: 'Support',
    support: 'Support',
    blog: 'Dev notes',
    newsletter: 'Newsletter',
    app: 'The trail app',
    alpha: 'The trail app',
    default: 'This path'
  };

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function fillAsides() {
    document.querySelectorAll('[data-trail-aside]').forEach(function (el) {
      var kind = el.getAttribute('data-trail-aside') || 'lost';
      var pool = LOST;
      if (kind === 'soon') pool = SOON;
      else if (kind === 'early') pool = EARLY;
      el.textContent = pick(pool);
    });
  }

  function wireSoonLinks() {
    document.querySelectorAll('a[data-trail="soon"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var to = a.getAttribute('data-soon') || 'default';
        e.preventDefault();
        window.location.href = '/soon/?to=' + encodeURIComponent(to);
      });
    });
  }

  function paintSoonPage() {
    var main = document.querySelector('[data-soon-page]');
    if (!main) return;
    var params = new URLSearchParams(window.location.search);
    var to = (params.get('to') || 'default').toLowerCase();
    var title = SOON_TITLES[to] || SOON_TITLES.default;
    var h1 = main.querySelector('[data-soon-title]');
    if (h1) h1.textContent = title + ' — not yet';
  }

  function firstVisitTip() {
    var tipKey = document.body.getAttribute('data-tip-key');
    var tipText = tipKey && TIPS[tipKey];
    if (!tipKey || !tipText) return;
    try {
      var storageKey = 'cairn-tip-' + tipKey + '-v1';
      if (localStorage.getItem(storageKey) === '1') return;
      var card = document.querySelector('main.glass-card');
      if (!card) return;
      var tip = document.createElement('p');
      tip.className = 'quiet trail-aside';
      tip.setAttribute('role', 'status');
      tip.style.fontStyle = 'normal';
      tip.textContent = tipText;
      card.appendChild(tip);
      localStorage.setItem(storageKey, '1');
      setTimeout(function () { tip.remove(); }, 11000);
    } catch (e) { /* ignore */ }
  }

  function init() {
    fillAsides();
    wireSoonLinks();
    paintSoonPage();
    firstVisitTip();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
