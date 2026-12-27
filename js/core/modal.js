(function () {
  'use strict';

  function showModal(el) {
    if (!el) return;
    el.hidden = false;
    el.classList.add('modal-open');
    document.body.style.overflow = 'hidden';
  }

  function hideModal(el) {
    if (!el) return;
    el.hidden = true;
    el.classList.remove('modal-open');
    document.body.style.overflow = '';
  }

  // 点击遮罩 / 关闭按钮 自动关闭
  document.addEventListener('click', function (e) {
    const closeBtn = e.target.closest('[data-close]');
    if (closeBtn) {
      const id = closeBtn.getAttribute('data-close');
      hideModal(document.getElementById(id));
      return;
    }
    if (e.target.classList && e.target.classList.contains('modal')) {
      hideModal(e.target);
    }
  });

  // ESC 关闭最上层
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    const modals = document.querySelectorAll('.modal:not([hidden])');
    if (modals.length) hideModal(modals[modals.length - 1]);
  });

  window.showModal = showModal;
  window.hideModal = hideModal;
})();
