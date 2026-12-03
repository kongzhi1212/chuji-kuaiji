(function () {
  "use strict";

  const KEY = "ck-quiz-history-v1";
  const MAX_RECORDS = 100;

  function load() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data.filter(function (item) {
        return item && typeof item.score === "number" && item.title;
      }) : [];
    } catch (error) {
      return [];
    }
  }

  function save(records) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(records.slice(0, MAX_RECORDS)));
      window.dispatchEvent(new CustomEvent("quiz-history-updated"));
      return true;
    } catch (error) {
      return false;
    }
  }

  function add(record) {
    if (!record) return false;
    const records = load();
    records.unshift(Object.assign({}, record, {
      id: "rec-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7)
    }));
    return save(records);
  }

  function clear() {
    try {
      window.localStorage.removeItem(KEY);
      window.dispatchEvent(new CustomEvent("quiz-history-updated"));
      return true;
    } catch (error) {
      return false;
    }
  }

  window.QuizHistory = {
    key: KEY,
    maxRecords: MAX_RECORDS,
    load: load,
    add: add,
    clear: clear
  };
})();
