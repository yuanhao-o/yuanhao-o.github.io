(function () {
  var dock = document.querySelector('.dock');
  var area = document.getElementById('mainArea');
  var app = document.getElementById('appContainer');
  if (!dock || !area || !app || typeof dock.animate !== 'function') return;

  var DUR = 480;
  var EASE = 'cubic-bezier(.25,1,.5,1)';
  var anim = null;

  function isSheet() {
    return window.matchMedia('(max-width:720px)').matches &&
      !window.matchMedia('(max-height:520px) and (orientation:landscape)').matches;
  }

  function stop() {
    if (!anim) return;
    var a = anim;
    anim = null;
    try { a.cancel(); } catch (e) {}
    dock.style.position = '';
    dock.style.zIndex = '';
    area.style.overflow = '';
  }

  function play(from) {
    stop();
    if (!from || !isSheet()) return;
    var to = dock.getBoundingClientRect();
    if (!to.width || !to.height) return;
    var dx = from.left - to.left;
    var dy = from.top - to.top;
    var sx = from.width / to.width;
    var sy = from.height / to.height;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;

    if (app.classList.contains('split')) area.style.overflow = 'visible';
    var run = dock.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', transformOrigin: 'top left' },
      { transform: 'translate(0,0) scale(1,1)', transformOrigin: 'top left' }
    ], { duration: DUR, easing: EASE });
    anim = run;
    var done = function () {
      if (anim !== run) return;
      anim = null;
      dock.style.position = '';
      dock.style.zIndex = '';
      area.style.overflow = '';
    };
    run.addEventListener('finish', done);
    run.addEventListener('cancel', done);
  }

  function wrap(name) {
    var orig = window[name];
    if (typeof orig !== 'function') return;
    window[name] = function () {
      var active = isSheet();
      var from = active ? dock.getBoundingClientRect() : null;
      if (active) stop();
      var before = app.classList.contains('split');
      var res = orig.apply(this, arguments);
      var after = app.classList.contains('split');
      if (active && before !== after && from) play(from);
      return res;
    };
  }

  wrap('openPanel');
  wrap('closePanel');

  var toastEl = document.getElementById('toast');
  var toastMq = window.matchMedia('(max-width:720px), (max-height:520px) and (orientation:landscape)');

  function dockLayoutTop() {
    var el = dock, top = 0;
    while (el && el !== document.body) {
      top += el.offsetTop;
      el = el.offsetParent;
    }
    return top;
  }

  function placeToast(snap) {
    if (!toastEl) return;
    if (!toastMq.matches) { toastEl.style.bottom = ''; return; }
    if (!dock.offsetHeight) return;
    var bottom = Math.round(window.innerHeight - dockLayoutTop() + 12);
    if (bottom < 16) bottom = 16;
    if (snap) {
      var tr = toastEl.style.transition;
      toastEl.style.transition = 'none';
      toastEl.style.bottom = bottom + 'px';
      void toastEl.offsetWidth;
      toastEl.style.transition = tr;
    } else {
      toastEl.style.bottom = bottom + 'px';
    }
  }

  if (toastEl && typeof window.showToast === 'function') {
    var rawShowToast = window.showToast;
    window.showToast = function () {
      placeToast(true);
      return rawShowToast.apply(this, arguments);
    };
    new MutationObserver(function () { placeToast(false); })
      .observe(app, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', function () { placeToast(false); });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { placeToast(false); }, 120);
    });
  }
})();
