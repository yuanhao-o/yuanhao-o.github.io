/* 广播页试听：独立播放器，不占用播放控制栏与调度器；再次点击同一试听按钮即停止 */
const AudioPreview = (function () {
  var el = null, url = null, key = null, ttsOn = false, token = 0, dur = 0, activeHost = null;
  var raf = 0, dragProg = null;
  var SEL = '[data-action="previewAudio"],[data-action="preview"]';
  var PAUSE_SVG = '<svg class="icon"><use href="#i-pause"/></svg>';

  function mainEl() {
    try { return AudioEngine.el; } catch (e) { return null; }
  }

  function hostFor(k) {
    if (!k) return null;
    var i = k.indexOf(':'), type = k.slice(0, i), id = k.slice(i + 1);
    var sel = type === 'audio'
      ? '.audio-item[data-id="' + id + '"]'
      : '#playlistContainer tr[data-id="' + id + '"]';
    try { return document.querySelector(sel); } catch (e) { return null; }
  }

  function hostExists(k) {
    if (!k) return true;
    return !!hostFor(k);
  }

  function duration() {
    if (el && isFinite(el.duration) && el.duration > 0) return el.duration;
    return dur > 0 ? dur : 0;
  }

  function ratio() {
    var d = duration();
    if (!d || !el) return 0;
    var t = el.currentTime || 0;
    return t <= 0 ? 0 : t >= d ? 1 : t / d;
  }

  function paint() {
    if (!activeHost || !activeHost.classList.contains('playing')) return;
    activeHost.style.setProperty('--p', ratio().toFixed(5));
  }

  function stopRaf() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  function tick() {
    raf = 0;
    if (key === null) return;
    paint();
    if (el && !el.paused && !el.ended) raf = requestAnimationFrame(tick);
  }

  function kick() {
    if (!raf && key !== null) raf = requestAnimationFrame(tick);
  }

  function reset() {
    stopRaf();
    if (dragProg) { dragProg.classList.remove('dragging'); dragProg = null; }
    if (el) {
      el.onended = null;
      el.onerror = null;
      el.onloadedmetadata = null;
      try { el.pause(); } catch (e) {}
      try { el.removeAttribute('src'); el.load(); } catch (e) {}
    }
    if (url) {
      try { URL.revokeObjectURL(url); } catch (e) {}
      url = null;
    }
    if (ttsOn) {
      ttsOn = false;
      try { TTS.stop(); } catch (e) {}
    }
    var m = mainEl();
    if (m && m.__previewDucked) {
      m.__previewDucked = false;
      try { AudioEngine.applyVolume(); } catch (e) {}
    }
  }

  function stop() {
    token++;
    key = null;
    dur = 0;
    reset();
    sync();
  }

  function begin(k, d) {
    token++;
    key = k;
    dur = d || 0;
    reset();
    sync();
    return token;
  }

  function finish(my) {
    if (my !== token) return;
    token++;
    key = null;
    dur = 0;
    reset();
    sync();
  }

  function rowKey(btn) {
    var host = btn.closest('[data-id]');
    if (!host) return null;
    var id = host.getAttribute('data-id');
    if (!id) return null;
    return (btn.getAttribute('data-action') === 'previewAudio' ? 'audio:' : 'item:') + id;
  }

  function sync() {
    var list = document.querySelectorAll(SEL);
    var found = false, i, b, k;
    for (i = 0; i < list.length; i++) {
      b = list[i];
      k = rowKey(b);
      if (key !== null && k === key) {
        found = true;
        if (!b.classList.contains('preview-on')) {
          b.classList.add('preview-on');
          if (!b.querySelector('.ic-pause')) {
            if (!b._prevHtml) b._prevHtml = b.innerHTML;
            b.innerHTML = PAUSE_SVG;
          }
        }
      } else if (b.classList.contains('preview-on') || b._prevHtml) {
        b.classList.remove('preview-on');
        if (b._prevHtml) {
          b.innerHTML = b._prevHtml;
          b._prevHtml = null;
        }
      }
    }
    var host = key !== null ? hostFor(key) : null;
    if (activeHost && activeHost !== host) {
      activeHost.classList.remove('playing');
      activeHost.style.removeProperty('--p');
      if (dragProg) { dragProg.classList.remove('dragging'); dragProg = null; }
    }
    activeHost = host;
    if (host) {
      if (!host.classList.contains('playing')) host.classList.add('playing');
      if (host.classList.contains('audio-item')) {
        host.style.setProperty('--p', ratio().toFixed(5));
        if (el) kick();
      }
    }
    if (key !== null && !found && !hostExists(key)) {
      setTimeout(function () {
        if (key !== null && !hostExists(key)) stop();
      }, 0);
    }
  }

  function seekTo(x, prog) {
    if (!el || !prog) return;
    var r = prog.getBoundingClientRect();
    if (!r.width) return;
    var p = (x - r.left) / r.width;
    p = p < 0 ? 0 : p > 1 ? 1 : p;
    var d = duration();
    if (d > 0) {
      try { el.currentTime = p * d; } catch (e) {}
    }
    if (activeHost) activeHost.style.setProperty('--p', p.toFixed(5));
  }

  function playBlob(my, blob) {
    if (!el) {
      el = document.createElement('audio');
      el.preload = 'auto';
    }
    url = URL.createObjectURL(blob);
    el.src = url;
    el.currentTime = 0;
    try {
      var st = window.appState || {};
      el.volume = st.muted ? 0 : (typeof st.volume === 'number' ? st.volume : 1);
    } catch (e) {}
    var m = mainEl();
    if (m && !m.paused && !m.ended) {
      try { m.volume = 0; m.__previewDucked = true; } catch (e) {}
    }
    el.onloadedmetadata = function () { paint(); };
    el.onended = function () { finish(my); };
    el.onerror = function () { finish(my); };
    var p;
    try { p = el.play(); } catch (e) { finish(my); return; }
    if (p && p.catch) p.catch(function () { finish(my); });
    kick();
  }

  function toggleAudioItem(item) {
    if (!item) return;
    var k = 'audio:' + item.id;
    if (key === k) { stop(); return; }
    var my = begin(k, item.duration);
    if (!item.blob) {
      toast('音频不存在或已删除', 'error');
      finish(my);
      return;
    }
    playBlob(my, item.blob);
  }

  function startTTS(my, text, opts) {
    ttsOn = true;
    var finishErr = function (err) {
      if (my !== token) return;
      toast('试听失败: ' + (err && err.message || err), 'error');
      finish(my);
    };
    try {
      TTS.speak(text, opts).then(function () { finish(my); }, finishErr);
    } catch (e) {
      finishErr(e);
    }
  }

  function toggleItem(item) {
    if (!item) return;
    var k = 'item:' + item.id;
    if (key === k) { stop(); return; }
    if (item.type === 'audio') {
      var my = begin(k, 0);
      dbGet('audioFiles', item.refId).then(function (rec) {
        if (my !== token) return;
        if (!rec || !rec.blob) {
          toast('音频不存在或已删除', 'error');
          finish(my);
          return;
        }
        playBlob(my, rec.blob);
      }, function (err) {
        if (my !== token) return;
        toast('试听失败: ' + (err && err.message || err), 'error');
        finish(my);
      });
      return;
    }
    if (item.type === 'tts') {
      var my2 = begin(k, 0);
      startTTS(my2, item.text, {
        lang: 'zh-CN',
        rate: item.rate == null ? 1 : item.rate,
        pitch: item.pitch == null ? 1 : item.pitch,
        volume: 1,
        voiceName: item.voice
      });
    }
  }

  function init() {
    var mo = new MutationObserver(function () { sync(); });
    var a = document.getElementById('audioList');
    var p = document.getElementById('playlistContainer');
    if (a) mo.observe(a, { childList: true, subtree: true });
    if (p) mo.observe(p, { childList: true, subtree: true });
    ['btnStop', 'btnPlayOnce', 'btnPrev', 'btnSkip', 'btnToggleScheduler', 'btnTTSTest'].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener('click', function () { if (key !== null) stop(); });
    });
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var prog = e.target && e.target.closest ? e.target.closest('.audio-prog') : null;
      if (!prog) return;
      var host = prog.closest('.audio-item');
      if (!host || !host.classList.contains('playing') || !el || key === null) return;
      e.preventDefault();
      dragProg = prog;
      prog.classList.add('dragging');
      try { prog.setPointerCapture(e.pointerId); } catch (err) {}
      seekTo(e.clientX, prog);
      kick();
    }, { passive: false });
    document.addEventListener('pointermove', function (e) {
      if (!dragProg) return;
      seekTo(e.clientX, dragProg);
      kick();
    });
    function endDrag(e) {
      if (!dragProg) return;
      var prog = dragProg;
      dragProg = null;
      prog.classList.remove('dragging');
      try { prog.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    document.addEventListener('pointerup', endDrag);
    document.addEventListener('pointercancel', endDrag);
    window.addEventListener('beforeunload', function () { token++; key = null; reset(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return {
    stop: stop,
    sync: sync,
    toggleAudioItem: toggleAudioItem,
    toggleItem: toggleItem
  };
})();
