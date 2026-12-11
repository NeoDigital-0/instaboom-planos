(function () {
  // Planos "Real Followers" iguais aos do upnexo.site (mesmo planSlug do sistema de pedidos)
  var PLANS = [
    { name: 'Growth',     slug: '6k',   qty: '6,000',     bonus: null,     price: '$29.90' },
    { name: 'Pro',        slug: '10k',  qty: '10,000',    bonus: '500',    price: '$39.90' },
    { name: 'Authority',  slug: '20k',  qty: '20,000',    bonus: '1,000',  price: '$69.90' },
    { name: 'Influencer', slug: '40k',  qty: '40,000',    bonus: '2,500',  price: '$119.90' },
    { name: 'Scale',      slug: '100k', qty: '100,000',   bonus: '5,000',  price: '$199.90' },
    { name: 'Dominance',  slug: '200k', qty: '200,000',   bonus: '15,000', price: '$299.90' },
    { name: 'Ultimate',   slug: '400k', qty: '400,000',   bonus: '25,000', price: '$499.90' },
    { name: 'Definitive', slug: '1M',   qty: '1,000,000', bonus: '50,000', price: '$999.90' }
  ];
  var API = 'https://upnexo.site/api/preorders';
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'src', 'front', 'fbclid', 'sck'];

  // UTMs: guarda as do anúncio para não perder se a pessoa navegar pelo site
  var qs = new URLSearchParams(location.search);
  var utm = {};
  try { utm = JSON.parse(sessionStorage.getItem('ib_utm') || '{}'); } catch (e) {}
  UTM_KEYS.forEach(function (k) { var v = qs.get(k); if (v) utm[k] = v; });
  if (!utm.src) utm.src = 'planos-v2';
  if (!utm.front) utm.front = 'v1';
  try { sessionStorage.setItem('ib_utm', JSON.stringify(utm)); } catch (e) {}

  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
    return m ? m[1] : null;
  }

  // Monta os cartões
  var grid = document.getElementById('plan-grid');
  PLANS.forEach(function (p, i) {
    var el = document.createElement('div');
    el.className = 'plan';
    el.innerHTML =
      '<div class="plan__name">' + p.name + '</div>' +
      '<div class="plan__qty">' + p.qty + ' <small>followers</small></div>' +
      (p.bonus ? '<span class="plan__bonus">+' + p.bonus + ' bonus followers</span>' : '') +
      '<div class="plan__price">' + p.price + '</div>' +
      '<ul class="plan__feat"><li>Real, active accounts</li><li>No password required</li><li>Delivery starts within 24h</li><li>One-time payment</li></ul>' +
      '<button class="plan__btn" data-i="' + i + '">Choose ' + p.name + ' →</button>';
    grid.appendChild(el);
  });

  // Modal
  var pm = document.getElementById('pm');
  var fUser = document.getElementById('pm-user');
  var fEmail = document.getElementById('pm-email');
  var fName = document.getElementById('pm-name');
  var err = document.getElementById('pm-err');
  var go = document.getElementById('pm-go');
  var current = null;

  function openModal(p) {
    current = p;
    document.getElementById('pm-plan').textContent = p.name + ' · ' + p.qty + ' followers' + (p.bonus ? ' + ' + p.bonus + ' bonus' : '') + ' · ' + p.price;
    err.hidden = true;
    pm.hidden = false;
    setTimeout(function () { fUser.focus(); }, 50);
    if (window.fbq) fbq('track', 'AddToCart', { content_name: p.name, currency: 'USD', value: parseFloat(p.price.replace(/[$,]/g, '')) });
  }
  function closeModal() { pm.hidden = true; go.disabled = false; go.textContent = 'Continue to secure checkout →'; }
  function showErr(msg) { err.textContent = msg; err.hidden = false; }

  grid.addEventListener('click', function (e) {
    var b = e.target.closest('.plan__btn');
    if (b) openModal(PLANS[+b.dataset.i]);
  });
  document.getElementById('pm-close').addEventListener('click', closeModal);
  pm.addEventListener('click', function (e) { if (e.target === pm) closeModal(); });

  go.addEventListener('click', function () {
    var user = fUser.value.trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[/?].*$/, '');
    var email = fEmail.value.trim();
    var name = fName.value.trim();
    if (!/^[A-Za-z0-9._]{1,30}$/.test(user)) return showErr('Please enter a valid Instagram username.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showErr('Please enter a valid email.');
    err.hidden = true;
    go.disabled = true;
    go.textContent = 'Starting secure checkout…';

    var u = {};
    Object.keys(utm).forEach(function (k) { u[k] = utm[k]; });
    var fbc = cookie('_fbc'), fbp = cookie('_fbp');
    if (fbc) u.fbc = fbc;
    if (fbp) u.fbp = fbp;

    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ instagramUsername: user, email: email, customerName: name || undefined, planSlug: current.slug, niche: 'aleatorio', utm: u })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, j: j }; });
    }).then(function (res) {
      if (res.status === 409 && res.j && res.j.error === 'duplicate_order') {
        closeModal();
        return alert('You already have an order in progress for this profile. Please check your email or contact orders@upnexo.site.');
      }
      if (!res.ok || !res.j.redirectUrl || !res.j.id) throw new Error('preorder');
      if (window.fbq) fbq('track', 'InitiateCheckout', { content_name: current.name, currency: 'USD', value: parseFloat(current.price.replace(/[$,]/g, '')) });
      // Mesmo formato de link que o upnexo.site usa para abrir o checkout
      var url = new URL(res.j.redirectUrl, 'https://upnexo.site');
      Object.keys(utm).forEach(function (k) { if (!url.searchParams.has(k)) url.searchParams.set(k, utm[k]); });
      url.searchParams.set('template', '9');
      url.searchParams.set('instagram_username', user);
      if (name) url.searchParams.set('name', name);
      url.searchParams.set('email', email);
      url.searchParams.set('external_reference', res.j.id);
      location.href = url.toString();
    }).catch(function () {
      go.disabled = false;
      go.textContent = 'Continue to secure checkout →';
      showErr('We could not start your checkout. Please try again or email orders@upnexo.site.');
    });
  });
})();
