import {isStateValid} from "./engine.js";

const PROFILE_KEY = "nfc.durak.premium.profile.v1";
const SAVE_KEY = "nfc.durak.premium.active.v1";
const SERIES_KEY = "nfc.durak.premium.series.v1";

const defaults = {
  name:"Spieler",
  games:0,wins:0,losses:0,draws:0,streak:0,bestStreak:0,
  xp:0,careerLevel:1,cardsPlayed:0,tournaments:0,
  tableTheme:"emerald",cardBack:"classic",difficulty:"normal",
  variant:"classic",players:3,mode:"single",
  achievements:[],history:[]
};

function safeRead(key,fallback) {
  try { const value = JSON.parse(localStorage.getItem(key) || "null"); return value == null ? fallback : value; }
  catch (error) { return fallback; }
}

export function loadProfile() {
  const source = safeRead(PROFILE_KEY,{});
  const profile = Object.assign({},defaults,source && typeof source === "object" ? source : {});
  profile.name = String(profile.name || "Spieler").replace(/[<>]/g,"").slice(0,18) || "Spieler";
  ["games","wins","losses","draws","streak","bestStreak","xp","careerLevel","cardsPlayed","tournaments"].forEach(key => profile[key] = Math.max(0,Number(profile[key]) || 0));
  profile.history = Array.isArray(profile.history) ? profile.history.slice(0,20) : [];
  profile.achievements = Array.isArray(profile.achievements) ? profile.achievements.filter(value=>typeof value==="string").slice(0,20) : [];
  if (!["emerald","wine","obsidian"].includes(profile.tableTheme)) profile.tableTheme = "emerald";
  if (!["classic","gold","ruby"].includes(profile.cardBack)) profile.cardBack = "classic";
  if (!["easy","normal","hard"].includes(profile.difficulty)) profile.difficulty = "normal";
  if (!["classic","perevodnoy"].includes(profile.variant)) profile.variant = "classic";
  if (!["single","tournament","career"].includes(profile.mode)) profile.mode = "single";
  profile.players = Math.max(2,Math.min(4,Number(profile.players)||3));
  return profile;
}

export function saveProfile(profile) {
  try { localStorage.setItem(PROFILE_KEY,JSON.stringify(profile)); return true; }
  catch (error) { return false; }
}

export function loadGame() {
  const saved = safeRead(SAVE_KEY,null);
  if (!saved || saved.version !== 1 || !isStateValid(saved.game) || saved.game.done) return null;
  return saved;
}

export function saveGame(game,series) {
  if (!game || game.done) {
    try { localStorage.removeItem(SAVE_KEY); } catch (error) {}
    return;
  }
  try {
    localStorage.setItem(SAVE_KEY,JSON.stringify({version:1,game,series:series || null,savedAt:Date.now()}));
  } catch (error) {}
}

export function clearGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch (error) {}
}

export function loadSeries() { return safeRead(SERIES_KEY,null); }
export function saveSeries(series) {
  try {
    if (series) localStorage.setItem(SERIES_KEY,JSON.stringify(series));
    else localStorage.removeItem(SERIES_KEY);
  } catch (error) {}
}
