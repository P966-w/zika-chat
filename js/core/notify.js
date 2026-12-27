(function () {
  'use strict';
  const container = () => document.getElementById('notifyContainer');

  function showNotification(text, type, duration) {
    const c = container();
    if (!c) return;
    const item = document.createElement('div');
    item.className = 'notify-item' + (type ? ' ' + type : '');
    item.textContent = text;
    c.appendChild(item);
    const ms = typeof duration === 'number' ? duration : 2000;
    setTimeout(function () {
      item.style.opacity = '0';
      item.style.transition = 'opacity .2s';
      setTimeout(function () { item.remove(); }, 220);
    }, ms);
  }

  window.showNotification = showNotification;
})();
