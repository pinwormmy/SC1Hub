(() => {
    const { $, app, version, builds, race, esc, guide, practice, options, resultTable } = window.scTools;
    const { clock, compare, compareBuild, filter, report } = scReplay;
    const label = player => player.name + ' · ' + (race[player.race] || '랜덤');
    let worker, timer, sequence = 0;
    let question;

    app.innerHTML = `<div class="lab-drop" id="drop">
        <h2>리플레이를 여기에 놓으세요</h2>
        <label>스타1 리플레이 선택 · 최대 16MB
        <input type="file" id="rep" accept=".rep"></label>
        <p>파일과 선수명은 브라우저 안에서만 분석합니다. 이 창을 닫거나 초기화하면 화면의 분석 결과가 사라집니다.</p>
        <button id="clear" hidden>분석 초기화</button>
        <p id="repStatus" role="status"></p></div>
        <section id="match"></section>
        <details><summary>지원 범위와 계산 기준</summary>
        <p>브루드워 구버전·리마스터의 일반 밀리 리플레이를 권장합니다. 관전자·컴퓨터를 제외하며, 유즈맵이나 일부 구버전은 정확히 읽지 못할 수 있습니다.</p>
        <p>리플레이 프레임을 게임 속도 기준으로 환산합니다. 일시 정지나 속도 변경은 실제 소요 시간과 다를 수 있습니다.
        채팅을 제외하고 부대 선택과 반복 명령을 포함한 원시 APM입니다. 자원, 생산 성공, 취소 여부와 승패는 추정하지 않습니다.</p>
        <p>최대 6시간, 압축 해제 32MB, 명령 20만 건, 처리 시간 20초까지 분석합니다.
        파서 ${guide('https://github.com/ShieldBattery/broodrep', 'broodrep 0.6.0')} · ${guide('/js/vendor/broodrep-0.6.0/LICENSE-MIT.txt', 'MIT 라이선스')}</p></details>`;

    function clear(status = '') {
        sequence++;
        worker?.terminate();
        clearTimeout(timer);
        question?.abort();
        $('#clear').hidden = !status;
        $('#match').replaceChildren();
        $('#repStatus').textContent = status;
        $('#rep').value = '';
    }
    async function load(file) {
        if (!file) return;
        if (!/\.rep$/i.test(file.name) || file.size === 0 || file.size > 16 * 1024 * 1024) {
            clear('비어 있지 않은 16MB 이하 .rep 파일을 선택하세요.');
            return;
        }
        clear('선수와 명령 기록을 읽는 중입니다.');
        const request = sequence;
        timer = setTimeout(() => clear('분석 시간이 초과됐어요. 더 짧은 경기를 선택하세요.'), 20000);
        try {
            const input = await file.arrayBuffer();
            if (request !== sequence) return;
            worker = new Worker('/js/tools/replay-worker.js?v=' + encodeURIComponent(version), { type: 'module' });
            worker.onerror = () => {
                if (request === sequence) clear('분석 모듈을 불러올 수 없어요. 브라우저를 업데이트하고 다시 시도하세요.');
            };
            worker.onmessage = ({ data }) => {
                if (request !== sequence) return;
                worker.terminate();
                clearTimeout(timer);
                if (data.error) return clear(data.error);
                $('#repStatus').textContent = '분석 완료 · ' + data.players.length + '명';
                show(data);
            };
            worker.postMessage(input, [input]);
        } catch {
            if (request === sequence) clear('파일을 열 수 없습니다. 최신 브라우저를 사용해 주세요.');
        }
    }
    $('#rep').onchange = e => load(e.target.files[0]);
    $('#clear').onclick = () => clear();
    for (const event of ['dragover', 'dragleave', 'drop']) {
        $('#drop').addEventListener(event, e => {
            e.preventDefault();
            $('#drop').classList.toggle('is-over', event === 'dragover');
            if (event === 'drop') load(e.dataTransfer.files[0]);
        });
    }
    function jump(event, player) {
        return event ? `<button data-at="${event.at}" data-owner="${player}" data-kind="${event.group}">${clock(event.at)}</button>` : '기록 없음';
    }

    function comparisons(selected) {
        if (!selected.some(player => player.timeline.length)) {
            return '<p class="lab-output">분석 가능한 주요 명령이 없어요. 아래에서 분당 행동 수를 확인하세요.</p>';
        }
        return `<h3>첫 명령 시각 비교</h3>
            <p class="lab-sub">시간을 누르면 해당 명령으로 이동합니다. 같은 역할의 건물이나 병력을 묶었어요. 종족과 빌드가 다르면 시간 차이로 우열을 가릴 수 없습니다.</p>
            <div id="repMilestones" class="lab-scroll rep-times"><table><thead><tr><th>항목</th><th>선수 A</th>
                ${selected.length > 1 ? '<th>선수 B</th><th>시각 차이</th>' : ''}</tr></thead><tbody>
            ${compare(selected).map(row => `<tr><th scope="row">${row.label}</th>
                ${row.events.map((e, i) => `<td>${jump(e, i)}${e ? `<small>${esc(e.text.split(' (')[0])}</small>` : ''}</td>`).join('')}
                ${selected.length > 1 ? `<td>${row.difference}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
    }

    function practiceTable(build, player) {
        const steps = compareBuild(build, player.timeline);
        const timed = steps.some(s => s.checkpoint);
        return `<p class="lab-sub">빌드에 적힌 순서와 인구수입니다. 리플레이에서는 종류별 첫 명령만 찾습니다. 재시도·취소가 포함될 수 있으며 실제 인구수나 생산 수량은 알 수 없어요.</p>
            <div class="lab-scroll rep-times"><table><thead><tr><th>공략 순서</th>
            ${timed ? '<th>참고 시각</th>' : ''}<th>선수 A</th>${timed ? '<th>시각 차이</th>' : ''}</tr></thead>
            <tbody>${steps.map(({ step, event, checkpoint, offset }) => `<tr>
                <th scope="row">${step.supply ? `<b>${esc(step.supply)}</b> ` : ''}${esc(step.action)}</th>
                ${timed ? `<td>${esc(checkpoint?.time || '—')}</td>` : ''}<td>${jump(event, 0)}</td>
                ${timed ? `<td>${offset || '—'}</td>` : ''}</tr>`).join('')}</tbody></table></div>
            <p>${guide(build.sourceUrl, build.name + ' 원문')} · ${practice(build.id)}</p>`;
    }

    function show({ mapName, seconds, players, speed }) {
        const list = players.map(label);
        $('#match').innerHTML = `<h2>${esc(mapName)} · ${clock(seconds)}</h2>
            <p>${esc(speed)} · 비교할 선수를 고르세요.</p>
            <div class="lab-grid"><label>선수 A<select id="playerA">${options(list, '0')}</select></label>
            ${players.length > 1 ? `<label>선수 B<select id="playerB">${options(list, '1')}</select></label>` : ''}</div>
            <div id="comparison"></div>`;
        function update(e) {
            question?.abort();
            if ($('#playerB') && $('#playerA').value === $('#playerB').value) {
                const other = e.target.id === 'playerA' ? $('#playerB') : $('#playerA');
                other.selectedIndex = (e.target.selectedIndex + 1) % players.length;
            }
            const selected = [players[$('#playerA').value], players[$('#playerB')?.value]].filter(Boolean);
            const [a, b] = selected;
            const related = b ? builds.filter(item => item.id.startsWith(a.race + 'v' + b.race + '-')) : [];
            const plans = builds.filter(item => item.id.startsWith(a.race + 'v'));
            const pair = b && race[a.race] && race[b.race] ? `?me=${a.race}&amp;vs=${b.race}` : '';
            const opponent = pair ? '/' + a.race + 'v' + b.race : '';
            const heading = ['A', 'B'].slice(0, selected.length);
            $('#comparison').innerHTML = `${resultTable(['선수', 'APM', '명령 수', '첫 멀티 후보'],
                selected.map((p, i) => [heading[i], p.apm, p.count.toLocaleString(), clock(p.expansion)]))}
                <p>첫 멀티 후보는 추가 커맨드·넥서스·해처리의 첫 건설 명령입니다. 본진 생산용 해처리나 취소된 명령도 포함될 수 있습니다.</p>
                ${comparisons(selected)}
                ${plans.length && a.timeline.length ? `<details id="repPlan"><summary>선수 A와 빌드 타이머 공략 비교</summary>
                    <label>비교할 공략<select id="repBuild">
                        ${options(Object.fromEntries(plans.map(p => [p.id, p.matchup + ' · ' + p.name])), related[0]?.id)}
                    </select></label><div id="repSteps"></div></details>` : ''}
                <h3>분당 행동 수</h3>
                <div class="lab-scroll rep-chart"><table><thead><tr><th>구간 시작</th>
                    ${heading.map(h => `<th>선수 ${h}</th>`).join('')}</tr></thead><tbody id="activity"></tbody></table></div>
                <p class="lab-sub">마지막 구간이 1분 미만이면 해당 구간의 실제 행동 수를 표시합니다. 시각을 누르면 해당 구간의 명령으로 이동합니다.</p>
                <h3>빌드와 주요 명령 비교</h3>
                <div class="lab-grid"><label>명령 종류<select id="kind">
                ${options({ build: '건설·건물 변태', unit: '생산', tech: '연구·업그레이드', etc: '취소·기타', all: '전체 주요 명령' })}</select></label>
                <label>구간<select id="minute"><option value="-1">전체 경기</option>
                ${a.buckets.map((_, i) => `<option value="${i}">${clock(i * 60)} ~ ${clock(Math.min((i + 1) * 60, seconds))}</option>`).join('')}</select></label>
                <label>선수<select id="repOwner"><option value="-1">모두</option>
                    ${heading.map((h, i) => `<option value="${i}">선수 ${h}</option>`).join('')}</select></label>
                <label>명령 검색<input type="search" id="repSearch" maxlength="60" placeholder="드라군, 마린, 발업 …"></label></div>
                <div class="lab-row"><span id="repCount" role="status"></span><button id="repReset">필터 초기화</button>
                    <button id="repDownload">익명 기록 저장</button></div>
                <p class="lab-sub">선수명과 맵 이름을 뺀 요약, 분당 행동 수, 필터에 맞는 명령을 이 기기에 텍스트 파일로 저장합니다.</p>
                <div id="events"></div><p class="lab-sub">좌표는 맵 타일 기준입니다. 같은 자리에 2초 안에 반복한 건설 명령은 한 줄로 묶습니다.
                ${selected.some(p => p.truncated) ? '선수당 처음 5,000건까지만 표시합니다.' : ''}</p>
                <div class="lab-output"><h3>선수 A 관점으로 복기하기</h3>
                ${related.map(item => `<p>${guide(item.sourceUrl, item.matchup + ' ' + item.name)} · ${practice(item.id)}</p>`).join('')}
                ${a.race === 'z' && b?.race === 'z' ? guide('/boards/zvszboard/readPost?postNum=9', '저저전 빌드 판별') : ''}
                <div class="lab-row"><a href="/tools/scout${opponent}">정찰 단서로 빌드 판독</a><a href="/tools/match-log${pair}">전적 수첩에 기록</a></div>
                </div>
                <details><summary>초반 빌드를 AI에게 질문하기</summary>
                <form id="ask"><label>보낼 질문<textarea id="message" rows="6" maxlength="1000" required></textarea></label>
                <p>아래 버튼을 누르면 위 질문만 SC1Hub AI에 전송되며 일일 질문 횟수가 사용됩니다. 이름과 개인정보를 넣지 마세요.</p>
                <button class="lab-primary">질문 전송</button><p id="response" role="status"></p></form></details>`;
            const max = Math.max(1, ...selected.flatMap(p => p.buckets));
            $('#activity').innerHTML = a.buckets.map((_, i) => `<tr><td><button data-minute="${i}">${clock(i * 60)}</button></td>
                ${selected.map(p => `<td>${p.buckets[i]}<progress aria-label="${esc(label(p))} 행동 수" value="${p.buckets[i]}" max="${max}"></progress></td>`).join('')}</tr>`).join('');
            const events = selected.flatMap((p, n) => p.timeline.map(item => ({ ...item, n }))).sort((x, y) => x.at - y.at);
            if ($('#repBuild')) {
                const plan = $('#repBuild');
                plan.onchange = () => {
                    $('#repSteps').innerHTML = practiceTable(plans.find(p => p.id === plan.value), a);
                };
                plan.onchange();
            }
            let filtered;
            function timeline(limit = 50, highlight = null) {
                filtered = filter(events, { owner: Number($('#repOwner').value), kind: $('#kind').value,
                    minute: Number($('#minute').value), keyword: $('#repSearch').value, lastMinute: a.buckets.length - 1 });
                const index = highlight === null ? -1 : filtered.findIndex(e => e.at === highlight);
                limit = Math.max(limit, index + 1);
                $('#repCount').textContent = `주요 명령 ${filtered.length.toLocaleString()}건`;
                $('#repDownload').disabled = !filtered.length && events.length > 0;
                $('#events').innerHTML = filtered.length ? resultTable(['시각', ...heading.map(h => '선수 ' + h)],
                    filtered.slice(0, limit).map(e => [clock(e.at), ...selected.map((_, i) => i === e.n ? e.text : '')]))
                    + (filtered.length > limit ? `<button id="more">더 보기 · ${limit} / ${filtered.length}</button>` : '')
                    : '<p>선택한 조건에 해당하는 명령이 없습니다.</p>';
                if ($('#more')) $('#more').onclick = () => timeline(limit + 100);
                if (index !== -1) {
                    const tr = $('#events tbody').rows[index];
                    tr.classList.add('rep-selected');
                    tr.tabIndex = -1;
                    tr.focus({ preventScroll: true });
                    tr.scrollIntoView({ block: 'center' });
                }
            }
            $('#repDownload').onclick = () => {
                const url = URL.createObjectURL(new Blob([report(selected, filtered)], { type: 'text/plain;charset=utf-8' }));
                window.scTools.download(url, 'sc1hub-replay.txt');
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            };
            function focusMinute(minute, owner = '-1', kind = 'all', at = null) {
                $('#minute').value = String(minute);
                $('#repOwner').value = owner;
                $('#kind').value = kind;
                $('#repSearch').value = '';
                timeline(50, at);
            }
            $('#comparison').onclick = e => {
                const jump = e.target.closest('button[data-at]');
                if (!jump) return;
                const { at, owner, kind } = jump.dataset;
                focusMinute(Math.min(a.buckets.length - 1, Math.floor(Number(at) / 60)), owner, kind, Number(at));
            };
            $('#repReset').onclick = () => focusMinute(-1);
            $('#activity').onclick = e => {
                const target = e.target.closest('button');
                if (!target) return;
                focusMinute(target.dataset.minute);
                $('#kind').scrollIntoView({ block: 'center' });
            };
            $('#repSearch').oninput = $('#repOwner').onchange = $('#minute').onchange = $('#kind').onchange = () => timeline();
            timeline();
            $('#message').value = selected.map((p, i) => `선수 ${heading[i]} (${race[p.race] || '랜덤'}) 건설 명령
${p.timeline.filter(e => e.group === 'build').slice(0, 10).map(e => clock(e.at) + ' ' + e.text.split(' (')[0]).join(' → ') || '없음'}`)
                .join('\n') + '\n건설 성공 여부는 몰라. 선수 A 관점에서 초반 정찰 포인트와 빌드 개선점을 알려줘.';
            $('#ask').onsubmit = ask;
        }
        $('#playerA').onchange = update;
        if ($('#playerB')) $('#playerB').onchange = update;
        update();
    }
    async function ask(e) {
        e.preventDefault();
        const button = $('#ask button');
        const response = $('#response');
        const message = $('#message').value.trim();
        if (!message || button.disabled) return;
        button.disabled = true;
        response.textContent = '답변을 기다리는 중입니다.';
        question = new AbortController();
        const request = question;
        const timeout = setTimeout(() => request.abort(), 60000);
        try {
            const res = await fetch('/api/assistant/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message }), signal: request.signal });
            const data = await res.json();
            response.textContent = data.answer || data.error || '답변을 받지 못했어요.';
        } catch {
            response.textContent = '답변을 받지 못했어요. 잠시 후 다시 시도하세요.';
        } finally {
            clearTimeout(timeout);
            button.disabled = false;
        }
    }
})();
