(function () {
  "use strict";

  const STORE = window.QuizHistory;
  if (!STORE) return;

  const list = document.getElementById("historyList");
  const empty = document.getElementById("historyEmpty");
  const countEl = document.getElementById("historyCount");
  const totalEl = document.getElementById("historyTotal");
  const averageEl = document.getElementById("historyAverage");
  const bestEl = document.getElementById("historyBest");
  const reviewEl = document.getElementById("historyReview");
  const clearBtn = document.getElementById("clearHistory");
  const filters = Array.from(document.querySelectorAll(".history-filter"));

  let records = STORE.load();
  let currentFilter = "all";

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

  function formatNumber(number) {
    return Number.isInteger(number)
      ? String(number)
      : number.toFixed(1).replace(/\.0$/, "");
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return { date: "—", time: "" };
    const parts = new Intl.DateTimeFormat("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).formatToParts(date);
    const get = function (type) {
      const item = parts.find(function (part) { return part.type === type; });
      return item ? item.value : "";
    };
    return {
      date: get("month") + "-" + get("day"),
      time: get("hour") + ":" + get("minute")
    };
  }

  function formatDuration(seconds) {
    if (!seconds || seconds < 0) return "—";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const rest = seconds % 60;
    if (hours > 0) return hours + ":" + String(minutes).padStart(2, "0") + ":" + String(rest).padStart(2, "0");
    return String(minutes).padStart(2, "0") + ":" + String(rest).padStart(2, "0");
  }

  function modeInfo(record) {
    if (record.mode === "section") return { label: "小节练习", className: "mode-section" };
    if (record.mode === "chapter") return { label: "章节测试", className: "mode-chapter" };
    if (record.mode === "wrong") return { label: "错题重练", className: "mode-wrong" };
    if (record.mode === "official-random") return { label: "随机实战", className: "mode-official" };
    if (record.mode === "official-fixed") return { label: "实战演练", className: "mode-official" };
    return { label: record.modeLabel || "练习", className: "mode-section" };
  }

  function renderSummary(allRecords) {
    const count = allRecords.length;
    const totalScore = allRecords.reduce(function (sum, record) {
      return sum + (Number(record.score) || 0);
    }, 0);
    const best = allRecords.reduce(function (max, record) {
      return Math.max(max, Number(record.score) || 0);
    }, 0);
    const review = allRecords.reduce(function (sum, record) {
      return sum + (Number(record.wrong) || 0) + (Number(record.partial) || 0);
    }, 0);

    if (totalEl) totalEl.innerHTML = count + " <small>次</small>";
    if (averageEl) averageEl.innerHTML = formatNumber(count ? Math.round(totalScore / count * 10) / 10 : 0) + " <small>分</small>";
    if (bestEl) bestEl.innerHTML = formatNumber(best) + " <small>分</small>";
    if (reviewEl) reviewEl.innerHTML = review + " <small>题</small>";
  }

  function filteredRecords() {
    if (currentFilter === "all") return records;
    return records.filter(function (record) {
      return record.subject === currentFilter;
    });
  }

  function renderList() {
    if (!list) return;
    const visible = filteredRecords();
    if (countEl) countEl.textContent = "共 " + visible.length + " 条记录";

    if (!visible.length) {
      list.innerHTML = "";
      if (empty) {
        empty.hidden = false;
        empty.querySelector("strong").textContent = records.length ? "当前科目暂无记录" : "还没有做题记录";
        empty.querySelector("p").textContent = records.length
          ? "切换科目筛选，或完成一次新的练习。"
          : "完成一次分章练习或实战演练后，成绩会自动记录在这里。";
      }
      return;
    }

    if (empty) empty.hidden = true;
    list.innerHTML = visible.map(function (record) {
      const date = formatDate(record.at);
      const mode = modeInfo(record);
      const url = record.url || "practice.html";
      const total = Number(record.total) || 0;
      const correct = Number(record.correct) || 0;
      const partial = Number(record.partial) || 0;
      const wrong = Number(record.wrong) || 0;
      const unanswered = Number(record.unanswered) || 0;
      const rawScore = Number(record.rawScore);
      const rawTotal = Number(record.rawTotal);
      const rawText = Number.isFinite(rawScore) && Number.isFinite(rawTotal) && rawTotal
        ? "原始得分 " + formatNumber(rawScore) + "/" + formatNumber(rawTotal)
        : "";
      const weakPoints = Array.isArray(record.weakPoints) ? record.weakPoints.filter(Boolean) : [];
      const weakText = weakPoints.length
        ? "薄弱考点：" + weakPoints.join("、") + (Number(record.weakCount) > weakPoints.length ? " 等 " + record.weakCount + " 个" : "")
        : "";

      return (
        '<article class="history-item">' +
          '<div class="history-date"><strong>' + escapeHtml(date.date) + "</strong><span>" + escapeHtml(date.time) + "</span></div>" +
          '<div class="history-main">' +
            '<div class="history-title-row">' +
              '<span class="history-mode ' + mode.className + '">' + escapeHtml(mode.label) + "</span>" +
              "<h2>" + escapeHtml(record.title) + "</h2>" +
            "</div>" +
            '<p>全对 ' + correct + " · 部分得分 " + partial + " · 错误 " + wrong + " · 未答 " + unanswered +
              " · 共 " + total + " 题 · 用时 " + formatDuration(Number(record.durationSec)) + "</p>" +
            (rawText ? '<small class="history-raw">' + escapeHtml(rawText) + "</small>" : "") +
            (weakText ? '<small class="history-weak">' + escapeHtml(weakText) + "</small>" : "") +
          "</div>" +
          '<div class="history-score"><strong>' + formatNumber(Number(record.score) || 0) + '</strong><span>分</span><small>' + correct + "/" + total + " 全对</small></div>" +
          '<a class="history-retry" href="' + escapeHtml(url) + '">再做一次</a>' +
        "</article>"
      );
    }).join("");
  }

  function render() {
    records = STORE.load();
    renderSummary(records);
    renderList();
    if (clearBtn) clearBtn.disabled = records.length === 0;
  }

  filters.forEach(function (button) {
    button.addEventListener("click", function () {
      currentFilter = button.dataset.filter;
      filters.forEach(function (item) {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });
      renderSummary(filteredRecords());
      renderList();
    });
  });

  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      if (!records.length) return;
      if (!window.confirm("确定清空全部做题记录吗？此操作不可撤销。")) return;
      STORE.clear();
      render();
    });
  }

  window.addEventListener("quiz-history-updated", render);
  render();
})();
