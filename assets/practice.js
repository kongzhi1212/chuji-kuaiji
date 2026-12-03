(function () {
  "use strict";

  const DATA = window.KNOWLEDGE;
  const META = window.SECTION_META;
  const BANKS = window.SECTION_BANK || {};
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

  function getBankQuestions(subject, chapterNo, sectionNo) {
    const chapterBank = BANKS[subject] && BANKS[subject][chapterNo];
    const sectionBank = chapterBank && chapterBank[sectionNo];
    return sectionBank && Array.isArray(sectionBank.questions) ? sectionBank.questions : [];
  }

  function getChapterQuestionCount(subject, chapter) {
    const chapterMeta = META[subject] && META[subject][chapter.no];
    if (!chapterMeta) return 0;
    return chapterMeta.sections.reduce(function (sum, section) {
      const questions = getBankQuestions(subject, chapter.no, section.no);
      return sum + (questions.length || 2);
    }, 0);
  }

  function getSectionTypes(subject, chapterNo, sectionNo) {
    const questions = getBankQuestions(subject, chapterNo, sectionNo);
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
    let totalQuestions = 0;
    const chapterHtml = subjectData.chapters.map(function (chapter) {
      const chapterMeta = metaChapters[chapter.no];
      if (!chapterMeta) return "";
      const chapterQuestionCount = getChapterQuestionCount(subject, chapter);
      totalSections += chapterMeta.sections.length;
      totalQuestions += chapterQuestionCount;

      const sections = chapterMeta.sections.map(function (section) {
        const pointCount = section.pointRange[1] - section.pointRange[0] + 1;
        const questionCount = getBankQuestions(subject, chapter.no, section.no).length || 2;
        const href = "quiz.html?mode=section&subject=" + subject + "&chapter=" + chapter.no + "&section=" + section.no;
        return (
          '<a class="practice-section" href="' + href + '">' +
            '<span class="practice-section-no">' + pad(section.no) + "</span>" +
            '<span class="practice-section-main">' +
              '<strong>' + escapeHtml(section.title) + "</strong>" +
              "<small>" + pointCount + " 个考点 · " + questionCount + " 题</small>" +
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
                '<p><span class="practice-stars">' + stars + "</span> " + chapterMeta.sections.length + " 个小节 · " + chapterQuestionCount + " 题</p>" +
              "</div>" +
            "</div>" +
            '<a class="btn btn-outline btn-small" href="quiz.html?mode=chapter&subject=' + subject + "&chapter=" + chapter.no + '">本章测试 · ' + chapterQuestionCount + " 题</a>" +
          "</div>" +
          '<div class="practice-sections">' + sections + "</div>" +
        "</article>"
      );
    }).join("");

    list.innerHTML = chapterHtml;
    if (countEl) {
      countEl.textContent = "共 " + subjectData.chapters.length + " 章 · " + totalSections + " 小节 · " + totalQuestions + " 题";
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
