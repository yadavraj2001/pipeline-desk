import test from 'node:test';
import assert from 'node:assert/strict';
import {stages, isCalendarDay, validateLead, filterLeads, summarize, stageGroups, decodeState, demoLeads, localDay} from './pipeline.mjs';

const now = new Date(2026, 11, 5, 12);
const today = localDay(now);
const sample = demoLeads(now);
test('local date and seed data keep the follow-up view useful', () => {
  assert.equal(today, '2026-12-05');
  assert.equal(sample[1].date, '2026-12-03');
  assert.equal(sample[2].date, '2026-12-08');
});
test('date validation rejects impossible and non-canonical dates', () => {
  for (const val of ['2026-02-29','2026-13-01','2026-1-01','0000-01-01','2026-10-00']) assert.equal(isCalendarDay(val),false);
  assert.equal(isCalendarDay('2024-02-29'),true);
});
test('lead validation normalizes strings and refuses malformed values', () => {
  assert.deepEqual(validateLead({...sample[0], name:'  Demo ',value:'8',notes:' Test '}),{name:'Demo',company:sample[0].company,stage:'New',date:today,value:8,notes:'Test'});
  for (const patch of [{name:' '},{company:''},{value:'1e3'},{value:'-1'},{value:'0.01'},{value:'1000000000'},{stage:'Closed'},{date:'2026-02-30'}]) {
    assert.throws(() => validateLead({...sample[0],...patch}));
  }
});
test('due view includes today and overdue, excludes closed even with dates', () => {
  const leads = [...sample,{...sample[3],id:'won-with-date',date:today}];
  assert.deepEqual(filterLeads(leads,{dueOnly:true,today}).map(x=>x.id), ['demo-2','demo-1']);
});
test('search and stage filter combine without mutating the original array', () => {
  assert.deepEqual(filterLeads(sample,{query:' walk-THROUGH ',stage:'Contacted'}).map(x=>x.id),['demo-2']);
  assert.deepEqual(filterLeads(sample,{query:'walk-through',stage:'Qualified'}),[]);
  assert.equal(sample[0].id,'demo-1');
});
test('summary separates open and won value and keeps lost out', () => {
  assert.deepEqual(summarize(sample,today),{open:3,pipelineValue:106000,due:2,wonValue:24000});
});
test('columns retain stage order and calculate subtotals', () => {
  assert.deepEqual(stageGroups(sample).map(x=>x.stage),stages);
  assert.equal(stageGroups(sample)[2].value,56000);
  assert.deepEqual(stageGroups([]).map(x=>x.value),[0,0,0,0,0]);
});
test('versioned state round-trips and rejects duplicate IDs, corrupt state and unknown versions', () => {
  assert.deepEqual(decodeState(JSON.stringify({version:1,leads:sample})),sample);
  for (const state of ['not JSON',{version:2,leads:sample},{version:1,leads:[sample[0],sample[0]]},{version:1,leads:[{stage:'New'}]}]) {
    assert.throws(() => decodeState(typeof state === 'string' ? state : JSON.stringify(state)));
  }
});
