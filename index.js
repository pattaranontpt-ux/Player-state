import * as ST from '../../../../script.js';
import * as EXT from '../../../extensions.js';

const MOD = 'player_state';
const RINGS = [['ขาว', '10+ ปี'], ['เหลือง', '100+ ปี'], ['ม่วง', '1,000+ ปี'], ['ดำ', '10,000+ ปี'], ['แดง', '100,000+ ปี'], ['ส้มทอง', '500,000+ ปี'], ['ทอง', '1,000,000 ปี']];
const BONES = ['หัว', 'ลำตัว', 'หลัง', 'แขนซ้าย', 'แขนขวา', 'ขาซ้าย', 'ขาขวา', 'อื่นๆ'];
const D0 = () => ({ name: '', gender: 'ชาย', age: '', spirit: '', level: '', rings: [], skills: [], bones: [], others: [], items: '', notes: '' });
const DEF = { enabled: true, depth: 1, scan: false, pos: null };

function S() {
    const es = EXT.extension_settings;
    if (!es[MOD]) es[MOD] = {};
    const s = es[MOD];
    for (const k in DEF) if (s[k] === undefined) s[k] = DEF[k];
    if (!s.data) s.data = {};
    const z = D0();
    for (const k in z) if (s.data[k] === undefined) s.data[k] = z[k];
    return s;
}

/* ---------- ข้อความที่ส่งให้ AI ---------- */
function build(d) {
    const L = [];
    const head = [d.name && `ชื่อ ${d.name}`, d.gender, d.age && `อายุ ${d.age}`, d.spirit && `วิญญาณยุทธ์ ${d.spirit}`, d.level && `ระดับ ${d.level}`].filter(Boolean).join(' | ');
    if (head) L.push(head);
    if (d.rings.length) L.push(`วงแหวน ${d.rings.length} วง: ` + d.rings.map((r, i) => `${i + 1}.${RINGS[r.t]?.[0] || '?'}${r.n ? `(${r.n})` : ''}`).join(', '));
    const list = (t, a, f) => { const x = a.map(f).filter(Boolean); if (x.length) L.push(t + ':\n' + x.join('\n')); };
    list('ทักษะวิญญาณ', d.skills, s => s.n && `- ${s.n}${s.r ? ` [วงที่ ${s.r}]` : ''}${s.d ? `: ${s.d}` : ''}`);
    list('กระดูกวิญญาณ', d.bones, b => (b.n || b.a) && `- ${b.p}: ${b.n || ''}${b.a ? ` — ${b.a}` : ''}`);
    list('ทักษะอื่น', d.others, o => o.n && `- ${o.n}${o.d ? `: ${o.d}` : ''}`);
    if (d.items.trim()) L.push('ไอเทม: ' + d.items.trim());
    if (d.notes.trim()) L.push('อื่นๆ: ' + d.notes.trim());
    if (!L.length) return '';
    return '[Player character state. This is authoritative and overrides any older <TS_LV> pc tag. The player character can use only the abilities listed here.]\n' + L.join('\n');
}

function apply() {
    try {
        const s = S(), T = ST.extension_prompt_types || {}, R = ST.extension_prompt_roles || {};
        ST.setExtensionPrompt(MOD, s.enabled ? build(s.data) : '', T.IN_CHAT ?? 1, Math.max(0, parseInt(s.depth) || 0), !!s.scan, R.SYSTEM ?? 0);
    } catch (e) { console.error('[player-state]', e); }
}
function save() { ST.saveSettingsDebounced(); apply(); renderMeta(); }

/* ---------- ตัวช่วยสร้าง UI ---------- */
const h = (t, a = {}, ...k) => {
    const e = document.createElement(t); let val;
    for (const [n, v] of Object.entries(a)) {
        if (n === 'class') e.className = v;
        else if (n === 'value') val = v;
        else if (n === 'checked') e.checked = v;
        else if (n.startsWith('on')) e.addEventListener(n.slice(2), v);
        else e.setAttribute(n, v);
    }
    e.append(...k.flat().filter(x => x != null));
    if (val !== undefined) e.value = val;
    return e;
};
const inp = (o, k, ph, type = 'text') => h('input', { type, placeholder: ph, value: String(o[k] ?? ''), oninput: e => { o[k] = e.target.value; save(); } });
const area = (o, k, ph) => h('textarea', { placeholder: ph, value: o[k] ?? '', oninput: e => { o[k] = e.target.value; save(); } });
const sel = (o, k, opts, cast) => h('select', { value: String(o[k]), onchange: e => { o[k] = cast ? cast(e.target.value) : e.target.value; save(); } },
    opts.map(([v, t]) => h('option', { value: String(v) }, t)));
const row = (label, ...c) => h('label', { class: 'ps-f' }, h('span', {}, label), ...c);

function section(title, arr, mk, render) {
    const list = h('div');
    const draw = () => list.replaceChildren(...arr.map((it, i) => h('div', { class: 'ps-card' },
        h('button', { class: 'ps-x', type: 'button', onclick: () => { arr.splice(i, 1); save(); draw(); } }, 'ลบ'),
        render(it, i))));
    draw();
    return h('div', { class: 'ps-sec' }, h('div', { class: 'ps-sh' }, title), list,
        h('button', { class: 'ps-add', type: 'button', onclick: () => { arr.push(mk()); save(); draw(); } }, '+ เพิ่ม'));
}

let body, hint, pv, cnt, ov, fab;

function renderMeta() {
    if (!hint) return;
    const d = S().data, lv = parseInt(d.level) || 0;
    hint.textContent = lv ? `ระดับ ${lv} = วงแหวน ${Math.floor(lv / 10)} วง (ที่ใส่ไว้ ${d.rings.length} วง)` : '';
    const t = build(d);
    pv.textContent = t || '(ว่าง ไม่ส่งอะไรให้ AI)';
    cnt.textContent = `${t.length} ตัวอักษร`;
}

function buildBody() {
    const d = S().data;
    body.replaceChildren(
        h('div', { class: 'ps-g3' }, row('ชื่อ', inp(d, 'name', 'ชื่อตัวละคร')), row('เพศ', sel(d, 'gender', ['ชาย', 'หญิง', 'อื่นๆ'].map(x => [x, x]))), row('อายุ (ปี)', inp(d, 'age', '6', 'number'))),
        h('div', { class: 'ps-g2' }, row('วิญญาณยุทธ์', inp(d, 'spirit', 'เช่น หญ้าเงินคราม')), row('ระดับพลังวิญญาณ', inp(d, 'level', '1-100', 'number'))),
        hint,
        section('วงแหวนวิญญาณ', d.rings, () => ({ t: 1, n: '' }), (r, i) => [h('div', { class: 'ps-line' }, h('b', {}, `วงที่ ${i + 1}`), sel(r, 't', RINGS.map((x, k) => [k, `${x[0]} ${x[1]}`]), Number)), inp(r, 'n', 'ที่มา/หมายเหตุ (ไม่บังคับ)')]),
        section('ทักษะวิญญาณ', d.skills, () => ({ n: '', r: '', d: '' }), s => [h('div', { class: 'ps-line' }, inp(s, 'n', 'ชื่อทักษะ (ชื่อเต็ม)'), inp(s, 'r', 'วงที่', 'number')), area(s, 'd', 'ผลของทักษะ')]),
        section('กระดูกวิญญาณ', d.bones, () => ({ p: BONES[0], n: '', a: '' }), b => [h('div', { class: 'ps-line' }, sel(b, 'p', BONES.map(x => [x, x])), inp(b, 'n', 'ชื่อ/ที่มา')), area(b, 'a', 'ความสามารถ')]),
        section('ทักษะอื่นๆ', d.others, () => ({ n: '', d: '' }), o => [inp(o, 'n', 'ชื่อทักษะ/เขตแดน/เทคนิค'), area(o, 'd', 'ผลของทักษะ')]),
        row('ไอเทม/อุปกรณ์', area(d, 'items', 'เช่น อาวุธลับ เข็มขัดเก็บของ')),
        row('สถานะ/อื่นๆ', area(d, 'notes', 'เช่น บาดเจ็บ เงื่อนไขพิเศษ'))
    );
    renderMeta();
}

function openPanel(v) { ov.classList.toggle('ps-open', v); if (v) buildBody(); }

/* ---------- ปุ่มลอย (กดค้างเพื่อย้าย) ---------- */
function clampPos(x, y) {
    return { x: Math.min(Math.max(4, x), window.innerWidth - 52), y: Math.min(Math.max(4, y), window.innerHeight - 52) };
}
function place(p) { const c = clampPos(p.x, p.y); fab.style.left = c.x + 'px'; fab.style.top = c.y + 'px'; return c; }

function init() {
    const s = S();
    hint = h('div', { class: 'ps-hint' });
    pv = h('pre', { class: 'ps-pv' });
    cnt = h('span');
    body = h('div', { class: 'ps-body' });

    const foot = h('div', { class: 'ps-foot' },
        h('details', {}, h('summary', {}, 'ข้อความที่ส่งให้ AI (', cnt, ')'), pv),
        h('div', { class: 'ps-opts' },
            h('label', {}, 'ความลึกในแชท ', h('input', { type: 'number', min: '0', max: '20', value: String(s.depth), oninput: e => { s.depth = e.target.value; save(); } })),
            h('label', { class: 'ps-chk' }, h('input', { type: 'checkbox', checked: !!s.scan, onchange: e => { s.scan = e.target.checked; save(); } }), ' ให้ World Info สแกนข้อมูลนี้'),
            h('button', { type: 'button', class: 'ps-reset', onclick: () => { if (confirm('ล้างข้อมูลผู้เล่นทั้งหมด?')) { s.data = D0(); save(); buildBody(); } } }, 'ล้างข้อมูล')));

    const panel = h('div', { class: 'ps-panel' },
        h('div', { class: 'ps-head' }, h('b', {}, 'ข้อมูลผู้เล่น'),
            h('label', { class: 'ps-chk' }, h('input', { type: 'checkbox', checked: s.enabled, onchange: e => { s.enabled = e.target.checked; save(); } }), ' ส่งให้ AI'),
            h('button', { type: 'button', class: 'ps-close', onclick: () => openPanel(false) }, 'ปิด')),
        body, foot);
    ov = h('div', { class: 'ps-ov', onclick: e => { if (e.target === ov) openPanel(false); } }, panel);

    fab = h('button', { class: 'ps-fab', type: 'button', title: 'ข้อมูลผู้เล่น (กดค้างเพื่อย้าย)', 'aria-label': 'ข้อมูลผู้เล่น' });
    document.body.append(ov, fab);
    place(s.pos || { x: window.innerWidth - 64, y: Math.round(window.innerHeight * 0.6) });

    let timer, dragging = false, moved = false, suppress = false, sx = 0, sy = 0, ox = 0, oy = 0;
    fab.addEventListener('contextmenu', e => e.preventDefault());
    fab.addEventListener('pointerdown', e => {
        fab.setPointerCapture(e.pointerId);
        sx = e.clientX; sy = e.clientY; moved = false; dragging = false;
        const r = fab.getBoundingClientRect(); ox = e.clientX - r.left; oy = e.clientY - r.top;
        timer = setTimeout(() => { dragging = true; fab.classList.add('ps-drag'); navigator.vibrate?.(15); }, 350);
    });
    fab.addEventListener('pointermove', e => {
        if (!dragging) { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 8) { clearTimeout(timer); moved = true; } return; }
        place({ x: e.clientX - ox, y: e.clientY - oy });
    });
    const end = () => {
        clearTimeout(timer);
        if (dragging) { s.pos = clampPos(parseFloat(fab.style.left), parseFloat(fab.style.top)); ST.saveSettingsDebounced(); suppress = true; }
        dragging = false; fab.classList.remove('ps-drag');
    };
    fab.addEventListener('pointerup', end);
    fab.addEventListener('pointercancel', end);
    fab.addEventListener('click', () => { if (suppress) { suppress = false; return; } openPanel(true); });
    window.addEventListener('resize', () => { const c = place({ x: parseFloat(fab.style.left) || 0, y: parseFloat(fab.style.top) || 0 }); s.pos = c; });

    apply();
    ST.eventSource?.on?.(ST.event_types?.CHAT_CHANGED, apply);
}

if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
