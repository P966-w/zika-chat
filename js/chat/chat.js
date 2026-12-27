(function () {
  'use strict';

  const els = {};
  let lastCharAvatar = '💬';
  let userAtBottom = true;
  let unreadCount = 0;

  function $(id) { return document.getElementById(id); }

  function cacheEls() {
    els.list = $('messageList');
    els.input = $('msgInput');
    els.sendBtn = $('btnSend');
    els.banner = $('newMsgBanner');
    els.charAvatar = $('charAvatar');
    els.charName = $('charName');
    els.charStatus = $('charStatus');
  }

  function renderMessage(msg) {
    const row = document.createElement('div');
    row.className = 'msg-row ' + (msg.sender === 'user' ? 'user' : 'char');
    row.dataset.id = msg.id;

    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    if (msg.sender === 'char') {
      if (/^https?:\/\//.test(lastCharAvatar)) {
        const img = document.createElement('img');
        img.src = lastCharAvatar;
        avatar.appendChild(img);
      } else {
        avatar.textContent = lastCharAvatar;
      }
    } else {
      avatar.textContent = '🙂';
    }

    const bubbleWrap = document.createElement('div');
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.textContent = msg.content;
    bubbleWrap.appendChild(bubble);

    const meta = document.createElement('div');
    meta.className = 'msg-meta';
    const time = document.createElement('span');
    time.textContent = formatTime(msg.ts);
    meta.appendChild(time);

    if (msg.sender === 'user') {
      const status = document.createElement('span');
      status.textContent = msg.status === 'read' ? '已读' : '已送达';
      meta.appendChild(status);
    }

    const del = document.createElement('button');
    del.className = 'msg-delete';
    del.textContent = '删除';
    del.addEventListener('click', async function () {
      await Messages.deleteMessage(msg.id);
      row.remove();
    });
    meta.appendChild(del);

    bubbleWrap.appendChild(meta);
    row.appendChild(avatar);
    row.appendChild(bubbleWrap);
    els.list.appendChild(row);
  }

  function formatTime(ts) {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return hh + ':' + mm;
  }

  function renderAll() {
    els.list.innerHTML = '';
    Messages.getAll().forEach(renderMessage);
    scrollToBottom(true);
  }

  function isNearBottom() {
    return els.list.scrollHeight - els.list.scrollTop - els.list.clientHeight < 80;
  }

  function scrollToBottom(force) {
    if (force || isNearBottom()) {
      els.list.scrollTop = els.list.scrollHeight;
      userAtBottom = true;
      unreadCount = 0;
      els.banner.hidden = true;
    }
  }

  function showBanner() {
    unreadCount++;
    els.banner.textContent = '有新消息 (' + unreadCount + ') ↓';
    els.banner.hidden = false;
  }

  let typingRow = null;
  function showTyping() {
    if (typingRow) return;
    typingRow = document.createElement('div');
    typingRow.className = 'msg-row char';
    typingRow.innerHTML =
      '<div class="msg-avatar">' + (lastCharAvatar) + '</div>' +
      '<div class="msg-bubble typing-bubble">' +
      '<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>' +
      '</div>';
    els.list.appendChild(typingRow);
    scrollToBottom(false);
  }

  function hideTyping() {
    if (typingRow) { typingRow.remove(); typingRow = null; }
  }

  async function handleCharReply(text) {
    const msg = await Messages.addMessage({
      sender: 'char',
      type: 'text',
      content: text
    });
    renderMessage(msg);
    playSound('receive');
    if (isNearBottom()) {
      scrollToBottom(true);
    } else {
      showBanner();
    }
    markLastUserRead();
  }

  async function markLastUserRead() {
    const all = Messages.getAll();
    for (let i = all.length - 1; i >= 0; i--) {
      if (all[i].sender === 'user' && all[i].status !== 'read') {
        all[i].status = 'read';
        await Messages.save();
        const row = els.list.querySelector('[data-id="' + all[i].id + '"]');
        if (row) {
          const spans = row.querySelectorAll('.msg-meta span');
          if (spans.length >= 2) spans[1].textContent = '已读';
        }
        break;
      }
    }
  }

  async function sendUserMessage() {
    const text = els.input.value.trim();
    if (!text) return;
    els.input.value = '';
    autoResizeInput();

    const msg = await Messages.addMessage({
      sender: 'user',
      type: 'text',
      content: text,
      status: 'sent'
    });
    renderMessage(msg);
    playSound('send');
    scrollToBottom(true);

    const card = Cards.pick();
    if (card) {
      Queue.processQueue([card.text]);
    } else {
      showNotification('字卡库为空，先添加一些回复吧', 'warning');
    }
  }

  function autoResizeInput() {
    els.input.style.height = 'auto';
    els.input.style.height = Math.min(els.input.scrollHeight, 120) + 'px';
  }

  async function init() {
    cacheEls();
    await Messages.load();
    await Cards.load();
    await loadCharacter();

    Queue.onTypingStart = showTyping;
    Queue.onTypingEnd = hideTyping;
    Queue.onReply = handleCharReply;

    renderAll();

    els.sendBtn.addEventListener('click', sendUserMessage);
    els.input.addEventListener('input', autoResizeInput);
    els.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendUserMessage();
      }
    });

    els.list.addEventListener('scroll', function () {
      if (isNearBottom()) {
        userAtBottom = true;
        unreadCount = 0;
        els.banner.hidden = true;
      }
    });

    els.banner.addEventListener('click', function () {
      scrollToBottom(true);
    });
  }

  async function loadCharacter() {
    const c = await Storage.get('character', null);
    const character = c || { name: '角色', avatar: '💬', status: '在线' };
    els.charName.textContent = character.name;
    els.charStatus.textContent = character.status;
    setAvatar(character.avatar);
  }

  function setAvatar(avatar) {
    lastCharAvatar = avatar;
    els.charAvatar.innerHTML = '';
    if (/^https?:\/\//.test(avatar)) {
      const img = document.createElement('img');
      img.src = avatar;
      els.charAvatar.appendChild(img);
    } else {
      els.charAvatar.textContent = avatar;
    }
  }

  window.Chat = {
    init,
    loadCharacter,
    setAvatar,
    renderAll
  };
})();
