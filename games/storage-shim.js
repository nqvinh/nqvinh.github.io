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
  window.gameStorage = storage(saved, true);
  window.gameSessionStorage = storage({}, false);
  // The frame counts as a foreign origin, even to its own files: a picture painted into a texture has to be asked for with this mark.
  var image = window.HTMLImageElement && Object.getOwnPropertyDescriptor(window.HTMLImageElement.prototype, 'src');
  if (image) Object.defineProperty(window.HTMLImageElement.prototype, 'src', {
    configurable: true, enumerable: true, get: image.get,
    set: function (url) { if (!this.crossOrigin && !/^(data|blob):/.test(url)) this.crossOrigin = 'anonymous'; image.set.call(this, url) }
  });
  // Key presses stay inside the frame; Esc has to close the phone from here too.
  window.addEventListener('keydown', function (e) { if (e.code === 'Escape' && !e.repeat) tell({ type: 'nqv-close' }) }, true);
})();
