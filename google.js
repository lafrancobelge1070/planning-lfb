/* Connexion Google et accès direct à la feuille. Aucune donnée ne passe par un autre serveur. */
(() => {
  const C = window.LFB_CONFIG, Y = window.LFBSync, DAY = 864e5, NAMES = 'APP_LIBELLES', KEEP = 60;
  const API = 'https://sheets.googleapis.com/v4/spreadsheets/' + encodeURIComponent(C.SHEET_ID);
  const SCOPE = 'https://www.googleapis.com/auth/spreadsheets', EMAIL = 'https://www.googleapis.com/auth/userinfo.email';
  const HERE = location.origin + location.pathname.replace(/index\.html$/, '');
  const ls = { get: k => { try { return JSON.parse(localStorage.getItem('lfb.' + k)); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem('lfb.' + k) : localStorage.setItem('lfb.' + k, JSON.stringify(v)); } catch {} } };
  /* Changement de Workspace ou de feuille : on oublie l'ancien compte et l'ancienne copie, sinon Google refuserait la connexion */
  const lieu = C.CLIENT_ID + ' ' + C.SHEET_ID;
  if (ls.get('lieu') !== lieu) { if (ls.get('lieu') || ls.get('email')) ['token', 'email', 'copie', 'state'].forEach(k => ls.set(k, null)); ls.set('lieu', lieu); }
  const iso = n => new Date(n * DAY).toISOString().slice(0, 10);
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
  let meta = null, cutRow = 0, cut = '', known = new Map(), people = new Set(), rooms = [], cur = [];

  /* Retour de la page de connexion Google */
  function back() {
    const h = new URLSearchParams(location.hash.slice(1)), want = ls.get('state');
    if (!h.has('state')) return null;
    history.replaceState(null, '', HERE); ls.set('state', null);
    if (!want || h.get('state') !== want) return 'etat';
    if (h.get('error')) return h.get('error');
    if (!(h.get('scope') || '').includes(SCOPE)) return 'droits';
    ls.set('token', { t: h.get('access_token'), exp: Date.now() + (+h.get('expires_in') || 3600) * 1000 }); return 'ok';
  }
  function signIn(silent) {
    const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); ls.set('state', state);
    const p = new URLSearchParams({ client_id: C.CLIENT_ID, redirect_uri: HERE, response_type: 'token', scope: SCOPE + ' ' + EMAIL, state, include_granted_scopes: 'true' });
    const who = ls.get('email'); if (who) p.set('login_hint', who);
    if (silent) p.set('prompt', 'none'); else if (!who) p.set('prompt', 'select_account');
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + p);
  }
  const left = () => (ls.get('token')?.exp || 0) - Date.now();
  async function call(url, body) {
    if (left() < 5000) throw { auth: true };
    let r;
    try { r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + ls.get('token').t, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30000) }); }
    catch { throw { net: true }; }
    if (r.status === 401) { ls.set('token', null); throw { auth: true }; }
    if (!r.ok) throw { http: r.status };
    return r.json();
  }
  const q = t => "'" + t.replace(/'/g, "''") + "'";
  const roomId = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const nice = n => /^(STPL|MOSAIC)/i.test(n) ? n.replace(/\b(MAROC|MOSAIC)\b/g, w => w[0] + w.slice(1).toLowerCase()) : n[0].toUpperCase() + n.slice(1).toLowerCase();
  const color = v => { const b = v?.userEnteredFormat?.backgroundColor, h = b ? '#' + ['red', 'green', 'blue'].map(k => Math.round((b[k] || 0) * 255).toString(16).padStart(2, '0')).join('') : ''; return !h || ['#ffffff', '#d9d9d9', '#cccccc', '#d8d8d8'].includes(h) ? '#d5d8dd' : h; };

  async function read(from) {
    if (!meta) {
      const m = (await call(API + '?fields=' + 'sheets.properties.sheetId,sheets.properties.title')).sheets.map(s => s.properties);
      if (!m.some(s => s.title === C.TAB)) throw { sync: 'onglet' }; meta = m;
    }
    const has = meta.some(s => s.title === NAMES), u = new URLSearchParams({ fields: ['properties.sheetId', 'properties.title', 'properties.gridProperties.rowCount', 'merges', 'data.startRow', 'data.rowData.values.formattedValue', 'data.rowData.values.note', 'data.rowData.values.userEnteredFormat.backgroundColor'].map(f => 'sheets.' + f).join() });
    u.append('ranges', q(C.TAB) + '!A1:AC1'); u.append('ranges', q(C.TAB) + `!A${from}:AC`); if (has) u.append('ranges', q(NAMES) + '!A2:E');
    const R = await call(API + '?' + u), sh = R.sheets.find(s => s.properties.title === C.TAB), nm = R.sheets.find(s => s.properties.title === NAMES);
    if (sh.data[1].startRow === undefined) sh.data[1].startRow = 0;
    const heads = (sh.data[0].rowData?.[0]?.values || []).map(c => (c?.formattedValue || '').replace(/\s+/g, ' ').trim());
    rooms = heads.map((h, x) => h && x ? { id: roomId(h), name: nice(h), col: h, suivi: /pr[eé]sence|divers|pr[eê]t|travaux/i.test(h) } : null).filter(Boolean);
    known = new Map(); people = new Set();
    for (const r of nm?.data?.[0]?.rowData || []) { const v = (r.values || []).map(c => c.formattedValue || ''); if (!v[0]) continue; known.set(v[0], { film: v[1] || '', montage: v[2] || '', prod: v[3] || '', option: !!v[4] }); if (v[2]) people.add(Y.norm(v[2])); }
    const P = Y.parse(sh, rooms, '0000'), y0 = sh.data[1].startRow;
    for (const c of P.cells) {
      const v = sh.data[1].rowData[c.y - y0].values[c.x], s = !!rooms.find(r => r.id === c.room)?.suivi, ax = !s && c.off === 1;
      c.color = color(v); c.data = { ...Y.make(c, Y.fields(c.lab, s, known, people), v.note, ax), id: `${c.room}_${c.off}_${c.start}`, lab: c.lab, off: c.off };
    }
    P.y0 = y0; return P;
  }
  /* Première lecture : toute la feuille. Ensuite : seulement les lignes récentes. */
  async function load(full) {
    const lim = iso(today() - KEEP);
    if (full || !cutRow) { const P = await read(2); cut = lim; cutRow = Math.max(2, P.rowOf(lim) + 1); cur = P.cells.filter(c => c.start >= cut).map(c => c.data); const old = P.cells.filter(c => c.start < cut).map(c => c.data); return { rooms, live: cur, old, until: iso(P.dayOf(P.last - 1)) }; }
    const P = await read(cutRow); cur = P.cells.filter(c => c.start >= cut).map(c => c.data); return { rooms, live: cur, until: iso(P.dayOf(P.last - 1)) };
  }

  const blocks = d => !d.annexe && !rooms.find(r => r.id === d.room)?.suivi, hit = (a, b) => a.start <= b.end && b.start <= a.end;
  const linkOf = b => ({ room: b.room, off: b.off, start: b.start, end: b.end, lab: b.lab, color: b.color, k: Y.key(b) });
  /* Relit la feuille juste avant d'écrire : rien n'est écrasé si un collègue vient de changer la même case */
  async function write(items, gone) {
    const was = new Map(cur.map(b => [b.id, b])), P = await read(cutRow), L = {}, now = new Set(P.cells.map(Y.sig));
    for (const i of [...items, ...gone]) { const b = was.get(i.id); if (b) { L[i.id] = linkOf(b); if (!now.has(Y.sig(L[i.id]))) throw { changed: true }; } }
    if (items.some(i => i.data.start < cut)) throw { pb: 'Cette date est trop ancienne : modifiez-la dans la feuille Google.' };
    const mine = new Set(Object.values(L).map(Y.sig));
    const c = P.cells.filter(x => !mine.has(Y.sig(x)) && blocks(x.data) && items.some(i => blocks(i.data) && i.data.room === x.room && hit(i.data, x))).map(x => x.data);
    if (c.length) throw { conflict: c };
    const ext = Y.extend(P, items.reduce((m, i) => i.data.end > m ? i.data.end : m, ''));
    const go = () => Y.plan(P, items.map(i => ({ ...i.data, id: i.id })), L, rooms, '0000', true); const z = go();
    if (z.pb.length) { const w = z.pb[0].w; throw { pb: w[0].toUpperCase() + w.slice(1) + '.' }; }
    const req = [...ext, ...z.req];
    for (const i of items) if (L[i.id] && Y.sig(L[i.id]) === Y.sig(z.liens[i.id]) && (was.get(i.id).note || '') !== (i.data.note || '')) { const x = P.cells.find(c => Y.sig(c) === Y.sig(L[i.id])); req.push({ updateCells: { start: { sheetId: P.sheetId, rowIndex: x.y, columnIndex: x.x }, rows: [{ values: [{ note: i.data.note || '' }] }], fields: 'note' } }); }
    /* Libellé que la relecture ne saurait pas redécouper : on le note dans l'onglet technique */
    const add = new Map();
    for (const i of items) { if (rooms.find(r => r.id === i.data.room)?.suivi) continue; const lab = z.liens[i.id].lab, f = Y.fields(lab, false, known, people); if (Y.key(f) !== Y.key(i.data)) add.set(lab, i.data); }
    if (add.size) {
      let id = meta.find(s => s.title === NAMES)?.sheetId; const cell = v => ({ userEnteredValue: { stringValue: v } }), rows = [...add].map(([l, d]) => ({ values: [l, d.film || '', d.montage || '', d.prod || '', d.option ? 'oui' : ''].map(cell) }));
      if (id === undefined) { id = 1 + Math.floor(Math.random() * 1e9); req.push({ addSheet: { properties: { sheetId: id, title: NAMES, hidden: true } } }); rows.unshift({ values: ['Libellé', 'Film', 'Montage', 'Production', 'Option'].map(cell) }); }
      req.push({ appendCells: { sheetId: id, rows, fields: 'userEnteredValue' } });
    }
    if (req.length) await call(API + ':batchUpdate', { requests: req });
    if (add.size) meta = null;
    for (const i of items) { const l = z.liens[i.id]; i.id = `${l.room}_${l.off}_${l.start}`; }
  }
  async function who() { let e = ls.get('email'); if (!e) { e = (await call('https://www.googleapis.com/oauth2/v3/userinfo')).email; ls.set('email', e); } return e; }
  const out = () => { const t = ls.get('token')?.t; ['token', 'email', 'copie', 'state'].forEach(k => ls.set(k, null)); if (t) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(t), { method: 'POST', mode: 'no-cors' }).catch(() => {}); };
  const raw = (m, a, f) => m === 'get' ? (u => { a.forEach(r => u.append('ranges', r)); return call(API + '?' + u); })(new URLSearchParams({ fields: f.join() })) : call(API + ':batchUpdate', { requests: a });
  window.LFBGoogle = { raw, ready: !/^A_REMPLIR/.test(C.CLIENT_ID), back, signIn, left, load, store: i => write(i, []), remove: ids => write([], ids.map(id => ({ id }))), who, out, ls, link: `https://docs.google.com/spreadsheets/d/${encodeURIComponent(C.SHEET_ID)}/edit` };
})();
