const SAVE_KEY = 'nfcArcadeTavlaSaveV1';
const STATS_KEY = 'nfcArcadeTavlaStatsV1';
const HISTORY_KEY = 'nfcArcadeTavlaHistoryV1';

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

export function loadGame() {
  const data = read(SAVE_KEY, null);
  if (!data || data.version !== 1 || !data.state || !Array.isArray(data.state.points) ||
      data.state.points.length !== 24) return null;
  return data;
}
export function saveGame(data) {
  return write(SAVE_KEY, { ...data, version: 1, savedAt: Date.now() });
}
export function clearGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch {}
}
export function loadStats() {
  const value = read(STATS_KEY, { wins: 0, losses: 0 });
  return value && Number.isFinite(value.wins) && Number.isFinite(value.losses)
    ? value : { wins: 0, losses: 0 };
}
export function saveStats(stats) { return write(STATS_KEY, stats); }
export function loadHistory() {
  const value = read(HISTORY_KEY, []);
  return Array.isArray(value) ? value.slice(0, 20) : [];
}
export function addHistory(entry) {
  const history = [entry, ...loadHistory()].slice(0, 20);
  write(HISTORY_KEY, history);
}
