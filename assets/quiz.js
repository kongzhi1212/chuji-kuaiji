(function () {
  "use strict";

  const BANK = window.QUESTION_BANK;
  const DATA = window.KNOWLEDGE || {};
  const SECTION_META = window.SECTION_META || {};
  const SECTION_BANK = window.SECTION_BANK || {};
  if (!BANK || !BANK.shiwu || !BANK.jingji) {
    const desc = document.getElementById("quizDesc");
    if (desc) desc.textContent = "题库加载失败，请刷新页面后重试。";
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const subjectParam = (params.get("subject") || "shiwu").toLowerCase();
  const kindParam = (params.get("mode") || "quick").toLowerCase();
  const chapterParam = Number(params.get("chapter"));
  const sectionParam = Number(params.get("section"));
  const isPracticeDrill = (kindParam === "section" || kindParam === "chapter") &&
    (subjectParam === "shiwu" || subjectParam === "jingji");

  const TYPE_LABEL = {
    single: "单选题",
    multi: "多选题",
    judge: "判断题"
  };

  const TYPE_ORDER = ["single", "multi", "judge"];

  const el = {
    eyebrow: document.getElementById("quizEyebrow"),
    title: document.getElementById("quizTitle"),
    desc: document.getElementById("quizDesc"),
    meta: document.getElementById("quizMeta"),
    switch: document.getElementById("quizSwitch"),
    backLink: document.getElementById("backLink"),
    backLinkText: document.getElementById("backLinkText"),
    list: document.getElementById("questionList"),
    answerGrid: document.getElementById("answerGrid"),
    answeredCount: document.getElementById("answeredCount"),
    totalCount: document.getElementById("totalCount"),
    mobileAnswered: document.getElementById("mobileAnswered"),
    mobileTotal: document.getElementById("mobileTotal"),
    submitBtn: document.getElementById("submitBtn"),
    mobileSubmit: document.getElementById("mobileSubmit"),
    mobileBar: document.getElementById("mobileBar"),
    resultPanel: document.getElementById("resultPanel"),
    scoreRing: document.getElementById("scoreRing"),
    scoreValue: document.getElementById("scoreValue"),
    scoreVerdict: document.getElementById("scoreVerdict"),
    resultSummary: document.getElementById("resultSummary"),
    correctCount: document.getElementById("correctCount"),
    wrongCount: document.getElementById("wrongCount"),
    unansweredCount: document.getElementById("unansweredCount"),
    accuracyValue: document.getElementById("accuracyValue"),
    resultBreakdown: document.getElementById("resultBreakdown"),
    sideScore: document.getElementById("sideScore"),
    sideScoreValue: document.getElementById("sideScoreValue"),
    retryBtnSide: document.getElementById("retryBtnSide"),
    quizEnd: document.querySelector(".quiz-end p")
  };

  function chapterTitle(subject, chapterNo) {
    const subjectData = DATA[subject];
    if (!subjectData) return "第 " + chapterNo + " 章";
    const chapter = subjectData.chapters.find(function (item) {
      return item.no === chapterNo;
    });
    return chapter ? chapter.title : "第 " + chapterNo + " 章";
  }

  function sectionTitle(subject, chapterNo, sectionNo) {
    const chapterMeta = SECTION_META[subject] && SECTION_META[subject][chapterNo];
    if (!chapterMeta) return "第 " + sectionNo + " 节";
    const section = chapterMeta.sections.find(function (item) {
      return item.no === sectionNo;
    });
    return section ? section.title : "第 " + sectionNo + " 节";
  }

  function makePracticeQuiz(subject, chapterNo, sectionNo) {
    const subjectBank = SECTION_BANK[subject];
    const chapterBank = subjectBank && subjectBank[chapterNo];
    const chapterMeta = SECTION_META[subject] && SECTION_META[subject][chapterNo];
    if (!chapterBank || !chapterMeta) return null;

    const availableSections = chapterMeta.sections.filter(function (section) {
      return chapterBank[section.no] && Array.isArray(chapterBank[section.no].questions);
    });
    const selectedSections = kindParam === "section"
      ? availableSections.filter(function (section) { return section.no === sectionNo; })
      : availableSections;

    if (!selectedSections.length) return null;

    const questions = selectedSections.reduce(function (all, section) {
      return all.concat(chapterBank[section.no].questions.map(function (question) {
        return Object.assign({}, question, {
          sourceKey: subject,
          sourceLabel: "第 " + chapterNo + " 章",
          sectionTitle: section.title
        });
      }));
    }, []);

    if (!questions.length) return null;

    const chapterName = chapterTitle(subject, chapterNo);
    if (kindParam === "section") {
      const onlySection = selectedSections[0];
      return {
        kind: "section",
        key: subject,
        eyebrow: "小节测试",
        title: BANK[subject].name + " · 第 " + chapterNo + " 章 " + onlySection.title,
        description: "第 " + chapterNo + " 章 " + chapterName + "。本节共 " + questions.length + " 题，覆盖对应考点，交卷后可查看逐题解析。",
        minutes: 6,
        questions: questions,
        scoreMode: "raw",
        backHref: "practice.html",
        backText: "返回分章题库"
      };
    }

    return {
      kind: "chapter",
      key: subject,
      eyebrow: "章节测试",
      title: BANK[subject].name + " · 第 " + chapterNo + " 章 " + chapterName,
      description: "本章共 " + selectedSections.length + " 个小节、" + questions.length + " 道题，建议先完成小节练习，再做整章测试。",
      minutes: 12,
      questions: questions,
      scoreMode: "raw",
      backHref: "practice.html",
      backText: "返回分章题库"
    };
  }

  let quiz = isPracticeDrill ? makePracticeQuiz(subjectParam, chapterParam, sectionParam) : null;

  if (!quiz) {
    const quickMode = subjectParam === "all" ? "all" : (subjectParam === "jingji" ? "jingji" : "shiwu");
    if (quickMode === "all") {
      const shiwuQuestions = BANK.shiwu.questions.map(function (question) {
        return Object.assign({}, question, { sourceKey: "shiwu", sourceLabel: "实务" });
      });
      const jingjiQuestions = BANK.jingji.questions.map(function (question) {
        return Object.assign({}, question, { sourceKey: "jingji", sourceLabel: "经济法" });
      });
      const mixed = [];
      const max = Math.max(shiwuQuestions.length, jingjiQuestions.length);
      for (let i = 0; i < max; i += 1) {
        if (shiwuQuestions[i]) mixed.push(shiwuQuestions[i]);
        if (jingjiQuestions[i]) mixed.push(jingjiQuestions[i]);
      }
      quiz = {
        kind: "quick",
        key: "all",
        eyebrow: "综合模拟",
        title: "初级会计 · 两科综合模拟",
        description: "40 道两科混合客观题，覆盖《初级会计实务》与《经济法基础》核心章节，适合整体检验掌握程度。",
        minutes: 45,
        questions: mixed,
        scoreMode: "normalized",
        backHref: "index.html#tests",
        backText: "返回测试入口"
      };
    } else {
      const subject = BANK[quickMode];
      quiz = {
        kind: "quick",
        key: quickMode,
        eyebrow: "专项测试",
        title: subject.name + " · 专项测试",
        description: subject.description,
        minutes: subject.recommendedMinutes,
        questions: subject.questions.map(function (question) {
          return Object.assign({}, question, { sourceKey: quickMode });
        }),
        scoreMode: "normalized",
        backHref: "index.html#tests",
        backText: "返回测试入口"
      };
    }
  }

  const total = quiz.questions.length;
  const normalizedPoints = total ? 100 / total : 0;
  const questions = quiz.questions.map(function (question) {
    return Object.assign({}, question, {
      scorePoints: quiz.scoreMode === "raw"
        ? (Number(question.points) || 1)
        : normalizedPoints
    });
  });
  const rawTotal = questions.reduce(function (sum, question) {
    return sum + question.scorePoints;
  }, 0);
  const answers = questions.map(function () {
    return new Set();
  });

  let submitted = false;
  let questionResults = [];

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

  function pad(number) {
    return String(number).padStart(2, "0");
  }

  function formatNumber(number) {
    return Number.isInteger(number)
      ? String(number)
      : number.toFixed(1).replace(/\.0$/, "");
  }

  function formatPoints(number) {
    return formatNumber(number) + " 分";
  }

  function formatAnswer(question, indexes) {
    return Array.from(indexes)
      .sort(function (a, b) { return a - b; })
      .map(function (index) {
        return letter(index) + "（" + question.options[index] + "）";
      })
      .join("、");
  }

  function setupPage() {
    document.title = quiz.title + " · 初级会计考点通关";
    if (el.eyebrow) el.eyebrow.textContent = quiz.eyebrow;
    if (el.title) el.title.textContent = quiz.title;
    if (el.desc) el.desc.textContent = quiz.description;

    if (el.meta) {
      const metaItems = [
        total + " 道客观题",
        "选择 / 判断",
        "满分 100 分",
        "建议 " + quiz.minutes + " 分钟",
        "60 分及格"
      ];
      el.meta.innerHTML = metaItems.map(function (item) {
        return "<li>" + item + "</li>";
      }).join("");
    }

    if (el.backLink) el.backLink.href = quiz.backHref;
    if (el.backLinkText) el.backLinkText.textContent = quiz.backText;

    if (el.switch) {
      const isQuick = quiz.kind === "quick";
      el.switch.hidden = !isQuick;
      el.switch.querySelectorAll("a").forEach(function (link) {
        const isActive = isQuick && link.dataset.subject === quiz.key;
        link.classList.toggle("is-active", isActive);
        if (isActive) {
          link.setAttribute("aria-current", "page");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    if (el.totalCount) el.totalCount.textContent = String(total);
    if (el.mobileTotal) el.mobileTotal.textContent = String(total);
    if (el.resultPanel) el.resultPanel.setAttribute("aria-live", "polite");
  }

  function renderQuestions() {
    if (!el.list) return;

    el.list.innerHTML = questions.map(function (question, index) {
      const sourceBadge = question.sourceLabel
        ? '<span class="source-badge ' +
            (question.sourceKey === "jingji" ? "is-jingji" : "is-shiwu") + '">' +
            escapeHtml(question.sourceLabel) +
          "</span>"
        : "";

      const options = question.options.map(function (option, optionIndex) {
        return (
          '<button class="option" type="button" data-option="' + optionIndex + '" aria-pressed="false" aria-label="' +
            letter(optionIndex) + "，" + escapeHtml(option) + '">' +
            '<span class="option-key" aria-hidden="true">' + letter(optionIndex) + "</span>" +
            '<span class="option-text">' + escapeHtml(option) + "</span>" +
            '<span class="option-mark" aria-hidden="true"></span>' +
          "</button>"
        );
      }).join("");

      return (
        '<article class="question" id="q-' + (index + 1) + '" data-index="' + index + '" tabindex="-1" aria-labelledby="stem-' + index + '">' +
          '<div class="question-head">' +
            '<span class="q-no">' + pad(index + 1) + "</span>" +
            sourceBadge +
            '<span class="type-badge type-' + question.type + '">' + TYPE_LABEL[question.type] + "</span>" +
            '<span class="q-points">' + formatPoints(question.scorePoints) + "</span>" +
          "</div>" +
          '<h2 class="question-stem" id="stem-' + index + '">' + escapeHtml(question.stem) + "</h2>" +
          '<div class="options" role="group" aria-labelledby="stem-' + index + '">' + options + "</div>" +
          '<div class="question-feedback" hidden></div>' +
        "</article>"
      );
    }).join("");
  }

  function renderAnswerGrid() {
    if (!el.answerGrid) return;
    el.answerGrid.innerHTML = questions.map(function (_, index) {
      return (
        '<button class="answer-dot" type="button" data-index="' + index + '" aria-label="第 ' + (index + 1) + ' 题，未作答">' +
          (index + 1) +
        "</button>"
      );
    }).join("");
  }

  function updateAnswerDots() {
    if (!el.answerGrid) return;

    Array.from(el.answerGrid.children).forEach(function (dot, index) {
      dot.classList.remove("is-answered", "is-correct", "is-wrong", "is-unanswered");
      let state = "未作答";

      if (submitted) {
        const result = questionResults[index];
        if (result && result.correct) {
          dot.classList.add("is-correct");
          state = "回答正确";
        } else if (!answers[index].size) {
          dot.classList.add("is-unanswered");
          state = "未作答";
        } else {
          dot.classList.add("is-wrong");
          state = "回答错误";
        }
      } else if (answers[index].size) {
        dot.classList.add("is-answered");
        state = "已作答";
      }

      dot.setAttribute("aria-label", "第 " + (index + 1) + " 题，" + state);
    });
  }

  function updateProgress() {
    const answered = answers.reduce(function (count, selection) {
      return count + (selection.size > 0 ? 1 : 0);
    }, 0);

    if (el.answeredCount) el.answeredCount.textContent = String(answered);
    if (el.mobileAnswered) el.mobileAnswered.textContent = String(answered);
    if (!submitted) updateAnswerDots();
  }

  function syncQuestionSelection(index) {
    const article = document.getElementById("q-" + (index + 1));
    if (!article) return;
    const selection = answers[index];

    article.querySelectorAll(".option").forEach(function (optionButton) {
      const optionIndex = Number(optionButton.dataset.option);
      const selected = selection.has(optionIndex);
      optionButton.classList.toggle("is-selected", selected);
      optionButton.setAttribute("aria-pressed", String(selected));
    });
  }

  function selectOption(index, optionIndex) {
    if (submitted) return;
    const question = questions[index];
    if (!question) return;

    const selection = answers[index];

    if (question.type === "multi") {
      if (selection.has(optionIndex)) {
        selection.delete(optionIndex);
      } else {
        selection.add(optionIndex);
      }
    } else {
      selection.clear();
      selection.add(optionIndex);
    }

    syncQuestionSelection(index);
    updateProgress();
  }

  function isExactAnswer(question, selection) {
    if (selection.size !== question.answer.length) return false;
    return question.answer.every(function (index) {
      return selection.has(index);
    });
  }

  function renderFeedback(article, question, selection, isCorrect) {
    const feedback = article.querySelector(".question-feedback");
    if (!feedback) return;

    const isUnanswered = selection.size === 0;
    const tagText = isUnanswered ? "未作答" : (isCorrect ? "回答正确" : "回答错误");
    const selectedText = isUnanswered ? "未作答" : formatAnswer(question, selection);
    const correctText = formatAnswer(question, question.answer);

    feedback.innerHTML =
      '<div class="feedback-head">' +
        '<span class="result-tag ' + (isCorrect ? "is-correct" : "is-wrong") + '">' + tagText + "</span>" +
        '<span class="answer-line"><b>正确答案：</b>' + escapeHtml(correctText) + "</span>" +
        '<span class="answer-line"><b>你的答案：</b>' + escapeHtml(selectedText) + "</span>" +
      "</div>" +
      '<div class="analysis-box">' +
        "<h4>考点解析</h4>" +
        "<p>" + escapeHtml(question.analysis) + "</p>" +
      "</div>" +
      '<div class="point-line"><strong>关联考点</strong><span>' + escapeHtml(question.point) + "</span></div>";

    feedback.hidden = false;
  }

  function markQuestion(index, result) {
    const question = questions[index];
    const selection = answers[index];
    const article = document.getElementById("q-" + (index + 1));
    if (!article || !question) return;

    article.classList.add(result.correct ? "is-correct" : "is-wrong");

    article.querySelectorAll(".option").forEach(function (optionButton) {
      const optionIndex = Number(optionButton.dataset.option);
      const isAnswer = question.answer.indexOf(optionIndex) !== -1;
      const isSelected = selection.has(optionIndex);

      optionButton.disabled = true;
      optionButton.classList.toggle("is-correct-answer", isAnswer);
      optionButton.classList.toggle("is-wrong-answer", isSelected && !isAnswer);

      if (isAnswer) {
        optionButton.setAttribute("aria-label", optionButton.getAttribute("aria-label") + "，正确答案");
      } else if (isSelected) {
        optionButton.setAttribute("aria-label", optionButton.getAttribute("aria-label") + "，你的选择，错误");
      }
    });

    renderFeedback(article, question, selection, result.correct);
  }

  function buildBreakdown(typeStats) {
    return TYPE_ORDER.filter(function (type) {
      return typeStats[type].total > 0;
    }).map(function (type) {
      return "<span>" + TYPE_LABEL[type] + " " + typeStats[type].correct + "/" + typeStats[type].total + "</span>";
    }).join("");
  }

  function submitQuiz() {
    if (submitted) return;

    const unanswered = answers.reduce(function (count, selection) {
      return count + (selection.size === 0 ? 1 : 0);
    }, 0);

    if (unanswered > 0) {
      const confirmed = window.confirm("还有 " + unanswered + " 道题未作答，确定交卷吗？\n交卷后将无法修改答案。");
      if (!confirmed) return;
    }

    submitted = true;

    const typeStats = {
      single: { total: 0, correct: 0 },
      multi: { total: 0, correct: 0 },
      judge: { total: 0, correct: 0 }
    };

    questionResults = questions.map(function (question, index) {
      const isCorrect = isExactAnswer(question, answers[index]);
      typeStats[question.type].total += 1;
      if (isCorrect) typeStats[question.type].correct += 1;
      return {
        correct: isCorrect,
        answered: answers[index].size > 0,
        points: question.scorePoints
      };
    });

    const correct = questionResults.filter(function (result) {
      return result.correct;
    }).length;
    const wrong = questionResults.filter(function (result) {
      return result.answered && !result.correct;
    }).length;
    const notAnswered = total - correct - wrong;
    const earned = questionResults.reduce(function (sum, result) {
      return sum + (result.correct ? result.points : 0);
    }, 0);
    const score = rawTotal ? Math.round((earned / rawTotal) * 1000) / 10 : 0;
    const accuracy = total ? Math.round((correct / total) * 1000) / 10 : 0;

    questions.forEach(function (_, index) {
      markQuestion(index, questionResults[index]);
    });

    updateAnswerDots();

    if (el.scoreValue) el.scoreValue.textContent = formatNumber(score);
    if (el.scoreRing) el.scoreRing.style.setProperty("--score", String(score));
    if (el.scoreVerdict) {
      el.scoreVerdict.textContent = score >= 60 ? "已及格" : "未及格";
      el.scoreVerdict.classList.toggle("is-pass", score >= 60);
      el.scoreVerdict.classList.toggle("is-fail", score < 60);
    }
    if (el.resultSummary) {
      el.resultSummary.textContent = score >= 60
        ? "共 " + total + " 道题，答对 " + correct + " 道，已达到 60 分及格线。"
        : "共 " + total + " 道题，答对 " + correct + " 道，未达到 60 分及格线，建议先复习错题考点。";
    }
    if (el.correctCount) el.correctCount.innerHTML = correct + " <small>题</small>";
    if (el.wrongCount) el.wrongCount.innerHTML = wrong + " <small>题</small>";
    if (el.unansweredCount) el.unansweredCount.innerHTML = notAnswered + " <small>题</small>";
    if (el.accuracyValue) el.accuracyValue.innerHTML = formatNumber(accuracy) + " <small>%</small>";
    if (el.resultBreakdown) el.resultBreakdown.innerHTML = buildBreakdown(typeStats);
    if (el.sideScore) el.sideScore.classList.add("is-visible");
    if (el.sideScoreValue) el.sideScoreValue.textContent = formatNumber(score);

    if (el.resultPanel) el.resultPanel.hidden = false;
    if (el.submitBtn) {
      el.submitBtn.disabled = true;
      el.submitBtn.textContent = "已交卷";
    }
    if (el.mobileSubmit) el.mobileSubmit.disabled = true;
    if (el.retryBtnSide) el.retryBtnSide.hidden = false;
    if (el.quizEnd) el.quizEnd.textContent = "交卷完成。向下滚动可查看每道题的正确选项和考点解析。";
    document.body.classList.add("is-submitted");

    window.setTimeout(function () {
      if (el.resultPanel) el.resultPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  function scrollToQuestion(index) {
    const article = document.getElementById("q-" + (index + 1));
    if (!article) return;
    article.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(function () {
      article.focus({ preventScroll: true });
    }, 320);
  }

  function bindEvents() {
    if (el.list) {
      el.list.addEventListener("click", function (event) {
        const optionButton = event.target.closest(".option");
        if (!optionButton || submitted) return;
        const article = optionButton.closest(".question");
        if (!article) return;
        selectOption(Number(article.dataset.index), Number(optionButton.dataset.option));
      });
    }

    if (el.answerGrid) {
      el.answerGrid.addEventListener("click", function (event) {
        const dot = event.target.closest(".answer-dot");
        if (!dot) return;
        scrollToQuestion(Number(dot.dataset.index));
      });
    }

    if (el.submitBtn) el.submitBtn.addEventListener("click", submitQuiz);
    if (el.mobileSubmit) el.mobileSubmit.addEventListener("click", submitQuiz);

    document.querySelectorAll('[data-action="retry"]').forEach(function (button) {
      button.addEventListener("click", function () {
        if (window.confirm("重新作答会清空本次答案，确定吗？")) {
          window.location.reload();
        }
      });
    });

    document.querySelectorAll('[data-action="review"]').forEach(function (button) {
      button.addEventListener("click", function () {
        scrollToQuestion(0);
      });
    });
  }

  setupPage();
  renderQuestions();
  renderAnswerGrid();
  bindEvents();
  updateProgress();
})();
