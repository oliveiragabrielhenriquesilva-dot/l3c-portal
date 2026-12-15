// Os tempos históricos são armazenados em segundos; a API também pode devolver MIN formatado.
function validNumber(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function boxscoreMinutes(row = {}) {
  const seconds = validNumber(row.minutesSeconds);
  if (seconds !== null) {
    const total = Math.floor(seconds);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }
  const old = row.minutes;
  if (typeof old === 'string' && /^\d+:[0-5]\d$/.test(old.trim())) return old.trim();
  const numeric = validNumber(old);
  // Mantém a unidade do campo legado, sem presumir que um número represente segundos.
  return numeric === null ? '—' : numeric === 0 ? '0:00' : String(old).trim();
}

function key(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function playerKeys(row) {
  return [row.player?.slug, row.player?.name, row.athleteName].map(key).filter(Boolean);
}

function identitiesMatch(a, b) {
  if (!a.side || a.side !== b.side) return false;
  // IDs do atleta, quando disponíveis em ambas as fontes, têm prioridade.
  if (a.wordpressAthleteId != null && b.wordpressAthleteId != null) {
    return String(a.wordpressAthleteId) === String(b.wordpressAthleteId);
  }
  const wanted = playerKeys(a);
  return wanted.length > 0 && playerKeys(b).some(k => wanted.includes(k));
}

// Recupera somente minutos ausentes de uma partida histórica já identificada.
// Não substitui zeros válidos nem outras estatísticas retornadas pela API.
export function preserveHistoricalMinutes(primaryRows, historicalRows) {
  const history = Array.isArray(historicalRows) ? historicalRows : [];
  if (!Array.isArray(primaryRows) || !primaryRows.length) return history;
  if (!history.length) return primaryRows;
  return primaryRows.map(row => {
    if (boxscoreMinutes(row) !== '—') return row;
    const candidates = history.filter(h => identitiesMatch(row, h));
    if (candidates.length !== 1) return row;
    const seconds = validNumber(candidates[0].minutesSeconds);
    if (seconds !== null) return { ...row, minutesSeconds: seconds };
    const legacy = candidates[0].minutes;
    return boxscoreMinutes({ minutes: legacy }) !== '—' ? { ...row, minutes: legacy } : row;
  });
}
