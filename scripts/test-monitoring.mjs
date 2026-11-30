import test from 'node:test';
import assert from 'node:assert/strict';
import { employeeSeed } from '../src/employee-data.ts';
import { createMonitoringEvents, filterMonitoringEvents, initialFilters, moscowDay, participantDuration, rttStats } from '../src/cloud/monitoring/model.ts';
import { parseRoute, routePath } from '../src/app/routes.ts';

const day = '2026-11-30';
const events = createMonitoringEvents(employeeSeed, day);
test('Cloud monitoring routes preserve IDs and stay separate from On-Prem', () => {
  for (const id of [undefined, '245690378', 'missing / event']) {
    const route = { mode: 'cloud', section: 'monitoring', ...(id ? { id } : {}) };
    assert.deepEqual(parseRoute(routePath(route)), route);
  }
  assert.equal(parseRoute('/on-prem/monitoring'), null);
  assert.equal(parseRoute('/cloud/monitoring/one/two'), null);
});
test('monitoring fixtures reuse employee identities, preserve inputs, and cover all scenarios', () => {
  const before = JSON.stringify(employeeSeed);
  assert.deepEqual(createMonitoringEvents(employeeSeed, day), events);
  assert.equal(JSON.stringify(employeeSeed), before);
  assert.deepEqual(new Set(events.map(e => e.status)), new Set(['active', 'completed', 'scheduled']));
  const participantIds = new Set(), sessionIds = new Set();
  let singleCompleted = false, multiple = false, active = false, missing = false, unstable = false;
  for (const event of events) {
    assert.equal(event.owner, employeeSeed.find(e => e.id === event.ownerId).name);
    for (const participant of event.participants) {
      assert(!participantIds.has(participant.id)); participantIds.add(participant.id);
      const employee = employeeSeed.find(e => e.id === participant.employeeId);
      assert.equal(participant.name, employee.name); assert.equal(participant.email, employee.email);
      singleCompleted ||= participant.sessions.length === 1 && participant.sessions[0].status === 'completed';
      multiple ||= participant.sessions.length > 1;
      assert(participantDuration(participant) <= event.duration);
      participant.sessions.forEach((session, index) => {
        assert(!sessionIds.has(session.id)); sessionIds.add(session.id);
        assert.equal(session.sequence, index + 1);
        assert(session.duration > 0);
        assert(Date.parse(session.start) >= Date.parse(event.start));
        assert(Date.parse(session.start) + session.duration * 1000 <= Date.parse(event.start) + event.duration * 1000);
        if (index) assert(Date.parse(session.start) > Date.parse(participant.sessions[index - 1].end));
        if (session.status === 'completed') assert.equal(Date.parse(session.end) - Date.parse(session.start), session.duration * 1000);
        else { active = true; assert.equal(event.status, 'active'); assert.equal(session.end, null); }
        missing ||= session.rtt === null && session.traffic === null;
        unstable ||= session.rtt?.points.some(p => p.unstable) ?? false;
        if (session.rtt) {
          assert.equal(session.rtt.points[0].at, session.start);
          assert.equal(Date.parse(session.rtt.points.at(-1).at), Date.parse(session.start) + session.duration * 1000);
        }
      });
    }
  }
  assert(singleCompleted && multiple && active && missing && unstable);
  const sessions = events[0].participants[0].sessions;
  assert.notDeepEqual(sessions[0].rtt.points, sessions[1].rtt.points);
  assert.notDeepEqual(sessions[0].connection, sessions[1].connection);
});
test('date, owner, participant and ID/title filters compose with meaningful empty results', () => {
  const filters = initialFilters();
  assert.equal(filterMonitoringEvents(events, filters, day).length, 5);
  assert.equal(filterMonitoringEvents(events, { ...filters, period: 'all' }, day).length, 6);
  assert.equal(filterMonitoringEvents(events, { ...filters, period: 'week' }, day).length, 6);
  assert.deepEqual(filterMonitoringEvents(events, { ...filters, owner: 'employee-004', participant: 'employee-019', query: ' annual PITCH ' }, day).map(e => e.id), ['245690378']);
  assert.equal(filterMonitoringEvents(events, { ...filters, query: '892367541' }, day)[0].status, 'scheduled');
  assert.equal(filterMonitoringEvents(events, { ...filters, participant: 'employee-025', owner: 'employee-001' }, day).length, 0);
  assert.equal(filterMonitoringEvents(events, { ...filters, period: 'custom', from: '2026-11-27', to: '2026-11-27' }, day).length, 1);
  assert.equal(filterMonitoringEvents(events, { ...filters, period: 'custom', from: '2026-12-01', to: day }, day).length, 0);
  assert.equal(moscowDay(new Date('2026-11-29T22:00:00Z')), day);
});
test('RTT summaries are calculated from the selected session with explicit missing states', () => {
  for (const event of events) for (const p of event.participants) for (const s of p.sessions) {
    const stats = rttStats(s);
    if (!s.rtt) { assert.equal(stats, null); continue; }
    const values = s.rtt.points.map(p => p.value);
    assert.equal(stats.min, Math.min(...values)); assert.equal(stats.max, Math.max(...values));
    assert.equal(stats.mean, values.reduce((sum, v) => sum + v, 0) / values.length);
    assert.equal(stats.loss, s.packetsLost / s.packetsSent * 100);
  }
});
test('employee edits and deletions resolve by stable ID without a second directory', () => {
  const edited = employeeSeed.filter(e => e.id !== 'employee-019').map(e => e.id === 'employee-004' ? { ...e, name: 'Новое имя', email: 'new@example.test' } : e);
  const event = createMonitoringEvents(edited, day)[0];
  assert.equal(event.owner, 'Новое имя');
  assert.equal(event.participants.find(p => p.employeeId === 'employee-004').email, 'new@example.test');
  assert.equal(event.participants.some(p => p.employeeId === 'employee-019'), false);
  assert.equal(createMonitoringEvents([], day)[0].participants.length, 0);
});
