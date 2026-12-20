(function () {
  "use strict";

  const SAVE_KEY = "greatConquerorWorldV1";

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
    {id:"italy",name:"إيطاليا",continent:"europe",owner:"rome",capital:true,terrain:"سهول",gold:30,food:50,wood:20,stone:35},
    {id:"gaul",name:"بلاد الغال",continent:"europe",owner:"rome",terrain:"غابات",gold:15,food:35,wood:50,stone:15},
    {id:"iberia",name:"إيبيريا",continent:"europe",owner:"rome",terrain:"جبال",gold:35,food:25,wood:15,stone:45},
    {id:"greece",name:"اليونان",continent:"europe",owner:"greece",capital:true,terrain:"جبال",gold:25,food:30,wood:15,stone:45},
    {id:"anatolia",name:"الأناضول",continent:"asia",owner:"greece",terrain:"سهول",gold:30,food:35,wood:25,stone:30},
    {id:"persia",name:"فارس",continent:"asia",owner:"persia",capital:true,terrain:"جبال",gold:55,food:25,wood:15,stone:40},
    {id:"mesopotamia",name:"بلاد الرافدين",continent:"asia",owner:"persia",terrain:"سهول",gold:25,food:60,wood:15,stone:20},
    {id:"egypt",name:"وادي النيل",continent:"africa",owner:"egypt",capital:true,terrain:"نهر",gold:30,food:70,wood:15,stone:25},
    {id:"libya",name:"ليبيا",continent:"africa",owner:"egypt",terrain:"صحراء",gold:40,food:10,wood:5,stone:30},
    {id:"carthage",name:"قرطاج",continent:"africa",owner:"carthage",capital:true,terrain:"ساحل",gold:45,food:35,wood:20,stone:25},
    {id:"maghreb",name:"المغرب",continent:"africa",owner:"carthage",terrain:"سهول",gold:25,food:35,wood:30,stone:20},
    {id:"indus",name:"وادي السند",continent:"asia",owner:"india",capital:true,terrain:"نهر",gold:30,food:65,wood:25,stone:20},
    {id:"ganges",name:"سهل الغانج",continent:"asia",owner:"india",terrain:"سهول",gold:20,food:75,wood:25,stone:15},
    {id:"china",name:"شمال الصين",continent:"asia",owner:"china",capital:true,terrain:"سهول",gold:35,food:65,wood:35,stone:25}
  ];

  const initialState = {
    version:1,
    turn:1,
    playerNation:"rome",
    selectedRegion:"italy",
    resources:{gold:500,food:300,wood:200,stone:150},
    armies:{rome:100,greece:80,persia:120,egypt:90,carthage:75,india:100,china:130},
    cities:{rome:1,greece:1,persia:1,egypt:1,carthage:1,india:1,china:1},
    nations:nations,
    regions:regions,
    history:["بدأت الحملة الإمبراطورية."]
  };

  const copy = value => JSON.parse(JSON.stringify(value));

  function load() {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        if (data.version === 1 && Array.isArray(data.regions)) return data;
      }
    } catch (e) {
      console.warn("تعذر تحميل الحفظ", e);
    }
    return copy(initialState);
  }

  let state = load();

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      console.warn("تعذر الحفظ", e);
      return false;
    }
  }

  function log(message) {
    state.history.unshift("الدور " + state.turn + ": " + message);
    state.history = state.history.slice(0,30);
    save();
  }

  function owned(id) {
    return state.regions.filter(r => r.owner === id);
  }

  function getRegion(id) {
    return state.regions.find(r => r.id === id) || null;
  }

  function recruit(amount) {
    amount = Math.max(1,Math.floor(Number(amount)||0));
    if (state.resources.gold < amount*2 || state.resources.food < amount)
      return {ok:false,message:"الموارد غير كافية."};
    state.resources.gold -= amount*2;
    state.resources.food -= amount;
    state.armies[state.playerNation] += amount;
    log("تم تجنيد " + amount + " جندي.");
    return {ok:true,message:"تم التجنيد بنجاح."};
  }

  function buildCity(regionId) {
    const region = state.regions.find(r => r.id === regionId);
    if (!region || region.owner !== state.playerNation)
      return {ok:false,message:"هذه المنطقة ليست تحت سيطرتك."};
    if (state.resources.gold<150 || state.resources.wood<100 || state.resources.stone<80)
      return {ok:false,message:"الموارد غير كافية لبناء مدينة."};
    state.resources.gold-=150;
    state.resources.wood-=100;
    state.resources.stone-=80;
    state.cities[state.playerNation]++;
    log("تم تأسيس مدينة في " + region.name + ".");
    return {ok:true,message:"تم بناء المدينة."};
  }

  function collectIncome() {
    owned(state.playerNation).forEach(r => {
      for (const key of ["gold","food","wood","stone"])
        state.resources[key] += r[key] || 0;
    });
    save();
    return copy(state.resources);
  }

  function endTurn() {
    state.turn++;
    collectIncome();
    state.nations.filter(n => n.ai).forEach(n => {
      if (Math.random()>0.5) state.armies[n.id]=(state.armies[n.id]||0)+5;
    });
    log("بدأ دور جديد وتحركت الإمبراطوريات المنافسة.");
    return copy(state);
  }

  function selectNation(id) {
    if (!state.nations.some(n => n.id === id)) return false;
    state.playerNation=id;
    const first=owned(id)[0];
    if (first) state.selectedRegion=first.id;
    log("تم اختيار " + state.nations.find(n=>n.id===id).name + ".");
    return true;
  }

  function selectRegion(id) {
    if (!state.regions.some(r=>r.id===id)) return false;
    state.selectedRegion=id;
    save();
    return true;
  }

  window.GCGame = {
    getState:() => copy(state),
    getContinents:() => copy(continents),
    getNations:() => copy(state.nations),
    getRegions:() => copy(state.regions),
    getRegion,
    getOwnedRegions:owned,
    selectNation,
    selectRegion,
    recruit,
    buildCity,
    collectIncome,
    endTurn,
    save
  };

  save();
})();
