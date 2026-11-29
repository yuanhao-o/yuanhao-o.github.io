(function () {
  if (!window.THREE || window.__earthHooked) return;
  window.__earthHooked = true;

  var S = THREE.Scene;
  THREE.Scene = function () {
    var s = new S();
    (window.__scenes = window.__scenes || []).push(s);
    return s;
  };
  THREE.Scene.prototype = S.prototype;

  var R = THREE.WebGLRenderer;
  THREE.WebGLRenderer = function () {
    var r = new (Function.prototype.bind.apply(R, [null].concat([].slice.call(arguments))))();
    (window.__renderers = window.__renderers || []).push(r);

    var cv = r.domElement;
    var main = cv.id === 'scene';
    var origSetSize = r.setSize;

    r.setSize = function (w, h) {
      cv.style.width = '';
      cv.style.height = '';
      return origSetSize.call(r, cv.clientWidth || w, cv.clientHeight || h, false);
    };

    var applyPR = function () {
      var pr = Math.min(window.devicePixelRatio || 1, 2);
      if (pr > 1 && r.getPixelRatio() !== pr) r.setPixelRatio(pr);
    };

    var sync = function () {
      var cw = cv.clientWidth, ch = cv.clientHeight;
      if (!cw || !ch) return;
      var pr = r.getPixelRatio();
      if (cv.width !== Math.round(cw * pr) || cv.height !== Math.round(ch * pr)) r.setSize(cw, ch);
      if (!main) return;
      var cam = window.__camera;
      if (cam && cam.isPerspectiveCamera && Math.abs(cam.aspect - cw / ch) > 1e-3) {
        cam.aspect = cw / ch;
        cam.updateProjectionMatrix();
      }
      var fx = document.getElementById('fx');
      if (fx) {
        fx.style.width = '';
        fx.style.height = '';
      }
    };

    var raf = function () {
      if (window.requestAnimationFrame) window.requestAnimationFrame(sync);
      else sync();
    };

    applyPR();
    r.setSize(window.innerWidth, window.innerHeight);

    window.addEventListener('resize', function () { applyPR(); raf(); });
    window.addEventListener('orientationchange', raf);
    window.addEventListener('fullscreenchange', raf);
    document.addEventListener('visibilitychange', raf);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', raf);
      window.visualViewport.addEventListener('scroll', raf);
    }
    if (window.ResizeObserver) new ResizeObserver(raf).observe(cv);
    for (var i = 0; i < 6; i++) setTimeout(raf, i * 320);

    var orig = r.render;
    r.render = function (scene, camera) {
      window.__scene = scene;
      window.__camera = camera;
      if (window.__earthFrame) window.__earthFrame(scene, camera);
      return orig.call(r, scene, camera);
    };
    return r;
  };
  THREE.WebGLRenderer.prototype = R.prototype;
})();
