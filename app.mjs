import {stages, isOpen, localDay, validateLead, filterLeads, summarize, stageGroups, decodeState, demoLeads} from './pipeline.mjs';

const byId = id => document.getElementById(id);
const storageKey = 'pipeline-desk:v1';
const form = byId('lead-form');
const dialog = byId('editor');
const search = byId('search');
const stageFilter = byId('stage-filter');
const due = byId('due');
const status = byId('status');
let activeId = null;
let returnFocus = null;
let storageBlocked = false;
const persist = data => localStorage.setItem(storageKey, JSON.stringify({version: 1, leads: data}));
let leads;
try {
  const saved = localStorage.getItem(storageKey);
  leads = saved === null ? demoLeads() : decodeState(saved);
  if (saved === null) persist(leads);
} catch {
  leads ??= demoLeads();
  storageBlocked = true;
  status.textContent = 'Saved data could not be opened. Changes will stay in memory; existing browser data is not overwritten.';
}

const money = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0});
const dateLabel = new Intl.DateTimeFormat('en-IN', {dateStyle: 'medium', timeZone: 'UTC'});
const todayLabel = new Intl.DateTimeFormat('en-IN', {dateStyle: 'long'});

function el(tag, content = '', css = '') {
  const node = document.createElement(tag);
  node.textContent = content;
  if (css) node.className = css;
  return node;
}

for (const stage of stages) {
  for (const select of [stageFilter, form.elements.stage]) {
    const option = el('option', stage);
    option.value = stage;
    select.append(option);
  }
}

function makeCard(lead, today) {
  const card = el('article', '', 'lead');
  const heading = el('h4', lead.name);
  const button = el('button', 'Edit', 'edit-button');
  button.type = 'button';
  button.setAttribute('aria-label', 'Edit ' + lead.name);
  button.addEventListener('click', () => openEditor(lead, button));
  card.append(heading, el('p', lead.company, 'company'), el('p', money.format(lead.value), 'lead-value'));
  if (lead.date) {
    let label = 'Follow up ' + dateLabel.format(new Date(lead.date + 'T00:00:00Z'));
    let dateClass = 'date';
    if (isOpen(lead) && lead.date <= today) {
      label = lead.date < today ? 'Overdue · ' + dateLabel.format(new Date(lead.date + 'T00:00:00Z')) : 'Due today';
      dateClass += lead.date < today ? ' overdue' : ' due';
    }
    if (!isOpen(lead)) label = 'Follow-up was ' + dateLabel.format(new Date(lead.date + 'T00:00:00Z'));
    const time = el('time', label, dateClass);
    time.dateTime = lead.date;
    card.append(time);
  }
  if (lead.notes) card.append(el('p', lead.notes, 'notes'));
  card.append(button);
  return card;
}

function render() {
  const today = localDay();
  byId('today').textContent = 'Workspace date: ' + todayLabel.format(new Date());
  const totals = summarize(leads, today);
  byId('metrics').replaceChildren(...[
    ['Open deals', totals.open], ['Follow-ups due', totals.due],
    ['Open pipeline', money.format(totals.pipelineValue)], ['Won value', money.format(totals.wonValue)],
  ].map(([label, value]) => {
    const metric = el('div', '', 'metric');
    metric.append(el('dt', label), el('dd', String(value)));
    return metric;
  }));

  const args = {query: search.value, stage: stageFilter.value, dueOnly: due.getAttribute('aria-pressed') === 'true', today};
  const visible = filterLeads(leads, args);
  byId('match').textContent = visible.length + ' of ' + leads.length + ' leads';
  const empty = byId('empty');
  empty.hidden = visible.length > 0;
  empty.textContent = leads.length ? 'No leads match these filters.' : 'Add your first lead to get started.';
  const groups = stageGroups(visible).filter(group => !args.stage || args.stage === group.stage);
  byId('lanes').replaceChildren(...(visible.length ? groups.map(group => {
    const lane = el('section', '', 'lane');
    lane.dataset.stage = group.stage.toLowerCase();
    const label = el('h3', group.stage);
    label.id = 'lane-' + group.stage.toLowerCase();
    lane.setAttribute('aria-labelledby', label.id);
    const detail = el('p', group.leads.length + ' · ' + money.format(group.value), 'lane-meta');
    lane.append(label, detail, ...(group.leads.length ? group.leads.map(lead => makeCard(lead, today))
      : [el('p', 'No deals here', 'no-deals')]));
    return lane;
  }) : []));
}

function openEditor(lead, opener) {
  activeId = lead?.id ?? null;
  returnFocus = opener;
  form.reset();
  byId('edit-title').textContent = lead ? 'Edit lead' : 'Add lead';
  byId('remove').hidden = !lead;
  byId('error').textContent = '';
  if (lead) for (const key of ['name', 'company', 'stage', 'date', 'value', 'notes']) form.elements[key].value = lead[key];
  dialog.showModal();
  form.elements.name.focus();
}

function save(next, success) {
  leads = next;
  if (!storageBlocked) {
    try { persist(leads); }
    catch { storageBlocked = true; }
  }
  status.textContent = success + (storageBlocked ? ' Session only: browser storage is unavailable.' : '');
  dialog.close();
  render();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  try {
    const fields = validateLead(Object.fromEntries(new FormData(form)));
    const record = {...fields, id: activeId ?? crypto.randomUUID()};
    save(activeId ? leads.map(lead => lead.id === activeId ? record : lead) : [...leads, record],
      activeId ? 'Lead updated.' : 'Lead added.');
  } catch (error) {
    byId('error').textContent = error.message;
  }
});

byId('add').addEventListener('click', event => openEditor(null, event.currentTarget));
byId('remove').addEventListener('click', () => {
  if (activeId && window.confirm('Delete this lead from this browser?')) save(leads.filter(lead => lead.id !== activeId), 'Lead deleted.');
});
for (const id of ['close', 'cancel']) byId(id).addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => (returnFocus?.isConnected ? returnFocus : byId('add')).focus());
search.addEventListener('input', render);
stageFilter.addEventListener('change', render);
due.addEventListener('click', () => {
  due.setAttribute('aria-pressed', String(due.getAttribute('aria-pressed') !== 'true'));
  render();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
render();
