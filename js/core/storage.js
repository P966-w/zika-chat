(function () {
  'use strict';
  const APP_PREFIX = 'zika_';
  const PREFIX = APP_PREFIX + 'v1_';

  function getStorageKey(name) {
    return PREFIX + name;
  }

  // localforage 实例
  const store = localforage.createInstance({
    name: APP_PREFIX + 'app',
    storeName: 'kv'
  });

  const Storage = {
    APP_PREFIX,
    getStorageKey,

    async get(name, defaultValue) {
      try {
        const key = getStorageKey(name);
        const val = await store.getItem(key);
        if (val === null || val === undefined) return defaultValue;
        // 简单 schema 校验
        if (val && typeof val === 'object' && '__v' in val && 'data' in val) {
          return val.data;
        }
        return val;
      } catch (e) {
        console.warn('[storage] get failed', name, e);
        return defaultValue;
      }
    },

    async set(name, value) {
      try {
        const key = getStorageKey(name);
        await store.setItem(key, { __v: 1, data: value });
        return true;
      } catch (e) {
        console.warn('[storage] set failed', name, e);
        return false;
      }
    },

    async remove(name) {
      try {
        await store.removeItem(getStorageKey(name));
      } catch (e) {
        console.warn('[storage] remove failed', name, e);
      }
    },

    // 备用：localStorage 简单存取（用于极小配置）
    localGet(name, defaultValue) {
      try {
        const raw = localStorage.getItem(getStorageKey(name));
        return raw === null ? defaultValue : JSON.parse(raw);
      } catch (e) { return defaultValue; }
    },
    localSet(name, value) {
      try { localStorage.setItem(getStorageKey(name), JSON.stringify(value)); }
      catch (e) { console.warn('[storage] localSet failed', name, e); }
    }
  };

  window.Storage = Storage;
})();
