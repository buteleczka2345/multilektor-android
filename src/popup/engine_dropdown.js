// [AGENT-EXP] 2026-11-29: własna lista „Silnik mowy” zamiast systemowej listy Chrome.
// Systemowa lista na Windows po zamknięciu potrafi przyjąć pozycję, nad którą była myszka.
// Tu wybór zmienia TYLKO klik albo Enter/Spacja; najechanie myszką/strzałki tylko podświetlają.
// Ukryty <select id="ttsEngineSelect"> zostaje źródłem prawdy — popup.js działa bez zmian (sel.value, 'change').
(function () {
    const sel = document.getElementById('ttsEngineSelect');
    if (!sel) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ml-dd-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    const list = document.createElement('div');
    list.className = 'ml-dd-list';
    list.setAttribute('role', 'listbox');
    list.tabIndex = -1;
    list.hidden = true;
    sel.hidden = true;
    sel.after(btn);
    document.body.appendChild(list);   // fixed + w body: nie przycina go karta z overflow:hidden

    let items = [], active = -1;
    const label = () => { const o = sel.options[sel.selectedIndex]; btn.textContent = o ? o.textContent : '—'; };

    // popup.js ustawia sel.value z kodu (bez zdarzenia) — przechwytujemy, żeby przycisk zawsze pokazywał prawdę.
    const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    Object.defineProperty(sel, 'value', { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); label(); } });
    sel.addEventListener('change', label);

    function build() {   // za każdym otwarciem od nowa — teksty mogą być już przetłumaczone (i18n)
        list.textContent = '';
        items = [];
        for (const el of sel.children) {
            if (el.tagName === 'OPTGROUP') {
                const h = document.createElement('div');
                h.className = 'ml-dd-group';
                h.textContent = el.label;
                list.appendChild(h);
                for (const o of el.children) add(o);
            } else add(el);
        }
    }
    function add(o) {
        const it = document.createElement('div');
        it.className = 'ml-dd-item';
        it.setAttribute('role', 'option');
        it.textContent = o.textContent;
        it.dataset.v = o.value;
        const on = o.value === sel.value;
        it.setAttribute('aria-selected', on ? 'true' : 'false');
        if (on) it.textContent = '✓ ' + o.textContent;
        const i = items.length;
        it.addEventListener('mousemove', () => mark(i));
        it.addEventListener('click', () => choose(i));
        items.push(it);
        list.appendChild(it);
    }
    function mark(i) {   // tylko podświetlenie, wyboru nie zmienia
        if (active >= 0 && items[active]) items[active].classList.remove('hl');
        active = i;
        if (items[i]) { items[i].classList.add('hl'); items[i].scrollIntoView({ block: 'nearest' }); }
    }
    function choose(i) {
        const v = items[i] && items[i].dataset.v;
        close(true);
        if (v == null || v === sel.value) return;
        sel.value = v;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function open() {
        build();
        const r = btn.getBoundingClientRect();
        list.style.left = r.left + 'px';
        list.style.width = r.width + 'px';
        const below = innerHeight - r.bottom - 6, above = r.top - 6;
        const up = below < 180 && above > below;
        list.style.maxHeight = Math.max(120, up ? above : below) + 'px';
        list.style.top = up ? '' : (r.bottom + 2) + 'px';
        list.style.bottom = up ? (innerHeight - r.top + 2) + 'px' : '';
        list.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
        mark(Math.max(0, items.findIndex((it) => it.dataset.v === sel.value)));
        list.focus();
    }
    function close(refocus) {
        if (list.hidden) return;
        list.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
        if (refocus) btn.focus();
    }

    btn.addEventListener('click', () => (list.hidden ? open() : close(true)));
    btn.addEventListener('keydown', (e) => {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }   // strzałki na zamkniętej liście NIE zmieniają silnika
    });
    list.addEventListener('keydown', (e) => {
        const n = items.length;
        if (e.key === 'ArrowDown') mark((active + 1) % n);
        else if (e.key === 'ArrowUp') mark((active - 1 + n) % n);
        else if (e.key === 'Home') mark(0);
        else if (e.key === 'End') mark(n - 1);
        else if (e.key === 'Enter' || e.key === ' ') choose(active);
        else if (e.key === 'Escape' || e.key === 'Tab') { close(e.key === 'Escape'); if (e.key === 'Tab') return; }
        else return;
        e.preventDefault();
    });
    document.addEventListener('mousedown', (e) => { if (!list.hidden && !list.contains(e.target) && e.target !== btn) close(false); });
    addEventListener('blur', () => close(false));   // popup stracił fokus — zamknij bez wyboru
    addEventListener('resize', () => close(false));
    document.addEventListener('scroll', (e) => { if (e.target !== list) close(false); }, true);   // przewijanie samej listy jej nie zamyka
    label();
})();
