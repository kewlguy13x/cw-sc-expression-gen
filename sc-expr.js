// ScreenConnect expression parser + emitter. Pure logic, no DOM. Used by index.html and test.js.
const PROPS = [
  ['SessionID','The unique ID of the session in GUID format'],
  ['SessionType','The type of the session where 0 = Support, 1 = Meeting, and 2 = Access'],
  ['Name','The name of the session'],
  ['Host','The user name of the host of the session'],
  ['IsPublic','A flag indicating whether the session is public'],
  ['Code','The access code for the session, if defined'],
  ['Notes','A semicolon-delimited list of all notes added to the session'],
  ['FirstEventTime','The time of the first event of a session'],
  ['LastEventTime','The time of the most recent event added to the session'],
  ['LastConnectedEventTime','The time of the most recent connection for the session'],
  ['LastHostConnectedEventTime','The time of the most recent host connection for the session'],
  ['LastGuestConnectedEventTime','The time of the most recent guest connection for the session'],
  ['LastDisconnectedEventTime','The time of the most recent disconnection for the session'],
  ['LastGuestDisconnectedEventTime','The time of the most recent guest disconnection for the session'],
  ['HostConnectedCount','The number of hosts connected to the session'],
  ['GuestConnectedCount','The number of guests connected to the session'],
  ['ConnectedParticipantNames','A comma-delimited list of all named participants connected to the session'],
  ['LogonSessionDisplayNames','A comma-delimited list of display names in the current logon session'],
  ['CustomProperty1','Custom property 1 ("Company" by default)'],
  ['CustomProperty2','Custom property 2'],
  ['CustomProperty3','Custom property 3'],
  ['CustomProperty4','Custom property 4'],
  ['CustomProperty5','Custom property 5'],
  ['CustomProperty6','Custom property 6'],
  ['CustomProperty7','Custom property 7'],
  ['CustomProperty8','Custom property 8'],
  ['GuestIsLocalAdminPresent','A flag indicating whether a local administrator is present on the guest machine'],
  ['GuestLoggedOnUserDomain','The domain of the user logged onto the guest machine'],
  ['GuestLoggedOnUserName','The name of the user logged onto the guest machine'],
  ['GuestLastActivityTime','The time of last activity on the guest machine'],
  ['GuestMachineDomain','The domain or workgroup of the guest machine'],
  ['GuestMachineName','The name of the guest machine'],
  ['GuestOperatingSystemName','The name of the operating system of the guest machine'],
  ['GuestOperatingSystemVersion','The version of the guest operating system, in N.N.N.N notation'],
  ['GuestOperatingSystemInstallationTime','The time when the operating system was installed upon a guest machine'],
  ['GuestProcessorName','The name of the processor on the guest machine'],
  ['GuestProcessorVirtualCount','The number of virtual processors on the guest machine'],
  ['GuestSystemMemoryTotalMegabytes','The total system memory on the guest machine, in megabytes'],
  ['GuestSystemMemoryAvailableMegabytes','The available system memory on the guest machine, in megabytes'],
  ['GuestAttributes','A flag indicating whether guest credentials are stored'],
  ['GuestScreenshotContentType','The content type of the preview image shown for the guest machine (jpeg, png, etc.)'],
  ['GuestOperatingSystemManufacturerName','The manufacturer of the guest operating system'],
  ['GuestMachineManufacturerName','The manufacturer of the guest machine'],
  ['GuestMachineModel','The model of the guest machine'],
  ['GuestMachineProductNumber','The product number of the guest machine'],
  ['GuestMachineSerialNumber','The serial number of the guest machine'],
  ['GuestMachineDescription','The description of the guest machine'],
  ['GuestProcessorArchitecture','The processor architecture on the guest machine (X64, X86, Arm32, Arm64, Unknown)'],
  ['GuestClientVersion','The version of client software on the guest machine, in N.N.N.N notation'],
  ['GuestNetworkAddress','The network address of the guest machine, usually in IPv4 notation'],
  ['GuestPrivateNetworkAddress','The private network address of the guest machine'],
  ['GuestHardwareNetworkAddress','The hardware network address of the guest machine'],
  ['GuestTimezoneName','The timezone of the guest machine'],
  ['GuestTimezoneOffsetHours','An integer indicating the number of hours offset from UTC of the guest machine'],
  ['GuestLastBootTime','The last boot time of the guest machine'],
  ['GuestInfoUpdateTime','The last time guest info was updated'],
  ['QueuedEventCount','The number of currently queued session events'],
  ['UnacknowledgedEventCount','The number of currently unacknowledged session events'],
  ['PendingRequestEventCount','The number of currently pending requests'],
  ['LastNeedsAcknowledgementEventTime','The time of the most recent acknowledgement request'],
  ['LastAcknowledgementEventTime','Time of the most recent acknowledgement'],
];
const OPS = [
  ['contains','contains'],['ncontains','does not contain'],['starts','starts with'],['ends','ends with'],
  ['=','= equals'],['<>','<> not equal'],['<','<'],['>','>'],['<=','<='],['>=','>='],
  ['LIKE','LIKE (raw pattern)'],['NOT LIKE','NOT LIKE (raw pattern)'],['IN','IN (comma separated list)'],['NOT IN','NOT IN (comma separated list)'],
];
const REF_OPS = [
  ['AND','Combines two expressions and matches if they are both true'],['OR','Combines two expressions and matches if one or both is true'],
  ['NOT','Negates an expression or operator'],['=','Equal'],['<>','Not equal'],['<','Less than'],['>','Greater than'],['<=','Less than or equal'],['>=','Greater than or equal'],
  ['IN','Property is in a set of values'],['LIKE','Compare strings, usually with wildcards (* and % are both valid)'],
  ['+','Add'],['-','Subtract'],['*','Multiply'],['/','Divide'],['%','Mod'],
];
const REF_VARS = [
  ['$USERNAME','User name of the currently logged-in user, pre-quoted'],['$SERVERVERSION','Version of the product running on the server, pre-quoted'],
  ['$OTHERAND','AND of the session filters of other filtered session groups not containing an $OTHER variable'],
  ['$OTHEROR','OR of the session filters of other filtered session groups not containing an $OTHER variable'],
  ['$NOW','The current time rounded down to the hour'],['$2DAYSAGO','$NOW minus 2 days; any integer can be used for days'],
];
const REF_FUNCS = [
  ['LEN(expression)','Length of a string'],['IIF(expression, trueResult, falseResult)','One of two values depending on whether the expression is true'],
  ['ISNULL(expression, resultIfNull)','The expression, or another value if it is null'],['TRIM(expression)','Trim whitespace from both ends'],
  ['SUBSTRING(expression, start, length)','Part of a string'],['CONVERT(expression, type)','Explicitly convert between datatypes'],
];
const REF_EXAMPLES = [
  ["CustomProperty1 = 'CompanyA'",'Sessions where company is "CompanyA"'],["Name LIKE 'SERVER-*'",'Name starts with "SERVER-"'],
  ['Host = $USERNAME','Host is the current user'],["Notes LIKE '*server*'",'Notes contain the word "server"'],
  ["(Name LIKE 'CompanyA%') AND (Notes LIKE '*server*')",'Name starts with "CompanyA" and notes contain "server"'],
  ['$OTHEROR','Sessions that are in another session group'],['NOT $OTHEROR','Sessions that are not in another session group'],
  ['GuestConnectedCount = 0 AND LastConnectedEventTime < $7DAYSAGO','No guest connected and no one has connected for 7 days'],
  ['HostConnectedCount > 0 AND GuestConnectedCount > 0','Both a host and a guest are connected'],
  ['HostConnectedCount = 0 AND GuestConnectedCount > 0','Just a guest is connected'],
  ['HostConnectedCount > GuestConnectedCount','More hosts connected than guests'],['IsPublic = 1','Public sessions'],
  ['LEN(Code) > 0','Sessions that have a code'],['IsPublic = 0 AND LEN(Code) = 0','Not public and no code'],
  ["Notes LIKE '*' + $USERNAME + '*'",'Notes contain the current user name'],["Host IN ('Bill', 'Bob', 'Sarah')",'Host is Bill, Bob, or Sarah'],
  ["SUBSTRING(Name, 5, 4) = 'TEST'",'Characters 5-9 of the name are "TEST" (work-around for no wildcards in the middle)'],
];

// ---------- tokenizer + parser ----------
const KEYWORDS = new Set(['AND','OR','NOT','LIKE','IN']);
function tokenize(src) {
  const toks = []; let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    const s = i;
    if (c === "'") {
      i++; let v = '';
      for (;;) {
        if (i >= src.length) throw new Error('Unterminated string at ' + s);
        if (src[i] === "'") { if (src[i+1] === "'") { v += "'"; i += 2; continue; } i++; break; }
        v += src[i++];
      }
      toks.push({t:'str', v, s, e:i}); continue;
    }
    if (c === '#') { const j = src.indexOf('#', i+1); if (j < 0) throw new Error('Unterminated date at ' + s); i = j+1; toks.push({t:'date', v:src.slice(s,i), s, e:i}); continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i+1]||''))) { while (i < src.length && /[0-9.]/.test(src[i])) i++; toks.push({t:'num', v:src.slice(s,i), s, e:i}); continue; }
    if (c === '$') { i++; while (i < src.length && /\w/.test(src[i])) i++; toks.push({t:'var', v:src.slice(s,i), s, e:i}); continue; }
    if (/[A-Za-z_]/.test(c)) { while (i < src.length && /\w/.test(src[i])) i++; const w = src.slice(s,i); const up = w.toUpperCase(); toks.push(KEYWORDS.has(up) ? {t:'kw', v:up, s, e:i} : {t:'id', v:w, s, e:i}); continue; }
    const two = src.slice(i, i+2);
    if (two === '<>' || two === '<=' || two === '>=') { i += 2; toks.push({t:'op', v:two, s, e:i}); continue; }
    if ('=<>+-*/%(),'.includes(c)) { i++; toks.push({t:'op', v:c, s, e:i}); continue; }
    throw new Error('Unexpected character "' + c + '" at ' + i);
  }
  toks.push({t:'eof', v:'', s:src.length, e:src.length});
  return toks;
}

function parse(src) {
  const toks = tokenize(src); let p = 0;
  const peek = () => toks[p], next = () => toks[p++];
  const is = (t, v) => peek().t === t && (v === undefined || peek().v === v);
  const expect = (t, v) => { if (!is(t, v)) throw new Error('Expected ' + (v || t) + ' at ' + peek().s + ' but found "' + (peek().v || 'end') + '"'); return next(); };
  const node = (n, s, e) => Object.assign(n, {s, e});

  function list() { const items = [expr()]; while (is('op', ',')) { next(); items.push(expr()); } return items; }
  function expr() { return or(); }
  function or() { let l = and(); while (is('kw','OR')) { next(); const r = and(); l = node({t:'bin', op:'OR', l, r}, l.s, r.e); } return l; }
  function and() { let l = not(); while (is('kw','AND')) { next(); const r = not(); l = node({t:'bin', op:'AND', l, r}, l.s, r.e); } return l; }
  function not() { if (is('kw','NOT')) { const s = next().s; const x = not(); return node({t:'not', x}, s, x.e); } return cmp(); }
  function cmp() {
    let l = add();
    for (;;) {
      let neg = false;
      if (is('kw','NOT') && (toks[p+1].v === 'LIKE' || toks[p+1].v === 'IN')) { next(); neg = true; }
      if (is('kw','LIKE')) { next(); const r = add(); l = node({t:'like', l, r, neg}, l.s, r.e); continue; }
      if (is('kw','IN')) { next(); expect('op','('); const items = list(); const e = expect('op',')').e; l = node({t:'in', l, items, neg}, l.s, e); continue; }
      if (neg) throw new Error('Expected LIKE or IN after NOT at ' + peek().s);
      if (is('op') && ['=','<>','<','>','<=','>='].includes(peek().v)) { const op = next().v; const r = add(); l = node({t:'bin', op, l, r}, l.s, r.e); continue; }
      return l;
    }
  }
  function add() { let l = mul(); while (is('op','+') || is('op','-')) { const op = next().v; const r = mul(); l = node({t:'bin', op, l, r}, l.s, r.e); } return l; }
  function mul() { let l = unary(); while (is('op','*') || is('op','/') || is('op','%')) { const op = next().v; const r = unary(); l = node({t:'bin', op, l, r}, l.s, r.e); } return l; }
  function unary() { if (is('op','-')) { const s = next().s; const x = unary(); return node({t:'neg', x}, s, x.e); } return primary(); }
  function primary() {
    const tk = peek();
    if (tk.t === 'str' || tk.t === 'num' || tk.t === 'date' || tk.t === 'var') { next(); return node({t:tk.t, v:tk.v}, tk.s, tk.e); }
    if (tk.t === 'id') {
      next();
      if (is('op','(')) { next(); const args = is('op',')') ? [] : list(); const e = expect('op',')').e; return node({t:'call', name:tk.v.toUpperCase(), args}, tk.s, e); }
      return node({t:'id', v:tk.v}, tk.s, tk.e);
    }
    if (is('op','(')) { const s = next().s; const inner = expr(); const e = expect('op',')').e; return node({t:'paren', x:inner}, s, e); }
    throw new Error('Unexpected "' + (tk.v || 'end of input') + '" at ' + tk.s);
  }
  const items = list();
  if (!is('eof')) throw new Error('Unexpected "' + peek().v + '" at ' + peek().s);
  return items;
}

// ---------- model <-> text ----------
// cond: {prop, op, val} or {raw}
// rule: {name, join:'OR'|'AND', conds:[cond]} or {name, raw}
// level: {def, rules:[rule]} or {raw}
function lit(v) {
  v = String(v ?? '').trim();
  if (/^-?\d+(\.\d+)?$/.test(v) || /^\$\w+$/.test(v) || /^'.*'$/s.test(v) || /^#.*#$/.test(v)) return v;
  return "'" + v.replace(/'/g, "''") + "'";
}
function emitCond(c) {
  if (c.raw != null) return c.raw;
  const p = c.prop || 'Name', v = c.val ?? '';
  switch (c.op) {
    case 'contains': return `${p} LIKE ${lit('*' + v + '*')}`;
    case 'ncontains': return `NOT (${p} LIKE ${lit('*' + v + '*')})`;
    case 'starts': return `${p} LIKE ${lit(v + '*')}`;
    case 'ends': return `${p} LIKE ${lit('*' + v)}`;
    case 'NOT LIKE': return `NOT (${p} LIKE ${lit(v)})`;
    case 'IN': return `${p} IN (${splitList(v).map(lit).join(', ')})`;
    case 'NOT IN': return `NOT (${p} IN (${splitList(v).map(lit).join(', ')}))`;
    default: return `${p} ${c.op || '='} ${lit(v)}`;
  }
}
function splitList(v) { return String(v).split(',').map(s => s.trim()).filter(Boolean); }
function emitRuleCond(r) {
  if (r.raw != null) return r.raw;
  const parts = r.conds.map(emitCond);
  return parts.map(s => (parts.length > 1 && /\b(AND|OR)\b/.test(s)) ? `(${s})` : s).join(' ' + (r.join || 'OR') + ' ');
}
function emitLevel(L, pretty) {
  if (L.raw != null) return L.raw;
  // tail: raw fallback expression kept from an import when the final else was not a plain string
  const tail = L.tail != null ? L.tail : lit(L.def || 'Unassigned');
  if (!pretty) {
    let s = tail;
    for (let i = L.rules.length - 1; i >= 0; i--) s = `IIF(${emitRuleCond(L.rules[i])}, ${lit(L.rules[i].name)}, ${s})`;
    return s;
  }
  // flat ladder: one IIF per line at the same indent, closing parens gathered on the last line
  const n = L.rules.length;
  return L.rules.map(r => `IIF(${emitRuleCondPretty(r)}, ${lit(r.name)},`).concat(tail + ')'.repeat(n)).join('\n');
}
// multi-condition rules wrap one condition per line with the operator leading
function emitRuleCondPretty(r) {
  if (r.raw != null || r.conds.length < 2) return emitRuleCond(r);
  const parts = r.conds.map(emitCond).map(s => /\b(AND|OR)\b/.test(s) ? `(${s})` : s);
  return parts.join('\n    ' + (r.join || 'OR') + ' ');
}
function emitSub(levels, pretty) { return levels.map(L => emitLevel(L, pretty)).join(pretty ? ',\n' : ', '); }
function emitFilter(f, pretty) {
  const parts = f.conds.map(emitCond);
  return parts.map(s => (parts.length > 1 && /\b(AND|OR)\b/.test(s)) ? `(${s})` : s).join((pretty ? '\n    ' : ' ') + f.join + ' ');
}

function unlit(n) { return n.t === 'str' ? n.v : n.v; }
const isLit = n => ['str','num','var','date'].includes(n.t);
const unparen = n => n.t === 'paren' ? unparen(n.x) : n;

function nodeToCond(n, src) {
  const c = nodeToCondInner(n, src); c.span = [n.s, n.e]; return c;
}
function nodeToCondInner(n, src) {
  const raw = { raw: src.slice(n.s, n.e) };
  let m = unparen(n), neg = false;
  if (m.t === 'not') { neg = true; m = unparen(m.x); }
  if (m.t === 'like' && m.l.t === 'id' && m.r.t === 'str') {
    const nn = neg !== m.neg, pat = m.r.v;
    const wc = ch => ch === '*' || ch === '%';
    const inner = pat.replace(/^[*%]/, '').replace(/[*%]$/, '');
    if (!/[*%]/.test(inner)) {
      if (wc(pat[0]) && wc(pat[pat.length-1]) && pat.length >= 2) return { prop:m.l.v, op: nn ? 'ncontains' : 'contains', val: inner };
      if (!nn && wc(pat[pat.length-1])) return { prop:m.l.v, op:'starts', val: inner };
      if (!nn && wc(pat[0])) return { prop:m.l.v, op:'ends', val: inner };
    }
    return { prop:m.l.v, op: nn ? 'NOT LIKE' : 'LIKE', val: pat };
  }
  if (m.t === 'in' && m.l.t === 'id' && m.items.every(isLit)) {
    return { prop:m.l.v, op: (neg !== m.neg) ? 'NOT IN' : 'IN', val: m.items.map(x => x.t === 'str' ? x.v : x.v).join(', ') };
  }
  if (!neg && m.t === 'bin' && ['=','<>','<','>','<=','>='].includes(m.op) && m.l.t === 'id' && isLit(m.r)) {
    return { prop:m.l.v, op:m.op, val: unlit(m.r) };
  }
  return raw;
}
function flatten(n, op) { n = unparen(n); return (n.t === 'bin' && n.op === op) ? [...flatten(n.l, op), ...flatten(n.r, op)] : [n]; }
function nodeToJoined(n, src) {
  const m = unparen(n);
  const op = (m.t === 'bin' && (m.op === 'AND' || m.op === 'OR')) ? m.op : 'OR';
  return { join: op, conds: flatten(m, op).map(x => nodeToCond(x, src)) };
}
function nodeToLevel(n, src) {
  const rules = []; let cur = unparen(n);
  while (cur.t === 'call' && cur.name === 'IIF' && cur.args.length === 3 && cur.args[1].t === 'str') {
    rules.push({ name: cur.args[1].v, ...nodeToJoined(cur.args[0], src), span: [cur.s, cur.args[1].e] });
    cur = unparen(cur.args[2]);
  }
  if (cur.t !== 'str') return rules.length ? { def: '', rules, tail: src.slice(cur.s, cur.e) } : { raw: src.slice(n.s, n.e) };
  return { def: cur.v, rules };
}
function importSub(src) { return parse(src).map(n => nodeToLevel(n, src)); }
function importFilter(src) { const items = parse(src); if (items.length !== 1) throw new Error('A session filter must be a single expression'); return nodeToJoined(items[0], src); }
if (typeof module !== 'undefined') module.exports = { parse, tokenize, lit, emitCond, emitRuleCond, emitLevel, emitSub, emitFilter, importSub, importFilter, PROPS, OPS };
