(function () {
  "use strict";

  const DATA = window.KNOWLEDGE;
  if (!DATA) return;

  const panel = document.getElementById("notesPanel");
  const tabs = Array.from(document.querySelectorAll(".subject-tab"));
  const toggleBtn = document.getElementById("toggleAllChapters");
  const quickGrid = document.getElementById("quickGrid");
  let currentSubject = "shiwu";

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

  function renderNotes(subject) {
    const subjectData = DATA[subject];
    if (!subjectData || !panel) return;

    currentSubject = subject;
    panel.dataset.subject = subject;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", "tab-" + subject);

    panel.innerHTML = subjectData.chapters.map(function (chapter, index) {
      const points = chapter.points.map(function (point) {
        return "<li>" + escapeHtml(point) + "</li>";
      }).join("");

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
})();
