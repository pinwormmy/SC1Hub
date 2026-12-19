(() => {
    const { $, esc } = window.scTools;
    const rows = Array.from($('#gearData').tBodies[0].rows);
    const headers = Array.from($('#gearData thead tr').cells, th => th.textContent);
    rows.forEach(row => Array.from(row.cells).forEach((cell, i) => {
        cell.dataset.label = headers[i];
        if (!i) cell.scope = 'row';
    }));
    $('#gearData').classList.add('gear-labeled');
    const normalize = text => text.toLowerCase().replace(/[\s-]/g, '');
    const filter = () => {
        const query = normalize($('#gearQuery').value);
        const race = $('#gearRace').value;
        const shown = rows.filter(row => {
            row.hidden = !!((race && row.cells[1].textContent !== race) || !normalize(row.textContent).includes(query));
            return !row.hidden;
        });
        $('#gearCount').textContent = shown.length ? `선수 ${shown.length}명` : '일치하는 선수가 없습니다. 다른 이름이나 모델을 검색해 보세요.';
        $('#gearPopular').hidden = !shown.length;
        $('#gearPopular').innerHTML = '<strong>조회된 선수 기준 장비 빈도</strong>' + ['마우스', '키보드'].map((label, i) => {
            const counts = new Map();
            shown.map(row => row.cells[i + 2].textContent).filter(item => item !== '미확인')
                .forEach(item => counts.set(item, (counts.get(item) || 0) + 1));
            const popular = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3);
            return `<p>${label} · ${popular.map(([name, count]) => esc(name) + ' ' + count + '명').join(' / ') || '확인 자료 없음'}</p>`;
        }).join('');
        for (const link of $('#gearLinks').children) {
            link.hidden = !shown.some(row => normalize(row.textContent).includes(link.dataset.model));
        }
        $('#noGearLink').hidden = !!$('#gearLinks a:not([hidden])');
    };
    $('#gearRace').onchange = filter;
    $('#gearQuery').oninput = filter;
    $('#gearLinks').addEventListener('click', event => {
        if (event.target.closest('a[data-model]')) window.scTools.track('affiliate_click');
    });
    filter();
})();
