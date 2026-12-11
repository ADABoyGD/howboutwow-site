// "Get on the list." footer signup for the default brand's store pages.
(function () {
  var params = new URLSearchParams(location.search);
  if (params.get('brand')) return;
  var foot = document.querySelector('.site-foot');
  if (!foot || foot.querySelector('.site-signup')) return;
  var BASE = location.pathname.indexOf('/store') === 0 ? '/store' : '';
  var OK = "You're on the list. Good choice.";
  var FAIL = "That didn't take. Try again?";
  var form = document.createElement('form');
  form.className = 'site-signup';
  form.noValidate = true;
  form.innerHTML =
    '<p class="site-signup-head"><b>Get on the list.</b> <span>New drops and news. No spam.</span></p>' +
    '<p class="site-signup-row"><label class="site-sr" for="site-signup-email">Email</label>' +
    '<input id="site-signup-email" type="email" name="email" autocomplete="email" inputmode="email" placeholder="you@email.com" required maxlength="254">' +
    '<input class="site-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
    '<button type="submit">I\u2019m in</button></p>' +
    '<small class="site-signup-consent">By signing up you agree to get our emails. Unsubscribe anytime.</small>' +
    '<p class="site-signup-msg" role="status" aria-live="polite"></p>';
  foot.appendChild(form);
  var msg = form.querySelector('.site-signup-msg');
  var btn = form.querySelector('button');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = FAIL; return; }
    btn.disabled = true; msg.textContent = '';
    fetch(BASE + '/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, website: form.website.value, source: 'store' + (location.pathname.replace(/^\/store/, '') || '/') })
    }).then(function (r) { return r.json().then(function (d) { return r.ok && d.ok; }); })
      .then(function (ok) {
        msg.textContent = ok ? OK : FAIL;
        if (ok) { form.email.value = ''; form.classList.add('is-done'); }
      })
      .catch(function () { msg.textContent = FAIL; })
      .then(function () { btn.disabled = false; });
  });
})();
