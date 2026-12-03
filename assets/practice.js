(function () {
  "use strict";

  const DATA = window.KNOWLEDGE;
  const META = window.SECTION_META;
  const BANKS = window.SECTION_BANK || {};
  const EXTRAS = window.SECTION_EXTRA || {};
  const CHAPTER_MULTI = window.CHAPTER_MULTI || {};
  const YEAR_BANK = window.YEAR_BANK || {};
  if (!DATA || !META) return;

  const list = document.getElementById("practiceChapters");
  const countEl = document.getElementById("practiceCount");
  const tabs = Array.from(document.querySelectorAll(".subject-tab"));
  if (!list) return;

  const TYPE_LABEL = {
    single: "单选",
    multi: "多选",
    judge: "判断",
    indefinite: "不定项"
  };

  const requestedSubject = new URLSearchParams(window.location.search).get("subject");
  let currentSubject = requestedSubject === "jingji" ? "jingji" : "shiwu";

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

  function pad(number) {
    return String(number).padStart(2, "0");
  }

  function getSectionPool(subject, chapterNo, sectionNo) {
    const all = [];
    const seen = new Set();
    [BANKS, EXTRAS].forEach(function (bank) {
      const chapterBank = bank[subject] && bank[subject][chapterNo];
      const sectionBank = chapterBank && chapterBank[sectionNo];
      if (!sectionBank || !Array.isArray(sectionBank.questions)) return;
      sectionBank.questions.forEach(function (question) {
        const key = String(question.stem || "").trim();
        if (key && !seen.has(key)) {
          seen.add(key);
          all.push(question);
        }
      });
    });
    return all;
  }

  function getSectionTypes(subject, chapterNo, sectionNo) {
    const questions = getSectionPool(subject, chapterNo, sectionNo);
    const types = [];
    questions.forEach(function (question) {
      const label = TYPE_LABEL[question.type];
      if (label && types.indexOf(label) === -1) types.push(label);
    });
    return types.length ? types.join(" · ") : "单选 · 判断";
  }

  function renderSubject(subject) {
    const subjectData = DATA[subject];
    const metaChapters = META[subject];
    if (!subjectData || !metaChapters) return;

    currentSubject = subject;
    list.dataset.subject = subject;
    list.setAttribute("aria-labelledby", "practice-tab-" + subject);

    let totalSections = 0;
    let totalPool = 0;
    const chapterHtml = subjectData.chapters.map(function (chapter) {
      const chapterMeta = metaChapters[chapter.no];
      if (!chapterMeta) return "";
      const sectionPools = chapterMeta.sections.map(function (section) {
        return getSectionPool(subject, chapter.no, section.no);
      });
      const chapterPoolCount = sectionPools.reduce(function (sum, pool) {
        return sum + pool.length;
      }, 0);
      const chapterMulti = (CHAPTER_MULTI[subject] && CHAPTER_MULTI[subject][chapter.no]) || [];
      const chapterYear = (YEAR_BANK[subject] || []).filter(function (question) {
        return Number(question.chapterNo) === Number(chapter.no);
      });
      const chapterTestCount = sectionPools.reduce(function (sum, pool) {
        return sum +
          (pool.some(function (q) { return q.type === "single"; }) ? 1 : 0) +
          (pool.some(function (q) { return q.type === "judge"; }) ? 1 : 0);
      }, 0) + (chapterMulti.length ? 1 : 0) + (chapterYear.length ? 1 : 0);
      totalSections += chapterMeta.sections.length;
      totalPool += chapterPoolCount;

      const sections = chapterMeta.sections.map(function (section, sectionIndex) {
        const pointCount = section.pointRange[1] - section.pointRange[0] + 1;
        const questionCount = sectionPools[sectionIndex].length;
        const href = "quiz.html?mode=section&subject=" + subject + "&chapter=" + chapter.no + "&section=" + section.no;
        return (
          '<a class="practice-section" href="' + href + '">' +
            '<span class="practice-section-no">' + pad(section.no) + "</span>" +
            '<span class="practice-section-main">' +
              '<strong>' + escapeHtml(section.title) + "</strong>" +
              "<small>" + pointCount + " 个考点 · 题库 " + questionCount + " 题 · 随机抽 2 题</small>" +
            "</span>" +
            '<span class="practice-section-type">' + escapeHtml(getSectionTypes(subject, chapter.no, section.no)) + "</span>" +
            '<span class="practice-section-arrow" aria-hidden="true">→</span>' +
          "</a>"
        );
      }).join("");

      const stars = "★".repeat(chapter.stars) + "☆".repeat(Math.max(0, 5 - chapter.stars));
      return (
        '<article class="practice-chapter">' +
          '<div class="practice-chapter-head">' +
            '<div class="practice-chapter-title">' +
              '<span class="chapter-no">' + pad(chapter.no) + "</span>" +
              "<div>" +
                "<h3>" + escapeHtml(chapter.title) + "</h3>" +
                '<p><span class="practice-stars">' + stars + "</span> " + chapterMeta.sections.length + " 个小节 · 题库 " + chapterPoolCount + " 题 · 多选 " + chapterMulti.length + " 题 · 历年扩展 " + chapterYear.length + " 题</p>" +
              "</div>" +
            "</div>" +
            '<a class="btn btn-outline btn-small" href="quiz.html?mode=chapter&subject=' + subject + "&chapter=" + chapter.no + '">本章测试 · ' + chapterTestCount + " 题</a>" +
          "</div>" +
          '<div class="practice-sections">' + sections + "</div>" +
        "</article>"
      );
    }).join("");

    list.innerHTML = chapterHtml;
    if (countEl) {
      countEl.textContent = "共 " + subjectData.chapters.length + " 章 · " + totalSections + " 小节 · 题库 " + totalPool + " 题";
    }
  }

  function activateTab(subject) {
    tabs.forEach(function (tab) {
      const active = tab.dataset.subject === subject;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.setAttribute("tabindex", active ? "0" : "-1");
    });
    renderSubject(subject);
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      activateTab(tab.dataset.subject);
    });
    tab.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const next = tabs[(index + direction + tabs.length) % tabs.length];
      next.focus();
      activateTab(next.dataset.subject);
    });
  });

  activateTab(currentSubject);
})();
