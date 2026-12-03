(function () {
  "use strict";

  const EXAMS = window.MOCK_EXAMS || {};
  const QUICK_BANK = window.QUESTION_BANK || {};
  const SECTION_BANK = window.SECTION_BANK || {};
  const SECTION_EXTRA = window.SECTION_EXTRA || {};
  const YEAR_BANK = window.YEAR_BANK || {};
  const RANDOM_CASES = window.RANDOM_CASES || {};
  const HISTORY = window.QuizHistory;
  const WRONG_STORE = window.WrongBook;
  const params = new URLSearchParams(window.location.search);
  const subject = (params.get("subject") || "shiwu").toLowerCase() === "jingji" ? "jingji" : "shiwu";
  const requestedMode = (params.get("mode") || "random").toLowerCase();
  const fixedExam = EXAMS[subject];

  const TYPE_LABEL = {
    single: "单项选择题",
    multi: "多项选择题",
    judge: "判断题",
    indefinite: "不定项选择题"
  };

  const TYPE_ORDER = ["single", "multi", "judge", "indefinite"];
  const TYPE_INTRO = {
    single: "每题只有一个正确答案。错选、不选均不得分。",
    multi: "每题有两个或两个以上正确答案。全部选对得满分，少选且无错选按比例得分，错选、不选不得分。",
    judge: "判断每小题表述是否正确。答对得 1 分，答错、不答不扣分。",
    indefinite: "根据案例材料作答，每小题有一个或多个正确答案。全部选对得满分，少选且无错选按比例得分，错选、不选不得分。"
  };
  const TYPE_ROMAN = ["一", "二", "三", "四"];

  const el = {
    subjectLabel: document.getElementById("examSubjectLabel"),
    timer: document.getElementById("examTimer"),
    topSubmit: document.getElementById("topSubmitBtn"),
    intro: document.getElementById("examIntro"),
    introTitle: document.getElementById("examIntroTitle"),
    introDesc: document.getElementById("examIntroDesc"),
    introMeta: document.getElementById("examIntroMeta"),
    durationLabel: document.getElementById("examDurationLabel"),
    briefList: document.getElementById("examBriefList"),
    briefTotal: document.getElementById("examBriefTotal"),
    startBtn: document.getElementById("startExamBtn"),
    stage: document.getElementById("examStage"),
    questionList: document.getElementById("examQuestionList"),
    answerGrid: document.getElementById("examAnswerGrid"),
    typeNav: document.getElementById("examTypeNav"),
    answeredCount: document.getElementById("examAnsweredCount"),
    totalCount: document.getElementById("examTotalCount"),
    mobileAnswered: document.getElementById("examMobileAnswered"),
    mobileTotal: document.getElementById("examMobileTotal"),
    mobileBar: document.getElementById("examMobileBar"),
    mobileSubmit: document.getElementById("examMobileSubmit"),
    submitBtn: document.getElementById("submitExamBtn"),
    retryBtn: document.getElementById("retryExamBtn"),
    resultPanel: document.getElementById("examResultPanel"),
    scoreRing: document.getElementById("examScoreRing"),
    scoreValue: document.getElementById("examScoreValue"),
    scoreVerdict: document.getElementById("examScoreVerdict"),
    resultSummary: document.getElementById("examResultSummary"),
    correctCount: document.getElementById("examCorrectCount"),
    partialCount: document.getElementById("examPartialCount"),
    wrongCount: document.getElementById("examWrongCount"),
    unansweredCount: document.getElementById("examUnansweredCount"),
    breakdown: document.getElementById("examResultBreakdown"),
    pointAnalysis: document.getElementById("pointAnalysis"),
    sideScore: document.getElementById("examSideScore"),
    sideScoreValue: document.getElementById("examSideScoreValue")
  };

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

  function collectQuestionPools(subjectKey) {
    const pools = { single: [], multi: [], judge: [] };
    const seenStems = new Set();

    function addQuestions(questions, source) {
      (questions || []).forEach(function (question) {
        if (!question || ["single", "multi", "judge"].indexOf(question.type) === -1) return;
        const stem = String(question.stem || "").trim();
        if (!stem || seenStems.has(stem)) return;
        seenStems.add(stem);
        pools[question.type].push(Object.assign({}, question, {
          points: question.type === "judge" ? 1 : 2,
          section: question.section || source
        }));
      });
    }

    function addSectionBank(bank, source) {
      if (!bank) return;
      Object.keys(bank).forEach(function (chapterNo) {
        Object.keys(bank[chapterNo]).forEach(function (sectionNo) {
          addQuestions(bank[chapterNo][sectionNo].questions, source);
        });
      });
    }

    const quick = QUICK_BANK[subjectKey];
    if (quick) addQuestions(quick.questions, "专项题库");
    addQuestions(YEAR_BANK[subjectKey], "历年考点");
    addSectionBank(SECTION_BANK[subjectKey], "分章题库");
    addSectionBank(SECTION_EXTRA[subjectKey], "分章题库");
    if (fixedExam) {
      addQuestions(fixedExam.questions.filter(function (question) {
        return question.type !== "indefinite";
      }), "全真题库");
    }

    return pools;
  }

  function collectIndefiniteCases(subjectKey) {
    const cases = [];
    const seen = new Set();

    if (fixedExam) {
      const fixedCases = {};
      (fixedExam.questions || []).filter(function (question) {
        return question.type === "indefinite";
      }).forEach(function (question) {
        if (!fixedCases[question.caseId]) {
          fixedCases[question.caseId] = {
            caseId: question.caseId,
            caseTitle: question.caseTitle || "不定项案例",
            caseMaterial: question.caseMaterial || "",
            questions: []
          };
        }
        if (question.caseTitle) fixedCases[question.caseId].caseTitle = question.caseTitle;
        if (question.caseMaterial) fixedCases[question.caseId].caseMaterial = question.caseMaterial;
        fixedCases[question.caseId].questions.push(question);
      });
      Object.keys(fixedCases).forEach(function (caseId) {
        if (!seen.has(caseId)) {
          seen.add(caseId);
          cases.push(fixedCases[caseId]);
        }
      });
    }

    (RANDOM_CASES[subjectKey] || []).forEach(function (item) {
      if (!item || !item.caseId || seen.has(item.caseId)) return;
      seen.add(item.caseId);
      cases.push(item);
    });

    return cases.filter(function (item) {
      return item.caseMaterial && Array.isArray(item.questions) && item.questions.length;
    });
  }

  function buildRandomExam(subjectKey) {
    const config = subjectKey === "jingji"
      ? { name: "经济法基础", duration: 75, single: 23, multi: 10, judge: 10, cases: 3, caseSize: 4 }
      : { name: "初级会计实务", duration: 105, single: 20, multi: 10, judge: 10, cases: 3, caseSize: 5 };

    const pools = collectQuestionPools(subjectKey);
    if (pools.single.length < config.single ||
        pools.multi.length < config.multi ||
        pools.judge.length < config.judge) {
      return null;
    }

    const cases = collectIndefiniteCases(subjectKey).filter(function (item) {
      return item.questions.length === config.caseSize;
    });
    if (cases.length < config.cases) return null;

    const selectedCases = shuffle(cases).slice(0, config.cases);
    const indefinite = [];
    selectedCases.forEach(function (item) {
      item.questions.forEach(function (question) {
        indefinite.push(Object.assign({}, question, {
          type: "indefinite",
          points: 2,
          caseId: item.caseId,
          caseTitle: item.caseTitle,
          caseMaterial: item.caseMaterial,
          section: question.section || "不定项案例"
        }));
      });
    });

    const questions = shuffle(pools.single).slice(0, config.single)
      .concat(shuffle(pools.multi).slice(0, config.multi))
      .concat(shuffle(pools.judge).slice(0, config.judge))
      .concat(indefinite);

    const totalPoints = questions.reduce(function (sum, question) {
      return sum + (Number(question.points) || 0);
    }, 0);

    if (questions.length !== 55 || totalPoints !== 100) return null;

    return {
      key: subjectKey,
      name: config.name,
      duration: config.duration,
      totalScore: 100,
      isRandom: true,
      questions: questions,
      poolStats: {
        single: pools.single.length,
        multi: pools.multi.length,
        judge: pools.judge.length,
        cases: cases.length
      }
    };
  }

  let exam = requestedMode === "fixed" ? fixedExam : (buildRandomExam(subject) || fixedExam);

  if (!exam || !Array.isArray(exam.questions) || !exam.questions.length) {
    if (el.introTitle) el.introTitle.textContent = "试卷加载失败";
    if (el.introDesc) el.introDesc.textContent = "请刷新页面后重试。";
    if (el.startBtn) el.startBtn.disabled = true;
    return;
  }

  const questions = exam.questions.map(function (question, index) {
    return Object.assign({}, question, { number: index + 1 });
  });
  const total = questions.length;
  const answers = questions.map(function () {
    return new Set();
  });
  const caseMap = {};

  questions.forEach(function (question) {
    if (question.caseId && question.caseMaterial) {
      caseMap[question.caseId] = {
        title: question.caseTitle || "不定项案例",
        material: question.caseMaterial
      };
    }
  });

  let started = false;
  let submitted = false;
  let timerId = null;
  let endAt = 0;
  let examStartedAt = 0;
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

  function getTypeStats() {
    const stats = {};
    TYPE_ORDER.forEach(function (type) {
      stats[type] = { count: 0, max: 0 };
    });
    questions.forEach(function (question) {
      stats[question.type].count += 1;
      stats[question.type].max += Number(question.points) || 0;
    });
    return stats;
  }

  function setupPage() {
    const stats = getTypeStats();
    const totalScore = questions.reduce(function (sum, question) {
      return sum + (Number(question.points) || 0);
    }, 0);

    document.title = exam.name + " · 实战演练 · 初级会计考点通关";
    if (el.subjectLabel) {
      el.subjectLabel.textContent = exam.name + " · " + (exam.isRandom ? "随机模拟" : "全真模拟");
    }
    if (el.introTitle) {
      el.introTitle.textContent = "《" + exam.name + "》" + (exam.isRandom ? "随机模拟卷" : "全真模拟卷");
    }
    if (el.introDesc) {
      el.introDesc.textContent = exam.isRandom
        ? "本次从题库中按官方题型结构随机抽取 " + total + " 道题，满分 " + totalScore + " 分。开始考试后倒计时 " + exam.duration + " 分钟；重新进入或重做会重新抽题。本卷为原创仿真练习，不是官方真题。"
        : "参照最近年度公开机考题型结构组卷，共 " + total + " 道题、满分 " + totalScore + " 分。开始考试后倒计时 " + exam.duration + " 分钟，交卷后显示成绩与逐题解析。本卷为原创仿真试卷，不是官方真题。";
    }
    if (el.durationLabel) el.durationLabel.textContent = exam.duration + " 分钟";
    if (el.introMeta) {
      const metaItems = [
        total + " 道题",
        "满分 " + totalScore + " 分",
        "60 分及格",
        "倒计时 " + exam.duration + " 分钟",
        "交卷后看解析"
      ];
      if (exam.isRandom) metaItems.splice(1, 0, "每次随机组卷");
      el.introMeta.innerHTML = metaItems.map(function (item) { return "<li>" + item + "</li>"; }).join("");
    }
    if (el.briefList) {
      el.briefList.innerHTML = TYPE_ORDER.map(function (type) {
        const item = stats[type];
        return (
          "<div><dt>" + TYPE_LABEL[type] + "</dt>" +
          "<dd>" + item.count + " 题 · " + item.max + " 分</dd></div>"
        );
      }).join("");
    }
    if (el.briefTotal) el.briefTotal.textContent = total + " 题 · " + totalScore + " 分";
    if (el.totalCount) el.totalCount.textContent = String(total);
    if (el.mobileTotal) el.mobileTotal.textContent = String(total);
    if (el.resultPanel) el.resultPanel.setAttribute("aria-live", "polite");

    if (el.startBtn) {
      el.startBtn.disabled = false;
      el.startBtn.addEventListener("click", startExam);
    }
    if (el.topSubmit) el.topSubmit.addEventListener("click", function () { submitExam(false); });
    if (el.submitBtn) el.submitBtn.addEventListener("click", function () { submitExam(false); });
    if (el.mobileSubmit) el.mobileSubmit.addEventListener("click", function () { submitExam(false); });

    document.querySelectorAll('[data-action="exam-retry"]').forEach(function (button) {
      button.addEventListener("click", function () {
        if (window.confirm("重新作答会清空本次答案，确定吗？")) window.location.reload();
      });
    });
    document.querySelectorAll('[data-action="exam-review"]').forEach(function (button) {
      button.addEventListener("click", function () {
        scrollToQuestion(0);
      });
    });

    window.addEventListener("beforeunload", function (event) {
      if (started && !submitted) {
        event.preventDefault();
        event.returnValue = "";
      }
    });
  }

  function renderTypeNav(stats) {
    if (!el.typeNav) return;
    el.typeNav.innerHTML = TYPE_ORDER.map(function (type) {
      return (
        '<a href="#section-' + type + '">' +
          "<span>" + TYPE_LABEL[type].replace("选择题", "") + "</span>" +
          "<b>" + stats[type].count + "</b>" +
        "</a>"
      );
    }).join("");
  }

  function renderQuestions() {
    if (!el.questionList) return;

    el.questionList.innerHTML = TYPE_ORDER.map(function (type, typeIndex) {
      const typeQuestions = questions.filter(function (question) {
        return question.type === type;
      });
      if (!typeQuestions.length) return "";

      const typePoints = typeQuestions.reduce(function (sum, question) {
        return sum + (Number(question.points) || 0);
      }, 0);

      let inner = "";
      let currentCase = null;
      typeQuestions.forEach(function (question) {
        if (question.caseId && question.caseId !== currentCase) {
          currentCase = question.caseId;
          const caseInfo = caseMap[question.caseId];
          if (caseInfo) {
            inner +=
              '<div class="exam-case" id="case-' + escapeHtml(question.caseId) + '">' +
                '<div class="exam-case-head"><span>案例材料</span><h3>' + escapeHtml(caseInfo.title) + "</h3></div>" +
                "<p>" + escapeHtml(caseInfo.material) + "</p>" +
              "</div>";
          }
        }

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

        const caseChip = question.caseId && caseMap[question.caseId]
          ? '<span class="exam-case-chip">' + escapeHtml(caseMap[question.caseId].title) + "</span>"
          : "";

        inner +=
          '<article class="question exam-question" id="q-' + question.number + '" data-index="' + (question.number - 1) + '" tabindex="-1" aria-labelledby="stem-' + question.number + '">' +
            '<div class="question-head">' +
              '<span class="q-no">' + pad(question.number) + "</span>" +
              caseChip +
              '<span class="type-badge type-' + question.type + '">' + TYPE_LABEL[question.type] + "</span>" +
              '<span class="q-points">' + formatPoints(question.points) + "</span>" +
            "</div>" +
            '<h2 class="question-stem" id="stem-' + question.number + '">' + escapeHtml(question.stem) + "</h2>" +
            '<div class="options" role="group" aria-labelledby="stem-' + question.number + '">' + options + "</div>" +
            '<div class="question-feedback" hidden></div>' +
          "</article>";
      });

      return (
        '<section class="exam-section" id="section-' + type + '">' +
          '<div class="exam-section-head">' +
            '<div class="exam-section-title"><span>' + TYPE_ROMAN[typeIndex] + "</span><h2>" + TYPE_LABEL[type] + "</h2></div>" +
            '<p>' + typeQuestions.length + " 题 · " + typePoints + " 分</p>" +
            "<small>" + TYPE_INTRO[type] + "</small>" +
          "</div>" +
          inner +
        "</section>"
      );
    }).join("");
  }

  function renderAnswerGrid() {
    if (!el.answerGrid) return;
    el.answerGrid.innerHTML = questions.map(function (question) {
      return (
        '<button class="answer-dot" type="button" data-index="' + (question.number - 1) + '" aria-label="第 ' + question.number + ' 题，未作答">' +
          question.number +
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
        } else if (result && result.status === "unanswered") {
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
    article.querySelectorAll(".option").forEach(function (button) {
      const optionIndex = Number(button.dataset.option);
      const selected = selection.has(optionIndex);
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function selectOption(index, optionIndex) {
    if (!started || submitted) return;
    const question = questions[index];
    if (!question) return;
    const selection = answers[index];

    if (question.type === "multi" || question.type === "indefinite") {
      if (selection.has(optionIndex)) selection.delete(optionIndex);
      else selection.add(optionIndex);
    } else {
      selection.clear();
      selection.add(optionIndex);
    }

    syncQuestionSelection(index);
    updateProgress();
  }

  function scoreQuestion(question, selection) {
    const answer = question.answer;
    if (!selection.size) {
      return { score: 0, status: "unanswered", answered: false };
    }

    const hasWrong = Array.from(selection).some(function (index) {
      return answer.indexOf(index) === -1;
    });
    if (hasWrong) {
      return { score: 0, status: "wrong", answered: true };
    }

    if (selection.size === answer.length) {
      return { score: Number(question.points) || 0, status: "correct", answered: true };
    }

    if (question.type === "multi" || question.type === "indefinite") {
      const raw = (Number(question.points) || 0) * selection.size / answer.length;
      const partial = Math.floor(raw * 2) / 2;
      return { score: partial, status: "partial", answered: true };
    }

    return { score: 0, status: "wrong", answered: true };
  }

  function renderFeedback(article, question, result) {
    const feedback = article.querySelector(".question-feedback");
    if (!feedback) return;
    const selection = answers[question.number - 1];
    const isUnanswered = result.status === "unanswered";
    const tagText = isUnanswered
      ? "未作答"
      : result.status === "correct"
        ? "回答正确"
        : result.status === "partial"
          ? "部分得分 " + formatNumber(result.score) + "/" + formatPoints(question.points)
          : "回答错误";
    const tagClass = result.status === "correct" ? "is-correct" : result.status === "partial" ? "is-partial" : "is-wrong";
    const selectedText = isUnanswered ? "未作答" : formatAnswer(question, selection);
    const correctText = formatAnswer(question, question.answer);

    feedback.innerHTML =
      '<div class="feedback-head">' +
        '<span class="result-tag ' + tagClass + '">' + tagText + "</span>" +
        '<span class="answer-line"><b>正确答案：</b>' + escapeHtml(correctText) + "</span>" +
        '<span class="answer-line"><b>你的答案：</b>' + escapeHtml(selectedText) + "</span>" +
      "</div>" +
      '<div class="analysis-box"><h4>考点解析</h4><p>' + escapeHtml(question.analysis) + "</p></div>" +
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

    article.querySelectorAll(".option").forEach(function (button) {
      const optionIndex = Number(button.dataset.option);
      const isAnswer = question.answer.indexOf(optionIndex) !== -1;
      const isSelected = selection.has(optionIndex);
      button.disabled = true;
      button.classList.toggle("is-correct-answer", isAnswer);
      button.classList.toggle("is-wrong-answer", isSelected && !isAnswer);
    });

    renderFeedback(article, question, result);
  }

  function formatClock(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return String(minutes).padStart(2, "0") + ":" + pad(remainder);
  }

  function updateTimer() {
    if (!started || submitted) return;
    const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    if (el.timer) {
      el.timer.textContent = formatClock(remaining);
      el.timer.classList.toggle("is-warning", remaining <= 300);
    }
    if (remaining <= 0) {
      window.clearInterval(timerId);
      timerId = null;
      submitExam(true);
    }
  }

  function startExam() {
    if (started) return;
    started = true;
    if (el.intro) el.intro.hidden = true;
    if (el.stage) el.stage.hidden = false;
    if (el.mobileBar) el.mobileBar.hidden = false;
    if (el.topSubmit) el.topSubmit.disabled = false;
    if (el.submitBtn) el.submitBtn.disabled = false;
    document.body.classList.add("exam-started");

    examStartedAt = Date.now();
    endAt = examStartedAt + exam.duration * 60 * 1000;
    updateTimer();
    timerId = window.setInterval(updateTimer, 1000);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submitExam(auto) {
    if (!started || submitted) return;

    const unanswered = answers.reduce(function (count, selection) {
      return count + (selection.size === 0 ? 1 : 0);
    }, 0);

    if (!auto && unanswered > 0) {
      const confirmed = window.confirm("还有 " + unanswered + " 道题未作答，确定交卷吗？\n交卷后将无法修改答案。");
      if (!confirmed) return;
    }

    submitted = true;
    if (timerId) window.clearInterval(timerId);
    timerId = null;
    if (el.timer) {
      el.timer.textContent = "已交卷";
      el.timer.classList.remove("is-warning");
    }

    questionResults = questions.map(function (question, index) {
      return scoreQuestion(question, answers[index]);
    });

    const correct = questionResults.filter(function (result) { return result.status === "correct"; }).length;
    const partial = questionResults.filter(function (result) { return result.status === "partial"; }).length;
    const wrong = questionResults.filter(function (result) { return result.status === "wrong"; }).length;
    const notAnswered = questionResults.filter(function (result) { return result.status === "unanswered"; }).length;
    const score = Math.round(questionResults.reduce(function (sum, result) {
      return sum + result.score;
    }, 0) * 10) / 10;

    const typeStats = {};
    TYPE_ORDER.forEach(function (type) {
      typeStats[type] = { score: 0, max: 0, count: 0 };
    });
    questionResults.forEach(function (result, index) {
      const type = questions[index].type;
      typeStats[type].score += result.score;
      typeStats[type].max += Number(questions[index].points) || 0;
      typeStats[type].count += 1;
    });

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
        "全对 " + correct + " 题，部分得分 " + partial + " 题，错误 " + wrong + " 题，未答 " + notAnswered + " 题；" +
        (score >= 60 ? "已达到 60 分及格线。" : "未达到 60 分及格线，建议重点复习错题考点。");
    }
    if (el.correctCount) el.correctCount.innerHTML = correct + " <small>题</small>";
    if (el.partialCount) el.partialCount.innerHTML = partial + " <small>题</small>";
    if (el.wrongCount) el.wrongCount.innerHTML = wrong + " <small>题</small>";
    if (el.unansweredCount) el.unansweredCount.innerHTML = notAnswered + " <small>题</small>";
    if (el.breakdown) {
      el.breakdown.innerHTML = TYPE_ORDER.map(function (type) {
        return "<span>" + TYPE_LABEL[type] + " " + formatNumber(typeStats[type].score) + "/" + typeStats[type].max + " 分</span>";
      }).join("");
    }
    const pointAnalysis = window.PointAnalysis
      ? window.PointAnalysis.render(el.pointAnalysis, questions, questionResults)
      : null;
    if (el.sideScore) el.sideScore.classList.add("is-visible");
    if (el.sideScoreValue) el.sideScoreValue.textContent = formatNumber(score);

    if (WRONG_STORE) {
      questionResults.forEach(function (result, index) {
        if (result.status !== "wrong" && result.status !== "partial") return;
        const question = questions[index];
        WRONG_STORE.add({
          subject: exam.key,
          subjectName: exam.name,
          question: {
            id: question.id,
            type: question.type,
            stem: question.stem,
            options: question.options,
            answer: question.answer,
            analysis: question.analysis,
            point: question.point,
            points: question.points,
            section: question.section || "",
            caseTitle: question.caseTitle || "",
            caseMaterial: question.caseMaterial || ""
          },
          selected: Array.from(answers[index]),
          status: result.status,
          score: result.score,
          points: question.points,
          mode: exam.isRandom ? "official-random" : "official-fixed",
          title: exam.name + (exam.isRandom ? " · 随机模拟卷" : " · 全真模拟卷")
        });
      });
    }

    if (HISTORY && typeof HISTORY.add === "function") {
      const saved = HISTORY.add({
        at: new Date().toISOString(),
        subject: exam.key,
        subjectName: exam.name,
        mode: exam.isRandom ? "official-random" : "official-fixed",
        modeLabel: exam.isRandom ? "官方结构随机卷" : "全真模拟卷",
        title: exam.name + (exam.isRandom ? " · 随机模拟卷" : " · 全真模拟卷"),
        url: window.location.pathname.split("/").pop() + window.location.search,
        score: score,
        rawScore: score,
        rawTotal: 100,
        total: total,
        correct: correct,
        partial: partial,
        wrong: wrong,
        unanswered: notAnswered,
        durationSec: examStartedAt ? Math.round((Date.now() - examStartedAt) / 1000) : 0,
        weakPoints: pointAnalysis ? pointAnalysis.weak.slice(0, 6).map(function (item) { return item.point; }) : [],
        weakCount: pointAnalysis ? pointAnalysis.weakCount : 0,
        pointCount: pointAnalysis ? pointAnalysis.pointCount : 0,
        mastery: pointAnalysis ? pointAnalysis.mastery : 0
      });
      if (saved && el.resultSummary && el.resultSummary.textContent.indexOf("做题记录") === -1) {
        el.resultSummary.textContent += " 已保存到做题记录。";
      }
    }

    if (el.resultPanel) el.resultPanel.hidden = false;
    if (el.topSubmit) {
      el.topSubmit.disabled = true;
      el.topSubmit.textContent = "已交卷";
    }
    if (el.submitBtn) {
      el.submitBtn.disabled = true;
      el.submitBtn.textContent = "已交卷";
    }
    if (el.mobileSubmit) el.mobileSubmit.disabled = true;
    if (el.retryBtn) el.retryBtn.hidden = false;
    if (el.mobileBar) el.mobileBar.hidden = true;
    document.body.classList.add("is-submitted");

    window.setTimeout(function () {
      if (el.resultPanel) el.resultPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  function scrollToQuestion(index) {
    const question = questions[index];
    if (!question) return;
    const article = document.getElementById("q-" + question.number);
    if (!article) return;
    article.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(function () {
      article.focus({ preventScroll: true });
    }, 320);
  }

  function bindEvents() {
    if (el.questionList) {
      el.questionList.addEventListener("click", function (event) {
        const option = event.target.closest(".option");
        if (!option || submitted || !started) return;
        const article = option.closest(".question");
        if (!article) return;
        selectOption(Number(article.dataset.index), Number(option.dataset.option));
      });
    }

    if (el.answerGrid) {
      el.answerGrid.addEventListener("click", function (event) {
        const dot = event.target.closest(".answer-dot");
        if (!dot) return;
        scrollToQuestion(Number(dot.dataset.index));
      });
    }
  }

  setupPage();
  renderTypeNav(getTypeStats());
  renderQuestions();
  renderAnswerGrid();
  bindEvents();
  updateProgress();
})();
