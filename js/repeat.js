// Repeating tasks. Each copy is an ordinary task. Copies are made ahead of time (here, and by the
// server's advance_repeats() in schema.sql, which follows the same rules), so reminders for
// future copies are sent even when no device has the app open.
import * as store from './store.js';

export const RULE_FIELDS = ['repeat_every', 'repeat_unit', 'repeat_count', 'repeat_until', 'repeat_pile', 'repeat_show', 'repeat_tz'];
const AHEAD_MS = 60 * 864e5; // make copies up to 60 days ahead…
const MIN_OPEN = 2;          // …but always at least two upcoming ones
const MAX_OPEN = 60;         // and never more than 60 (an hourly task fills that in 2.5 days)
const MAX_STEPS = 100;       // copies made per run and series

const pad = (n) => String(n).padStart(2, '0');
const localDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const isRepeating = (t) => Boolean(t && t.series_id && t.repeat_unit && t.repeat_every);
export const deviceTimeZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; } };

// Copy number j of a series always gets this id.
export const copyId = (seriesId, j) => seriesId.slice(0, 24) + j.toString(16).padStart(12, '0');

// Deadline of copy number j, counted from the series' starting copy so months don't drift
// (a series starting on 31 Jan falls on 28 Feb, then 31 Mar).
export function seriesDue(t, j) {
  const k = (j - t.series_base) * t.repeat_every;
  const s = new Date(t.series_start);
  if (t.repeat_unit === 'hour') return new Date(s.getTime() + k * 36e5);
  const [y, m, d, H, M, S, ms] = [s.getFullYear(), s.getMonth(), s.getDate(), s.getHours(), s.getMinutes(), s.getSeconds(), s.getMilliseconds()];
  if (t.repeat_unit === 'day') return new Date(y, m, d + k, H, M, S, ms);
  if (t.repeat_unit === 'week') return new Date(y, m, d + 7 * k, H, M, S, ms);
  const last = new Date(y, m + k + 1, 0).getDate();
  return new Date(y, m + k, Math.min(d, last), H, M, S, ms);
}

export const allowed = (t, j, due) =>
  (t.repeat_count == null || j < t.repeat_count) && (!t.repeat_until || localDate(due) <= t.repeat_until);

export const seriesCopies = (sid) =>
  [...store.state.tasks.values()].filter((t) => t.series_id === sid).sort((a, b) => a.series_index - b.series_index);

const shiftReminders = (reminders, ms) =>
  (reminders || []).map((r) => (r.at ? { ...r, at: new Date(Date.parse(r.at) + ms).toISOString() } : { ...r }));

function cloneFrom(src, j, due) {
  return {
    id: copyId(src.series_id, j),
    title: src.title, notes: src.notes, priority: src.priority,
    due_at: due.toISOString(), due_all_day: src.due_all_day,
    reminders: shiftReminders(src.reminders, due.getTime() - Date.parse(src.due_at)),
    category_ids: [...(src.category_ids || [])],
    subtasks: (src.subtasks || []).map((s) => ({ ...s, done: false })),
    series_id: src.series_id, series_index: j, series_start: src.series_start, series_base: src.series_base,
    ...Object.fromEntries(RULE_FIELDS.map((f) => [f, src[f]])),
  };
}

// Makes the copies that are due to exist and, when missed copies shouldn't pile up, removes all
// but the newest missed one. Returns how many copies it made.
export function advance(now = Date.now()) {
  const groups = new Map();
  for (const t of store.state.tasks.values()) {
    if (!t.series_id) continue;
    if (!groups.has(t.series_id)) groups.set(t.series_id, []);
    groups.get(t.series_id).push(t);
  }
  let made = 0;
  for (const [sid, copies] of groups) {
    const src = copies.reduce((a, b) => (b.series_index > a.series_index ? b : a));
    if (!isRepeating(src) || !src.due_at || !src.series_start) continue;
    let open = copies.filter((c) => !c.deleted && c.status !== 'completed' && c.due_at && Date.parse(c.due_at) > now).length;
    let steps = 0;
    for (let j = src.series_index + 1, guard = 0; guard < 20000; j++, guard++) {
      const due = seriesDue(src, j);
      const at = due.getTime();
      if (!allowed(src, j, due)) break;
      if (at > now + AHEAD_MS && open >= MIN_OPEN) break;
      if (at > now && open >= MAX_OPEN) break;
      if (steps >= MAX_STEPS) break;
      if (!src.repeat_pile && at <= now) {
        const next = seriesDue(src, j + 1);
        if (next.getTime() <= now && allowed(src, j + 1, next)) continue; // replaced by a later missed copy
      }
      if (!store.get('tasks', copyId(sid, j))) { store.create('tasks', cloneFrom(src, j, due)); made++; }
      if (at > now) open++;
      steps++;
    }
    if (!src.repeat_pile) {
      const missed = seriesCopies(sid).filter((c) => !c.deleted && c.status !== 'completed' && c.due_at && Date.parse(c.due_at) <= now);
      missed.slice(0, -1).forEach((c) => store.remove('tasks', c.id));
    }
  }
  return made;
}

// Ids of upcoming copies to keep out of the lists: for series set to show the next two, every
// unfinished upcoming copy after the first two.
export function hiddenIds(now = Date.now()) {
  const groups = new Map();
  for (const t of store.state.tasks.values()) {
    if (!t.series_id || t.deleted || t.status === 'completed' || !t.due_at || Date.parse(t.due_at) <= now) continue;
    if (!groups.has(t.series_id)) groups.set(t.series_id, []);
    groups.get(t.series_id).push(t);
  }
  const hide = new Set();
  for (const list of groups.values()) {
    if ((list[0].repeat_show || 'two') === 'all') continue;
    list.sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at)).slice(MIN_OPEN).forEach((t) => hide.add(t.id));
  }
  return hide;
}

const later = (row) => seriesCopies(row.series_id).filter((c) => c.series_index > row.series_index && !c.deleted);
export const followingCopies = (row) => (row.series_id ? later(row) : []);

// Moves the following copies onto the series' dates (after the rule or a deadline changed),
// and removes unfinished ones that now fall outside the series.
function redateFollowing(row) {
  for (const c of later(row)) {
    const due = seriesDue(row, c.series_index);
    if (!allowed(row, c.series_index, due)) { if (c.status !== 'completed') store.remove('tasks', c.id); continue; }
    const shift = due.getTime() - Date.parse(c.due_at);
    if (!shift && c.due_all_day === row.due_all_day) continue;
    c.due_at = due.toISOString();
    c.due_all_day = row.due_all_day;
    c.reminders = shiftReminders(c.reminders, shift);
    store.save('tasks', c);
  }
}
function trimFollowing(row) {
  for (const c of later(row)) {
    if (!allowed(row, c.series_index, new Date(c.due_at)) && c.status !== 'completed') store.remove('tasks', c.id);
  }
}

// Changes the repeat rule. The rule belongs to the whole series; when the interval changes,
// the series is counted again from this copy, and the following copies move to match.
// `save` stores the row itself (it may be the not-yet-created task in the new-task form).
export function setRule(row, patch, save) {
  const rebase = 'repeat_every' in patch || 'repeat_unit' in patch || !row.series_start;
  Object.assign(row, patch);
  row.series_id ??= row.id;
  row.repeat_tz ??= deviceTimeZone();
  if (rebase) { row.series_start = row.due_at; row.series_base = row.series_index; }
  save(row);
  if (!store.get('tasks', row.id)) return; // new-task form: nothing else exists yet
  for (const c of seriesCopies(row.series_id)) {
    if (c === row) continue;
    RULE_FIELDS.forEach((f) => (c[f] = row[f]));
    c.series_start = row.series_start;
    c.series_base = row.series_base;
    store.save('tasks', c);
  }
  if (rebase) redateFollowing(row); else trimFollowing(row);
}

// "Does not repeat": the series ends here. Unfinished later copies are removed.
export function stopRule(row, save) {
  const empty = Object.fromEntries(RULE_FIELDS.map((f) => [f, null]));
  Object.assign(row, empty, { repeat_pile: true, repeat_show: 'two' });
  save(row);
  if (!row.series_id || !store.get('tasks', row.id)) return;
  for (const c of seriesCopies(row.series_id)) {
    if (c === row) continue;
    if (c.series_index > row.series_index && !c.deleted && c.status !== 'completed') { store.remove('tasks', c.id); continue; }
    Object.assign(c, empty, { repeat_pile: true, repeat_show: 'two' });
    store.save('tasks', c);
  }
}

// After editing one copy: carry the changed fields over to every following copy.
export const SERIES_FIELDS = ['title', 'notes', 'priority', 'category_ids', 'subtasks', 'reminders', 'due'];
export function applyToFollowing(row, changed) {
  if (changed.includes('due')) {
    // Count the series again from this copy's new deadline.
    for (const c of seriesCopies(row.series_id)) { c.series_start = row.due_at; c.series_base = row.series_index; if (c !== row) store.save('tasks', c); }
    row.series_start = row.due_at; row.series_base = row.series_index;
    store.save('tasks', row);
    redateFollowing(row);
  }
  for (const c of later(row)) {
    if (changed.includes('title')) c.title = row.title;
    if (changed.includes('notes')) c.notes = row.notes;
    if (changed.includes('priority')) c.priority = row.priority;
    if (changed.includes('category_ids')) c.category_ids = [...row.category_ids];
    if (changed.includes('subtasks')) c.subtasks = row.subtasks.map((s) => ({ ...s, done: false }));
    if (changed.includes('reminders')) c.reminders = shiftReminders(row.reminders, Date.parse(c.due_at) - Date.parse(row.due_at));
    store.save('tasks', c);
  }
}

// Deletes this copy and every following one, and ends the series before this copy.
export function deleteFollowing(row) {
  const gone = [row, ...later(row)];
  const all = seriesCopies(row.series_id);
  const before = all.map((c) => ({ ...c }));
  // Every copy gets the shortened rule, including deleted ones: new copies are made from the newest.
  for (const c of all) {
    if (gone.includes(c)) c.deleted = true;
    if (row.series_index === 0) { RULE_FIELDS.forEach((f) => (c[f] = null)); c.repeat_pile = true; c.repeat_show = 'two'; }
    else { c.repeat_count = row.series_index; c.repeat_until = null; }
    store.save('tasks', c);
  }
  // Undo puts everything back as it was.
  return () => before.forEach((b) => { const c = store.get('tasks', b.id); if (c) { Object.assign(c, b); store.save('tasks', c); } });
}
