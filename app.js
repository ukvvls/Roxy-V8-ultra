// ROXY v8 UI Controller
(function () {
  const engine = window.ROXY_ENGINE;
  const curriculum = window.ROXY_CURRICULUM || [];
  const library = window.ROXY_LIBRARY || [];
  const mindmaps = window.ROXY_MINDMAPS || {};

  let state = engine.loadState();
  let activeModalLessonId = null;

  const els = {
    body: document.body,
    statsStrip: document.getElementById("statsStrip"),
    tabs: Array.from(document.querySelectorAll(".tab-btn")),
    panels: {
      curriculum: document.getElementById("tab-curriculum"),
      library: document.getElementById("tab-library"),
      mindmaps: document.getElementById("tab-mindmaps"),
      audit: document.getElementById("tab-audit")
    },
    subjectFilters: document.getElementById("subjectFilters"),
    curriculumGrid: document.getElementById("curriculumGrid"),
    curriculumProgressText: document.getElementById("curriculumProgressText"),
    libraryTypeFilters: document.getElementById("libraryTypeFilters"),
    libraryGrid: document.getElementById("libraryGrid"),
    mindmapSelector: document.getElementById("mindmapSelector"),
    mindmapSvg: document.getElementById("mindmapSvg"),
    mindmapInspector: document.getElementById("mindmapInspector"),
    auditGrid: document.getElementById("auditGrid"),
    auditOverallScore: document.getElementById("auditOverallScore"),
    searchInput: document.getElementById("globalSearch"),
    themeToggle: document.getElementById("themeToggle"),
    themeLabel: document.getElementById("themeLabel"),
    resetBtn: document.getElementById("resetProgressBtn"),
    modal: document.getElementById("lessonModal"),
    modalSubject: document.getElementById("modalSubject"),
    modalTitle: document.getElementById("modalTitle"),
    modalBody: document.getElementById("modalBody"),
    toggleCompleteBtn: document.getElementById("toggleCompleteBtn"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    closeModalSecondaryBtn: document.getElementById("closeModalSecondaryBtn")
  };

  function applyTheme() {
    els.body.classList.remove("theme-glass-dark", "theme-glass-light");
    els.body.classList.add(state.theme);
    els.themeLabel.textContent =
      state.theme === "theme-glass-dark" ? "نمط نهاري زجاجي" : "نمط ليلي زجاجي";
  }

  function renderStats() {
    const m = engine.computeMetrics(curriculum, state.completedIds);
    els.statsStrip.innerHTML = `
      <div class="stat-box">
        <div class="stat-label">نسبة إنجاز المنهج</div>
        <div class="stat-value">${m.percent}%</div>
        <div class="stat-sub">${m.completed} من أصل ${m.total} وحدات مكتملة</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">موارد مكتبة المذاكرة</div>
        <div class="stat-value">${library.length}</div>
        <div class="stat-sub">ملخصات، قوانين، وأسئلة تدريبية</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">الخرائط الذهنية</div>
        <div class="stat-value">${Object.keys(mindmaps).length}</div>
        <div class="stat-sub">خرائط تفاعلية قابلة للاستكشاف</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">مؤشر التغطية العام</div>
        <div class="stat-value">84%</div>
        <div class="stat-sub">وفق تقرير تدقيق التغطية المدمج</div>
      </div>
    `;
  }

  function renderTabs() {
    els.tabs.forEach((btn) => {
      const isActive = btn.dataset.tab === state.activeTab;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    Object.entries(els.panels).forEach(([key, panel]) => {
      panel.classList.toggle("active", key === state.activeTab);
    });
  }

  function renderCurriculum() {
    const subjects = ["الكل", ...new Set(curriculum.map((c) => c.subject))];
    els.subjectFilters.innerHTML = subjects
      .map(
        (sub) =>
          `<button class="pill-btn ${state.selectedSubject === sub ? "active" : ""}" data-subject="${sub}" type="button">${sub}</button>`
      )
      .join("");

    els.subjectFilters.querySelectorAll(".pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedSubject = btn.dataset.subject;
        engine.saveState(state);
        renderCurriculum();
      });
    });

    const q = state.searchQuery.trim().toLowerCase();
    const filtered = curriculum.filter((item) => {
      const matchSub = state.selectedSubject === "الكل" || item.subject === state.selectedSubject;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q);
      return matchSub && matchQuery;
    });

    const m = engine.computeMetrics(curriculum, state.completedIds);
    els.curriculumProgressText.textContent = `إجمالي التقدم: ${m.completed}/${m.total} (${m.percent}%)`;

    if (!filtered.length) {
      els.curriculumGrid.innerHTML = `<div class="glass-card"><p class="card-desc">لا توجد وحدات مطابقة لمرشحات البحث الحالية.</p></div>`;
      return;
    }

    els.curriculumGrid.innerHTML = filtered
      .map((item) => {
        const done = state.completedIds.includes(item.id);
        const prog = done ? 100 : 35;
        return `
          <article class="glass-card module-card">
            <div class="card-top">
              <span class="badge-chip">${item.subject}</span>
              <span class="status-tag ${done ? "status-done" : "status-pending"}">${done ? "مكتمل" : "قيد المذاكرة"}</span>
            </div>
            <h3 class="card-title">${item.title}</h3>
            <p class="card-desc">${item.summary}</p>
            <div class="progress-track">
              <div class="progress-fill" style="width:${prog}%"></div>
            </div>
            <div class="card-actions">
              <span class="meta-text">المدة: ${item.duration} • ${item.difficulty}</span>
              <button class="glass-btn primary-btn open-lesson-btn" data-id="${item.id}" type="button">فتح الدرس</button>
            </div>
          </article>
        `;
      })
      .join("");

    els.curriculumGrid.querySelectorAll(".open-lesson-btn").forEach((btn) => {
      btn.addEventListener("click", () => openLessonModal(btn.dataset.id));
    });
  }

  function renderLibrary() {
    const types = ["الكل", ...new Set(library.map((l) => l.type))];
    els.libraryTypeFilters.innerHTML = types
      .map(
        (t) =>
          `<button class="pill-btn ${state.selectedLibraryType === t ? "active" : ""}" data-ltype="${t}" type="button">${t}</button>`
      )
      .join("");

    els.libraryTypeFilters.querySelectorAll(".pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedLibraryType = btn.dataset.ltype;
        engine.saveState(state);
        renderLibrary();
      });
    });

    const q = state.searchQuery.trim().toLowerCase();
    const filtered = library.filter((item) => {
      const matchType = state.selectedLibraryType === "الكل" || item.type === state.selectedLibraryType;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q);
      return matchType && matchQuery;
    });

    els.libraryGrid.innerHTML = filtered
      .map(
        (doc) => `
          <article class="glass-card library-card">
            <div class="card-top">
              <span class="badge-chip">${doc.type}</span>
              <span class="meta-text">${doc.pages} صفحات • ${doc.updatedAt}</span>
            </div>
            <h3 class="card-title">${doc.title}</h3>
            <p class="card-desc">${doc.excerpt}</p>
            <ul class="inspector-list">
              ${doc.highlights.map((h) => `<li>${h}</li>`).join("")}
            </ul>
          </article>
        `
      )
      .join("");
  }

  function renderMindmap() {
    const mapKeys = Object.keys(mindmaps);
    if (!mapKeys.includes(state.selectedMindmapKey)) {
      state.selectedMindmapKey = mapKeys[0] || "core";
    }

    els.mindmapSelector.innerHTML = mapKeys
      .map(
        (k) =>
          `<button class="pill-btn ${state.selectedMindmapKey === k ? "active" : ""}" data-mm="${k}" type="button">${mindmaps[k].title}</button>`
      )
      .join("");

    els.mindmapSelector.querySelectorAll(".pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedMindmapKey = btn.dataset.mm;
        state.selectedNodeId = mindmaps[state.selectedMindmapKey].nodes[0]?.id || "";
        engine.saveState(state);
        renderMindmap();
      });
    });

    const currentMap = mindmaps[state.selectedMindmapKey];
    if (!currentMap) return;

    const nodeMap = Object.fromEntries(currentMap.nodes.map((n) => [n.id, n]));
    const edgesSvg = currentMap.edges
      .map(([fromId, toId]) => {
        const a = nodeMap[fromId];
        const b = nodeMap[toId];
        if (!a || !b) return "";
        return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="mm-link" />`;
      })
      .join("");

    const nodesSvg = currentMap.nodes
      .map((n) => {
        const w = Math.max(138, n.label.length * 8.5 + 34);
        const h = 42;
        return `
          <g class="mm-node-group" data-node="${n.id}" transform="translate(${n.x - w / 2}, ${n.y - h / 2})">
            <rect width="${w}" height="${h}" rx="14" class="mm-node-rect ${n.isRoot ? "root" : ""}" />
            <text x="${w / 2}" y="${h / 2 + 5}" text-anchor="middle" class="mm-node-text">${n.label}</text>
          </g>
        `;
      })
      .join("");

    els.mindmapSvg.innerHTML = edgesSvg + nodesSvg;
    els.mindmapSvg.querySelectorAll(".mm-node-group").forEach((g) => {
      g.addEventListener("click", () => {
        state.selectedNodeId = g.dataset.node;
        engine.saveState(state);
        renderInspector();
      });
    });

    renderInspector();
  }

  function renderInspector() {
    const currentMap = mindmaps[state.selectedMindmapKey];
    const node =
      currentMap?.nodes.find((n) => n.id === state.selectedNodeId) || currentMap?.nodes[0];
    if (!node) return;

    els.mindmapInspector.innerHTML = `
      <span class="badge-chip">${currentMap.title}</span>
      <h3 class="card-title" style="margin-top:10px;">${node.label}</h3>
      <p class="card-desc">${node.summary}</p>
      <ul class="inspector-list">
        ${node.points.map((pt) => `<li>${pt}</li>`).join("")}
      </ul>
    `;
  }

  function renderAudit() {
    const domains = [
      {
        name: "علوم الحاسب والبرمجة",
        coveredTopics: 17,
        totalTopics: 20,
        coveragePercent: 85,
        notes: "تغطية قوية للهياكل والأنظمة الموزعة مع مراجعة حالات الأشجار المتقدمة."
      },
      {
        name: "الرياضيات التطبيقية",
        coveredTopics: 13,
        totalTopics: 16,
        coveragePercent: 81,
        notes: "فهم جيد للجبر الخطي؛ يُنصح بإضافة تمارين تطبيقية على القيم الذاتية."
      },
      {
        name: "الشبكات والأمن السيبراني",
        coveredTopics: 11,
        totalTopics: 12,
        coveragePercent: 92,
        notes: "جاهزية مرتفعة في البروتوكولات والتشفير وبروتوكول TLS."
      },
      {
        name: "قواعد البيانات والأنظمة",
        coveredTopics: 12,
        totalTopics: 15,
        coveragePercent: 80,
        notes: "التطبيع واضح؛ يُنصح بمراجعة الفهارس المركبة وإدارة المعاملات."
      },
      {
        name: "الذكاء الاصطناعي والبيانات",
        coveredTopics: 14,
        totalTopics: 17,
        coveragePercent: 82,
        notes: "مقاييس التقييم واضحة مع متابعة سيناريوهات البيانات غير المتوازنة."
      }
    ];

    els.auditOverallScore.textContent = "المؤشر العام للتغطية: 84%";
    els.auditGrid.innerHTML = domains
      .map(
        (d) => `
          <article class="glass-card">
            <div class="card-top">
              <h3 class="card-title">${d.name}</h3>
              <span class="badge-chip">${d.coveragePercent}%</span>
            </div>
            <p class="meta-text" style="margin-bottom:10px;">المحاور المغطاة: ${d.coveredTopics} من ${d.totalTopics}</p>
            <div class="progress-track">
              <div class="progress-fill" style="width:${d.coveragePercent}%"></div>
            </div>
            <p class="card-desc">${d.notes}</p>
          </article>
        `
      )
      .join("");
  }

  function openLessonModal(lessonId) {
    const item = curriculum.find((c) => c.id === lessonId);
    if (!item) return;
    activeModalLessonId = lessonId;
    const done = state.completedIds.includes(lessonId);

    els.modalSubject.textContent = item.subject;
    els.modalTitle.textContent = item.title;
    els.modalBody.innerHTML = `
      <p class="card-desc">${item.summary}</p>
      <div class="glass-card" style="padding:12px 16px; margin-bottom:14px;">
        <strong>قاعدة أو صيغة محورية:</strong>
        <div style="margin-top:4px; color:var(--accent-secondary); font-weight:700;">${item.formula}</div>
      </div>
      <strong>أبرز النقاط للمذاكرة:</strong>
      <ul class="key-points-list">
        ${item.keyPoints.map((kp) => `<li>${kp}</li>`).join("")}
      </ul>
    `;
    els.toggleCompleteBtn.textContent = done ? "إلغاء حالة الاكتمال" : "تحديد كمكتمل";
    els.modal.classList.remove("hidden");
  }

  function closeLessonModal() {
    activeModalLessonId = null;
    els.modal.classList.add("hidden");
  }

  function bindEvents() {
    els.tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        engine.saveState(state);
        renderTabs();
      });
    });

    els.searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      engine.saveState(state);
      renderCurriculum();
      renderLibrary();
    });

    els.themeToggle.addEventListener("click", () => {
      state.theme =
        state.theme === "theme-glass-dark" ? "theme-glass-light" : "theme-glass-dark";
      engine.saveState(state);
      applyTheme();
    });

    els.resetBtn.addEventListener("click", () => {
      state = engine.resetState();
      els.searchInput.value = "";
      applyTheme();
      renderAll();
    });

    els.toggleCompleteBtn.addEventListener("click", () => {
      if (!activeModalLessonId) return;
      state = engine.toggleCompleted(state, activeModalLessonId);
      renderAll();
      openLessonModal(activeModalLessonId);
    });

    els.closeModalBtn.addEventListener("click", closeLessonModal);
    els.closeModalSecondaryBtn.addEventListener("click", closeLessonModal);
    els.modal.addEventListener("click", (e) => {
      if (e.target === els.modal) closeLessonModal();
    });

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      });
    }
  }

  function renderAll() {
    renderStats();
    renderTabs();
    renderCurriculum();
    renderLibrary();
    renderMindmap();
    renderAudit();
  }

  applyTheme();
  els.searchInput.value = state.searchQuery || "";
  bindEvents();
  renderAll();
})();
