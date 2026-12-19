(() => {
    const { app, $, builds, race, esc, options, day, shift, store, download, resultTable,
        initialRace, matchup, matchupGuide, practice } = window.scTools;
    const key = 'matches.v1';
    const maxGames = 5000;
    const outcomes = { w: '승', l: '패', d: '무' };
    const reasons = ['정찰 부족', '빌드 선택', '인구수 막힘', '초반 방어', '견제 피해', '물량·운영', '교전·컨트롤', '기타'];
    const maps = ['투혼', '폴리포이드', '서킷 브레이커', '헌터', '빠른무한', '버터', '어센션', '마리골드', '머즐 플래시', '뉴 노멀'];
    const validText = (s, length) => typeof s === 'string' && s.trim().length > 0 && s.length <= length;
    function valid(row) {
        return row && typeof row === 'object' && typeof row.id === 'string' && /^[a-z0-9-]{12,64}$/i.test(row.id)
            && typeof row.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(row.date) && Number.isFinite(Date.parse(row.date))
            && row.date >= '1998-01-01' && row.date <= day() && shift(row.date, 0) === row.date
            && [row.me, row.vs].every(x => typeof x === 'string' && Object.hasOwn(race, x))
            && typeof row.outcome === 'string' && Object.hasOwn(outcomes, row.outcome)
            && validText(row.map, 32) && validText(row.build, 50)
            && (row.outcome === 'l' ? reasons.includes(row.reason) : row.reason === '')
            && typeof row.memo === 'string' && row.memo.length <= 300;
    }
    const getRows = () => store.read(key).filter(valid);
    let games = getRows();
    let editing = null;
    let limit = 15;
    app.innerHTML = `<div class="lab-kicker">이 브라우저에만 저장 · 한국 날짜 기준</div>
        <h2 id="entryTitle">한 판 기록하기</h2>
        <form id="entry">
        <div class="lab-grid">
            <label>경기 날짜<input type="date" id="date" min="1998-01-01" max="${day()}" value="${day()}" required></label>
            <label>내 종족<select id="me">${options(race, initialRace('me', games[0]?.me || 'p'))}</select></label>
            <label>상대 종족<select id="vs">${options(race, initialRace('vs', 't'))}</select></label>
            <label>맵<input list="maps" id="map" maxlength="32" required placeholder="투혼"></label>
            <label>내 빌드<input list="buildList" id="build" maxlength="50" placeholder="직접 입력 또는 선택"></label>
            <label>경기 결과<select id="outcome">${options(outcomes)}</select></label>
            <label id="loss" hidden>패배 원인<select id="reason">${options(Object.fromEntries(reasons.map(x => [x, x])), '기타')}</select></label>
        </div>
        <datalist id="maps"></datalist><datalist id="buildList"></datalist>
        <label>복기 메모 (선택)<textarea id="memo" rows="2" maxlength="300" placeholder="예) 벌처 진입로에 첫 드라군 두기"></textarea></label>
        <div class="lab-row"><button class="lab-primary" id="save">전적 저장</button>
        <button id="cancel" type="button" hidden>수정 취소</button><span id="feedback" role="status"></span></div>
        </form>
        <h3>승률 분석</h3>
        <div class="lab-grid">
        <label>기간<select id="period">${options({ all: '전체 기간', today: '오늘', week: '최근 7일', month: '최근 30일' })}</select></label>
        <label>종족전<select id="filterPair"></select></label>
        <label>맵<select id="filterMap"></select></label></div>
        <div id="stats"></div>
        <h3>경기 기록</h3><div id="records"></div>
        <details><summary>전체 전적 백업·복원</summary>
        <p>사이트 데이터 삭제나 기기 교체 전 백업해 두세요. 메모까지 담긴 파일이므로 다른 사람에게 전달하지 마세요.
        복원은 같은 ID를 건너뛰고 새 기록만 추가합니다. 최대 ${maxGames.toLocaleString()}경기입니다.</p>
        <button id="backup">백업 내려받기</button>
        <label>SC1Hub 전적 파일 가져오기<input type="file" id="import" accept=".json,application/json"></label>
        <p id="importStatus" role="status"></p></details>`;
    const pair = row => row.me + row.vs;
    const suggestions = values => Array.from(new Set(values)).map(s => `<option value="${esc(s)}"></option>`).join('');
    function updateSuggestions() {
        const me = $('#me').value, vs = $('#vs').value;
        $('#buildList').innerHTML = suggestions([...builds.filter(b => b.id.startsWith(me + 'v' + vs + '-')).map(b => b.name),
            ...games.filter(r => pair(r) === me + vs && r.build !== '미기록').map(r => r.build)]);
        $('#maps').innerHTML = suggestions([...maps, ...games.map(r => r.map)]);
    }
    function loss() { $('#loss').hidden = $('#outcome').value !== 'l'; }
    function reset() {
        editing = null;
        $('#entryTitle').textContent = '한 판 기록하기';
        $('#cancel').hidden = true;
        $('#save').textContent = '전적 저장';
        $('#date').max = $('#date').value = day();
        $('#memo').value = $('#build').value = '';
        $('#map').value = games[0]?.map || '투혼';
        $('#reason').value = '기타';
        $('#outcome').value = 'w';
        loss();
        updateSuggestions();
    }
    function save(next) {
        if (next.length > maxGames) throw Error('최대 기록 수를 넘었습니다. 먼저 백업하고 일부 기록을 정리해 주세요.');
        if (JSON.stringify(getRows()) !== JSON.stringify(games)) throw Error('다른 탭에서 전적이 변경됐어요. 새로고침 후 다시 시도하세요.');
        if (!store.write(key, next)) throw Error('저장 실패 · 브라우저의 저장 권한과 남은 공간을 확인하세요.');
        games = next;
        limit = 15;
        refresh();
    }
    $('#entry').onsubmit = e => {
        e.preventDefault();
        const id = editing || crypto.randomUUID();
        const row = { id };
        for (const field of ['date', 'me', 'vs', 'map', 'build', 'outcome', 'reason', 'memo']) {
            row[field] = $('#' + field).value.trim();
        }
        if (row.outcome !== 'l') row.reason = '';
        row.build ||= '미기록';
        try {
            if (!valid(row)) throw Error('날짜와 맵 이름을 확인하세요.');
            save(editing ? games.map(r => r.id === id ? row : r) : [row, ...games]);
            $('#feedback').textContent = (editing ? '수정' : '저장') + '했습니다. ' + row.map + ' · ' + outcomes[row.outcome];
            reset();
        } catch (err) { $('#feedback').textContent = err.message; }
    };
    $('#records').onclick = e => {
        if (e.target.id === 'moreRows') {
            limit += 25;
            refresh();
            return;
        }
        const { edit, remove } = e.target.dataset;
        const row = games.find(r => r.id === (edit || remove));
        if (!row) return;
        if (remove) {
            if (!confirm(row.date + ' ' + row.map + ' 경기 한 건을 삭제할까요?')) return;
            try {
                save(games.filter(r => r.id !== remove));
                if (editing === remove) reset();
            } catch (err) { $('#recordStatus').textContent = err.message; }
            return;
        }
        editing = row.id;
        for (const field of ['date', 'me', 'vs', 'map', 'build', 'outcome', 'reason', 'memo']) {
            $('#' + field).value = field === 'reason' ? row.reason || '기타' : row[field];
        }
        loss();
        updateSuggestions();
        $('#cancel').hidden = false;
        $('#feedback').textContent = '';
        $('#entryTitle').textContent = '경기 기록 수정';
        $('#save').textContent = '수정 저장';
        $('#entryTitle').scrollIntoView({ block: 'start' });
        $('#map').focus({ preventScroll: true });
    };

    function summarize(rows) {
        let wins = 0, losses = 0;
        for (const row of rows) {
            if (row.outcome === 'w') wins++;
            if (row.outcome === 'l') losses++;
        }
        const decided = wins + losses;
        const rate = decided ? wins / decided : null;
        return { wins, losses, draws: rows.length - decided, decided, rate, percent: rate === null ? '—' : (rate * 100).toFixed(1) + '%' };
    }
    function groups(rows, getKey) {
        const sets = new Map();
        for (const row of rows) {
            const key = getKey(row);
            if (!sets.has(key)) sets.set(key, []);
            sets.get(key).push(row);
        }
        return Array.from(sets, ([name, items]) => ({ name, ...summarize(items) }))
            .sort((a, b) => b.decided - a.decided);
    }
    function breakdown(title, data, open = false) {
        return `<details ${open ? 'open' : ''}><summary>${title}</summary>${resultTable(['구분', '승', '패', '무', '승률'],
            data.map(r => [r.name, r.wins, r.losses, r.draws, r.percent]))}</details>`;
    }
    function stats(rows) {
        const total = summarize(rows);
        const matches = groups(rows, pair);
        const weak = matches.filter(r => r.losses > 0).sort((a, b) => a.rate - b.rate)[0];
        const losses = groups(rows.filter(r => r.outcome === 'l'), r => r.reason);
        let help = '';
        if (weak) {
            const [me, vs] = weak.name;
            const build = builds.find(b => b.id.startsWith(me + 'v' + vs + '-'));
            help = `<div class="lab-output"><strong>먼저 복기할 종족전 · ${matchup(me, vs)}</strong>
                <p>${weak.wins}승 ${weak.losses}패 · ${weak.percent} ${weak.decided < 5 ? '· 경기 수가 적어 참고용입니다.' : ''}</p>
                <div class="lab-row">${matchupGuide(me, vs)} ${build ? practice(build.id) : ''}
                <a href="/tools/scout/${me}v${vs}">정찰 복기</a></div></div>`;
        }
        return `<div class="lab-stats"><div>경기<strong>${rows.length}</strong></div>
            <div>승 / 패 / 무<strong>${total.wins} / ${total.losses} / ${total.draws}</strong></div>
            <div>승률<strong>${total.percent}</strong></div></div>
            <p class="lab-sub">무승부는 승률 계산에서 제외합니다.</p>${help}
            ${breakdown('종족전별 승률', matches.map(m => ({ ...m, name: matchup(...m.name) })), true)}
            ${breakdown('맵별 승률', groups(rows, r => r.map))}
            ${breakdown('빌드별 승률', groups(rows, r => r.build))}
            ${breakdown('날짜별 승률', groups(rows, r => r.date).sort((a, b) => b.name.localeCompare(a.name)))}
            ${losses.length ? '<h3>패배 원인</h3>' + resultTable(['원인', '패', '비중'], losses.map(r =>
                [r.name, r.losses, Math.round(100 * r.losses / total.losses) + '%'])) : ''}`;
    }
    function filterOptions(el, items, label) {
        const previous = el.value;
        el.innerHTML = `<option value="">전체</option>` + Array.from(new Set(items)).map(x =>
            `<option value="${esc(x)}" ${previous === x ? 'selected' : ''}>${esc(label(x))}</option>`).join('');
    }
    function refresh() {
        filterOptions($('#filterMap'), games.map(r => r.map), x => x);
        filterOptions($('#filterPair'), games.map(pair), x => matchup(...x));
        const days = { all: null, today: 1, week: 7, month: 30 }[$('#period').value];
        const start = days ? shift(day(), 1 - days) : '';
        const selected = $('#filterPair').value;
        const map = $('#filterMap').value;
        const rows = games.filter(r => r.date >= start && (!selected || selected === pair(r)) && (!map || map === r.map))
            .sort((a, b) => b.date.localeCompare(a.date));
        $('#stats').innerHTML = rows.length ? stats(rows) : '<p>아직 이 조건에 맞는 경기가 없습니다.</p>';
        $('#records').innerHTML = `<p role="status" id="recordStatus">표시 대상 ${rows.length}경기 · 전체 ${games.length}경기</p>`
            + rows.slice(0, limit).map(row => `<details><summary>${row.date} · ${esc(row.map)} · ${matchup(row.me, row.vs)} ·
            <strong class="${row.outcome === 'l' ? 'lab-bad' : row.outcome === 'w' ? 'lab-good' : ''}">${outcomes[row.outcome]}</strong></summary>
            <p>${esc(row.build)}${row.reason ? ' · ' + esc(row.reason) : ''}</p><p>${esc(row.memo)}</p>
            <div class="lab-row"><button data-edit="${row.id}">수정</button><button data-remove="${row.id}">삭제</button></div></details>`).join('')
            + (rows.length > limit ? '<button id="moreRows">더 보기</button>' : '');
        $('#backup').disabled = !games.length;
        updateSuggestions();
    }
    $('#backup').onclick = () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify({ type: 'sc1hub-match-log-v1', games })], { type: 'application/json' }));
        download(url, 'sc1hub-matches-' + day() + '.json');
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    $('#import').onchange = async e => {
        const file = e.target.files[0];
        if (!file) return;
        e.target.value = '';
        const status = $('#importStatus');
        status.textContent = '';
        let rows;
        try {
            if (file.size > 10 * 1024 * 1024) throw Error();
            const data = JSON.parse(await file.text());
            if (data?.type !== 'sc1hub-match-log-v1' || !Array.isArray(data.games)
                || data.games.length > maxGames || !data.games.every(valid)) throw Error();
            const seen = new Set(games.map(row => row.id));
            rows = data.games.filter(row => {
                if (seen.has(row.id)) return false;
                seen.add(row.id);
                return true;
            }).map(({ id, date, me, vs, outcome, map, build, reason, memo }) =>
                ({ id, date, me, vs, outcome, map, build, reason, memo }));
        } catch { status.textContent = '불러오지 못했어요. 10MB 이하의 올바른 전적 백업인지 확인하세요.'; return; }
        if (!rows.length) { status.textContent = '새로 추가할 기록이 없습니다.'; return; }
        if (!confirm(rows.length + '경기를 추가할까요?')) return;
        try {
            save([...games, ...rows]);
            status.textContent = rows.length + '경기를 추가했습니다.';
        } catch (err) { status.textContent = err.message; }
    };
    $('#cancel').onclick = reset;
    $('#me').onchange = $('#vs').onchange = updateSuggestions;
    $('#outcome').onchange = loss;
    $('#period').onchange = $('#filterPair').onchange = $('#filterMap').onchange = () => {
        limit = 15;
        refresh();
    };
    reset();
    refresh();
})();
