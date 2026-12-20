(function () {
  "use strict";

  const SAVE_KEY = "greatConquerorWorldV2";
  const OLD_KEY = "greatConquerorWorldV1";

  const continents = [
    {id:"europe",name:"أوروبا"},
    {id:"asia",name:"آسيا"},
    {id:"africa",name:"أفريقيا"},
    {id:"america",name:"الأمريكتان"}
  ];

  const nations = [
    {id:"rome",name:"الإمبراطورية الرومانية",capital:"روما",continent:"europe",ai:false},
    {id:"greece",name:"الممالك اليونانية",capital:"أثينا",continent:"europe",ai:true},
    {id:"persia",name:"الإمبراطورية الفارسية",capital:"برسبوليس",continent:"asia",ai:true},
    {id:"egypt",name:"مصر",capital:"الإسكندرية",continent:"africa",ai:true},
    {id:"carthage",name:"قرطاج",capital:"قرطاج",continent:"africa",ai:true},
    {id:"india",name:"الممالك الهندية",capital:"باتاليبوترا",continent:"asia",ai:true},
    {id:"china",name:"الإمبراطورية الصينية",capital:"تشانغآن",continent:"asia",ai:true}
  ];

  const regions = [
    {id:"italy",name:"إيطاليا",continent:"europe",owner:"rome",capital:true,terrain:"سهول",gold:30,food:50,wood:20,stone:35,neighbors:["gaul","iberia","greece"]},
    {id:"gaul",name:"بلاد الغال",continent:"europe",owner:"rome",terrain:"غابات",gold:15,food:35,wood:50,stone:15,neighbors:["italy","iberia"]},
    {id:"iberia",name:"إيبيريا",continent:"europe",owner:"rome",terrain:"جبال",gold:35,food:25,wood:15,stone:45,neighbors:["italy","gaul","carthage"]},
    {id:"greece",name:"اليونان",continent:"europe",owner:"greece",capital:true,terrain:"جبال",gold:25,food:30,wood:15,stone:45,neighbors:["italy","anatolia"]},
    {id:"anatolia",name:"الأناضول",continent:"asia",owner:"greece",terrain:"سهول",gold:30,food:35,wood:25,stone:30,neighbors:["greece","persia","mesopotamia"]},
    {id:"persia",name:"فارس",continent:"asia",owner:"persia",capital:true,terrain:"جبال",gold:55,food:25,wood:15,stone:40,neighbors:["anatolia","mesopotamia","indus"]},
    {id:"mesopotamia",name:"بلاد الرافدين",continent:"asia",owner:"persia",terrain:"سهول",gold:25,food:60,wood:15,stone:20,neighbors:["anatolia","persia","egypt"]},
    {id:"egypt",name:"وادي النيل",continent:"africa",owner:"egypt",capital:true,terrain:"نهر",gold:30,food:70,wood:15,stone:25,neighbors:["mesopotamia","libya","carthage"]},
    {id:"libya",name:"ليبيا",continent:"africa",owner:"egypt",terrain:"صحراء",gold:40,food:10,wood:5,stone:30,neighbors:["egypt","carthage"]},
    {id:"carthage",name:"قرطاج",continent:"africa",owner:"carthage",capital:true,terrain:"ساحل",gold:45,food:35,wood:20,stone:25,neighbors:["libya","iberia","maghreb","egypt"]},
    {id:"maghreb",name:"المغرب",continent:"africa",owner:"carthage",terrain:"سهول",gold:25,food:35,wood:30,stone:20,neighbors:["carthage"]},
    {id:"indus",name:"وادي السند",continent:"asia",owner:"india",capital:true,terrain:"نهر",gold:30,food:65,wood:25,stone:20,neighbors:["persia","ganges"]},
    {id:"ganges",name:"سهل الغانج",continent:"asia",owner:"india",terrain:"سهول",gold:20,food:75,wood:25,stone:15,neighbors:["indus","china"]},
    {id:"china",name:"شمال الصين",continent:"asia",owner:"china",capital:true,terrain:"سهول",gold:35,food:65,wood:35,stone:25,neighbors:["ganges"]}
  ];

  const initialResources = {
    gold:500, food:300, wood:200, stone:150
  };

  const initialArmies = {
    rome:100,greece:80,persia:120,egypt:90,
    carthage:75,india:100,china:130
  };

  const initialCities = {
    rome:1,greece:1,persia:1,egypt:1,
    carthage:1,india:1,china:1
  };

  const copy = value => JSON.parse(JSON.stringify(value));

  function createInitialState() {
    const economies = {};
    nations.forEach(n => {
      economies[n.id] = {
        resources:copy(initialResources),
        population:10000,
        taxRate:10
      };
    });

    return {
      version:2,
      turn:1,
      playerNation:"rome",
      selectedRegion:"italy",
      resources:copy(initialResources),
      economies,
      armies:copy(initialArmies),
      cities:copy(initialCities),
      nations:copy(nations),
      regions:copy(regions),
      history:["بدأت الحملة الإمبراطورية."],
      lastBattle:null
    };
  }

  function normalizeState(data) {
    const base = createInitialState();
    const state = Object.assign(base,data);

    state.version = 2;
    state.economies = state.economies || {};

    nations.forEach(n => {
      if (!state.economies[n.id]) {
        state.economies[n.id] = {
          resources:copy(initialResources),
          population:10000,
          taxRate:10
        };
      }

      const economy = state.economies[n.id];
      economy.resources = Object.assign(
        copy(initialResources),
        economy.resources || {}
      );
      economy.population = Number(economy.population) || 10000;
      economy.taxRate = Number(economy.taxRate) || 10;
    });

    state.armies = Object.assign(copy(initialArmies),state.armies || {});
    state.cities = Object.assign(copy(initialCities),state.cities || {});
    state.nations = copy(nations);
    state.regions = (state.regions || copy(regions)).map(region => {
      const original = regions.find(r => r.id === region.id);
      return Object.assign({},original || {},region,{
        neighbors:(original || region).neighbors || []
      });
    });

    if (!state.economies[state.playerNation]) {
      state.playerNation = "rome";
    }

    state.resources = state.economies[state.playerNation].resources;
    state.history = Array.isArray(state.history) ? state.history : [];
    return state;
  }

  function load() {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) return normalizeState(JSON.parse(saved));

      const oldSaved = localStorage.getItem(OLD_KEY);
      if (oldSaved) {
        const old = JSON.parse(oldSaved);
        const migrated = normalizeState(old);
        if (old.resources) {
          migrated.economies[migrated.playerNation].resources =
            Object.assign(
              migrated.economies[migrated.playerNation].resources,
              old.resources
            );
        }
        return migrated;
      }
    } catch (e) {
      console.warn("تعذر تحميل الحفظ السابق",e);
    }
    return createInitialState();
  }

  let state = load();

  function currentEconomy() {
    return state.economies[state.playerNation];
  }

  function syncResources() {
    state.resources = currentEconomy().resources;
  }

  function save() {
    try {
      syncResources();
      localStorage.setItem(SAVE_KEY,JSON.stringify(state));
      return true;
    } catch (e) {
      console.warn("تعذر حفظ اللعبة",e);
      return false;
    }
  }

  function log(message) {
    state.history.unshift("الدور " + state.turn + ": " + message);
    state.history = state.history.slice(0,40);
    save();
  }

  function owned(id) {
    return state.regions.filter(r => r.owner === id);
  }

  function getRegion(id) {
    return state.regions.find(r => r.id === id) || null;
  }

  function getIncome(nationId) {
    const income = {gold:0,food:0,wood:0,stone:0};
    owned(nationId).forEach(region => {
      ["gold","food","wood","stone"].forEach(key => {
        income[key] += Number(region[key]) || 0;
      });
    });
    return income;
  }

  function collectForNation(nationId) {
    const economy = state.economies[nationId];
    if (!economy) return;

    const income = getIncome(nationId);
    const cityCount = state.cities[nationId] || 0;
    const population = economy.population || 0;

    economy.resources.gold += income.gold + cityCount * 8;
    economy.resources.food += income.food;
    economy.resources.wood += income.wood;
    economy.resources.stone += income.stone;

    economy.resources.gold += Math.floor(population * economy.taxRate / 1000);

    const foodCost = Math.ceil((state.armies[nationId] || 0) * 0.15);
    economy.resources.food -= foodCost;

    economy.population += Math.max(
      0,
      Math.floor((income.food - foodCost) / 10)
    );

    if (economy.resources.food < 0) {
      economy.resources.food = 0;
      economy.population = Math.max(
        1000,
        economy.population - 100
      );
    }
  }

  function recruit(amount) {
    amount = Math.max(1,Math.floor(Number(amount) || 0));
    const economy = currentEconomy();
    const costGold = amount * 2;
    const costFood = amount;

    if (economy.resources.gold < costGold ||
        economy.resources.food < costFood) {
      return {ok:false,message:"الموارد غير كافية للتجنيد."};
    }

    economy.resources.gold -= costGold;
    economy.resources.food -= costFood;
    state.armies[state.playerNation] =
      (state.armies[state.playerNation] || 0) + amount;

    log("تم تجنيد " + amount + " جندي.");
    return {ok:true,message:"تم تجنيد " + amount + " جندي بنجاح."};
  }

  function buildCity(regionId) {
    const region = getRegion(regionId);
    const economy = currentEconomy();

    if (!region || region.owner !== state.playerNation) {
      return {ok:false,message:"هذه المنطقة ليست تحت سيطرتك."};
    }

    if (economy.resources.gold < 150 ||
        economy.resources.wood < 100 ||
        economy.resources.stone < 80) {
      return {ok:false,message:"الموارد غير كافية لبناء مدينة."};
    }

    economy.resources.gold -= 150;
    economy.resources.wood -= 100;
    economy.resources.stone -= 80;

    state.cities[state.playerNation] =
      (state.cities[state.playerNation] || 0) + 1;

    region.cityLevel = (region.cityLevel || 0) + 1;
    log("تم تأسيس مدينة في " + region.name + ".");
    return {ok:true,message:"تم بناء المدينة بنجاح."};
  }

  function collectIncome() {
    collectForNation(state.playerNation);
    save();
    return copy(currentEconomy().resources);
  }

  function attackRegion(regionId,soldiers) {
    const target = getRegion(regionId);
    const attacker = state.playerNation;

    if (!target) {
      return {ok:false,message:"الإقليم غير موجود."};
    }

    if (target.owner === attacker) {
      return {ok:false,message:"هذا الإقليم تحت سيطرتك بالفعل."};
    }

    const connected = owned(attacker).some(region =>
      (region.neighbors || []).includes(regionId)
    );

    if (!connected) {
      return {ok:false,message:"يجب أن يكون الإقليم مجاوراً لأراضيك."};
    }

    soldiers = Math.floor(Number(soldiers) || 0);
    const available = state.armies[attacker] || 0;

    if (soldiers < 10 || soldiers > available) {
      return {ok:false,message:"عدد الجنود المهاجمين غير صالح."};
    }

    const defender = target.owner;
    const defense = Math.max(10,Math.floor(
      (state.armies[defender] || 0) /
      Math.max(1,owned(defender).length)
    ));

    const terrainBonus = target.terrain === "جبال" ? 1.35 :
      target.terrain === "نهر" ? 1.2 :
      target.terrain === "غابات" ? 1.15 : 1;

    const attackPower = soldiers * (0.85 + Math.random() * 0.3);
    const defensePower = defense * terrainBonus *
      (0.85 + Math.random() * 0.3);

    state.armies[attacker] -= soldiers;

    if (attackPower > defensePower) {
      const survivors = Math.max(
        5,
        Math.floor(soldiers * (0.45 + Math.random() * 0.3))
      );

      state.armies[attacker] += survivors;

      if (target.cityLevel) {
        state.cities[defender] = Math.max(
          0,(state.cities[defender] || 0) - target.cityLevel
        );
        state.cities[attacker] =
          (state.cities[attacker] || 0) + target.cityLevel;
      }

      target.owner = attacker;
      target.capital = false;
      state.lastBattle = {
        attacker,defender,region:regionId,result:"victory",
        survivors
      };

      log("انتصر جيشك واحتل إقليم " + target.name + ".");
      return {
        ok:true,
        victory:true,
        message:"انتصرت! أصبح إقليم " + target.name + " تحت سيطرتك."
      };
    }

    const survivors = Math.floor(soldiers * 0.2);
    state.armies[attacker] += survivors;

    state.lastBattle = {
      attacker,defender,region:regionId,result:"defeat",survivors
    };

    log("فشل الهجوم على إقليم " + target.name + ".");
    return {
      ok:true,
      victory:false,
      message:"خسر جيشك المعركة ولم يتم احتلال الإقليم."
    };
  }

  function aiTurn(nation) {
    const id = nation.id;
    const economy = state.economies[id];
    if (!economy) return;

    collectForNation(id);

    if (economy.resources.gold >= 100 &&
        economy.resources.food >= 50 &&
        Math.random() > 0.35) {
      economy.resources.gold -= 60;
      economy.resources.food -= 30;
      state.armies[id] = (state.armies[id] || 0) + 30;
    }

    if (economy.resources.gold >= 150 &&
        economy.resources.wood >= 100 &&
        economy.resources.stone >= 80 &&
        owned(id).length > 0 &&
        Math.random() > 0.75) {
      economy.resources.gold -= 150;
      economy.resources.wood -= 100;
      economy.resources.stone -= 80;
      state.cities[id] = (state.cities[id] || 0) + 1;
    }

    if (Math.random() > 0.75) {
      const possible = state.regions.filter(region =>
        region.owner !== id &&
        owned(id).some(own =>
          (own.neighbors || []).includes(region.id)
        )
      );

      if (possible.length) {
        const target = possible[
          Math.floor(Math.random() * possible.length)
        ];
        const available = state.armies[id] || 0;
        const force = Math.floor(available * 0.25);

        if (force >= 10) {
          const defense = Math.max(10,Math.floor(
            (state.armies[target.owner] || 0) /
            Math.max(1,owned(target.owner).length)
          ));

          if (force > defense * 1.2) {
            state.armies[id] -= force;
            state.armies[id] += Math.floor(force * 0.55);
            target.owner = id;
            target.capital = false;
            log(nation.name + " احتلت " + target.name + ".");
          }
        }
      }
    }
  }

  function endTurn() {
    state.turn++;

    nations.filter(n => n.ai).forEach(aiTurn);

    collectForNation(state.playerNation);
    syncResources();

    log("بدأ دور جديد. تم تحديث الاقتصاد وتحركات الإمبراطوريات.");
    return copy(state);
  }

  function selectNation(id) {
    if (!state.nations.some(n => n.id === id)) return false;

    state.playerNation = id;
    const first = owned(id)[0];

    if (first) state.selectedRegion = first.id;
    syncResources();

    log("تم اختيار " + state.nations.find(n => n.id === id).name + ".");
    return true;
  }

  function selectRegion(id) {
    if (!getRegion(id)) return false;
    state.selectedRegion = id;
    save();
    return true;
  }

  window.GCGame = {
    getState:() => {
      syncResources();
      return copy(state);
    },
    getContinents:() => copy(continents),
    getNations:() => copy(state.nations),
    getRegions:() => copy(state.regions),
    getRegion,
    getOwnedRegions:id => copy(owned(id || state.playerNation)),
    getIncome,
    selectNation,
    selectRegion,
    recruit,
    buildCity,
    collectIncome,
    attackRegion,
    endTurn,
    save
  };

  save();
})();
