/* Synchronisation entre le planning et la feuille Google.
   Chaque réservation garde un « lien » : l'état vu des deux côtés à la dernière synchronisation.
   La comparaison avec ce lien dit de quel côté vient un changement. Si les deux côtés ont changé, la feuille l'emporte.
   Fonctions pures : aucune n'appelle Google ni la base. */
(root => {
  const GREY = '#d5d8dd', DAY = 864e5;
  const num = s => { const [a, b, c] = s.split('-').map(Number); return Date.UTC(a, b - 1, c) / DAY; };
  const iso = n => new Date(n * DAY).toISOString().slice(0, 10);
  const R0 = num('2022-01-03'); // date de la ligne 2
  const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  const norm = s => clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const key = d => [d.film || '', d.montage || '', d.prod || '', d.option ? 1 : 0].join('|');
  const gen = d => clean([d.film, d.montage, d.prod].filter(Boolean).join(' / ') || d.title) + (d.option ? ' - option' : '');
  const sig = p => [p.room, p.off, p.start, p.end, p.lab, p.color].join('|');
  const colL = x => (x > 25 ? String.fromCharCode(64 + Math.floor(x / 26)) : '') + String.fromCharCode(65 + x % 26);
  const q = tab => "'" + tab.replace(/'/g, "''") + "'";
  const FIRST = 1700;

  const readInput = g => ({ spreadsheetId: g.id, ranges: [q(g.tab) + '!A1:AC1', q(g.tab) + `!A${FIRST}:AC`], fields: ['sheets.properties.sheetId', 'sheets.properties.gridProperties.rowCount', 'sheets.merges', 'sheets.data.startRow', 'sheets.data.rowData.values.formattedValue'] });
  const colorInput = (g, cells) => ({ spreadsheetId: g.id, ranges: cells.map(c => `${q(g.tab)}!${colL(c.x)}${c.y + 1}`), fields: ['sheets.data.startRow', 'sheets.data.startColumn', 'sheets.data.rowData.values.formattedValue', 'sheets.data.rowData.values.userEnteredFormat.backgroundColor'] });

  const MO = ['janv', 'fev', 'mars', 'avr', 'mai', 'juin', 'juil', 'aou', 'sept', 'oct', 'nov', 'dec'];
  const dm = s => { const m = /^(\d{1,2})\D+?([a-z]+)/.exec(norm(s)); if (!m) return null; const i = MO.findIndex(x => m[2].startsWith(x)); return i < 0 ? null : i * 100 + +m[1]; };

  /* Lit la grille : renvoie les blocs (sans couleur) et les cases occupées */
  function parse(sheet, rooms, cut) {
    const [H, B] = sheet.data, y0 = B.startRow ?? FIRST - 1, rows = B.rowData || [], merges = sheet.merges || [];
    const txt = (i, x) => clean(rows[i]?.values?.[x]?.formattedValue);
    const A = rows.map((_, i) => dm(txt(i, 0))), seen = A.filter(a => a !== null).length;
    let k = null;
    for (let n = 0; n <= 140 && k === null; n++) {
      const t = n % 2 ? -(n + 1) / 2 : n / 2;
      const ok = A.filter((a, i) => { if (a === null) return false; const d = new Date((R0 + y0 + i - 1 + t) * DAY); return d.getUTCMonth() * 100 + d.getUTCDate() === a; }).length;
      if (seen > 20 && ok >= seen * .97) k = t;
    }
    if (k === null) throw { sync: 'dates' };
    const dayOf = y => R0 + y - 1 + k, rowOf = s => num(s) - R0 + 1 - k;
    const heads = (H.rowData?.[0]?.values || []).map(c => norm(c?.formattedValue)), cols = {}, byRoom = {};
    for (const r of rooms) {
      const x = r.col ? heads.indexOf(norm(r.col)) : -1; if (x < 0) continue;
      cols[x] = { room: r.id, off: 0 }; byRoom[r.id] = [x];
      /* Colonnes sans titre juste à droite : une pour « à côté » d'une salle, deux pour les présences (3 en même temps) */
      for (let o = 1; o <= (r.suivi ? 2 : 1) && !heads[x + o] && heads.slice(x + o).some(Boolean); o++) { cols[x + o] = { room: r.id, off: o }; byRoom[r.id].push(x + o); }
    }
    let lastRow = y0 + rows.length - 1; while (lastRow > y0 && !txt(lastRow - y0, 0)) lastRow--; // dernière ligne datée
    const occ = new Map(), mg = new Map();
    for (const m of merges) { mg.set(m.startRowIndex + ',' + m.startColumnIndex, m); for (let y = m.startRowIndex; y < m.endRowIndex; y++) for (let x = m.startColumnIndex; x < m.endColumnIndex; x++) occ.set(y + ',' + x, m.startRowIndex + ',' + m.startColumnIndex); }
    const cells = [];
    rows.forEach((_, i) => {
      const y = y0 + i;
      for (const xs in cols) {
        const x = +xs, lab = txt(i, x); if (!lab) continue;
        const id = y + ',' + x, m = mg.get(id); if (!occ.has(id)) occ.set(id, id);
        if (/^[\d\s.,=+€-]+$/.test(lab) || (m && m.endColumnIndex - m.startColumnIndex > 1)) continue;
        const start = iso(dayOf(y)), end = iso(dayOf((m ? m.endRowIndex : y + 1) - 1));
        if (start >= cut) cells.push({ id, x, y, y1: m ? m.endRowIndex : y + 1, ...cols[x], start, end, lab });
      }
    });
    return { sheetId: sheet.properties.sheetId, cells, occ, rowOf, dayOf, byRoom, last: lastRow + 1, grid: sheet.properties.gridProperties?.rowCount };
  }
  function addColors(cells, sheet) {
    const at = new Map(sheet.data.map(d => [(d.startRow || 0) + ',' + (d.startColumn || 0), d]));
    cells.forEach(c => {
      const v = at.get(c.id)?.rowData?.[0]?.values?.[0];
      if (clean(v?.formattedValue) !== c.lab) throw { sync: 'bouge' };
      const b = v.userEnteredFormat?.backgroundColor, h = b ? '#' + ['red', 'green', 'blue'].map(k => Math.round((b[k] || 0) * 255).toString(16).padStart(2, '0')).join('') : '';
      c.color = !h || ['#ffffff', '#d9d9d9', '#cccccc', '#d8d8d8'].includes(h) ? GREY : h;
    });
  }

  /* Libellé écrit dans Google -> film, montage, production. Ne devine pas : en cas de doute, tout va dans « film ». */
  function fields(lab, simple, known, people) {
    const e = known.get(lab); if (e && !simple) return { ...e };
    const re = /\s*-?\s*\(?\bopt(?:ion)?\b\)?\.?\s*/ig, option = /\bopt(ion)?\b/i.test(lab), t = clean(option ? lab.replace(re, ' ') : lab) || lab;
    const o = { film: t, montage: '', prod: '', option }; if (simple) return o;
    const is = s => people.has(norm(s)), P = t.split(/\s*\/\s*|\s+-\s*|\s*-\s+/).map(clean).filter(Boolean);
    if (P.length === 3) { const i = P.findIndex(is), j = i < 0 ? 1 : i, r = P.filter((_, n) => n !== j); return { film: r[0], montage: P[j], prod: r[1], option }; }
    if (P.length === 2) {
      const i = P.findIndex(is); if (i >= 0) return { film: P[1 - i], montage: P[i], prod: '', option };
      const w = P[0].split(' '), l = w.pop(); if (w.length && is(l)) return { film: w.join(' '), montage: l, prod: P[1], option };
    }
    if (P.length === 1 && is(t)) return { film: '', montage: t, prod: '', option };
    return o;
  }

  const rgb = c => ({ red: parseInt(c.substr(1, 2), 16) / 255, green: parseInt(c.substr(3, 2), 16) / 255, blue: parseInt(c.substr(5, 2), 16) / 255 });

  /* Ajoute des dates en bas de la feuille, jusqu'à la fin du mois de la réservation la plus lointaine */
  function extend(P, far) {
    if (!far || !P.grid || P.rowOf(far) < P.last) return [];
    const d = new Date(num(far) * DAY), to = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0) / DAY, y0 = P.last, y1 = P.rowOf(iso(to)) + 1;
    if (y1 - y0 > 800) return [];
    const sid = P.sheetId, G = (a, b, x, x1) => ({ sheetId: sid, startRowIndex: a, endRowIndex: b, startColumnIndex: x, endColumnIndex: x1 }), req = [];
    if (y1 > P.grid) req.push({ appendDimension: { sheetId: sid, dimension: 'ROWS', length: y1 - P.grid } });
    req.push({ copyPaste: { source: G(y0 - 7, y0, 0, 1), destination: G(y0, y1, 0, 1), pasteType: 'PASTE_FORMAT' } });
    const rows = []; for (let y = y0; y < y1; y++) rows.push({ values: [{ userEnteredValue: { numberValue: P.dayOf(y) + 25569 } }] });
    req.push({ updateCells: { start: { sheetId: sid, rowIndex: y0, columnIndex: 0 }, rows, fields: 'userEnteredValue' } });
    req.push({ repeatCell: { range: G(y0, y1, 1, 27), cell: {}, fields: 'userEnteredFormat.backgroundColorStyle' } });
    for (let y = y0; y < y1; y++) { const w = new Date(P.dayOf(y) * DAY).getUTCDay(); if (w !== 6 && !(w === 0 && y === y0)) continue; req.push({ repeatCell: { range: G(y, Math.min(y1, y + (w === 6 ? 2 : 1)), 1, 27), cell: { userEnteredFormat: { backgroundColorStyle: { rgbColor: rgb('#d9d9d9') } } }, fields: 'userEnteredFormat.backgroundColorStyle' } }); }
    P.last = y1; return req;
  }

  /* Compare les trois états et décide */
  function plan(P, docs, liens, rooms, cut, notes) {
    const R = id => rooms.find(r => r.id === id), S = new Map(P.cells.map(c => [sig(c), c])), taken = new Set();
    const take = s => { const c = S.get(s); if (!c || taken.has(c.id)) return null; taken.add(c.id); return c; };
    const out = {}, push = [], clear = [], upd = [], del = [], add = [], pb = [];
    const link = (id, c, k) => out[id] = { room: c.room, off: c.off, start: c.start, end: c.end, lab: c.lab, color: c.color, k };
    const proj = (d, L) => ({ room: d.room, off: R(d.room)?.suivi ? (L?.room === d.room ? L.off : 0) : d.annexe ? 1 : 0, start: d.start, end: d.end, lab: L && L.k === key(d) ? L.lab : gen(d), color: /^#[0-9a-f]{6}$/i.test(d.color) ? d.color.toLowerCase() : GREY });
    const known = new Map(), people = new Set(), ids = new Set(docs.map(d => d.id));
    for (const d of docs) { if (d.montage) people.add(norm(d.montage)); const L = liens[d.id]; if (L && L.k === key(d) && !R(d.room)?.suivi) known.set(L.lab, { film: d.film || '', montage: d.montage || '', prod: d.prod || '', option: !!d.option }); }
    let todo = [];
    for (const d of docs) {
      const L = liens[d.id], p = proj(d, L), old = d.start < cut, no = P.byRoom[d.room]?.[p.off] === undefined;
      if (old && !L) continue;
      if (old || no) { if (L) { take(sig(L)); out[d.id] = L; } pb.push({ id: d.id, t: d.title, w: old ? 'avant le début de la zone reliée' : p.off ? 'cette salle n’a pas de deuxième colonne dans Google, on ne peut rien y placer à côté' : 'cette salle n’a pas de colonne dans Google' }); continue; }
      let c = take(sig(p)); if (!c && !L && R(d.room)?.suivi) for (let o = 1; o < P.byRoom[d.room].length && !c; o++) c = take(sig({ ...p, off: o }));
      if (c) link(d.id, c, key(d)); else todo.push({ d, L, p });
    }
    todo = todo.filter(t => {
      if (!t.L) { push.push({ d: t.d, to: t.p }); return false; }
      const c = take(sig(t.L)); if (c) { push.push({ d: t.d, from: c, L: t.L, to: t.p }); return false; }
      return true;
    });
    for (const id in liens) if (!ids.has(id)) { const c = take(sig(liens[id])); if (c) clear.push({ id, from: c, L: liens[id] }); }
    const pairs = [];
    for (const t of todo) for (const c of P.cells) {
      if (taken.has(c.id)) continue; const L = t.L, same = c.lab === L.lab, ov = c.start <= L.end && L.start <= c.end, gap = Math.abs(num(c.start) - num(L.start));
      const s = same && (c.room === L.room || ov) ? 300 : c.room === L.room && c.off === L.off && ov ? 200 : same && gap <= 21 ? 100 : 0;
      if (s && gap <= 60) pairs.push({ t, c, s: s - gap });
    }
    pairs.sort((a, b) => b.s - a.s);
    for (const { t, c } of pairs) {
      if (t.done || taken.has(c.id)) continue; t.done = true; taken.add(c.id);
      const suivi = !!R(c.room)?.suivi, ax = !suivi && c.off === 1, f = c.lab === t.L.lab && t.L.k === key(t.d) ? { film: t.d.film || '', montage: t.d.montage || '', prod: t.d.prod || '', option: !!t.d.option } : fields(c.lab, suivi, known, people);
      const n = make(c, f, t.d.note, ax); upd.push({ id: t.d.id, data: n }); link(t.d.id, c, key(n));
    }
    for (const t of todo) if (!t.done) { if (sig(t.p) !== sig(t.L)) push.push({ d: t.d, to: t.p }); else del.push({ id: t.d.id, t: t.d.title }); }
    for (const c of P.cells) if (!taken.has(c.id)) { const suivi = !!R(c.room)?.suivi, ax = !suivi && c.off === 1; add.push({ c, data: make(c, fields(c.lab, suivi, known, people), '', ax) }); }

    /* Une case occupée dans Google n'est jamais écrasée */
    let act = push.map(p => { const x = P.byRoom[p.to.room][p.to.off], y = P.rowOf(p.to.start), y1 = P.rowOf(p.to.end) + 1; return { ...p, x, y, y1, bad: y1 > P.last ? 'la feuille Google s’arrête avant cette date' : '' }; });
    for (let again = true; again;) {
      again = false; const freed = new Set(clear.map(c => c.from.id)); act.forEach(p => !p.bad && p.from && freed.add(p.from.id));
      const used = new Map();
      for (const p of act) { if (p.bad) continue;
        const s = R(p.to.room)?.suivi, X = P.byRoom[p.to.room], libre = x => { for (let y = p.y; y < p.y1; y++) { const c = y + ',' + x, o = P.occ.get(c); if ((o && !freed.has(o)) || used.has(c)) return false; } return true; };
        const x = (s ? [p.x, ...X] : [p.x]).find(libre);
        if (x === undefined) { p.bad = s ? `il y a déjà ${X.length} inscriptions en même temps dans cette colonne` : 'la case est déjà occupée dans Google'; again = true; }
        else if (x !== p.x) { p.x = x; p.to = { ...p.to, off: X.indexOf(x) }; }
        if (!p.bad) for (let y = p.y; y < p.y1; y++) used.set(y + ',' + p.x, 1);
      }
    }
    const req = [], sid = P.sheetId, G = (x, y, y1) => ({ sheetId: sid, startRowIndex: y, endRowIndex: y1, startColumnIndex: x, endColumnIndex: x + 1 });
    const wipe = c => {
      if (c.y1 - c.y > 1) req.push({ unmergeCells: { range: G(c.x, c.y, c.y1) } });
      for (let y = c.y; y < c.y1;) { const we = v => [0, 6].includes(new Date(P.dayOf(v) * DAY).getUTCDay()); let e = y + 1; while (e < c.y1 && we(e) === we(y)) e++;
        req.push({ repeatCell: { range: G(c.x, y, e), cell: we(y) ? { userEnteredFormat: { backgroundColorStyle: { rgbColor: rgb('#d9d9d9') } } } : {}, fields: (notes ? 'note,' : '') + 'userEnteredValue,userEnteredFormat.backgroundColorStyle' } }); y = e; }
    };
    clear.forEach(c => wipe(c.from));
    for (const p of act) if (!p.bad && p.from) wipe(p.from);
    for (const p of act) {
      if (p.bad) { pb.push({ id: p.d.id, t: p.d.title, w: p.bad }); if (p.L) out[p.d.id] = p.L; continue; }
      if (p.y1 - p.y > 1) req.push({ mergeCells: { range: G(p.x, p.y, p.y1), mergeType: 'MERGE_ALL' } });
      req.push({ repeatCell: { range: G(p.x, p.y, p.y1), cell: { userEnteredFormat: { backgroundColorStyle: { rgbColor: rgb(p.to.color) }, horizontalAlignment: 'CENTER', verticalAlignment: 'MIDDLE', wrapStrategy: 'WRAP' } }, fields: 'userEnteredFormat.backgroundColorStyle,userEnteredFormat.horizontalAlignment,userEnteredFormat.verticalAlignment,userEnteredFormat.wrapStrategy' } });
      req.push({ updateCells: { start: { sheetId: sid, rowIndex: p.y, columnIndex: p.x }, rows: [{ values: [{ userEnteredValue: { stringValue: p.to.lab }, ...(notes && p.d.note ? { note: p.d.note } : {}) }] }], fields: 'userEnteredValue' + (notes ? ',note' : '') } });
      link(p.d.id, p.to, key(p.d));
    }
    return { req, upd, del, add, clear, liens: out, link, pb, big: Math.max(del.length, clear.length, add.length > 25 ? 99 : 0) > 8, sent: act.filter(p => !p.bad).length };
  }
  function make(c, f, note, ax) {
    return { title: [f.film, f.montage, f.prod].filter(Boolean).join(' / '), film: f.film, montage: f.montage, prod: f.prod, room: c.room, start: c.start, end: c.end, color: c.color, option: !!f.option, note: note || '', ...(ax ? { annexe: true } : {}) };
  }
  root.LFBSync = { readInput, colorInput, parse, addColors, plan, extend, key, sig, fields, make, norm };
})(typeof window === 'undefined' ? globalThis : window);
