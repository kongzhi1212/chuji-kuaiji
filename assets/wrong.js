(function () {
  "use strict";

  const STORE = window.WrongBook;
  if (!STORE) return;

  const list = document.getElementById("wrongList");
  const empty = document.getElementById("wrongEmpty");
  const countEl = document.getElementById("wrongCount");
  const pendingEl = document.getElementById("wrongPending");
  const masteredEl = document.getElementById("wrongMastered");
  const chaptersEl = document.getElementById("wrongChapters");
  const totalEl = document.getElementById("wrongTotalCount");
  const clearBtn = document.getElementById("clearWrong");
  const subjectButtons = Array.from(document.querySelectorAll("[data-subject]"));
  const statusButtons = Array.from(document.querySelectorAll("[data-status]"));

  const TYPE_LABEL = {
    single: "单选题",
    multi: "多选题",
    judge: "判断题",
    indefinite: "不定项选择题"
  };

  let records = STORE.load();
  let subjectFilter = "all";
  let statusFilter = "pending";

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[char];
    });
  }

  function letter(index) {
    return String.fromCharCode(65 + index);
  }

  function formatAnswer(question, indexes) {
    return Array.from(indexes || [])
      .sort(function (a, b) { return a - b; })
      .map(function (index) {
        return letter(index) + "（" + question.options[index] + "）";
      })
      .join("、");
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleString("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });
  }

  function getFilteredBySubject() {
    return subjectFilter === "all" ? records : records.filter(function (record) {
      return record.subject === subjectFilter;
    });
  }

  function getVisibleRecords() {
    return getFilteredBySubject().filter(function (record) {
      if (statusFilter === "pending") return !record.mastered;
      if (statusFilter === "mastered") return Boolean(record.mastered);
      return true;
    });
  }

  function renderSummary() {
    const subjectRecords = getFilteredBySubject();
    const pending = subjectRecords.filter(function (record) { return !record.mastered; }).length;
    const mastered = subjectRecords.filter(function (record) { return record.mastered; }).length;
    const chapters = new Set(subjectRecords.map(function (record) {
      return record.subject + "|" + (record.question.section || record.lastTitle || "");
    })).size;
    const totalWrong = subjectRecords.reduce(function (sum, record) {
      return sum + (Number(record.wrongCount) || 1);
    }, 0);

    if (pendingEl) pendingEl.innerHTML = pending + " <small>题</small>";
    if (masteredEl) masteredEl.innerHTML = mastered + " <small>题</small>";
    if (chaptersEl) chaptersEl.innerHTML = chapters + " <small>个</small>";
    if (totalEl) totalEl.innerHTML = totalWrong + " <small>次</small>";
  }

  function optionHtml(record, option, index) {
    const question = record.question;
    const isCorrect = question.answer.indexOf(index) !== -1;
    const isSelected = (record.selected || []).indexOf(index) !== -1;
    const classes = ["wrong-option"];
    if (isCorrect) classes.push("is-correct");
    if (isSelected && !isCorrect) classes.push("is-wrong");
    if (isSelected && isCorrect) classes.push("is-picked");
    return (
      '<li class="' + classes.join(" ") + '">' +
        '<span class="wrong-option-key">' + letter(index) + "</span>" +
        '<span class="wrong-option-text">' + escapeHtml(option) + "</span>" +
        (isCorrect ? '<span class="wrong-option-mark">正确答案</span>' : "") +
        (isSelected ? '<span class="wrong-option-mark is-user">你的选择</span>' : "") +
      "</li>"
    );
  }

  function cardHtml(record) {
    const question = record.question;
    const type = TYPE_LABEL[question.type] || "客观题";
    const statusText = record.mastered ? "已掌握" : "待复习";
    const statusClass = record.mastered ? "is-mastered" : "is-pending";
    const selectedText = (record.selected || []).length ? formatAnswer(question, record.selected) : "未作答";
    const correctText = formatAnswer(question, question.answer);
    const caseHtml = question.caseMaterial
      ? '<div class="exam-case"><div class="exam-case-head"><span>案例材料</span><h3>' +
          escapeHtml(question.caseTitle || "不定项案例") + "</h3></div><p>" +
          escapeHtml(question.caseMaterial) + "</p></div>"
      : "";

    return (
      '<details class="wrong-card" data-key="' + escapeHtml(record.key) + '">' +
        "<summary>" +
          '<div class="wrong-summary-main">' +
            '<span class="type-badge type-' + (question.type || "single") + '">' + escapeHtml(type) + "</span>" +
            '<span class="wrong-subject">' + escapeHtml(record.subjectName || "") + "</span>" +
            "<strong>" + escapeHtml(question.stem) + "</strong>" +
          "</div>" +
          '<div class="wrong-summary-meta">' +
            '<span class="wrong-status-badge ' + statusClass + '">' + statusText + "</span>" +
            "<span>错 " + (Number(record.wrongCount) || 1) + " 次</span>" +
            '<span class="wrong-chevron" aria-hidden="true">›</span>' +
          "</div>" +
        "</summary>" +
        '<div class="wrong-body">' +
          caseHtml +
          '<ul class="wrong-options">' + question.options.map(function (option, index) {
            return optionHtml(record, option, index);
          }).join("") + "</ul>" +
          '<div class="wrong-answer-meta">' +
            "<span><b>正确答案：</b>" + escapeHtml(correctText) + "</span>" +
            "<span><b>你的答案：</b>" + escapeHtml(selectedText) + "</span>" +
            "<span><b>最近错误：</b>" + escapeHtml(formatDate(record.lastAt)) + "</span>" +
          "</div>" +
          '<div class="analysis-box"><h4>考点解析</h4><p>' + escapeHtml(question.analysis || "") + "</p></div>" +
          '<div class="point-line"><strong>关联考点</strong><span>' + escapeHtml(question.point || "") + "</span></div>" +
          '<div class="wrong-actions">' +
            '<button class="btn btn-outline btn-small" type="button" data-action="master" data-key="' + escapeHtml(record.key) + '">' +
              (record.mastered ? "重新加入待复习" : "标记已掌握") +
            "</button>" +
            '<button class="btn btn-outline btn-small" type="button" data-action="remove" data-key="' + escapeHtml(record.key) + '">移出错题本</button>' +
          "</div>" +
        "</div>" +
      "</details>"
    );
  }

  function renderList() {
    if (!list) return;
    const visible = getVisibleRecords();
    if (countEl) countEl.textContent = "共 " + visible.length + " 道错题";

    if (!visible.length) {
      list.innerHTML = "";
      if (empty) {
        empty.hidden = false;
        const hasAny = getFilteredBySubject().length > 0;
        empty.querySelector("strong").textContent = records.length ? "当前筛选暂无错题" : "错题本还是空的";
        empty.querySelector("p").textContent = hasAny
          ? "换一个状态筛选看看，或继续做题积累新的错题。"
          : "做错或部分得分的题目会自动收录到这里，先去练一组题吧。";
      }
      return;
    }

    if (empty) empty.hidden = true;
    list.innerHTML = visible.map(cardHtml).join("");
  }

  function render() {
    records = STORE.load();
    renderSummary();
    renderList();
    if (clearBtn) clearBtn.disabled = records.length === 0;
  }

  subjectButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      subjectFilter = button.dataset.subject;
      subjectButtons.forEach(function (item) {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });
      renderSummary();
      renderList();
    });
  });

  statusButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      statusFilter = button.dataset.status;
      statusButtons.forEach(function (item) {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });
      renderList();
    });
  });

  if (list) {
    list.addEventListener("click", function (event) {
      const button = event.target.closest("[data-action]");
      if (!button) return;
      const key = button.dataset.key;
      if (!key) return;
      if (button.dataset.action === "master") {
        const record = records.find(function (item) { return item.key === key; });
        if (!record) return;
        STORE.setMastered(key, !record.mastered);
        render();
      }
      if (button.dataset.action === "remove") {
        if (!window.confirm("确定将这道题移出错题本吗？")) return;
        STORE.remove(key);
        render();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      if (!records.length) return;
      if (!window.confirm("确定清空全部错题吗？此操作不可撤销。")) return;
      STORE.clear();
      render();
    });
  }

  window.addEventListener("wrongbook-updated", render);
  render();
})();
