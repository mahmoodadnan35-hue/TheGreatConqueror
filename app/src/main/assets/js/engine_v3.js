(function () {
  "use strict";

  if (!window.GCWorldData || !Array.isArray(window.GCWorldData.nations)) {
    throw new Error("قاعدة الدول غير محمّلة. حمّل world-data.js أولاً.");
  }

  const SAVE_KEY = "greatConquerorWorldV3";
  const countries = window.GCWorldData.nations;

  const copy = value => JSON.parse(JSON.stringify(value));

  function createInitialState() {
    const nations = {};
    countries.forEach(country => {
      nations[country.id] = {
        id: country.id,
        name: country.name,
        nameEn: country.nameEn,
        capital: country.capital,
        continent: country.continent,
        owner: country.id,
        population: 0,
        army: 0,
        cities: [],
        resources: {
          gold: 0,
          food: 0,
          wood: 0,
          stone: 0
        },
        development: {
          economy: 1,
          technology: 1,
          infrastructure: 1,
          military: 1
        },
        isAI: true
      };
    });

    return {
      version: 3,
      turn: 1,
      playerNation: null,
      nations,
      regions: [],
      history: ["تأسس عالم البطل الفاتح."],
      lastBattle: null
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        if (data.version === 3 && data.nations) return data;
      }
    } catch (error) {
      console.warn("تعذر تحميل حفظ V3:", error);
    }
    return createInitialState();
  }

  let state = loadState();

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("تعذر حفظ عالم V3:", error);
      return false;
    }
  }

  function selectNation(id) {
    if (!state.nations[id]) {
      return { ok: false, message: "الدولة غير موجودة." };
    }

    state.playerNation = id;

    Object.values(state.nations).forEach(nation => {
      nation.isAI = nation.id !== id;
    });

    state.history.unshift(
      "اختيرت " + state.nations[id].name + " لقيادة الحملة."
    );

    save();

    return {
      ok: true,
      message: "أصبحت قائداً لدولة " + state.nations[id].name + "."
    };
  }

  function getNation(id) {
    return state.nations[id] ? copy(state.nations[id]) : null;
  }

  function getNations() {
    return copy(Object.values(state.nations));
  }

  function getState() {
    return copy(state);
  }

  function getRegions() {
    return copy(state.regions);
  }

  function addHistory(message) {
    state.history.unshift("الدور " + state.turn + ": " + message);
    state.history = state.history.slice(0, 100);
    save();
  }

  function endTurn() {
    state.turn++;
    addHistory("بدأ دور جديد.");
    return getState();
  }

  window.GCGameV3 = {
    version: 3,
    getState,
    getNations,
    getNation,
    getRegions,
    selectNation,
    endTurn,
    addHistory,
    save
  };

  save();
})();
