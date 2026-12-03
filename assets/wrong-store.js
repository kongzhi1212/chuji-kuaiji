(function () {
  "use strict";

  const KEY = "ck-wrongbook-v1";
  const MAX_RECORDS = 300;

  function load() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data.filter(function (item) {
        return item && item.key && item.question && item.question.stem;
      }) : [];
    } catch (error) {
      return [];
    }
  }

  function save(records) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(records.slice(0, MAX_RECORDS)));
      window.dispatchEvent(new CustomEvent("wrongbook-updated"));
      return true;
    } catch (error) {
      return false;
    }
  }

  function makeKey(subject, question) {
    const id = question && (question.id || question.stem);
    return String(subject || "unknown") + ":" + String(id || Date.now());
  }

  function add(entry) {
    if (!entry || !entry.question || !entry.question.stem) return false;
    const records = load();
    const key = makeKey(entry.subject, entry.question);
    const now = new Date().toISOString();
    const existingIndex = records.findIndex(function (item) { return item.key === key; });
    const payload = {
      key: key,
      subject: entry.subject,
      subjectName: entry.subjectName || "",
      question: entry.question,
      selected: Array.isArray(entry.selected) ? entry.selected : [],
      status: entry.status || "wrong",
      score: Number(entry.score) || 0,
      points: Number(entry.points) || 0,
      wrongCount: 1,
      firstAt: now,
      lastAt: now,
      lastMode: entry.mode || "",
      lastTitle: entry.title || "",
      mastered: false
    };

    if (existingIndex >= 0) {
      const old = records[existingIndex];
      payload.wrongCount = (Number(old.wrongCount) || 1) + 1;
      payload.firstAt = old.firstAt || old.lastAt || now;
      payload.mastered = false;
      records.splice(existingIndex, 1);
    }

    records.unshift(payload);
    return save(records);
  }

  function setMastered(key, mastered) {
    const records = load();
    const item = records.find(function (entry) { return entry.key === key; });
    if (!item) return false;
    item.mastered = Boolean(mastered);
    item.masteredAt = mastered ? new Date().toISOString() : "";
    return save(records);
  }

  function remove(key) {
    const records = load();
    const next = records.filter(function (entry) { return entry.key !== key; });
    if (next.length === records.length) return false;
    return save(next);
  }

  function clear() {
    try {
      window.localStorage.removeItem(KEY);
      window.dispatchEvent(new CustomEvent("wrongbook-updated"));
      return true;
    } catch (error) {
      return false;
    }
  }

  window.WrongBook = {
    key: KEY,
    maxRecords: MAX_RECORDS,
    load: load,
    add: add,
    setMastered: setMastered,
    remove: remove,
    clear: clear
  };
})();
