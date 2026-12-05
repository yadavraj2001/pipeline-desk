export const stages = Object.freeze(['New', 'Contacted', 'Qualified', 'Won', 'Lost']);
export const isOpen = ({stage}) => stage !== 'Won' && stage !== 'Lost';

export function localDay(now = new Date()) {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((n, i) => String(n).padStart(i ? 2 : 4, '0')).join('-');
}

export function isCalendarDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateLead(fields) {
  const name = String(fields.name ?? '').trim();
  const company = String(fields.company ?? '').trim();
  const stage = fields.stage;
  const date = fields.date ?? '';
  const rawValue = String(fields.value ?? '').trim();
  const notes = String(fields.notes ?? '').trim();
  if (!name || name.length > 80) throw new Error('Enter a lead name (1–80 characters).');
  if (!company || company.length > 80) throw new Error('Enter a company (1–80 characters).');
  if (!stages.includes(stage)) throw new Error('Select a valid stage.');
  if (date !== '' && !isCalendarDay(date)) throw new Error('Enter a valid follow-up date.');
  if (!/^\d{1,9}$/.test(rawValue)) throw new Error('Enter a whole-rupee value between ₹0 and ₹999,999,999.');
  if (notes.length > 240) throw new Error('Keep notes to 240 characters.');
  return {name, company, stage, date, value: Number(rawValue), notes};
}

export function filterLeads(leads, {query = '', stage = '', dueOnly = false, today = localDay()} = {}) {
  const q = query.trim().toLocaleLowerCase();
  return leads.filter(lead => (!q || [lead.name, lead.company, lead.notes]
    .some(text => text.toLocaleLowerCase().includes(q)))
    && (!stage || lead.stage === stage)
    && (!dueOnly || (isOpen(lead) && lead.date && lead.date <= today)))
    .sort((a, b) => (a.date || '9999-99-99').localeCompare(b.date || '9999-99-99') || a.name.localeCompare(b.name));
}

export function summarize(leads, today = localDay()) {
  return leads.reduce((totals, lead) => {
    if (isOpen(lead)) {
      totals.open += 1;
      totals.pipelineValue += lead.value;
      if (lead.date && lead.date <= today) totals.due += 1;
    }
    if (lead.stage === 'Won') totals.wonValue += lead.value;
    return totals;
  }, {open: 0, pipelineValue: 0, due: 0, wonValue: 0});
}

export function stageGroups(leads) {
  return stages.map(stage => {
    const group = leads.filter(lead => lead.stage === stage);
    return {stage, leads: group, value: group.reduce((sum, lead) => sum + lead.value, 0)};
  });
}

export function decodeState(raw) {
  const {version, leads} = JSON.parse(raw);
  if (version !== 1 || !Array.isArray(leads)) throw new Error('Unsupported saved data.');
  const seen = new Set();
  return leads.map(lead => {
    if (typeof lead?.id !== 'string' || !lead.id || seen.has(lead.id)) throw new Error('Invalid or duplicate lead ID.');
    seen.add(lead.id);
    return {...validateLead(lead), id: lead.id};
  });
}

export function demoLeads(now = new Date()) {
  const day = offset => {
    const date = new Date(now);
    date.setDate(date.getDate() + offset);
    return localDay(date);
  };
  return [
    {id: 'demo-1', name: 'Annual catalogue trial', company: 'Demo Studio A', stage: 'New', date: day(0), value: 18000, notes: 'Ask what the team wants to test first.'},
    {id: 'demo-2', name: 'Retail onboarding', company: 'Demo Retail B', stage: 'Contacted', date: day(-2), value: 32000, notes: 'Follow up on requested walk-through.'},
    {id: 'demo-3', name: 'Quarterly upgrade', company: 'Demo Systems C', stage: 'Qualified', date: day(3), value: 56000, notes: 'Share timeline and answer rollout questions.'},
    {id: 'demo-4', name: 'Starter subscription', company: 'Demo Services D', stage: 'Won', date: '', value: 24000, notes: 'Send onboarding checklist.'},
    {id: 'demo-5', name: 'Pilot programme', company: 'Demo Works E', stage: 'Lost', date: '', value: 12000, notes: 'Not a priority this quarter.'},
  ];
}
