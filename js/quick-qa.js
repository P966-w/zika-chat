(function () {
  'use strict';
  const QA_FIXED_ID = '__qa_cards__';
  const QA_FIXED_LABEL = '字卡回复';
  const QA_DELAY_MIN = 2 * 60 * 1000;
  const QA_DELAY_MAX = 5 * 60 * 1000;
  const QA_TIMER_MAP = new Map();

  function _esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function _notify(t, type, d) { if (typeof showNotification === 'function') showNotification(t, type, d); }
  function _findMsg(id) {
    if (typeof messages === 'undefined' || !Array.isArray(messages)) return null;
    return messages.find(m => String(m.id) === String(id)) || null;
  }
  function _save() {
    if (typeof throttledSaveData === 'function') throttledSaveData();
    else if (typeof saveData === 'function') saveData();
  }
  function _buildReplyPool() {
    const replies = (typeof customReplies !== 'undefined' && Array.isArray(customReplies)) ? customReplies : (window._customReplies || []);
    if (!replies.length) return [];
    let disabled = new Set();
    try { const raw = localStorage.getItem('disabledReplyItems'); if (raw) disabled = new Set(JSON.parse(raw)); } catch (e) {}
    const disabledGroup = new Set();
    (window.customReplyGroups || []).forEach(g => { if (g.disabled && Array.isArray(g.items)) g.items.forEach(it => disabledGroup.add(it)); });
    return replies.filter(r => !disabled.has(r) && !disabledGroup.has(r)).map(r => String(r || '').trim()).filter(Boolean);
  }
  function _pickCards(n) {
    const pool = _buildReplyPool();
    if (!pool.length) return [];
    const out = [], used = new Set(), count = Math.min(n, pool.length);
    let guard = 0;
    while (out.length < count && guard < count * 20) {
      guard++;
      const i = Math.floor(Math.random() * pool.length);
      if (used.has(i)) continue;
      used.add(i); out.push(pool[i]);
    }
    return out;
  }
  function _renderCardHTML(msg) {
    const d = msg.qaData || {};
    const options = Array.isArray(d.options) ? d.options : [];
    const picked = Array.isArray(d.picked) ? d.picked : [];
    const answered = d.answered === true;
    const allOpts = options.concat([{ id: QA_FIXED_ID, text: QA_FIXED_LABEL, isCards: true }]);
    const optsHTML = allOpts.map((opt, idx) => {
      const isPicked = opt.isCards ? picked.indexOf('cards') !== -1 : picked.indexOf(idx) !== -1;
      const cls = 'qa-opt' + (opt.isCards ? ' qa-opt-cards' : '') + (isPicked ? ' qa-opt-picked' : '');
      const icon = opt.isCards ? '<i class="far fa-file-lines" style="flex-shrink:0;opacity:.7;"></i>' : '';
      const check = isPicked ? '<span class="qa-opt-check"><i class="fas fa-check"></i></span>' : '';
      return `<div class="${cls}">${icon}<span>${_esc(opt.text)}</span>${check}</div>`;
    }).join('');
    const foot = answered ? '<div class="qa-card-foot qa-answered"><i class="fas fa-check"></i> 已作答</div>' : '<div class="qa-card-foot"><i class="fas fa-hourglass-half"></i> 等待对方作答…</div>';
    return '<div class="qa-card"><div class="qa-card-title"><i class="far fa-file-lines"></i> 问卷 · 我问TA</div><div class="qa-card-question">' + _esc(d.question || '') + '</div><div class="qa-card-options">' + optsHTML + '</div>' + foot + '</div>';
  }
  function _resolveQA(msgId) {
    const msg = _findMsg(msgId);
    if (!msg || msg.type !== 'quickqa' || !msg.qaData || msg.qaData.answered) return;
    const d = msg.qaData, userOptCount = (d.options || []).length, totalCount = userOptCount + 1, isMulti = d.mode === 'multi';
    const picked = [];
    if (!isMulti) picked.push(Math.floor(Math.random() * totalCount));
    else {
      const want = 1 + Math.floor(Math.random() * totalCount);
      const pool = Array.from({ length: totalCount }, (_, i) => i);
      for (let i = 0; i < want && pool.length; i++) picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    const pickedForStore = picked.map(i => (i === userOptCount ? 'cards' : i));
    d.picked = pickedForStore; d.answered = true; _save();
    const container = (typeof DOMElements !== 'undefined' && DOMElements.chatContainer) || document.getElementById('chat-container');
    if (container) {
      const wrap = container.querySelector(`.message-wrapper[data-msg-id="${msgId}"]`);
      if (wrap) { const cardSlot = wrap.querySelector('.qa-card-slot'); if (cardSlot) cardSlot.innerHTML = _renderCardHTML(msg); }
      else if (typeof renderMessages === 'function') renderMessages(true);
    }
    if (pickedForStore.indexOf('cards') !== -1) {
      const count = 1 + Math.floor(Math.random() * 2);
      const lines = _pickCards(count);
      if (lines.length && typeof addMessage === 'function') {
        lines.forEach((text, i) => setTimeout(() => {
          addMessage({ id: Date.now() + Math.random() + i, sender: (typeof settings !== 'undefined' && settings.partnerName) || '梦角', text: text, timestamp: new Date(), status: 'received', type: 'normal', favorited: false, note: null });
          if (typeof playSound === 'function') { try { playSound('partner_message'); } catch (e) {} }
        }, i * 600));
      }
    }
  }
  function _scheduleResolve(msg) {
    if (!msg || msg.type !== 'quickqa' || !msg.qaData || msg.qaData.answered) return;
    const id = String(msg.id);
    if (QA_TIMER_MAP.has(id)) return;
    const due = msg.qaData.revealAt || (Date.now() + QA_DELAY_MIN);
    const timer = setTimeout(() => { QA_TIMER_MAP.delete(id); _resolveQA(msg.id); }, Math.max(0, due - Date.now()));
    QA_TIMER_MAP.set(id, timer);
  }
  function _sendQA(question, options, mode) {
    const now = Date.now(), revealAt = now + QA_DELAY_MIN + Math.random() * (QA_DELAY_MAX - QA_DELAY_MIN), msgId = Date.now() + Math.random();
    const msg = { id: msgId, sender: 'user', text: '', timestamp: new Date(), status: 'sent', type: 'quickqa', favorited: false, note: null, qaData: { question: question.trim(), options: options.map(t => ({ id: 'opt_' + Math.random().toString(36).slice(2, 8), text: t.trim() })), mode: mode === 'multi' ? 'multi' : 'single', picked: [], answered: false, revealAt: revealAt } };
    if (typeof addMessage === 'function') addMessage(msg);
    _scheduleResolve(msg);
    _notify('已发出，等对方作答～', 'success', 1800);
  }
  let _mode = 'single', _options = ['', ''];
  function _syncModeButtons(root) { root.querySelectorAll('.qa-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === _mode)); }
  function _renderOptions(root) {
    const wrap = root.querySelector('#qa-options-list'); if (!wrap) return;
    wrap.innerHTML = _options.map((val, i) => '<div class="qa-option-row"><input type="text" class="qa-option-input" data-idx="' + i + '" placeholder="选项 ' + (i + 1) + '" value="' + _esc(val) + '">' + (_options.length > 2 ? '<button type="button" class="qa-option-del" data-idx="' + i + '"><i class="fas fa-times"></i></button>' : '') + '</div>').join('');
    wrap.querySelectorAll('.qa-option-input').forEach(inp => inp.addEventListener('input', e => { _options[+e.target.dataset.idx] = e.target.value; }));
    wrap.querySelectorAll('.qa-option-del').forEach(btn => btn.addEventListener('click', () => { _options.splice(+btn.dataset.idx, 1); _renderOptions(root); }));
  }
  function openCreateModal() {
    const modal = document.getElementById('qa-create-modal'); if (!modal) return;
    _mode = 'single'; _options = ['', ''];
    const content = modal.querySelector('#qa-create-content'), qInput = content.querySelector('#qa-question-input');
    if (qInput) qInput.value = '';
    _syncModeButtons(content); _renderOptions(content);
    if (typeof showModal === 'function') showModal(modal);
  }
  function _bindCreateModal() {
    const modal = document.getElementById('qa-create-modal'); if (!modal || modal._qaBound) return;
    modal._qaBound = true;
    const content = modal.querySelector('#qa-create-content');
    content.querySelectorAll('.qa-mode-btn').forEach(b => b.addEventListener('click', () => { _mode = b.dataset.mode === 'multi' ? 'multi' : 'single'; _syncModeButtons(content); }));
    const addBtn = content.querySelector('#qa-add-option-btn');
    if (addBtn) addBtn.addEventListener('click', () => { _options.push(''); _renderOptions(content); });
    const sendBtn = content.querySelector('#qa-send-btn');
    if (sendBtn) sendBtn.addEventListener('click', () => {
      const q = (content.querySelector('#qa-question-input').value || '').trim();
      const opts = _options.map(o => (o || '').trim()).filter(Boolean);
      if (!q) { _notify('请填写题目', 'warning'); return; }
      if (opts.length < 2) { _notify('至少填 2 个选项', 'warning'); return; }
      _sendQA(q, opts, _mode);
      if (typeof hideModal === 'function') hideModal(modal);
    });
  }
  function _hookFragment() {
    function tryHook() {
      if (typeof window.createMessageFragment !== 'function') { setTimeout(tryHook, 100); return; }
      const orig = window.createMessageFragment;
      window.createMessageFragment = function (msg, prevMsg, nextMsg, lastSenderRef) {
        if (msg && msg.type === 'quickqa') {
          const frag = new DocumentFragment(), isUser = msg.sender === 'user', wrap = document.createElement('div');
          wrap.className = 'message-wrapper ' + (isUser ? 'sent' : 'received');
          wrap.dataset.id = msg.id; wrap.dataset.msgId = msg.id;
          let avatarHtml = '<i class="fas fa-user"></i>';
          try { const el = isUser ? DOMElements.me.avatar : DOMElements.partner.avatar; if (el && el.innerHTML && el.innerHTML.indexOf('<img') !== -1) avatarHtml = el.innerHTML; } catch (e) {}
          wrap.innerHTML = '<div class="message-avatar">' + avatarHtml + '</div><div class="message-content-wrapper"><div class="qa-card-slot">' + _renderCardHTML(msg) + '</div></div>';
          frag.appendChild(wrap);
          if (lastSenderRef) lastSenderRef.current = msg.sender;
          return frag;
        }
        return orig.apply(this, arguments);
      };
    }
    tryHook();
  }
  function _boot() {
    _bindCreateModal(); _hookFragment();
    function scan(attempt) {
      if (typeof messages === 'undefined' || !Array.isArray(messages) || !messages.length) { if (attempt < 20) setTimeout(() => scan(attempt + 1), 500); return; }
      messages.forEach(m => { if (m && m.type === 'quickqa' && m.qaData && !m.qaData.answered) _scheduleResolve(m); });
    }
    setTimeout(() => scan(0), 800);
    window.QuickQA = { openCreateModal };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _boot); else _boot();
})();
