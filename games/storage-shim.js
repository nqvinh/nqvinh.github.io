// Runs before a game's own script. The game's frame has no storage of its own, so gameStorage keeps a copy in memory and tells
// the phone about every change; the phone saves it. Opened on its own (no phone around it) the copy just lasts for the visit.
(function () {
  var inPhone = window !== window.parent, saved = {};
  try { if (inPhone && window.name) saved = JSON.parse(window.name) } catch (e) { /* no saved state */ }
  function tell(message) { if (inPhone) window.parent.postMessage(message, '*') }
  function storage(data, keep) {
    var map = new Map(Object.entries(data));
    function change(op, key, value) { if (keep) tell({ type: 'nqv-storage', op: op, key: key, value: value }) }
    return {
      getItem: function (k) { k = String(k); return map.has(k) ? map.get(k) : null },
      setItem: function (k, v) { k = String(k); v = String(v); map.set(k, v); change('set', k, v) },
      removeItem: function (k) { k = String(k); map.delete(k); change('remove', k) },
      clear: function () { map.clear(); change('clear') },
      key: function (i) { return Array.from(map.keys())[i] ?? null },
      get length() { return map.size }
    };
  }
  tell({ type: 'nqv-ready' }); // the phone shows a game only after this: a page the browser refused to frame never says it
  window.gameStorage = storage(saved, true);
  window.gameSessionStorage = storage({}, false);
  // The frame counts as a foreign origin, even to its own files: a picture painted into a texture has to be asked for with this mark.
  var image = window.HTMLImageElement && Object.getOwnPropertyDescriptor(window.HTMLImageElement.prototype, 'src');
  if (image) Object.defineProperty(window.HTMLImageElement.prototype, 'src', {
    configurable: true, enumerable: true, get: image.get,
    set: function (url) { if (!this.crossOrigin && !/^(data|blob):/.test(url)) this.crossOrigin = 'anonymous'; image.set.call(this, url) }
  });
  // The phone says when it hides the game: the page then reports itself hidden, which every game already answers by stopping its loop and sound.
  // A page the phone forced "hidden" is not throttled by the browser, so its animation frames are held here until it is shown again: the loop really stops.
  var raf = window.requestAnimationFrame, caf = window.cancelAnimationFrame, held = new Map(), off = false, serial = 0;
  if (raf && caf) {
    window.requestAnimationFrame = function (cb) { if (!off) return raf.call(window, cb); var id = --serial; held.set(id, cb); return id };
    window.cancelAnimationFrame = function (id) { if (!held.delete(id)) caf.call(window, id) };
  }
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || !e.data || e.data.type !== 'nqv-visibility') return;
    var hidden = !!e.data.hidden;
    off = hidden;
    if (!hidden) { held.forEach(function (cb) { raf.call(window, cb) }); held.clear() }
    Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return hidden } });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return hidden ? 'hidden' : 'visible' } });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  // On a phone the browser's own gestures stop at the site's page and begin again in here: a long press would mark the game's words or call a menu, two
  // fingers would zoom the page. The rules weigh nothing (:where), so whatever a game says itself goes first; a field keeps its text and its paste menu.
  var doc = window.document, FIELD = 'input, textarea, [contenteditable]';
  if (doc && doc.adoptedStyleSheets && window.CSSStyleSheet) {
    var sheet = new window.CSSStyleSheet();
    sheet.replaceSync('@media (any-pointer: coarse) { :where(html, body) { touch-action: pan-x pan-y; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; overscroll-behavior: none }'
      + ' :where(' + FIELD + ') { -webkit-user-select: text; user-select: text; -webkit-touch-callout: default } }');
    doc.adoptedStyleSheets = [].concat(Array.from(doc.adoptedStyleSheets), sheet);
  }
  if (doc && doc.addEventListener) {
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) { doc.addEventListener(t, function (e) { e.preventDefault() }, { passive: false }) });
    doc.addEventListener('contextmenu', function (e) {
      var finger = e.pointerType ? e.pointerType !== 'mouse' : window.matchMedia('(pointer: coarse)').matches; // a right click with a mouse stays what it is
      if (finger && !(e.target.closest && e.target.closest(FIELD))) e.preventDefault();
    });
  }
  // Key presses stay inside the frame; Esc has to close the phone from here too.
  window.addEventListener('keydown', function (e) { if (e.code === 'Escape' && !e.repeat) tell({ type: 'nqv-close' }) }, true);
})();
