// Round-trip check: import -> model -> emit must reproduce the source (whitespace-normalized).
const assert = require('assert');
const { importSub, importFilter, emitSub, emitFilter, parse } = require('./sc-expr.js');
const norm = s => s.replace(/\s+/g, ' ').replace(/IIF \(/g, 'IIF(').trim();

const SUB = [
  "IIF(GuestMachineName LIKE '*LAB-PC01*' OR GuestMachineName LIKE '*ADMIN-LAB-PC01*' OR GuestMachineName LIKE '*LAB-BACKUP*', '!Demo Managed!', IIF(GuestMachineName LIKE '*ADMIN*', 'Admin', IIF(GuestMachineName LIKE '*DEMO-HOST01*' OR GuestMachineName LIKE '*DEMO-VM03*' OR CustomProperty2 LIKE '*Site A*Server*', 'Site A - Servers', IIF(GuestOperatingSystemName LIKE '*Server*', 'Lab - Servers', IIF(CustomProperty2 LIKE '*Site B*', 'Site B', IIF(CustomProperty2 LIKE '*Site C*', 'Site C', 'Unassigned'))))))",
  "IIF(GuestMachineName LIKE '*ADMIN-DEMO-PC02*', '!Demo Managed!', IIF(GuestOperatingSystemName LIKE '*Server*', 'Server', IIF(CustomProperty2 LIKE '*Department A*', 'Department A', IIF(CustomProperty2 LIKE '*Department B', 'Department B', 'Unassigned'))))",
  "IIF (GuestMachineName LIKE '*HYPER-V*', 'Hyper', IIF (GuestMachineName LIKE '*TERM*', 'Term Servers', IIF (GuestOperatingSystemName LIKE '*Linux*', 'Linux',  IIF (GuestOperatingSystemName LIKE '*Windows*', 'Windows', 'Other'))))",
  "CustomProperty1, IIF(GuestOperatingSystemName LIKE '*Server*', 'Servers', 'Workstations')",
  "IIF(Host IN ('Bill', 'Bob'), 'Team A', IIF(LEN(Code) > 0 AND IsPublic = 1, 'Coded', CustomProperty2))",
  "IIF(Name = 'O''Brien', 'Quoted', 'x')",
];
for (const s of SUB) {
  const m = importSub(s);
  assert.strictEqual(norm(emitSub(m)), norm(s), 'sub round trip failed for: ' + s);
}
// model shape checks
const m = importSub(SUB[0]);
assert.strictEqual(m[0].rules.length, 6);
assert.deepStrictEqual(m[0].rules[0].conds[0], { prop:'GuestMachineName', op:'contains', val:'LAB-PC01', span:[4, 38] });
assert.strictEqual(m[0].rules[2].conds[2].op, 'LIKE'); // inner wildcard stays raw pattern
assert.strictEqual(m[0].def, 'Unassigned');
assert.strictEqual(importSub(SUB[1])[0].rules[3].conds[0].op, 'ends');
assert.ok(importSub(SUB[3])[0].raw != null);
assert.ok(importSub(SUB[4])[0].tail === 'CustomProperty2');

const FILTERS = [
  "CustomProperty1 = 'CompanyA'", "Name LIKE 'SERVER-*'", "Host = $USERNAME", "Notes LIKE '*server*'",
  "(Name LIKE 'CompanyA%') AND (Notes LIKE '*server*')", "$OTHEROR", "NOT $OTHEROR",
  "GuestConnectedCount = 0 AND LastConnectedEventTime < $7DAYSAGO", "HostConnectedCount > GuestConnectedCount",
  "IsPublic = 0 AND LEN(Code) = 0", "Notes LIKE '*' + $USERNAME + '*'", "Host IN ('Bill', 'Bob', 'Sarah')",
  "SUBSTRING(Name, 5, 4) = 'TEST'", "NOT (Host IN ('a', 'b')) OR NOT (GuestMachineName LIKE '*x*')",
  "LastEventTime > #2024-01-01# AND SessionType = 2",
];
for (const s of FILTERS) {
  const f = importFilter(s);
  const out = emitFilter(f);
  // parens are normalized away; compare paren-stripped text
  const strip = x => norm(x).replace(/[()]/g, '').replace(/%/g, '*'); // % and * are equivalent wildcards
  assert.strictEqual(strip(out), strip(s), 'filter round trip failed for: ' + s + ' => ' + out);
  parse(out);
}
assert.strictEqual(importFilter(FILTERS[4]).conds.length, 2);
assert.strictEqual(importFilter("Name LIKE 'SERVER-*'").conds[0].op, 'starts');
assert.throws(() => parse("Name LIKE 'unterminated"));
assert.throws(() => parse("Name = "));
console.log('ok:', SUB.length + FILTERS.length, 'round trips');
assert.strictEqual(importFilter("GuestMachineName NOT LIKE '*x*'").conds[0].op, 'ncontains');
assert.strictEqual(importFilter("NOT (Host IN ('a','b'))").conds[0].op, 'NOT IN');
// pretty output must parse back to the same model as compact
for (const s of SUB) { const m = importSub(s); const pretty = emitSub(m, true); assert.ok(pretty.includes('\n')); assert.strictEqual(norm(emitSub(importSub(pretty))), norm(s)); }
const spans = importSub(SUB[2])[0].rules.map(r => r.span);
assert.ok(spans.every(([a, b], i) => a < b && (i === 0 || spans[i-1][1] < a)), 'rule spans must be ordered and non-overlapping');
console.log('ok: pretty + spans');
