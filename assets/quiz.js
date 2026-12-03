(function () {
  "use strict";

  const BANK = window.QUESTION_BANK;
  const DATA = window.KNOWLEDGE || {};
  const SECTION_META = window.SECTION_META || {};
  const SECTION_BANK = window.SECTION_BANK || {};
  const SECTION_EXTRA = window.SECTION_EXTRA || {};
  const CHAPTER_MULTI = window.CHAPTER_MULTI || {};
  const YEAR_BANK = window.YEAR_BANK || {};
  const HISTORY = window.QuizHistory;
  const WRONG_STORE = window.WrongBook;
  const startedAt = Date.now();
  if (!BANK || !BANK.shiwu || !BANK.jingji) {
    const desc = document.getElementById("quizDesc");
    if (desc) desc.textContent = "题库加载失败，请刷新页面后重试。";
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const subjectParam = (params.get("subject") || "shiwu").toLowerCase();
  const kindParam = (params.get("mode") || "").toLowerCase();
  const chapterParam = Number(params.get("chapter"));
  const sectionParam = Number(params.get("section"));
  const isPracticeDrill = (kindParam === "section" || kindParam === "chapter") &&
    (subjectParam === "shiwu" || subjectParam === "jingji");
  const isWrongDrill = kindParam === "wrong" &&
    (subjectParam === "shiwu" || subjectParam === "jingji");

  const TYPE_LABEL = {
    single: "单选题",
    multi: "多选题",
    judge: "判断题",
    indefinite: "不定项选择题"
  };

  const TYPE_ORDER = ["single", "multi", "judge", "indefinite"];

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
    partialCount: document.getElementById("partialCount"),
    wrongCount: document.getElementById("wrongCount"),
    unansweredCount: document.getElementById("unansweredCount"),
    accuracyValue: document.getElementById("accuracyValue"),
    resultBreakdown: document.getElementById("resultBreakdown"),
    pointAnalysis: document.getElementById("pointAnalysis"),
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

  function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = copy[i];
      copy[i] = copy[j];
      copy[j] = temp;
    }
    return copy;
  }

  function getSectionPool(subject, chapterNo, sectionNo) {
    const all = [];
    const seen = new Set();
    [SECTION_BANK, SECTION_EXTRA].forEach(function (bank) {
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

  function pickSectionQuestions(subject, chapterNo, section) {
    const pool = getSectionPool(subject, chapterNo, section.no);
    const singles = shuffle(pool.filter(function (question) { return question.type === "single"; }));
    const judges = shuffle(pool.filter(function (question) { return question.type === "judge"; }));
    const picked = [];
    if (singles[0]) picked.push(singles[0]);
    if (judges[0]) picked.push(judges[0]);
    if (!picked.length) picked.push.apply(picked, shuffle(pool).slice(0, 2));
    return picked.map(function (question) {
      return Object.assign({}, question, {
        sourceKey: subject,
        sourceLabel: "第 " + chapterNo + " 章",
        sectionTitle: section.title
      });
    });
  }

  function makePracticeQuiz(subject, chapterNo, sectionNo) {
    const chapterMeta = SECTION_META[subject] && SECTION_META[subject][chapterNo];
    if (!chapterMeta) return null;

    const availableSections = chapterMeta.sections.filter(function (section) {
      return getSectionPool(subject, chapterNo, section.no).length > 0;
    });
    const selectedSections = kindParam === "section"
      ? availableSections.filter(function (section) { return section.no === sectionNo; })
      : availableSections;

    if (!selectedSections.length) return null;

    let questions = [];
    if (kindParam === "section") {
      questions = pickSectionQuestions(subject, chapterNo, selectedSections[0]);
    } else {
      selectedSections.forEach(function (section) {
        questions = questions.concat(pickSectionQuestions(subject, chapterNo, section));
      });
      const multiPool = (CHAPTER_MULTI[subject] && CHAPTER_MULTI[subject][chapterNo]) || [];
      const multi = shuffle(multiPool)[0];
      if (multi) {
        questions.push(Object.assign({}, multi, {
          sourceKey: subject,
          sourceLabel: "第 " + chapterNo + " 章",
          sectionTitle: "章节多选"
        }));
      }
      const yearPool = (YEAR_BANK[subject] || []).filter(function (question) {
        return Number(question.chapterNo) === Number(chapterNo);
      });
      const yearQuestion = shuffle(yearPool)[0];
      if (yearQuestion) {
        questions.push(Object.assign({}, yearQuestion, {
          sourceKey: subject,
          sourceLabel: "第 " + chapterNo + " 章",
          sectionTitle: "历年考点扩展"
        }));
      }
      questions = shuffle(questions);
    }

    if (!questions.length) return null;

    const chapterName = chapterTitle(subject, chapterNo);
    if (kindParam === "section") {
      const onlySection = selectedSections[0];
      return {
        kind: "section",
        key: subject,
        eyebrow: "小节测试",
        title: BANK[subject].name + " · 第 " + chapterNo + " 章 " + onlySection.title,
        description: "第 " + chapterNo + " 章 " + chapterName + "。本节从题库随机抽取 " + questions.length + " 题（单选 + 判断），交卷后可查看逐题解析。",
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
      description: "本章共 " + selectedSections.length + " 个小节。每节随机抽取 1 道单选 + 1 道判断，并加入 1 道章节多选和 1 道历年考点扩展题，共 " + questions.length + " 题。",
      minutes: 12,
      questions: questions,
      scoreMode: "raw",
      backHref: "practice.html",
      backText: "返回分章题库"
    };
  }

  function makeWrongQuiz(subject) {
    if (!WRONG_STORE) return null;
    const entries = WRONG_STORE.load().filter(function (entry) {
      return entry.subject === subject && !entry.mastered;
    });
    if (!entries.length) return null;

    const selected = shuffle(entries).slice(0, 20);
    const questions = selected.map(function (entry) {
      const question = entry.question;
      const points = Number(question.points) || (question.type === "judge" ? 1 : 2);
      return Object.assign({}, question, {
        points: points,
        scorePoints: points,
        sourceKey: subject,
        sourceLabel: "错题本",
        sectionTitle: question.section || entry.subjectName,
        caseTitle: question.caseTitle || "",
        caseMaterial: question.caseMaterial || ""
      });
    });

    return {
      kind: "wrong",
      key: subject,
      eyebrow: "错题重练",
      title: BANK[subject].name + " · 错题重练",
      description: "从错题本待复习题中随机抽取 " + questions.length + " 题。完全答对后自动标记为已掌握，少选或错选会继续保留。",
      minutes: 20,
      questions: questions,
      scoreMode: "raw",
      backHref: "wrong.html",
      backText: "返回错题本"
    };
  }

  if (!isPracticeDrill && !isWrongDrill) {
    window.location.replace(subjectParam === "all" ? "mock.html" : "exam.html?subject=" + (subjectParam === "jingji" ? "jingji" : "shiwu"));
    return;
  }

  const quiz = isWrongDrill
    ? makeWrongQuiz(subjectParam)
    : makePracticeQuiz(subjectParam, chapterParam, sectionParam);
  if (!quiz) {
    window.location.replace(isWrongDrill ? "wrong.html" : "practice.html");
    return;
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

      const caseHtml = question.caseMaterial
        ? '<div class="exam-case"><div class="exam-case-head"><span>案例材料</span><h3>' +
            escapeHtml(question.caseTitle || "不定项案例") + "</h3></div><p>" +
            escapeHtml(question.caseMaterial) + "</p></div>"
        : "";

      return (
        caseHtml +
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
      dot.classList.remove("is-answered", "is-correct", "is-partial", "is-wrong", "is-unanswered");
      let state = "未作答";

      if (submitted) {
        const result = questionResults[index];
        if (result && result.status === "correct") {
          dot.classList.add("is-correct");
          state = "全对";
        } else if (result && result.status === "partial") {
          dot.classList.add("is-partial");
          state = "部分得分 " + formatNumber(result.score);
        } else if (!answers[index].size) {
          dot.classList.add("is-unanswered");
          state = "未作答";
        } else {
          dot.classList.add("is-wrong");
          state = "错误";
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

    if (question.type === "multi" || question.type === "indefinite") {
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

  function scoreQuestion(question, selection) {
    const points = Number(question.scorePoints) || 0;
    if (!selection.size) {
      return { status: "unanswered", score: 0, answered: false, points: points };
    }

    const hasWrong = Array.from(selection).some(function (index) {
      return question.answer.indexOf(index) === -1;
    });
    if (hasWrong) {
      return { status: "wrong", score: 0, answered: true, points: points };
    }

    if (selection.size === question.answer.length) {
      return { status: "correct", score: points, answered: true, points: points };
    }

    if (question.type === "multi" || question.type === "indefinite") {
      const raw = points * selection.size / question.answer.length;
      const partial = Math.floor(raw * 2) / 2;
      return {
        status: partial > 0 ? "partial" : "wrong",
        score: partial,
        answered: true,
        points: points
      };
    }

    return { status: "wrong", score: 0, answered: true, points: points };
  }

  function renderFeedback(article, question, selection, result) {
    const feedback = article.querySelector(".question-feedback");
    if (!feedback) return;

    const isUnanswered = result.status === "unanswered";
    const tagText = isUnanswered
      ? "未作答"
      : result.status === "correct"
        ? "回答正确"
        : result.status === "partial"
          ? "部分得分 " + formatNumber(result.score) + "/" + formatPoints(question.scorePoints)
          : "回答错误";
    const tagClass = result.status === "correct"
      ? "is-correct"
      : result.status === "partial"
        ? "is-partial"
        : "is-wrong";
    const selectedText = isUnanswered ? "未作答" : formatAnswer(question, selection);
    const correctText = formatAnswer(question, question.answer);

    feedback.innerHTML =
      '<div class="feedback-head">' +
        '<span class="result-tag ' + tagClass + '">' + tagText + "</span>" +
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

    article.classList.add(
      result.status === "correct" ? "is-correct" : result.status === "partial" ? "is-partial" : "is-wrong"
    );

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

    renderFeedback(article, question, selection, result);
  }

  function buildBreakdown(typeStats) {
    return TYPE_ORDER.filter(function (type) {
      return typeStats[type].count > 0;
    }).map(function (type) {
      return "<span>" + TYPE_LABEL[type] + " " + formatNumber(typeStats[type].score) + "/" + typeStats[type].max + " 分</span>";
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
      single: { count: 0, score: 0, max: 0 },
      multi: { count: 0, score: 0, max: 0 },
      judge: { count: 0, score: 0, max: 0 },
      indefinite: { count: 0, score: 0, max: 0 }
    };

    questionResults = questions.map(function (question, index) {
      const result = scoreQuestion(question, answers[index]);
      typeStats[question.type].count += 1;
      typeStats[question.type].score += result.score;
      typeStats[question.type].max += question.scorePoints;
      return result;
    });

    const correct = questionResults.filter(function (result) {
      return result.status === "correct";
    }).length;
    const partial = questionResults.filter(function (result) {
      return result.status === "partial";
    }).length;
    const wrong = questionResults.filter(function (result) {
      return result.status === "wrong";
    }).length;
    const notAnswered = questionResults.filter(function (result) {
      return result.status === "unanswered";
    }).length;
    const earned = questionResults.reduce(function (sum, result) {
      return sum + result.score;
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
      el.resultSummary.textContent =
        "共 " + total + " 道题：全对 " + correct + " 题，部分得分 " + partial + " 题，错误 " + wrong + " 题，未答 " + notAnswered + " 题。" +
        "原始得分 " + formatNumber(earned) + "/" + formatNumber(rawTotal) + "，折算 " + formatNumber(score) + " 分。" +
        (score >= 60 ? "已达到 60 分及格线。" : "未达到 60 分及格线。");
    }
    if (el.correctCount) el.correctCount.innerHTML = correct + " <small>题</small>";
    if (el.partialCount) el.partialCount.innerHTML = partial + " <small>题</small>";
    if (el.wrongCount) el.wrongCount.innerHTML = wrong + " <small>题</small>";
    if (el.unansweredCount) el.unansweredCount.innerHTML = notAnswered + " <small>题</small>";
    if (el.accuracyValue) el.accuracyValue.innerHTML = formatNumber(accuracy) + " <small>%</small>";
    if (el.resultBreakdown) el.resultBreakdown.innerHTML = buildBreakdown(typeStats);
    const pointAnalysis = window.PointAnalysis
      ? window.PointAnalysis.render(el.pointAnalysis, questions, questionResults)
      : null;
    if (el.sideScore) el.sideScore.classList.add("is-visible");
    if (el.sideScoreValue) el.sideScoreValue.textContent = formatNumber(score);

    if (WRONG_STORE) {
      questionResults.forEach(function (result, index) {
        const question = questions[index];
        const questionKey = quiz.key + ":" + (question.id || question.stem);
        const status = result.status;
        if (quiz.kind === "wrong" && status === "correct") {
          WRONG_STORE.setMastered(questionKey, true);
          return;
        }
        if (status !== "wrong" && status !== "partial") return;
        WRONG_STORE.add({
          subject: quiz.key,
          subjectName: BANK[quiz.key] ? BANK[quiz.key].name : quiz.key,
          question: {
            id: question.id,
            type: question.type,
            stem: question.stem,
            options: question.options,
            answer: question.answer,
            analysis: question.analysis,
            point: question.point,
            points: question.scorePoints,
            section: question.sectionTitle || question.section || "",
            caseTitle: question.caseTitle || "",
            caseMaterial: question.caseMaterial || ""
          },
          selected: Array.from(answers[index]),
          status: status,
          score: result.score,
          points: question.scorePoints,
          mode: quiz.kind,
          title: quiz.title
        });
      });
    }

    if (HISTORY && typeof HISTORY.add === "function") {
      const saved = HISTORY.add({
        at: new Date().toISOString(),
        subject: quiz.key,
        subjectName: BANK[quiz.key] ? BANK[quiz.key].name : quiz.key,
        mode: quiz.kind,
        modeLabel: quiz.eyebrow,
        title: quiz.title,
        url: window.location.pathname.split("/").pop() + window.location.search,
        score: score,
        rawScore: Math.round(earned * 10) / 10,
        rawTotal: Math.round(rawTotal * 10) / 10,
        total: total,
        correct: correct,
        partial: partial,
        wrong: wrong,
        unanswered: notAnswered,
        durationSec: Math.round((Date.now() - startedAt) / 1000),
        weakPoints: pointAnalysis ? pointAnalysis.weak.slice(0, 6).map(function (item) { return item.point; }) : [],
        weakCount: pointAnalysis ? pointAnalysis.weakCount : 0,
        pointCount: pointAnalysis ? pointAnalysis.pointCount : 0,
        mastery: pointAnalysis ? pointAnalysis.mastery : 0
      });
      if (saved && el.resultSummary && el.resultSummary.textContent.indexOf("做题记录") === -1) {
        el.resultSummary.textContent += "已保存到做题记录。";
      }
    }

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
