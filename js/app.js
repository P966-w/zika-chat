(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  async function initTheme() {
    const theme = await Storage.get('theme', 'light');
    const colorTheme = await Storage.get('color_theme', 'gold');
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-color-theme', colorTheme);
  }

  async function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    await Storage.set('theme', next);
  }

  function renderCardsList() {
    const list = $('cardsList');
    const cards = Cards.getAll();
    list.innerHTML = '';
    if (!cards.length) {
      list.innerHTML = '<div class="cards-empty">还没有字卡，点上方"新增"或"批量导入"</div>';
      return;
    }
    cards.forEach(function (card) {
      const item = document.createElement('div');
      item.className = 'card-item';
      const text = document.createElement('div');
      text.className = 'card-item-text';
      text.textContent = card.text;
      const actions = document.createElement('div');
      actions.className = 'card-item-actions';

      const edit = document.createElement('button');
      edit.textContent = '✏️';
      edit.addEventListener('click', async function () {
        const newText = prompt('修改字卡内容', card.text);
        if (newText === null) return;
        const ok = await Cards.updateCard(card.id, newText);
        if (ok) { renderCardsList(); showNotification('已修改', 'success'); }
      });

      const del = document.createElement('button');
      del.textContent = '🗑️';
      del.addEventListener('click', async function () {
        const ok = await Cards.deleteCard(card.id);
        if (ok) { renderCardsList(); showNotification('已删除', 'success'); }
      });

      actions.appendChild(edit);
      actions.appendChild(del);
      item.appendChild(text);
      item.appendChild(actions);
      list.appendChild(item);
    });
  }

  function bindCardsModal() {
    $('btnCards').addEventListener('click', function () {
      renderCardsList();
      showModal($('cardsModal'));
    });

    $('btnAddCard').addEventListener('click', async function () {
      const text = prompt('输入字卡内容');
      if (!text || !text.trim()) return;
      await Cards.addCard(text);
      renderCardsList();
      showNotification('已添加', 'success');
    });

    $('btnBatchImport').addEventListener('click', function () {
      $('batchImportArea').hidden = false;
      $('batchText').value = '';
      $('batchText').focus();
    });

    $('btnBatchCancel').addEventListener('click', function () {
      $('batchImportArea').hidden = true;
    });

    $('btnBatchConfirm').addEventListener('click', async function () {
      const raw = $('batchText').value;
      const lines = raw.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (!lines.length) { showNotification('没有可导入的内容', 'warning'); return; }
      const added = await Cards.addCardsBulk(lines);
      $('batchImportArea').hidden = true;
      renderCardsList();
      showNotification('已导入 ' + added.length + ' 条', 'success');
    });

    $('btnClearCards').addEventListener('click', async function () {
      if (!confirm('确定清空所有字卡？')) return;
      await Cards.clearAll();
      renderCardsList();
      showNotification('已清空', 'success');
    });
  }

  function bindCharModal() {
    $('btnChar').addEventListener('click', async function () {
      const c = await Storage.get('character', null);
      const character = c || { name: '角色', avatar: '💬', status: '在线' };
      $('inputCharName').value = character.name;
      $('inputCharAvatar').value = character.avatar;
      $('inputCharStatus').value = character.status;
      showModal($('charModal'));
    });

    $('btnSaveChar').addEventListener('click', async function () {
      const character = {
        name: $('inputCharName').value.trim() || '角色',
        avatar: $('inputCharAvatar').value.trim() || '💬',
        status: $('inputCharStatus').value.trim() || '在线'
      };
      await Storage.set('character', character);
      await Chat.loadCharacter();
      hideModal($('charModal'));
      showNotification('已保存', 'success');
    });
  }

  async function boot() {
    await initTheme();
    await Chat.init();
    bindCardsModal();
    bindCharModal();

    $('btnTheme').addEventListener('click', toggleTheme);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
