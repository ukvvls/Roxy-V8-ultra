// ROXY v8 State & Progress Engine
window.ROXY_ENGINE = (function () {
  const STORAGE_KEY = "roxy_v8_glass_study_state_v1";

  function getDefaultState() {
    return {
      completedIds: ["cs-101", "net-303"],
      theme: "theme-glass-dark",
      activeTab: "curriculum",
      selectedSubject: "الكل",
      selectedLibraryType: "الكل",
      selectedMindmapKey: "core",
      selectedNodeId: "n-root",
      searchQuery: ""
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      return { ...getDefaultState(), ...JSON.parse(raw) };
    } catch (_) {
      return getDefaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function resetState() {
    const fresh = getDefaultState();
    saveState(fresh);
    return fresh;
  }

  function toggleCompleted(state, lessonId) {
    const exists = state.completedIds.includes(lessonId);
    const completedIds = exists
      ? state.completedIds.filter((id) => id !== lessonId)
      : [...state.completedIds, lessonId];
    const next = { ...state, completedIds };
    saveState(next);
    return next;
  }

  function computeMetrics(curriculum, completedIds) {
    const total = curriculum.length;
    const completed = curriculum.filter((item) => completedIds.includes(item.id)).length;
    const percent = total ? Math.round((completed / total) * 100) : 0;
    return { total, completed, percent };
  }

  return {
    loadState,
    saveState,
    resetState,
    toggleCompleted,
    computeMetrics
  };
})();
