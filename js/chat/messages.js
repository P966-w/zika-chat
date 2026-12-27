(function () {
  'use strict';

  const STORE_KEY = 'messages';
  const CONVERSATION_ID = 'main';

  const state = {
    messages: [],
    loaded: false
  };

  let uidCounter = 0;
  function uid() {
    uidCounter++;
    return 'm_' + Date.now().toString(36) + '_' + uidCounter.toString(36);
  }

  async function load() {
    const data = await Storage.get(STORE_KEY, null);
    state.messages = (data && Array.isArray(data.messages)) ? data.messages : [];
    state.loaded = true;
    return state.messages;
  }

  async function save() {
    await Storage.set(STORE_KEY, {
      conversationId: CONVERSATION_ID,
      messages: state.messages
    });
  }

  function createMessage(opts) {
    return {
      id: uid(),
      conversationId: CONVERSATION_ID,
      type: opts.type || 'text',
      sender: opts.sender,
      content: opts.content,
      ts: Date.now(),
      status: opts.status || 'sent',
      quoteId: opts.quoteId || null,
      revoked: false,
      favorited: false
    };
  }

  async function addMessage(opts) {
    const msg = createMessage(opts);
    state.messages.push(msg);
    await save();
    return msg;
  }

  async function deleteMessage(id) {
    const idx = state.messages.findIndex(function (m) { return m.id === id; });
    if (idx === -1) return false;
    state.messages.splice(idx, 1);
    await save();
    return true;
  }

  async function markRead(id) {
    const msg = state.messages.find(function (m) { return m.id === id; });
    if (!msg) return false;
    msg.status = 'read';
    await save();
    return true;
  }

  async function clearAll() {
    state.messages = [];
    await save();
  }

  function getAll() { return state.messages; }
  function getLast() { return state.messages[state.messages.length - 1] || null; }

  window.Messages = {
    load, save, addMessage, deleteMessage, markRead, clearAll,
    getAll, getLast, CONVERSATION_ID
  };
})();
