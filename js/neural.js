/* Banner animation: a dotted neural network. Particles gather into layers of neuron clusters
   joined by dotted synapses, and a lime forward-pass wave sweeps across the layers. */
(function () {
  var hosts = document.querySelectorAll('.hero, .article-head');
  if (!hosts.length) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = document.createElement('style');
  css.textContent = '.nn-host{position:relative;overflow:hidden}.nn-host>*:not(canvas){position:relative;z-index:1}' +
    '.nn-canvas{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}' +
    '.nn-host h1,.nn-host p,.nn-host .eyebrow,.nn-host .byline strong{text-shadow:0 0 18px #F3F8EC,0 0 6px #F3F8EC,0 0 2px #F3F8EC}' +
    '.nn-narrow .nn-canvas{opacity:.28}';
  document.head.appendChild(css);

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function smooth(x) { return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); }

  // Network in a 0..1000 square: 4 -> 6 -> 6 -> 4, dotted edges, dense node clusters.
  var NET = (function () {
    var pts = [], counts = [4, 6, 6, 4], xs = [170, 390, 610, 830], layers = [];
    counts.forEach(function (n, l) {
      var span = n === 6 ? 580 : 420, top = 500 - span / 2, step = span / (n - 1), col = [];
      for (var i = 0; i < n; i++) col.push({ x: xs[l], y: top + i * step });
      layers.push(col);
    });
    for (var l = 0; l < layers.length - 1; l++) {
      var A = layers[l], B = layers[l + 1];
      for (var a = 0; a < A.length; a++) for (var b = 0; b < B.length; b++) {
        if (Math.abs(a / (A.length - 1) - b / (B.length - 1)) > 0.56) continue;
        var d = Math.hypot(B[b].x - A[a].x, B[b].y - A[a].y), steps = Math.max(4, Math.round(d / 12));
        for (var s = 1; s < steps; s++) {
          var u = s / steps;
          pts.push({ x: A[a].x + (B[b].x - A[a].x) * u, y: A[a].y + (B[b].y - A[a].y) * u, node: false, layer: l + u });
        }
      }
    }
    layers.forEach(function (col, l) {
      col.forEach(function (nd) {
        for (var k = 0; k < 38; k++) {
          var ang = Math.random() * 6.283, rad = k < 16 ? 20 + (Math.random() - .5) * 3 : Math.sqrt(Math.random()) * 14;
          pts.push({ x: nd.x + Math.cos(ang) * rad, y: nd.y + Math.sin(ang) * rad, node: true, layer: l });
        }
      });
    });
    return shuffle(pts);
  })();

  hosts.forEach(function (host) {
    host.classList.add('nn-host');
    var cv = document.createElement('canvas');
    cv.className = 'nn-canvas';
    cv.setAttribute('aria-hidden', 'true');
    host.insertBefore(cv, host.firstChild);
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, midY = 0, textRight = 0, dpr = 1, parts = [], startMs = 0, running = false, visible = true;

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = host.clientWidth; H = host.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      // Right edge of the actual text in the banner, so the network sits in the free space beside it.
      var hr = host.getBoundingClientRect(); textRight = 0;
      var phone = W < 700, h1 = host.querySelector('h1');
      host.querySelectorAll(phone ? 'h1, .eyebrow, .back' : 'h1, p, .eyebrow, .byline, .back').forEach(function (el) {
        var rg = document.createRange(); rg.selectNodeContents(el);
        textRight = Math.max(textRight, rg.getBoundingClientRect().right - hr.left);
      });
      textRight += phone ? 12 : 24;
      // On phones the network sits beside the headline, vertically centred on it.
      var h1r = h1 ? h1.getBoundingClientRect() : hr;
      midY = phone ? (h1r.top + h1r.bottom) / 2 - hr.top : H / 2;
      var count = W < 700 ? 1500 : 2200;
      parts = [];
      for (var i = 0; i < count; i++) {
        var np = NET[i % NET.length], ang = Math.random() * 6.283, rad = 260 + Math.random() * 200;
        parts.push({
          sx: 500 + Math.cos(ang) * rad, sy: 500 + Math.sin(ang) * rad,
          nx: np.x + (Math.random() - .5) * 1.8, ny: np.y + (Math.random() - .5) * 1.8,
          node: np.node, layer: np.layer,
          r: (W < 700 ? .8 : 1.15) + Math.random() * (W < 700 ? .4 : .55),
          ph: Math.random() * 6.283,
          delay: (np.layer / 3) * .45 + Math.random() * .3
        });
      }
    }

    function draw(ms) {
      if (!startMs) startMs = ms;
      var t = reduce ? 6 : (ms - startMs) / 1000;
      var room = W - textRight, phone = W < 700;
      var wide = phone ? room >= 110 : (W >= 900 && room >= 280);
      var size = !wide ? Math.min(W * 0.9, H * 0.9) : phone ? Math.min(room * 1.05, 210) : Math.min(room * 0.86, H * 0.86, 520);
      var sc = size / 1000;
      var cx = wide ? textRight + room / 2 : W / 2;
      var cy = wide ? Math.max(size * .5, midY) : H / 2;
      var wave = ((t * 0.85) % 4.4) - 0.5; // forward pass across layers 0..3

      host.classList.toggle('nn-narrow', !wide);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var k = reduce ? 1 : smooth((t - p.delay) / 1.3);
        var swirl = (1 - k) * 0.9, ca = Math.cos(swirl), sa = Math.sin(swirl);
        var nx = (p.nx - 500), ny = (p.ny - 500);
        var tx = nx * ca - ny * sa, ty = nx * sa + ny * ca;
        var x = cx + ((p.sx - 500) + (tx - (p.sx - 500)) * k) * sc + Math.sin(t * 1.1 + p.ph) * .65;
        var y = cy + ((p.sy - 500) + (ty - (p.sy - 500)) * k) * sc + Math.cos(t * .9 + p.ph) * .65;

        var e = Math.exp(-Math.pow((p.layer - wave) / .45, 2));
        var a = .58 + .34 * k, col;
        if (p.node) col = e > .45 ? '#AADD54' : '#105448';
        else { col = e > .5 ? '#89C943' : '#738B77'; a *= .42 + e * .45; }
        a += e * .16;
        ctx.globalAlpha = Math.min(1, a);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x, y, p.r * (1 + e * .42), 0, 6.283);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function frame(ms) {
      running = false;
      draw(ms);
      if (!reduce && visible && !document.hidden) { running = true; requestAnimationFrame(frame); }
    }
    function start() { if (!running) { running = true; requestAnimationFrame(frame); } }

    build();
    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { build(); start(); }, 150);
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); }).observe(host);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
    start();
  });
})();
