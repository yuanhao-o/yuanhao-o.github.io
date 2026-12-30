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
})();
