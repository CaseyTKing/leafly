/* ==========================================================================
   Leafly marketing site — shared behaviour
   - theme toggle (light / dark / system), remembered in localStorage
   - mobile nav
   - demo account: a pretend session stored only in this browser. No server,
     no real auth. Mirrors the app's Settings > Account actions and the Shop
     plan picker (see static/shop.js, screens/settings.js).
   ========================================================================== */

(function () {
  'use strict';

  /* ---------- Theme ---------- */

  var THEME_KEY = 'leafly:theme';

  function storedTheme() {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch (e) {
      return null;
    }
  }

  function systemDark() {
    return window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function effectiveTheme() {
    return storedTheme() || (systemDark() ? 'dark' : 'light');
  }

  function applyTheme(mode) {
    var root = document.documentElement;
    if (mode === 'light' || mode === 'dark') {
      root.setAttribute('data-theme', mode);
    } else {
      root.removeAttribute('data-theme');
    }
    updateThemeButtons();
  }

  function updateThemeButtons() {
    var dark = effectiveTheme() === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute(
        'aria-label',
        dark ? 'Switch to light theme' : 'Switch to dark theme'
      );
      var sun = btn.querySelector('.i-sun');
      var moon = btn.querySelector('.i-moon');
      if (sun && moon) {
        sun.classList.toggle('hide', !dark);
        moon.classList.toggle('hide', dark);
      }
    });
  }

  function toggleTheme() {
    var next = effectiveTheme() === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {}
    applyTheme(next);
  }

  // Apply as early as possible to limit flash.
  applyTheme(storedTheme());

  /* ---------- Plans (kept in sync with static/shop.js) ---------- */

  var PLANS = {
    free: {
      id: 'free',
      tier: 'Free',
      name: 'Sprout',
      price: 'Free',
      period: '',
      tagline: 'Everything you need to keep a handful of plants happy.',
      features: ['Track up to 3 plants', 'Watering reminders', 'Local weather'],
    },
    pro: {
      id: 'pro',
      tier: 'Pro',
      name: 'Grove',
      price: '£3.99',
      period: '/ mo',
      tagline: 'For collectors — unlimited plants and live sensor sync.',
      features: [
        'Unlimited plants',
        'Live moisture-sensor sync',
        'Care history & trends',
        'Priority support',
      ],
    },
    max: {
      id: 'max',
      tier: 'Max',
      name: 'Canopy',
      price: '£7.99',
      period: '/ mo',
      tagline: 'The whole indoor jungle — every sensor, every insight.',
      features: [
        'Everything in Grove',
        'Automatic watering schedules',
        'Room-by-room dashboards',
        'AI plant-health diagnostics',
        'Early access to new features',
      ],
    },
  };
  var PLAN_IDS = ['free', 'pro', 'max'];

  function getPlan(id) {
    return PLANS[id] || PLANS.free;
  }

  /* ---------- Demo account store ---------- */

  var ACCOUNT_KEY = 'leafly:demo-account';

  var DEFAULT_PREFS = {
    tempUnit: 'C',
    moistureFormat: 'percent',
    wateringReminders: true,
    sensorAlerts: true,
  };

  function loadAccount() {
    try {
      var raw = localStorage.getItem(ACCOUNT_KEY);
      if (!raw) return null;
      var acc = JSON.parse(raw);
      acc.prefs = Object.assign({}, DEFAULT_PREFS, acc.prefs || {});
      if (!acc.plan) acc.plan = 'free';
      return acc;
    } catch (e) {
      return null;
    }
  }

  function saveAccount(acc) {
    try {
      localStorage.setItem(ACCOUNT_KEY, JSON.stringify(acc));
    } catch (e) {}
  }

  function clearAccount() {
    try {
      localStorage.removeItem(ACCOUNT_KEY);
    } catch (e) {}
  }

  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch (e) {
      return iso;
    }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      }[c];
    });
  }

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ---------- Boot ---------- */

  document.addEventListener('DOMContentLoaded', function () {
    updateThemeButtons();

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', toggleTheme);
    });

    var navToggle = document.querySelector('[data-nav-toggle]');
    var navLinks = document.getElementById('nav-links');
    if (navToggle && navLinks) {
      navToggle.addEventListener('click', function () {
        var open = navLinks.classList.toggle('open');
        navToggle.setAttribute('aria-expanded', String(open));
      });
    }

    // React to system theme changes only while on "system" (no stored pref).
    if (window.matchMedia) {
      window
        .matchMedia('(prefers-color-scheme: dark)')
        .addEventListener('change', function () {
          if (!storedTheme()) applyTheme(null);
        });
    }

    var mount = document.getElementById('account-app');
    if (mount) initAccount(mount);

    var yr = document.getElementById('year');
    if (yr) yr.textContent = new Date().getFullYear();
  });

  /* ---------- Account page ---------- */

  function initAccount(mount) {
    render();

    function render() {
      var acc = loadAccount();
      mount.innerHTML = acc ? dashboardHTML(acc) : authHTML();
      acc ? wireDashboard() : wireAuth();
    }

    /* --- Signed-out: log in / sign up --- */

    function authHTML() {
      return [
        '<div class="section-head center">',
        '  <span class="eyebrow">Account demo</span>',
        '  <h2>Try the account demo</h2>',
        '  <p>See how managing your plan and preferences will work. Your real ',
        'Leafly account lives in the app.</p>',
        '</div>',
        '<div class="banner">',
        icon('info'),
        '  <span><strong>This is a demo, not the real Leafly sign-in.</strong> ',
        'Don\'t use your real email or password; make them up. Nothing is sent ',
        'anywhere and no real account is created. It\'s saved in this browser only.</span>',
        '</div>',
        '<div class="form-card glass glass-solid">',
        '  <div class="tabs" role="tablist">',
        '    <button role="tab" data-tab="login" aria-selected="true">Demo log in</button>',
        '    <button role="tab" data-tab="signup" aria-selected="false">Demo sign up</button>',
        '  </div>',
        '  <div data-msg></div>',
        '  <form data-form>',
        '    <div class="field">',
        '      <label for="ac-email">Email (make one up)</label>',
        '      <input id="ac-email" name="email" type="email" ',
        '        autocomplete="off" placeholder="demo@example.com" required>',
        '    </div>',
        '    <div class="field">',
        '      <label for="ac-pass">Password (not your real one, 6+ characters)</label>',
        '      <input id="ac-pass" name="password" type="password" ',
        '        autocomplete="off" placeholder="anything-123" required>',
        '    </div>',
        '    <button class="btn btn-block" type="submit" data-submit>Enter the demo</button>',
        '  </form>',
        '</div>',
      ].join('');
    }

    function wireAuth() {
      var mode = 'login';
      var tabs = mount.querySelectorAll('[data-tab]');
      var form = mount.querySelector('[data-form]');
      var submit = mount.querySelector('[data-submit]');
      var msg = mount.querySelector('[data-msg]');

      tabs.forEach(function (t) {
        t.addEventListener('click', function () {
          mode = t.dataset.tab;
          tabs.forEach(function (x) {
            x.setAttribute('aria-selected', String(x === t));
          });
          submit.textContent = mode === 'login' ? 'Enter the demo' : 'Create demo account';
          msg.innerHTML = '';
        });
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var email = field(form, 'email').value.trim();
        var pass = field(form, 'password').value;

        if (!EMAIL_RE.test(email)) {
          return showMsg(msg, 'err', 'Please enter a valid email address.');
        }
        if (pass.length < 6) {
          return showMsg(
            msg,
            'err',
            'Password must be at least 6 characters.'
          );
        }

        var existing = loadAccount();
        saveAccount({
          email: email,
          displayName: email.split('@')[0],
          createdAt:
            existing && existing.email === email
              ? existing.createdAt
              : new Date().toISOString(),
          plan: (existing && existing.plan) || 'free',
          prefs: (existing && existing.prefs) || Object.assign({}, DEFAULT_PREFS),
        });
        render();
      });
    }

    /* --- Signed-in: account dashboard --- */

    function dashboardHTML(acc) {
      var plan = getPlan(acc.plan);
      return [
        '<div class="section-head">',
        '  <span class="eyebrow">Your account</span>',
        '  <h2>Hi, ' + esc(acc.displayName) + '</h2>',
        '  <p>Signed in as ' + esc(acc.email) + '</p>',
        '</div>',
        '<div class="banner">',
        icon('info'),
        '  <span>Demo account — every change here is saved to this browser ',
        'only. Use the Leafly app for a real account.</span>',
        '</div>',
        '<div class="account-grid">',

        '  <section class="panel glass">',
        '    <h3>Profile</h3>',
        '    <p class="sub">Details from your Leafly account.</p>',
        '    <div class="kv"><span class="k">Email</span>',
        '      <span class="v">' + esc(acc.email) + '</span></div>',
        '    <div class="kv"><span class="k">Display name</span>',
        '      <span class="v">' + esc(acc.displayName) + '</span></div>',
        '    <div class="kv"><span class="k">Member since</span>',
        '      <span class="v">' + esc(fmtDate(acc.createdAt)) + '</span></div>',
        '  </section>',

        '  <section class="panel glass">',
        '    <h3>Subscription</h3>',
        '    <p class="sub">' + esc(plan.name) + ' · ' + esc(plan.tier) +
          (plan.price === 'Free'
            ? ' — Free'
            : ' — ' + esc(plan.price) + ' ' + esc(plan.period)) +
          '</p>',
        '    <div class="plan-picker" data-plan-picker>' + planPicker(acc.plan) +
          '</div>',
        '    <p class="disclaimer">Demo — no payment is taken.</p>',
        '  </section>',

        '  <section class="panel glass">',
        '    <h3>Account</h3>',
        '    <p class="sub">Email, password and sign out.</p>',
        '    <div data-account-actions>' + accountActions() + '</div>',
        '  </section>',

        '  <section class="panel glass">',
        '    <h3>Preferences</h3>',
        '    <p class="sub">Match the app\'s Measurements & Notifications.</p>',
        '    <div class="toggle-row">',
        '      <span>Temperature</span>',
        '      <select data-pref="tempUnit">',
        opt('C', '°C', acc.prefs.tempUnit),
        opt('F', '°F', acc.prefs.tempUnit),
        '      </select>',
        '    </div>',
        '    <div class="toggle-row">',
        '      <span>Moisture display</span>',
        '      <select data-pref="moistureFormat">',
        opt('percent', 'Percent', acc.prefs.moistureFormat),
        opt('band', 'Dry / Moist / Wet', acc.prefs.moistureFormat),
        '      </select>',
        '    </div>',
        '    ' + toggle('wateringReminders', 'Watering reminders', acc.prefs.wateringReminders),
        '    ' + toggle('sensorAlerts', 'Sensor offline / low battery', acc.prefs.sensorAlerts),
        '  </section>',

        '</div>',
      ].join('');
    }

    function planPicker(current) {
      return PLAN_IDS.map(function (id) {
        var p = PLANS[id];
        var isCur = id === current;
        return (
          '<label class="plan-opt" data-current="' + isCur + '">' +
          '<input type="radio" name="plan" value="' + id + '"' +
          (isCur ? ' checked' : '') +
          '>' +
          '<span><b>' + esc(p.name) + '</b> · ' + esc(p.tier) + '</span>' +
          '<span class="price">' + esc(p.price) +
          (p.period ? ' <small>' + esc(p.period) + '</small>' : '') +
          '</span>' +
          '</label>'
        );
      }).join('');
    }

    function accountActions() {
      return [
        '<div class="action-list">',
        '  <button data-act="email">Change email</button>',
        '  <button data-act="password">Change password</button>',
        '  <button data-act="signout">Sign out</button>',
        '  <button class="danger" data-act="delete">Delete account</button>',
        '</div>',
      ].join('');
    }

    function wireDashboard() {
      var acc = loadAccount();

      // Plan picker
      mount
        .querySelectorAll('[data-plan-picker] input[name="plan"]')
        .forEach(function (radio) {
          radio.addEventListener('change', function () {
            acc = loadAccount();
            acc.plan = radio.value;
            saveAccount(acc);
            render();
          });
        });

      // Preferences
      mount.querySelectorAll('[data-pref]').forEach(function (el) {
        el.addEventListener('change', function () {
          acc = loadAccount();
          var key = el.dataset.pref;
          acc.prefs[key] =
            el.type === 'checkbox' ? el.checked : el.value;
          saveAccount(acc);
        });
      });

      // Account actions — one delegated listener on the container, which
      // survives innerHTML swaps into the inline forms and back.
      var actionsHost = mount.querySelector('[data-account-actions]');
      actionsHost.addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-act]');
        if (!btn) return;
        var act = btn.dataset.act;

        if (act === 'signout') {
          clearAccount();
          return render();
        }
        if (act === 'delete') {
          if (
            window.confirm(
              'Delete this demo account? This clears it from your browser and cannot be undone.'
            )
          ) {
            clearAccount();
            render();
          }
          return;
        }
        if (act === 'email') {
          actionsHost.innerHTML = inlineEmailForm(loadAccount().email);
          wireInline(actionsHost, 'email');
          return;
        }
        if (act === 'password') {
          actionsHost.innerHTML = inlinePasswordForm();
          wireInline(actionsHost, 'password');
          return;
        }
      });
    }

    function inlineEmailForm(current) {
      return [
        '<form class="inline-form" data-inline>',
        '  <div data-msg></div>',
        '  <div class="field">',
        '    <label for="new-email">New email</label>',
        '    <input id="new-email" name="email" type="email" value="' +
          esc(current) + '" required>',
        '  </div>',
        '  <div style="display:flex; gap:10px;">',
        '    <button class="btn btn-sm" type="submit">Save email</button>',
        '    <button class="btn btn-sm btn-ghost" type="button" data-cancel>Cancel</button>',
        '  </div>',
        '</form>',
      ].join('');
    }

    function inlinePasswordForm() {
      return [
        '<form class="inline-form" data-inline>',
        '  <div data-msg></div>',
        '  <div class="field">',
        '    <label for="cur-pass">Current password (demo)</label>',
        '    <input id="cur-pass" name="current" type="password" ',
        '      autocomplete="off" required>',
        '  </div>',
        '  <div class="field">',
        '    <label for="new-pass">New password (demo)</label>',
        '    <input id="new-pass" name="next" type="password" ',
        '      autocomplete="off" required>',
        '  </div>',
        '  <div style="display:flex; gap:10px;">',
        '    <button class="btn btn-sm" type="submit">Save password</button>',
        '    <button class="btn btn-sm btn-ghost" type="button" data-cancel>Cancel</button>',
        '  </div>',
        '</form>',
      ].join('');
    }

    function wireInline(host, kind) {
      var form = host.querySelector('[data-inline]');
      var msg = host.querySelector('[data-msg]');

      host.querySelector('[data-cancel]').addEventListener('click', function () {
        host.innerHTML = accountActions();
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var acc = loadAccount();

        if (kind === 'email') {
          var next = field(form, 'email').value.trim();
          if (!EMAIL_RE.test(next)) {
            return showMsg(msg, 'err', 'Please enter a valid email address.');
          }
          acc.email = next;
          acc.displayName = next.split('@')[0];
          saveAccount(acc);
          render();
          return;
        }

        if (kind === 'password') {
          if (field(form, 'next').value.length < 6) {
            return showMsg(
              msg,
              'err',
              'New password must be at least 6 characters.'
            );
          }
          // Demo: nothing to store — just confirm.
          host.innerHTML =
            '<div class="form-msg ok">Password updated.</div>' +
            accountActions();
          setTimeout(function () {
            var m = host.querySelector('.form-msg.ok');
            if (m) m.remove();
          }, 3000);
          return;
        }
      });
    }

    function opt(value, label, current) {
      return (
        '<option value="' + value + '"' +
        (value === current ? ' selected' : '') +
        '>' + label + '</option>'
      );
    }

    function toggle(key, label, on) {
      return [
        '<div class="toggle-row">',
        '  <span>' + label + '</span>',
        '  <span class="switch">',
        '    <input type="checkbox" data-pref="' + key + '"' +
          (on ? ' checked' : '') + ' aria-label="' + label + '">',
        '    <span class="track"></span>',
        '  </span>',
        '</div>',
      ].join('');
    }
  }

  function showMsg(host, kind, text) {
    host.innerHTML =
      '<div class="form-msg ' + kind + '">' + esc(text) + '</div>';
  }

  // Look up a form control by name — more portable than `form.<name>`.
  function field(form, name) {
    return (
      (form.elements && form.elements.namedItem(name)) ||
      form.querySelector('[name="' + name + '"]')
    );
  }

  /* ---------- Inline icons ---------- */

  function icon(name) {
    var paths = {
      info:
        '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    };
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' +
      (paths[name] || '') +
      '</svg>'
    );
  }
})();
