(function () {
  "use strict";

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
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

  function levelOf(mastery) {
    if (mastery >= 85) return { label: "牢固", className: "is-strong" };
    if (mastery >= 60) return { label: "基本掌握", className: "is-normal" };
    return { label: "薄弱", className: "is-weak" };
  }

  function cleanPoint(question) {
    return question.point || question.sectionTitle || question.section || "未标注考点";
  }

  function build(questions, results) {
    const map = new Map();

    questions.forEach(function (question, index) {
      const point = cleanPoint(question);
      const result = results[index] || { status: "unanswered", score: 0 };
      if (!map.has(point)) {
        map.set(point, {
          point: point,
          section: question.sectionTitle || question.section || "",
          total: 0,
          max: 0,
          score: 0,
          correct: 0,
          partial: 0,
          wrong: 0,
          unanswered: 0
        });
      }
      const group = map.get(point);
      group.total += 1;
      group.max += Number(question.scorePoints != null ? question.scorePoints : question.points) || 0;
      group.score += Number(result.score) || 0;
      group[result.status] = (group[result.status] || 0) + 1;
    });

    const groups = Array.from(map.values()).map(function (group) {
      return Object.assign(group, {
        mastery: group.max ? Math.round((group.score / group.max) * 1000) / 10 : 0
      });
    }).sort(function (a, b) {
      return a.mastery - b.mastery || b.wrong - a.wrong || a.point.localeCompare(b.point, "zh-CN");
    });

    const totalMax = groups.reduce(function (sum, group) { return sum + group.max; }, 0);
    const totalScore = groups.reduce(function (sum, group) { return sum + group.score; }, 0);
    const weak = groups.filter(function (group) {
      return group.mastery < 60;
    });

    return {
      groups: groups,
      weak: weak,
      pointCount: groups.length,
      weakCount: weak.length,
      mastery: totalMax ? Math.round((totalScore / totalMax) * 1000) / 10 : 0
    };
  }

  function render(container, questions, results) {
    if (!container) return build(questions, results);
    const analysis = build(questions, results);
    if (!analysis.groups.length) {
      container.innerHTML = "";
      return analysis;
    }

    const weakCards = analysis.weak.slice(0, 6).map(function (group) {
      const level = levelOf(group.mastery);
      return (
        '<div class="weak-point">' +
          '<div class="weak-point-head"><strong>' + escapeHtml(group.point) + "</strong>" +
            '<span class="point-status ' + level.className + '">' + level.label + "</span>" +
          "</div>" +
          (group.section ? '<p class="weak-point-section">' + escapeHtml(group.section) + "</p>" : "") +
          '<div class="point-bar"><i style="width: ' + Math.max(0, Math.min(100, group.mastery)) + '%"></i></div>' +
          '<div class="weak-point-meta">掌握 ' + formatNumber(group.mastery) + "% · 得分 " +
            formatNumber(group.score) + "/" + formatNumber(group.max) +
            " · 全对 " + group.correct + " · 部分 " + group.partial + " · 错误 " + group.wrong +
            (group.unanswered ? " · 未答 " + group.unanswered : "") +
          "</div>" +
        "</div>"
      );
    }).join("");

    const allRows = analysis.groups.map(function (group) {
      const level = levelOf(group.mastery);
      return (
        '<div class="point-row">' +
          '<div class="point-row-head"><strong>' + escapeHtml(group.point) + "</strong>" +
            '<span class="point-status ' + level.className + '">' + formatNumber(group.mastery) + "% · " + level.label + "</span>" +
          "</div>" +
          (group.section ? '<p class="point-row-section">' + escapeHtml(group.section) + "</p>" : "") +
          '<div class="point-bar"><i style="width: ' + Math.max(0, Math.min(100, group.mastery)) + '%"></i></div>' +
          '<small>得分 ' + formatNumber(group.score) + "/" + formatNumber(group.max) +
            " · 全对 " + group.correct + " · 部分 " + group.partial + " · 错误 " + group.wrong +
            (group.unanswered ? " · 未答 " + group.unanswered : "") +
          "</small>" +
        "</div>"
      );
    }).join("");

    container.innerHTML =
      '<div class="analysis-head">' +
        "<div>" +
          "<h3>考点掌握分析</h3>" +
          "<p>按本次得分率统计知识点掌握程度：≥85% 为牢固，60%—84% 为基本掌握，低于 60% 为薄弱。</p>" +
        "</div>" +
        '<span class="analysis-count">薄弱 ' + analysis.weakCount + " / 共 " + analysis.pointCount + " 个考点</span>" +
      "</div>" +
      '<div class="analysis-overall">' +
        "<span>整体掌握</span>" +
        '<div class="point-bar"><i style="width: ' + Math.max(0, Math.min(100, analysis.mastery)) + '%"></i></div>' +
        "<strong>" + formatNumber(analysis.mastery) + "%</strong>" +
      "</div>" +
      (analysis.weak.length
        ? '<div class="weak-points">' + weakCards + "</div>" +
          (analysis.weak.length > 6 ? '<p class="analysis-more">共 ' + analysis.weak.length + " 个薄弱考点，展开下方全部考点查看完整列表。</p>" : "")
        : '<div class="analysis-empty">本次没有得分率低于 60% 的考点，继续保持。</div>') +
      '<details class="analysis-all"><summary>查看全部考点表现（' + analysis.groups.length + "）</summary>" +
        '<div class="point-rows">' + allRows + "</div>" +
      "</details>";

    return analysis;
  }

  window.PointAnalysis = {
    build: build,
    render: render
  };
})();
