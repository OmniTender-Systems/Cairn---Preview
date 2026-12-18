/**
 * Public signup scaffold — preview only, no network / no PII storage.
 * Ends in soft terminal jokes until live signup is ready.
 */
(function () {
  'use strict';

  var trailName = '';
  var chosenPath = '';

  var TERMINAL = {
    device: [
      "I'd ask your device for a quiet nod… but the passkey path is still packing its bag.",
      "Touch ID would go here. Today I only have a pebble and good intentions.",
      "Your device keeps the secret. We're still carving the keyhole."
    ],
    email: [
      "I'd send the quiet link, but the messenger is still tying their boots.",
      "Your inbox would get one temporary stone. Not today — the stamps aren't dry.",
      "A one-time link, then gone. The post office opens when the trail does."
    ],
    sms: [
      "I'd tap out a short code, but the signal stone is still warming up.",
      "One code, used once, then forgotten. We're still teaching the pigeon.",
      "Your number would never walk the trail — only open the gate. Gate's not hung yet."
    ],
    default: [
      "You walked the preview trail all the way to the last stone. Well walked.",
      "The real gate isn't open yet — but you know where it will be. That counts.",
      "I stacked the welcome cairn early. Ambitious of me. Come back when it settles."
    ]
  };

  function qs(sel) { return document.querySelector(sel); }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function setStatus(id, msg, type) {
    var el = qs('#' + id);
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'status' + (type ? ' ' + type : '');
  }

  function setDots(active) {
    for (var i = 0; i < 4; i++) {
      var d = qs('#dot-' + i);
      if (!d) continue;
      d.className = 'trail-dot' + (i === active ? ' active' : i < active ? ' done' : '');
    }
  }

  function goToStep(n) {
    for (var i = 0; i < 4; i++) {
      var s = qs('#step-' + i);
      if (!s) continue;
      if (i === n) s.classList.add('visible');
      else s.classList.remove('visible');
    }
    setDots(n);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function validateName(n) {
    if (!n) return 'Choose a trail name to continue.';
    if (n.length < 3) return 'At least 3 characters, please.';
    if (n.length > 32) return 'Keep it to 32 characters or fewer.';
    if (!/^[a-zA-Z0-9_\-]+$/.test(n)) return 'Letters, numbers, underscores and hyphens only.';
    return '';
  }

  function showPathDetail(path) {
    chosenPath = path;
    document.querySelectorAll('.path-card').forEach(function (c) {
      c.classList.toggle('selected', c.getAttribute('data-path') === path);
    });
    ['device', 'email', 'sms'].forEach(function (p) {
      var panel = qs('#detail-' + p);
      if (panel) panel.hidden = p !== path;
    });
    setStatus('path-status', '', '');
    var cont = qs('#btn-path-continue');
    if (cont) {
      cont.disabled = false;
      cont.textContent = 'Continue preview →';
    }
  }

  function paintTerminal() {
    var heading = qs('#step3-heading');
    var tag = qs('#step3-tag');
    var aside = qs('#step3-aside');
    var nameEl = qs('#step3-name');

    if (nameEl) {
      nameEl.textContent = trailName
        ? ('Trail name for this preview: ' + trailName)
        : '';
    }
    if (heading) heading.textContent = 'The gate is still settling';
    if (tag) {
      tag.textContent = chosenPath === 'device'
        ? 'This device — preview only.'
        : chosenPath === 'email'
          ? 'A quiet link — preview only.'
          : chosenPath === 'sms'
            ? 'A short code — preview only.'
            : 'Signup preview complete.';
    }
    var pool = TERMINAL[chosenPath] || TERMINAL.default;
    if (aside) aside.textContent = pick(pool.concat(TERMINAL.default));
  }

  function wire() {
    var root = qs('[data-register-scaffold]');
    if (!root) return;

    qs('#btn-welcome-next').addEventListener('click', function () {
      goToStep(1);
    });

    var nameInput = qs('#trail-name-input');
    nameInput.addEventListener('input', function () {
      var err = validateName(this.value.trim());
      setStatus('name-status', err || '', err ? 'error' : '');
    });
    nameInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') qs('#btn-name-next').click();
    });
    qs('#btn-name-next').addEventListener('click', function () {
      var val = nameInput.value.trim();
      var err = validateName(val);
      if (err) {
        setStatus('name-status', err, 'error');
        nameInput.focus();
        return;
      }
      trailName = val;
      goToStep(2);
    });
    qs('#btn-name-back').addEventListener('click', function () {
      goToStep(0);
    });

    document.querySelectorAll('.path-card').forEach(function (card) {
      card.addEventListener('click', function () {
        showPathDetail(this.getAttribute('data-path'));
      });
    });
    qs('#btn-path-back').addEventListener('click', function () {
      goToStep(1);
    });
    qs('#btn-path-continue').addEventListener('click', function () {
      if (!chosenPath) {
        setStatus('path-status', 'Pick how you would like to arrive.', 'error');
        return;
      }
      paintTerminal();
      goToStep(3);
    });

    qs('#btn-terminal-back').addEventListener('click', function () {
      goToStep(2);
    });
    qs('#btn-terminal-again').addEventListener('click', function () {
      paintTerminal();
    });

    // Mailto waitlist with optional trail name in body (user still confirms send)
    var waitlist = qs('#btn-waitlist');
    if (waitlist) {
      waitlist.addEventListener('click', function () {
        var subject = encodeURIComponent('Trail');
        var body = encodeURIComponent(
          trailName
            ? ('Trail name I tried in the preview: ' + trailName + '\n\n(Optional note below)\n')
            : ''
        );
        waitlist.setAttribute('href', 'mailto:hello@trycairn.org?subject=' + subject + '&body=' + body);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wire);
  } else {
    wire();
  }
})();
