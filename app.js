/* =========================================================
   تعلم الأمن السيبراني بالطريقة الصحيحة — منطق التطبيق
   ========================================================= */

const STORAGE_KEY = "cyberlearn_state_v1";
const app = document.getElementById("app");
const toastEl = document.getElementById("toast");

/* ---------------- State ---------------- */
function defaultState() {
  return {
    theme: "dark",
    fontScale: 1,
    userName: "",
    completedLessons: [],
    favorites: [],
    quizScores: {},
    lastVisited: null
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return Object.assign(defaultState(), parsed);
  } catch (e) {
    return defaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    showToast("تعذر حفظ البيانات محليًا");
  }
}

let state = loadState();

/* ---------------- Helpers over data ---------------- */
function allLessonsFlat() {
  const out = [];
  CHAPTERS.forEach((ch) => {
    ch.lessons.forEach((ls, idx) => {
      out.push({ chapter: ch, lesson: ls, indexInChapter: idx });
    });
  });
  return out;
}

function findLesson(lessonId) {
  for (const ch of CHAPTERS) {
    const idx = ch.lessons.findIndex((l) => l.id === lessonId);
    if (idx !== -1) return { chapter: ch, lesson: ch.lessons[idx], indexInChapter: idx };
  }
  return null;
}

function findChapter(chapterId) {
  return CHAPTERS.find((c) => String(c.id) === String(chapterId));
}

function chapterProgress(ch) {
  const total = ch.lessons.length;
  const done = ch.lessons.filter((l) => state.completedLessons.includes(l.id)).length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

function totalProgress() {
  const total = allLessonsFlat().length;
  const done = state.completedLessons.length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

function chapterQuizQuestions(ch) {
  return ch.lessons.flatMap((l) => l.quiz.map((q) => ({ ...q, lessonId: l.id })));
}

function isChapterComplete(ch) {
  return ch.lessons.every((l) => state.completedLessons.includes(l.id));
}

function chaptersCompletedCount() {
  return CHAPTERS.filter((c) => isChapterComplete(c)).length;
}

function quizzesPassedCount() {
  return Object.values(state.quizScores).filter((s) => s.passed).length;
}

/* ---------------- Badges ---------------- */
const BADGES = [
  { id: "first_step", icon: "🚀", name: "الخطوة الأولى", cond: () => state.completedLessons.length >= 1 },
  { id: "persistent", icon: "🔥", name: "متعلم مثابر", cond: () => state.completedLessons.length >= 10 },
  { id: "network_guru", icon: "🌐", name: "خبير الشبكات", cond: () => { const c = findChapter(3); return c && isChapterComplete(c); } },
  { id: "guardian", icon: "🔐", name: "حارس الحسابات", cond: () => { const c = findChapter(7); return c && isChapterComplete(c); } },
  { id: "quiz_master", icon: "🎯", name: "بطل الاختبارات", cond: () => quizzesPassedCount() >= 5 },
  { id: "legend", icon: "🏆", name: "الأسطورة", cond: () => totalProgress().done === totalProgress().total }
];

function earnedBadges() {
  return BADGES.filter((b) => b.cond());
}

/* ---------------- Toast ---------------- */
let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

/* ---------------- Theme / Font ---------------- */
function applyTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
  document.documentElement.style.setProperty("--font-scale", state.fontScale);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", state.theme === "dark" ? "#0A0F1C" : "#F3F6FB");
}

/* ---------------- Router ---------------- */
function currentRoute() {
  const hash = location.hash || "#/home";
  const parts = hash.replace(/^#\//, "").split("/");
  return { name: parts[0] || "home", params: parts.slice(1) };
}

function navigate(hash) {
  if (location.hash === hash) { render(); }
  else location.hash = hash;
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", render);
window.addEventListener("DOMContentLoaded", () => { applyTheme(); render(); });

/* ---------------- Icon helpers (inline svg, no external assets needed) ---------------- */
const ICONS = {
  home: "🏠", map: "🗺️", search: "🔎", heart: "⭐", gear: "⚙️",
  back: "→", check: "✓", lock: "🔒", flag: "🏁"
};

/* ---------------- Creator credit ---------------- */
const CREATOR_HANDLE = "prof.i3lam_ali";
const CREATOR_URL = "https://instagram.com/" + CREATOR_HANDLE;

function creditFooterHtml() {
  return `
  <a class="credit-card" href="${CREATOR_URL}" target="_blank" rel="noopener noreferrer" aria-label="حساب انستغرام ${CREATOR_HANDLE}">
    <div class="credit-avatar">🎓</div>
    <div class="credit-info">
      <div class="lbl">إعداد وإشراف</div>
      <div class="handle">${CREATOR_HANDLE}</div>
    </div>
    <div class="credit-ig-icon">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="3" y="3" width="18" height="18" rx="6" stroke="currentColor" stroke-width="1.7"/>
        <circle cx="12" cy="12" r="4.2" stroke="currentColor" stroke-width="1.7"/>
        <circle cx="17" cy="7" r="1.1" fill="currentColor"/>
      </svg>
    </div>
  </a>`;
}

/* ---------------- Render root ---------------- */
function render() {
  const route = currentRoute();
  let html = "";
  let title = "";
  let showBack = true;

  switch (route.name) {
    case "home":
      html = viewHome(); title = ""; showBack = false; break;
    case "roadmap":
      html = viewRoadmap(); title = "خريطة التعلم"; showBack = false; break;
    case "chapter":
      html = viewChapter(route.params[0]); title = "الفصل"; break;
    case "lesson":
      html = viewLesson(route.params[0]); title = "الدرس"; break;
    case "quiz":
      html = viewQuiz(route.params[0]); title = "الاختبار"; break;
    case "progress":
      html = viewProgress(); title = "تقدمي"; showBack = false; break;
    case "search":
      html = viewSearch(); title = "البحث"; showBack = false; break;
    case "favorites":
      html = viewFavorites(); title = "المفضلة"; showBack = false; break;
    case "settings":
      html = viewSettings(); title = "الإعدادات"; showBack = false; break;
    default:
      html = viewHome(); showBack = false;
  }

  const needsTopbar = route.name !== "home";
  app.innerHTML = `
    ${needsTopbar ? topbar(title, showBack) : ""}
    <div class="page">${html}</div>
    ${bottomNav(route.name)}
  `;
  attachHandlers(route);
}

function topbar(title, showBack) {
  return `
  <div class="topbar">
    ${showBack ? `<button class="topbar-back" data-back>${ICONS.back}</button>` : `<div style="width:38px"></div>`}
    <div class="topbar-title">${title}</div>
    <div style="width:38px"></div>
  </div>`;
}

function bottomNav(active) {
  const items = [
    { key: "home", route: "#/home", icon: ICONS.home, label: "الرئيسية" },
    { key: "roadmap", route: "#/roadmap", icon: ICONS.map, label: "الخريطة" },
    { key: "search", route: "#/search", icon: ICONS.search, label: "بحث" },
    { key: "favorites", route: "#/favorites", icon: ICONS.heart, label: "المفضلة" },
    { key: "settings", route: "#/settings", icon: ICONS.gear, label: "الإعدادات" }
  ];
  const roadmapGroup = ["roadmap", "chapter", "lesson", "quiz"];
  const isActive = (k) =>
    k === active ||
    (k === "home" && active === "progress") ||
    (k === "roadmap" && roadmapGroup.includes(active));
  return `
  <nav class="bottomnav">
    ${items.map((it) => `
      <a href="${it.route}" class="navitem ${isActive(it.key) ? "active" : ""}">
        <span class="icon">${it.icon}</span>
        <span>${it.label}</span>
      </a>
    `).join("")}
  </nav>`;
}

/* ---------------- View: Home ---------------- */
function viewHome() {
  const prog = totalProgress();
  const started = prog.done > 0;
  return `
  <div class="hero">
    <div class="hero-eyebrow">TERMINAL // READY</div>
    <h1>تعلم <span class="accent">الأمن السيبراني</span> بالطريقة الصحيحة</h1>
    <p class="desc">رحلة تفاعلية تبدأ من أساسيات الأمن السيبراني حتى حماية الأنظمة والشبكات، وفهم الهجمات الإلكترونية بطريقة قانونية وأخلاقية بالكامل.</p>
    <button class="btn-primary" data-nav="#/roadmap">${started ? "أكمل رحلتك" : "ابدأ رحلتك"} ←</button>

    <div class="stat-row">
      <div class="stat-card"><div class="num">${prog.done}/${prog.total}</div><div class="lbl">درس مكتمل</div></div>
      <div class="stat-card"><div class="num">${chaptersCompletedCount()}/${CHAPTERS.length}</div><div class="lbl">فصل منجز</div></div>
      <div class="stat-card"><div class="num">${earnedBadges().length}</div><div class="lbl">شارة</div></div>
    </div>

    <div class="net-visual">
      <svg viewBox="0 0 320 130" preserveAspectRatio="xMidYMid meet">
        <line class="net-line" x1="30" y1="65" x2="100" y2="30"></line>
        <line class="net-line" x1="30" y1="65" x2="100" y2="100"></line>
        <line class="net-line" x1="100" y1="30" x2="180" y2="65"></line>
        <line class="net-line" x1="100" y1="100" x2="180" y2="65"></line>
        <line class="net-line" x1="180" y1="65" x2="250" y2="30"></line>
        <line class="net-line" x1="180" y1="65" x2="250" y2="100"></line>
        <line class="net-line" x1="250" y1="30" x2="300" y2="65"></line>
        <line class="net-line" x1="250" y1="100" x2="300" y2="65"></line>
        <circle class="net-node" cx="30" cy="65" r="9"></circle>
        <circle class="net-node" cx="100" cy="30" r="7"></circle>
        <circle class="net-node" cx="100" cy="100" r="7"></circle>
        <circle class="net-node" cx="180" cy="65" r="9"></circle>
        <circle class="net-node" cx="250" cy="30" r="7"></circle>
        <circle class="net-node" cx="250" cy="100" r="7"></circle>
        <circle class="net-pulse" cx="300" cy="65" r="6"></circle>
      </svg>
    </div>
  </div>

  <div class="section-title">فصولك القادمة</div>
  ${CHAPTERS.slice(0, 3).map((ch) => chapterCardHtml(ch)).join("")}
  <button class="btn-secondary" data-nav="#/roadmap" style="margin-top:6px;">عرض كل الفصول (${CHAPTERS.length})</button>

  <div class="section-title">إنجازاتك</div>
  <div class="badge-grid">
    ${BADGES.slice(0, 6).map((b) => badgeCardHtml(b)).join("")}
  </div>
  <button class="btn-secondary" data-nav="#/progress" style="margin-top:12px;">عرض التقدم الكامل والشهادة</button>
  ${creditFooterHtml()}
  `;
}

function badgeCardHtml(b) {
  const earned = b.cond();
  return `<div class="badge-card ${earned ? "earned" : ""}">
    <div class="ic">${b.icon}</div>
    <div class="n">${b.name}</div>
  </div>`;
}

/* ---------------- View: Roadmap ---------------- */
function viewRoadmap() {
  return `
  <h1 style="font-size:22px;margin-bottom:6px;">خريطة التعلم</h1>
  <p style="color:var(--text-muted);font-size:14px;margin-bottom:18px;">${CHAPTERS.length} فصلًا تأخذك من الصفر حتى الاحتراف.</p>
  <div class="roadmap-track">
    ${CHAPTERS.map((ch) => chapterCardHtml(ch)).join("")}
  </div>`;
}

function chapterCardHtml(ch) {
  const prog = chapterProgress(ch);
  const done = prog.pct === 100;
  return `
  <div class="chapter-card ${done ? "done" : ""}" data-nav="#/chapter/${ch.id}">
    <div class="chapter-num">${done ? "✅" : ch.icon}</div>
    <div class="chapter-body">
      <div class="chapter-title">${ch.id}. ${ch.title}</div>
      <div class="chapter-meta"><span>${ch.lessons.length} دروس</span><span>${ch.duration}</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${prog.pct}%"></div></div>
      <div class="progress-pct">${prog.pct}% مكتمل</div>
    </div>
    <div class="chapter-arrow">←</div>
  </div>`;
}

/* ---------------- View: Chapter (lesson list) ---------------- */
function viewChapter(chapterId) {
  const ch = findChapter(chapterId);
  if (!ch) return emptyState("لم يتم العثور على الفصل");
  const prog = chapterProgress(ch);
  const q = chapterQuizQuestions(ch);
  const quizScore = state.quizScores[ch.id];

  return `
  <div style="font-size:34px;margin-bottom:8px;">${ch.icon}</div>
  <h1 style="font-size:21px;margin-bottom:6px;">${ch.title}</h1>
  <div class="chapter-meta" style="margin-bottom:14px;">
    <span>${ch.lessons.length} دروس</span><span>${ch.duration}</span><span>${prog.pct}% مكتمل</span>
  </div>
  <div class="progress-track" style="margin-bottom:20px;"><div class="progress-fill" style="width:${prog.pct}%"></div></div>

  <div class="section-title">الدروس</div>
  ${ch.lessons.map((l) => lessonRowHtml(ch, l)).join("")}

  <div class="section-title">اختبار الفصل</div>
  <div class="block" style="text-align:center;">
    <p style="margin-bottom:14px;">${q.length} أسئلة تغطي كل دروس هذا الفصل.</p>
    ${quizScore ? `<p style="color:var(--text-muted);font-size:13px;margin-bottom:12px;">آخر نتيجة: ${quizScore.score}/${quizScore.total} ${quizScore.passed ? "✅" : ""}</p>` : ""}
    <button class="btn-primary" data-nav="#/quiz/${ch.id}">${quizScore ? "إعادة الاختبار" : "ابدأ الاختبار"}</button>
  </div>
  `;
}

function lessonRowHtml(ch, l) {
  const done = state.completedLessons.includes(l.id);
  const fav = state.favorites.includes(l.id);
  return `
  <div class="lesson-row ${done ? "done" : ""}">
    <div class="lesson-check" data-nav="#/lesson/${l.id}">${done ? ICONS.check : ""}</div>
    <div class="lesson-info" data-nav="#/lesson/${l.id}">
      <div class="t">${l.title}</div>
      <div class="i">${l.intro}</div>
    </div>
    <button class="fav-btn ${fav ? "active" : ""}" data-action="toggle-fav" data-id="${l.id}">${fav ? "★" : "☆"}</button>
  </div>`;
}

/* ---------------- View: Lesson ---------------- */
function viewLesson(lessonId) {
  const found = findLesson(lessonId);
  if (!found) return emptyState("لم يتم العثور على الدرس");
  const { chapter, lesson, indexInChapter } = found;
  const done = state.completedLessons.includes(lesson.id);
  const fav = state.favorites.includes(lesson.id);
  const isLast = indexInChapter === chapter.lessons.length - 1;
  const nextLesson = !isLast ? chapter.lessons[indexInChapter + 1] : null;
  const prevLesson = indexInChapter > 0 ? chapter.lessons[indexInChapter - 1] : null;

  return `
  <div class="lesson-hero">
    <div class="chip mono">${chapter.icon} ${chapter.title}</div>
    <h1>${lesson.title}</h1>
    <p class="intro">${lesson.intro}</p>
    <button class="fav-btn ${fav ? "active" : ""}" data-action="toggle-fav" data-id="${lesson.id}" style="font-size:22px;margin-top:8px;">${fav ? "★ في المفضلة" : "☆ أضف للمفضلة"}</button>
  </div>

  <div class="block objectives">
    <h3><span class="ic">🎯</span>أهداف التعلم</h3>
    <ul>${lesson.objectives.map((o) => `<li>${o}</li>`).join("")}</ul>
  </div>

  <div class="block">
    <h3><span class="ic">📘</span>الشرح</h3>
    ${lesson.content.map((p) => `<p>${p}</p>`).join("")}
  </div>

  <div class="block example">
    <h3><span class="ic">💡</span>مثال من الواقع</h3>
    <p>${lesson.example}</p>
  </div>

  <div class="block tips">
    <h3><span class="ic">✅</span>نصائح عملية</h3>
    <ul>${lesson.tips.map((t) => `<li>${t}</li>`).join("")}</ul>
  </div>

  <div class="block mistakes">
    <h3><span class="ic">⚠️</span>أخطاء شائعة</h3>
    <ul>${lesson.mistakes.map((m) => `<li>${m}</li>`).join("")}</ul>
  </div>

  <div class="block summary">
    <h3><span class="ic">🧾</span>الملخص</h3>
    <p>${lesson.summary}</p>
  </div>

  <div class="lesson-nav">
    ${prevLesson ? `<button class="btn-secondary" data-nav="#/lesson/${prevLesson.id}">→ السابق</button>` : `<button class="btn-secondary" data-nav="#/chapter/${chapter.id}">→ الفصل</button>`}
    <button class="btn-primary" data-action="complete-next" data-lesson="${lesson.id}" data-next="${nextLesson ? nextLesson.id : ""}" data-chapter="${chapter.id}">
      ${done ? "✓ تم • " : ""}${nextLesson ? "التالي ←" : "اختبار الفصل ←"}
    </button>
  </div>
  `;
}

/* ---------------- View: Quiz ---------------- */
let quizSession = null; // {chapterId, questions, index, score, answered}

function viewQuiz(chapterId) {
  const ch = findChapter(chapterId);
  if (!ch) return emptyState("لم يتم العثور على الفصل");

  if (!quizSession || quizSession.chapterId !== chapterId) {
    quizSession = {
      chapterId,
      questions: shuffleCopy(chapterQuizQuestions(ch)),
      index: 0,
      score: 0,
      answered: false,
      selected: null
    };
  }

  if (quizSession.index >= quizSession.questions.length) {
    return quizResultHtml(ch);
  }

  const q = quizSession.questions[quizSession.index];
  return `
  <div class="quiz-progress">سؤال ${quizSession.index + 1} من ${quizSession.questions.length} — ${ch.title}</div>
  <div class="quiz-q">${q.q}</div>
  <div>
    ${q.options.map((opt, i) => {
      let cls = "";
      if (quizSession.answered) {
        if (i === q.correct) cls = "correct";
        else if (i === quizSession.selected) cls = "wrong";
      } else if (i === quizSession.selected) {
        cls = "selected";
      }
      return `<button class="quiz-opt ${cls}" data-action="quiz-answer" data-i="${i}" ${quizSession.answered ? "disabled" : ""}>${opt}</button>`;
    }).join("")}
  </div>
  ${quizSession.answered ? `<div class="quiz-explain">${q.explain}</div>
    <button class="btn-primary" data-action="quiz-next">${quizSession.index + 1 < quizSession.questions.length ? "السؤال التالي ←" : "عرض النتيجة ←"}</button>`
    : ""}
  `;
}

function quizResultHtml(ch) {
  const total = quizSession.questions.length;
  const score = quizSession.score;
  const pct = Math.round((score / total) * 100);
  const passed = pct >= 60;

  if (!state.quizScores[ch.id] || state.quizScores[ch.id].score !== score) {
    state.quizScores[ch.id] = { score, total, passed, date: new Date().toISOString() };
    saveState();
  }

  return `
  <div class="quiz-result">
    <div class="ring" style="border-color:${passed ? "var(--green)" : "var(--danger)"};">
      <div class="n">${score}/${total}</div>
      <div class="d">${pct}%</div>
    </div>
    <h2 style="font-size:20px;margin-bottom:8px;">${passed ? "أحسنت! لقد اجتزت الاختبار 🎉" : "استمر بالمحاولة!"}</h2>
    <p style="color:var(--text-muted);font-size:14px;margin-bottom:22px;">${passed ? "أتقنت مفاهيم هذا الفصل بشكل جيد." : "راجع الدروس مرة أخرى ثم أعد المحاولة."}</p>
    <button class="btn-primary" data-action="quiz-restart" data-chapter="${ch.id}" style="margin-bottom:10px;">إعادة الاختبار</button>
    <button class="btn-secondary" data-nav="#/chapter/${ch.id}">العودة للفصل</button>
  </div>`;
}

function shuffleCopy(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------------- View: Progress / Certificate ---------------- */
function viewProgress() {
  const prog = totalProgress();
  const allDone = prog.done === prog.total;
  return `
  <h1 style="font-size:21px;margin-bottom:16px;">تقدمك في الرحلة</h1>

  <div class="stat-row" style="margin-bottom:20px;">
    <div class="stat-card"><div class="num">${prog.done}/${prog.total}</div><div class="lbl">دروس</div></div>
    <div class="stat-card"><div class="num">${chaptersCompletedCount()}/${CHAPTERS.length}</div><div class="lbl">فصول</div></div>
    <div class="stat-card"><div class="num">${quizzesPassedCount()}</div><div class="lbl">اختبارات ناجحة</div></div>
  </div>

  <div class="progress-track" style="height:10px;margin-bottom:24px;"><div class="progress-fill" style="width:${prog.pct}%"></div></div>

  <div class="section-title">الشارات</div>
  <div class="badge-grid" style="margin-bottom:20px;">
    ${BADGES.map((b) => badgeCardHtml(b)).join("")}
  </div>

  <div class="section-title">شهادة الإتمام</div>
  <div class="cert-card">
    <div class="ic">${allDone ? "🎓" : "🔒"}</div>
    ${allDone ? `
      <h3 style="font-size:17px;margin-bottom:8px;">مبروك! أكملت جميع الفصول</h3>
      <p style="color:var(--text-muted);font-size:13.5px;margin-bottom:14px;">أدخل اسمك لإصدار شهادة الإتمام الخاصة بك.</p>
      <input id="certName" class="search-box" style="display:block;width:100%;padding:12px;margin-bottom:12px;" placeholder="اكتب اسمك هنا" value="${state.userName || ""}" />
      <button class="btn-primary" data-action="show-cert">عرض الشهادة</button>
    ` : `
      <h3 style="font-size:16px;margin-bottom:6px;">أكمل جميع الفصول لفتح شهادتك</h3>
      <p style="color:var(--text-muted);font-size:13px;">${prog.total - prog.done} درس متبقٍ فقط.</p>
    `}
  </div>
  `;
}

function certificateHtml() {
  return `
  <div style="text-align:center;padding:20px;">
    <div style="font-size:44px;">🏆</div>
    <div class="hero-eyebrow" style="justify-content:center;margin:16px 0 6px;">CERTIFICATE OF COMPLETION</div>
    <h2 style="font-size:20px;margin-bottom:14px;">شهادة إتمام</h2>
    <p style="color:var(--text-muted);font-size:14px;">تشهد منصة "تعلم الأمن السيبراني بالطريقة الصحيحة" بأن</p>
    <h1 style="font-size:26px;margin:14px 0;" class="display">${state.userName || "المتعلم"}</h1>
    <p style="color:var(--text-muted);font-size:14px;">قد أتم بنجاح جميع فصول ودروس واختبارات المنهج التعليمي الشامل في الأمن السيبراني.</p>
    <p style="font-family:var(--font-mono);font-size:12px;color:var(--text-faint);margin-top:20px;">${new Date().toLocaleDateString("ar")}</p>
    <p style="font-family:var(--font-mono);font-size:11px;color:var(--text-faint);margin-top:6px;">إشراف @${CREATOR_HANDLE}</p>
  </div>`;
}

/* ---------------- View: Search ---------------- */
function viewSearch() {
  return `
  <div class="search-box">
    <span>${ICONS.search}</span>
    <input id="searchInput" type="text" placeholder="ابحث في كل الدروس..." autofocus />
  </div>
  <div id="searchResults"></div>
  `;
}

function runSearch(query) {
  const box = document.getElementById("searchResults");
  if (!box) return;
  const q = query.trim().toLowerCase();
  if (!q) { box.innerHTML = ""; return; }

  const results = [];
  allLessonsFlat().forEach(({ chapter, lesson }) => {
    const haystack = (lesson.title + " " + lesson.intro + " " + lesson.content.join(" ")).toLowerCase();
    if (haystack.includes(q)) results.push({ chapter, lesson });
  });

  if (!results.length) {
    box.innerHTML = emptyState("لا توجد نتائج مطابقة");
    return;
  }
  box.innerHTML = results.map(({ chapter, lesson }) => `
    <div class="search-result" data-nav="#/lesson/${lesson.id}">
      <div class="ch mono">${chapter.icon} ${chapter.title}</div>
      <div class="t">${lesson.title}</div>
    </div>
  `).join("");
}

/* ---------------- View: Favorites ---------------- */
function viewFavorites() {
  if (!state.favorites.length) {
    return emptyState("لم تُضِف أي دروس للمفضلة بعد");
  }
  const items = state.favorites.map((id) => findLesson(id)).filter(Boolean);
  return items.map(({ chapter, lesson }) => lessonRowHtml(chapter, lesson)).join("");
}

/* ---------------- View: Settings ---------------- */
function viewSettings() {
  const sizes = [0.9, 1, 1.1, 1.25];
  const sizeIndex = sizes.indexOf(state.fontScale) === -1 ? 1 : sizes.indexOf(state.fontScale);
  return `
  <div class="settings-group">
    <div class="settings-row">
      <div><div class="lbl">الوضع الليلي</div><div class="sub">مظهر داكن مريح للعين</div></div>
      <div class="switch ${state.theme === "dark" ? "on" : ""}" data-action="toggle-theme"><div class="knob"></div></div>
    </div>
    <div class="settings-row">
      <div><div class="lbl">حجم الخط</div><div class="sub">اضبط الحجم المناسب للقراءة</div></div>
      <div class="fontsize-ctrl">
        <button class="fontsize-btn" data-action="font-dec">−</button>
        <span class="mono" style="font-size:12px;min-width:30px;text-align:center;">${Math.round(sizes[sizeIndex] * 100)}%</span>
        <button class="fontsize-btn" data-action="font-inc">+</button>
      </div>
    </div>
  </div>

  <div class="settings-group">
    <div class="settings-row" data-action="export-data">
      <div><div class="lbl">تصدير بيانات التقدم</div><div class="sub">احفظ نسخة احتياطية بصيغة JSON</div></div>
      <span>⬇️</span>
    </div>
    <div class="settings-row" data-action="import-data">
      <div><div class="lbl">استيراد بيانات التقدم</div><div class="sub">استعد نسخة محفوظة مسبقًا</div></div>
      <span>⬆️</span>
    </div>
    <div class="settings-row" data-action="reset-data">
      <div><div class="lbl" style="color:var(--danger);">إعادة ضبط التقدم</div><div class="sub">حذف كل البيانات المحفوظة نهائيًا</div></div>
      <span>🗑️</span>
    </div>
  </div>

  <input type="file" id="importFile" accept="application/json" style="display:none;" />
  ${creditFooterHtml()}
  <p style="text-align:center;color:var(--text-faint);font-size:12px;margin-top:10px;">تعلم الأمن السيبراني بالطريقة الصحيحة — الإصدار 1.0</p>
  `;
}

function emptyState(msg) {
  return `<div class="empty-state"><div class="ic">🗂️</div><p>${msg}</p></div>`;
}

/* ---------------- Event delegation ---------------- */
function attachHandlers(route) {
  app.querySelectorAll("[data-nav]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      navigate(el.getAttribute("data-nav"));
    });
  });

  const backBtn = app.querySelector("[data-back]");
  if (backBtn) backBtn.addEventListener("click", () => history.back());

  app.querySelectorAll("[data-action]").forEach((el) => {
    el.addEventListener("click", (e) => handleAction(el, e));
  });

  if (route.name === "search") {
    const input = document.getElementById("searchInput");
    if (input) input.addEventListener("input", () => runSearch(input.value));
  }

  const importFile = document.getElementById("importFile");
  if (importFile) importFile.addEventListener("change", handleImportFile);
}

function handleAction(el, e) {
  const action = el.getAttribute("data-action");

  if (action === "toggle-fav") {
    e.stopPropagation();
    const id = el.getAttribute("data-id");
    const idx = state.favorites.indexOf(id);
    if (idx === -1) { state.favorites.push(id); showToast("أُضيف إلى المفضلة"); }
    else { state.favorites.splice(idx, 1); showToast("أُزيل من المفضلة"); }
    saveState();
    render();
  }

  if (action === "complete-next") {
    const lessonId = el.getAttribute("data-lesson");
    const nextId = el.getAttribute("data-next");
    const chapterId = el.getAttribute("data-chapter");
    if (!state.completedLessons.includes(lessonId)) {
      state.completedLessons.push(lessonId);
      saveState();
      showToast("أحسنت! تم إكمال الدرس ✓");
    }
    if (nextId) navigate(`#/lesson/${nextId}`);
    else navigate(`#/chapter/${chapterId}`);
  }

  if (action === "quiz-answer") {
    const i = parseInt(el.getAttribute("data-i"), 10);
    if (quizSession.answered) return;
    quizSession.answered = true;
    quizSession.selected = i;
    const q = quizSession.questions[quizSession.index];
    if (i === q.correct) quizSession.score++;
    render();
  }

  if (action === "quiz-next") {
    quizSession.index++;
    quizSession.answered = false;
    quizSession.selected = null;
    render();
  }

  if (action === "quiz-restart") {
    const chapterId = el.getAttribute("data-chapter");
    quizSession = null;
    navigate(`#/quiz/${chapterId}`);
  }

  if (action === "toggle-theme") {
    state.theme = state.theme === "dark" ? "light" : "dark";
    saveState();
    applyTheme();
    render();
  }

  if (action === "font-inc" || action === "font-dec") {
    const sizes = [0.9, 1, 1.1, 1.25];
    let idx = sizes.indexOf(state.fontScale) === -1 ? 1 : sizes.indexOf(state.fontScale);
    idx = action === "font-inc" ? Math.min(idx + 1, sizes.length - 1) : Math.max(idx - 1, 0);
    state.fontScale = sizes[idx];
    saveState();
    applyTheme();
    render();
  }

  if (action === "export-data") {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cyberlearn-progress.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("تم تصدير البيانات");
  }

  if (action === "import-data") {
    document.getElementById("importFile").click();
  }

  if (action === "reset-data") {
    if (confirm("هل أنت متأكد من حذف كل بيانات تقدمك؟ لا يمكن التراجع عن هذا الإجراء.")) {
      state = defaultState();
      saveState();
      applyTheme();
      showToast("تمت إعادة ضبط التقدم");
      navigate("#/home");
    }
  }

  if (action === "show-cert") {
    const nameInput = document.getElementById("certName");
    if (nameInput) { state.userName = nameInput.value.trim(); saveState(); }
    const page = document.querySelector(".page");
    if (page) page.innerHTML = certificateHtml() + `<button class="btn-secondary" data-nav="#/progress" style="margin-top:16px;">رجوع</button>`;
    app.querySelectorAll("[data-nav]").forEach((el2) => {
      el2.addEventListener("click", (ev) => { ev.preventDefault(); navigate(el2.getAttribute("data-nav")); });
    });
  }
}

function handleImportFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      state = Object.assign(defaultState(), parsed);
      saveState();
      applyTheme();
      showToast("تم استيراد البيانات بنجاح");
      navigate("#/home");
    } catch (err) {
      showToast("ملف غير صالح");
    }
  };
  reader.readAsText(file);
}
