(() => {
    const { $, esc, share, options } = window.scTools;
    const { normalize, search, counts, fromHash, toHash } = scGear;
    const data = $('#gearData');
    const headers = Array.from(data.tHead.rows[0].cells, th => th.textContent);
    const records = Array.from(data.tBodies[0].rows, row => {
        const cells = Array.from(row.cells);
        cells.forEach((cell, i) => { cell.dataset.label = headers[i]; });
        const { player: id, tag, alias, source } = row.dataset;
        const label = [cells[6].querySelector('a').textContent.replace(' ↗', ''), cells[6].querySelector('small').textContent].join(' · ');
        return { row, id, name: cells[0].textContent, tag, alias, race: cells[1].textContent, source, label,
            items: cells.slice(2, 6).map(cell => cell.textContent) };
    });
    data.classList.add('gear-labeled');
    function productLinks(rows) {
        for (const link of $('#gearLinks').children) {
            link.hidden = !rows.some(record => record.items.slice(0, 2).some(item =>
                normalize(item).includes(link.dataset.model) && (!link.dataset.switch || item.includes(link.dataset.switch))));
        }
        $('#noGearLink').hidden = !!$('#gearLinks a:not([hidden])');
    }
    $('#gearLinks').addEventListener('click', event => {
        if (event.target.closest('a[data-model]')) window.scTools.track('affiliate_click');
    });
    if (!$('#gearQuery')) {
        productLinks(records);
        return;
    }

    const names = Object.fromEntries(records.map(r => [r.id, r.name]));
    const picks = $('#gearPicks');
    const panel = $('#gearCompare');
    const toggle = $('#gearCompareOpen');
    const expanded = new Set();
    let selected = fromHash(location.hash, records);
    let visible = [];
    function showPanel(open) {
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        toggle.textContent = (open ? '비교 접기' : '선수 비교') + (selected.length ? ' · ' + selected.length + '명' : '');
        productLinks(open && selected.length ? selected : visible);
        $('#gearProducts').textContent = open && selected.length ? '비교 중인 장비의 모델과 옵션' : '모델과 옵션 찾아보기';
    }
    function compare(open, sync = true) {
        if (sync) history.replaceState(history.state, '', location.pathname + location.search + toHash(selected));
        showPanel(open);
        $('#gearStatus').textContent = '';
        $('#gearShare').disabled = $('#gearClear').disabled = !selected.length;
        for (const r of records) {
            const box = r.row.querySelector('.gear-pick input');
            box.checked = selected.includes(r);
            box.disabled = selected.length >= 3 && !selected.some(s => s.id === r.id);
        }
        picks.innerHTML = Array.from({ length: Math.min(3, selected.length + 1) }, (_, i) => {
            const active = selected[i];
            const available = Object.fromEntries(Object.entries(names).filter(([id]) =>
                !selected.some((r, j) => j !== i && r.id === id)));
            const sources = active ? Object.fromEntries(records.filter(r => r.id === active.id)
                .map(r => [r.source, r.label.replace('와이고수 · ', '').replace(' · 사용일 미상', '').replace(' · 과거 프로필', '')])) : {};
            return `<div><label>선수 ${i + 1}<select data-player-pick="${i}"><option value="">${active ? '선택 해제' : '선수 추가'}</option>
                ${options(available, active?.id)}</select></label>
                ${active ? `<label>자료 ${i + 1}<select data-record-pick="${i}">${options(sources, active.source)}</select></label>` : ''}</div>`;
        }).join('');
        $('#gearCompared').innerHTML = !selected.length ? '' :
            `<div class="lab-scroll"><table><thead><tr><th scope="col">구분</th>
            ${selected.map(r => `<th scope="col"><a href="/tools/gear/${esc(r.id)}">${esc(r.name)}</a></th>`).join('')}</tr></thead>
            <tbody>${headers.slice(2, 6).map((name, i) => {
                const common = selected.length > 1 && selected[0].items[i] !== '미확인'
                    && selected.every(r => r.items[i] === selected[0].items[i]);
                return `<tr><th scope="row">${name}${common ? '<br><small class="lab-good">동일</small>' : ''}</th>
                    ${selected.map(r => `<td>${esc(r.items[i])}</td>`).join('')}</tr>`;
            }).join('')}</tbody></table></div>
            <a href="#gearProducts" id="gearToProducts">비교한 모델과 옵션 보기 ↓</a>`;
        if ($('#gearToProducts')) $('#gearToProducts').onclick = event => {
            event.preventDefault();
            $('#gearProducts').scrollIntoView({ block: 'start' });
        };
    }

    for (const r of records) {
        const cell = r.row.cells[0];
        cell.insertAdjacentHTML('beforeend', `<label class="gear-pick"><input type="checkbox" aria-label="${esc(r.name + ' ' + r.label)} 비교">비교</label>`);
        cell.querySelector('input').onchange = e => {
            const i = selected.findIndex(item => item.id === r.id);
            if (i === -1 && selected.length < 3) selected.push(r);
            else if (i !== -1 && !e.target.checked) selected.splice(i, 1);
            else if (i !== -1) selected[i] = r;
            compare(true);
        };
    }

    function filter() {
        const query = $('#gearQuery').value;
        visible = search(records, query, $('#gearRace').value, $('#gearPeriod').value);
        const groups = new Map();
        for (const record of visible) {
            if (!groups.has(record.id)) groups.set(record.id, []);
            groups.get(record.id).push(record);
        }
        for (const { row } of records) {
            row.cells[0].querySelector('.gear-more')?.remove();
            row.hidden = true;
        }
        for (const [id, group] of groups) {
            // Keep the preferred source and its disclosure button first while expanding.
            group.forEach(({ row }, i) => {
                row.hidden = i > 0 && !expanded.has(id);
                data.tBodies[0].append(row);
            });
            const { row } = group[0];
            const count = group.length;
            if (count > 1) {
                const more = document.createElement('button');
                more.className = 'gear-more';
                more.setAttribute('aria-expanded', String(expanded.has(id)));
                more.textContent = expanded.has(id) ? '접기' : '기록 +' + (count - 1);
                more.onclick = () => {
                    if (expanded.has(id)) expanded.delete(id);
                    else expanded.add(id);
                    filter();
                    row.querySelector('.gear-more').focus({ preventScroll: true });
                };
                row.cells[0].append(more);
            }
        }
        $('#gearCount').textContent = groups.size ? `선수 ${groups.size}명 · 자료 ${visible.length}건` : '찾는 선수가 없어요. 이름이나 모델명을 바꿔보세요.';
        $('#gearPopular').hidden = !visible.length;
        $('#gearPopular').innerHTML = '<strong>검색 결과에서 많이 나온 장비</strong>' + ['마우스', '키보드'].map((label, i) =>
            `<p>${label}　${counts(visible, i).slice(0, 3).map(([name, count]) =>
                `<button data-model-query="${esc(name)}">${esc(name)} · ${count}명</button>`).join('') || '확인 자료 없음'}</p>`
        ).join('') + '<p class="lab-sub">모델명별로 한 선수는 한 번만 셉니다. 과거 사용 기록이 포함돼 있어요.</p>';
        showPanel(!panel.hidden);
    }
    $('#gearPopular').onclick = event => {
        if (!event.target.dataset.modelQuery) return;
        $('#gearQuery').value = event.target.dataset.modelQuery;
        filter();
        $('#gearQuery').focus();
    };
    $('#gearRace').onchange = $('#gearPeriod').onchange = $('#gearQuery').oninput = filter;
    $('#gearReset').onclick = () => {
        $('#gearRace').value = $('#gearPeriod').value = $('#gearQuery').value = '';
        expanded.clear();
        filter();
        $('#gearQuery').focus();
    };
    toggle.onclick = () => showPanel(panel.hidden);
    picks.onchange = e => {
        const selector = e.target;
        const isPlayer = selector.hasAttribute('data-player-pick');
        const i = Number(selector.dataset.playerPick ?? selector.dataset.recordPick);
        const record = isPlayer ? records.find(r => r.id === selector.value)
            : records.find(r => r.id === selected[i].id && r.source === selector.value);
        if (record) selected[i] = record;
        else selected.splice(i, 1);
        compare(true);
        picks.querySelector(`[data-${isPlayer ? 'player' : 'record'}-pick="${i}"]`)?.focus({ preventScroll: true });
    };
    $('#gearClear').onclick = () => {
        selected = [];
        compare(true);
        picks.querySelector('select').focus();
    };
    $('#gearShare').onclick = () => share(selected.map(r => r.name).join(' · ') + ' 스타 장비 비교',
        location.origin + '/tools/gear' + toHash(selected), $('#gearStatus'));
    window.addEventListener('hashchange', () => {
        selected = fromHash(location.hash, records);
        compare(!!selected.length, false);
    });
    filter();
    compare(!!selected.length, false);
})();
