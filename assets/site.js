(function () {
  "use strict";

  const DATA = window.KNOWLEDGE;
  const LECTURE = window.LECTURE || {};
  if (!DATA) return;

  const panel = document.getElementById("notesPanel");
  const tabs = Array.from(document.querySelectorAll(".subject-tab"));
  const toggleBtn = document.getElementById("toggleAllChapters");
  const quickGrid = document.getElementById("quickGrid");
  const readingModal = document.getElementById("readingModal");
  const readingDialog = readingModal ? readingModal.querySelector(".reading-dialog") : null;
  const readingKicker = document.getElementById("readingKicker");
  const readingTitle = document.getElementById("readingTitle");
  const readingFrequency = document.getElementById("readingFrequency");
  const readingPoint = document.getElementById("readingPoint");
  const readingText = document.getElementById("readingText");
  const readingTip = document.getElementById("readingTip");
  let currentSubject = "shiwu";
  let lastFocused = null;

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

  function textToParagraphs(value) {
    return escapeHtml(value)
      .split(/\n+/)
      .filter(Boolean)
      .map(function (paragraph) {
        return "<p>" + paragraph + "</p>";
      })
      .join("");
  }

  function starsHtml(count) {
    let html = "";
    for (let i = 1; i <= 5; i += 1) {
      html += '<span class="' + (i <= count ? "" : "off") + '">★</span>';
    }
    return html;
  }

  function pad(number) {
    return String(number).padStart(2, "0");
  }

  function getLectureChapter(subject, chapterNo) {
    const subjectLecture = LECTURE[subject];
    return subjectLecture ? subjectLecture[chapterNo] : null;
  }

  function renderNotes(subject) {
    const subjectData = DATA[subject];
    if (!subjectData || !panel) return;

    currentSubject = subject;
    panel.dataset.subject = subject;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", "tab-" + subject);

    panel.innerHTML = subjectData.chapters.map(function (chapter, index) {
      const lectureChapter = getLectureChapter(subject, chapter.no) || {};
      const lecturePoints = Array.isArray(lectureChapter.points) ? lectureChapter.points : [];
      const summary = typeof lectureChapter.summary === "string" ? lectureChapter.summary.trim() : "";

      const points = chapter.points.map(function (point, pointIndex) {
        const source = lecturePoints[pointIndex];
        const hasSource = source && typeof source.textbook === "string" && source.textbook.trim();
        const pointText = '<span class="point-text">' + escapeHtml(point) + "</span>";

        if (!hasSource) {
          return '<li><span class="point-static"><span class="point-dot" aria-hidden="true"></span>' + pointText + "</span></li>";
        }

        return (
          "<li>" +
            '<button class="point-button" type="button" data-chapter="' + chapter.no + '" data-point="' + pointIndex + '" ' +
              'aria-haspopup="dialog" aria-controls="readingModal" aria-label="查看考点原文：' + escapeHtml(point) + '">' +
              '<span class="point-dot" aria-hidden="true"></span>' +
              pointText +
              '<span class="point-open" aria-hidden="true">原文</span>' +
            "</button>" +
          "</li>"
        );
      }).join("");

      const summaryHtml = summary
        ? '<div class="chapter-summary"><span>章节导读</span><p>' + escapeHtml(summary) + "</p></div>"
        : "";

      return (
        '<details class="chapter" ' + (index === 0 ? "open" : "") + ">" +
          "<summary>" +
            '<span class="chapter-no">' + pad(chapter.no) + "</span>" +
            '<span class="chapter-name">' + escapeHtml(chapter.title) + "</span>" +
            '<span class="chapter-stars" title="重要性 ' + chapter.stars + '/5">' + starsHtml(chapter.stars) + "</span>" +
            '<span class="chapter-count">' + chapter.points.length + " 个考点</span>" +
            '<span class="chapter-chevron" aria-hidden="true"></span>' +
          "</summary>" +
          '<div class="chapter-body">' +
            summaryHtml +
            '<ul class="point-list">' + points + "</ul>" +
            '<div class="chapter-tip"><strong>易错提醒</strong><span>' + escapeHtml(chapter.tip) + "</span></div>" +
          "</div>" +
        "</details>"
      );
    }).join("");

    panel.querySelectorAll("details").forEach(function (detail) {
      detail.addEventListener("toggle", syncToggleButton);
    });

    syncToggleButton();
  }

  function syncToggleButton() {
    if (!panel || !toggleBtn) return;
    const chapters = Array.from(panel.querySelectorAll("details"));
    const allOpen = chapters.length > 0 && chapters.every(function (item) {
      return item.open;
    });
    toggleBtn.textContent = allOpen ? "收起全部" : "全部展开";
    toggleBtn.setAttribute("aria-label", allOpen ? "收起全部章节" : "展开全部章节");
    toggleBtn.setAttribute("aria-expanded", String(allOpen));
  }

  function activateTab(subject) {
    tabs.forEach(function (tab) {
      const isActive = tab.dataset.subject === subject;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
      tab.setAttribute("tabindex", isActive ? "0" : "-1");
    });
    renderNotes(subject);
  }

  function renderQuick() {
    if (!quickGrid) return;

    quickGrid.innerHTML = ["shiwu", "jingji"].map(function (subject) {
      const subjectData = DATA[subject];
      const items = subjectData.quick.map(function (item) {
        return (
          "<div class=\"quick-item\">" +
            "<dt>" + escapeHtml(item.label) + "</dt>" +
            "<dd>" + escapeHtml(item.value) +
              (item.note ? "<small>" + escapeHtml(item.note) + "</small>" : "") +
            "</dd>" +
          "</div>"
        );
      }).join("");

      return (
        '<article class="quick-card quick-card--' + subject + '">' +
          '<div class="quick-head">' +
            "<h3>" + escapeHtml(subjectData.name) + " · 速记</h3>" +
            "<span>" + (subject === "shiwu" ? "公式" : "数字") + "</span>" +
          "</div>" +
          '<dl class="quick-list">' + items + "</dl>" +
        "</article>"
      );
    }).join("");
  }

  function openReading(button) {
    if (!readingModal || !button) return;

    const subject = panel.dataset.subject;
    const subjectData = DATA[subject];
    if (!subjectData) return;

    const chapterNo = Number(button.dataset.chapter);
    const pointIndex = Number(button.dataset.point);
    const chapter = subjectData.chapters.find(function (item) {
      return item.no === chapterNo;
    });
    const lectureChapter = getLectureChapter(subject, chapterNo);
    const source = lectureChapter && Array.isArray(lectureChapter.points)
      ? lectureChapter.points[pointIndex]
      : null;

    if (!chapter || !source || !source.textbook) return;

    lastFocused = button;
    readingModal.dataset.subject = subject;
    readingKicker.textContent = subjectData.name + " · 第 " + chapter.no + " 章 " + chapter.title;
    readingTitle.textContent = "考点原文";
    readingFrequency.textContent = chapter.stars >= 4 ? "高频考点" : "基础考点";
    readingFrequency.classList.toggle("is-hot", chapter.stars >= 4);

    readingPoint.innerHTML =
      "<span>考点</span><p>" + escapeHtml(chapter.points[pointIndex]) + "</p>";
    readingText.innerHTML = textToParagraphs(source.textbook);

    if (source.examTip) {
      readingTip.innerHTML = "<strong>考试提示</strong><span>" + escapeHtml(source.examTip) + "</span>";
      readingTip.hidden = false;
    } else {
      readingTip.innerHTML = "";
      readingTip.hidden = true;
    }

    readingModal.hidden = false;
    document.body.classList.add("modal-open");

    window.requestAnimationFrame(function () {
      const closeButton = readingModal.querySelector(".reading-close");
      if (closeButton) closeButton.focus();
    });
  }

  function closeReading() {
    if (!readingModal || readingModal.hidden) return;
    readingModal.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
    lastFocused = null;
  }

  function setupReadingModal() {
    if (!readingModal) return;

    readingModal.querySelectorAll("[data-close-reading]").forEach(function (item) {
      item.addEventListener("click", closeReading);
    });

    document.addEventListener("keydown", function (event) {
      if (readingModal.hidden) return;

      if (event.key === "Escape") {
        event.preventDefault();
        closeReading();
        return;
      }

      if (event.key !== "Tab" || !readingDialog) return;
      const focusable = Array.from(readingDialog.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"))
        .filter(function (item) {
          return !item.disabled && item.offsetParent !== null;
        });
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    panel.addEventListener("click", function (event) {
      const button = event.target.closest(".point-button");
      if (!button) return;
      openReading(button);
    });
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

  document.querySelectorAll("[data-notes-subject]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      const subject = link.dataset.notesSubject;
      activateTab(subject);
      document.getElementById("notes").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  if (toggleBtn) {
    toggleBtn.addEventListener("click", function () {
      if (!panel) return;
      const chapters = Array.from(panel.querySelectorAll("details"));
      const allOpen = chapters.every(function (item) {
        return item.open;
      });
      chapters.forEach(function (item) {
        item.open = !allOpen;
      });
      syncToggleButton();
    });
  }

  renderQuick();
  activateTab(currentSubject);
  setupReadingModal();
})();
