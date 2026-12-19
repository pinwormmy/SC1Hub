(() => {
    const { app, $, api, member, admin, race, esc, options, guide, resultTable, share } = window.scTools;
    const percent = (count, total) => total ? (count * 100 / total).toFixed(1) + '%' : '—';
    const sum = rows => rows.reduce((n, row) => n + row.votes, 0);
    const dateTime = stamp => stamp.slice(0, 16).replace('T', ' ');
    const optionList = (a, b, best, selected) => {
        const wins = Math.ceil(best / 2);
        const scores = {};
        for (let i = 0; i < wins; i++) scores[wins + '-' + i] = `${a} 승 · ${wins} 대 ${i}`;
        for (let i = 0; i < wins; i++) scores[i + '-' + wins] = `${b} 승 · ${i} 대 ${wins}`;
        return '<option value="">승자와 점수를 선택하세요</option>' + options(scores, selected);
    };
    function distribution(rows, labels = {}) {
        const total = sum(rows);
        if (!total) return '<p>아직 투표가 없어요.</p>';
        return `<div class="lab-distribution">${rows.map(({ label, votes }) =>
            `<div><span>${esc(labels[label] || label)}</span><progress value="${votes}" max="${total}"></progress>
            <span>${votes}표 · ${percent(votes, total)}</span></div>`).join('')}</div>`;
    }
    function match(item, data) {
        const { id, stage, playerA: a, playerB: b, bestOf: best, scoreA, scoreB, resultA, resultB } = item;
        const finished = resultA != null;
        const open = !finished && item.closeAt > data.now && !item.cancelled;
        const votes = data.scores.filter(s => s.fixtureId === id);
        const total = sum(votes);
        const forA = sum(votes.filter(v => Number(v.label[0]) > Number(v.label[2])));
        const prediction = scoreA == null ? '' : scoreA + '-' + scoreB;
        const exact = scoreA === resultA && scoreB === resultB;
        const hit = (scoreA > scoreB) === (resultA > resultB);
        const status = item.cancelled ? '취소 · 집계 제외' : open ? '예측 접수 중' : finished ? '종료' : '마감 · 결과 대기';
        return `<article class="lab-output" id="game-${id}"><div class="lab-kicker">${esc(stage)} · ${status}</div>
            <h3>${esc(a)} vs ${esc(b)} · ${best === 1 ? '단판' : best + '전 ' + Math.ceil(best / 2) + '선승'}</h3>
            <p>마감 ${dateTime(item.closeAt)} KST · ${guide(item.sourceUrl, 'SOOP 공지')}</p>
            ${finished && !item.cancelled ? `<p>결과　<strong>${resultA} 대 ${resultB} · ${esc(resultA > resultB ? a : b)} 승</strong></p>` : ''}
            ${prediction ? `<p>내 예측　${scoreA} 대 ${scoreB} · ${esc(scoreA > scoreB ? a : b)} 승
                ${finished && !item.cancelled ? exact ? ' · 스코어 적중!' : hit ? ' · 승자 적중' : ' · 미적중' : ''}</p>` : ''}
            ${open && member ? `<form class="lab-grid" data-action="predict" data-id="${id}">
                <label>예상 결과<select name="score" required>${optionList(a, b, best, prediction)}</select></label>
                <button class="lab-primary">${prediction ? '예측 변경' : '순위 참여 및 예측 저장'}</button></form>` : ''}
            ${item.cancelled ? '' : `<p>전체 ${total}표 · ${esc(a)} ${percent(forA, total)} / ${esc(b)} ${percent(total - forA, total)}</p>
                <details><summary>스코어별 투표</summary>${distribution(votes)}</details>`}
            ${admin && !item.cancelled ? `<details><summary>관리자 · 경기 관리</summary>
                ${!open ? `<form data-action="result" data-id="${id}"><label>공식 결과<select name="score" required>
                ${optionList(a, b, best, resultA + '-' + resultB)}</select></label>
                <button>결과 ${finished ? '정정' : '등록'}</button></form>` : ''}
                <form data-action="cancel" data-id="${id}"><button>경기 취소 및 순위에서 제외</button></form></details>` : ''}
            <p role="status" class="saved"></p></article>`;
    }
    function practice() {
        return `<details id="practiceGame"><summary>지난 결승전으로 예측 연습하기</summary>
            <p>ASL 시즌22 결승 · 김민철 vs 유영진 · 7전 4선승</p>
            <form data-action="practice"><label>예상 결과<select name="score" required>${optionList('김민철', '유영진', 7)}</select></label>
            <button>실제 결과 확인</button></form><p role="status" id="practiceResult"></p>
            <p>지난 경기입니다. 결과는 저장되지 않고 순위에 포함되지 않습니다.</p></details>`;
    }
    const schedule = `<details id="manage"><summary>관리자 · 공식 대진 등록</summary>
        <p>공지를 확인하고 최초 경기 시작 전으로 마감을 설정하세요. 일정이 바뀌면 기존 경기를 취소하고 새로 등록하세요.</p>
        <form data-action="fixtures"><div class="lab-grid"><label>라운드<input name="stage" maxlength="40" required></label>
        <label>선수 A<input name="playerA" maxlength="24" required></label>
        <label>선수 B<input name="playerB" maxlength="24" required></label>
        <label>경기 방식<select name="bestOf">${options({ 1: '단판', 3: '3전 2선승', 5: '5전 3선승', 7: '7전 4선승' })}</select></label>
        <label>마감 (한국 시간)<input type="datetime-local" name="closeAt" required></label></div>
        <label>SOOP 공식 공지 URL<input name="sourceUrl" type="url" maxlength="500" required></label>
        <button>대진 공개</button></form><p role="status" class="saved"></p></details>`;
    function render(data) {
        const { candidates, popularity, races, myPoll, fixtures, leaders, now } = data;
        const coming = fixtures.filter(f => !f.cancelled && f.resultA == null);
        const past = fixtures.filter(f => f.cancelled || f.resultA != null).reverse();
        const played = past.filter(f => !f.cancelled && f.scoreA != null);
        const hits = played.filter(f => (f.scoreA > f.scoreB) === (f.resultA > f.resultB)).length;
        const exact = played.filter(f => f.scoreA === f.resultA && f.scoreB === f.resultB).length;
        app.innerHTML = `<div class="lab-kicker">ASL 시즌${data.season} · ${dateTime(now)} KST 기준</div>
            <h2>경기별 승자와 스코어 예측</h2>
            <p>마감 전까지 변경할 수 있어요. 예측을 저장하면 결과 확정 후 닉네임과 적중률이 공개됩니다. 금전이나 경품이 없는 팬 투표입니다.</p>
            ${member ? '' : '<p><a href="/login">로그인</a>하면 예측과 응원 투표에 참여할 수 있어요.</p>'}
            <div class="lab-row"><a href="/boards/tipboard/readPost?postNum=99">시즌23 맵 7종 정리</a>
            ${guide('https://ch.sooplive.co.kr/afstar1', 'ASL 공식 방송국')}<button id="refresh">결과 새로고침</button></div>
            ${admin ? schedule : ''}
            ${coming.length ? coming.map(item => match(item, data)).join('') : '<p class="lab-output">현재 접수 중인 경기가 없습니다. 공식 대진이 등록되면 여기에서 예측할 수 있어요.</p>'}
            ${past.length ? `<details><summary>종료·취소된 경기 ${past.length}건</summary>${past.map(item => match(item, data)).join('')}</details>` : ''}
            ${practice()}
            <section id="poll"><h3>어느 종족을 응원하세요?</h3>
            <p>지난 시즌 16강 선수 중 다음 우승을 기대하는 선수를 골라 보세요. 시즌23 출전 여부와 관계없는 인기투표입니다.
            ${guide('https://zdnet.co.kr/view/?no=20260904102314', '시즌22 명단')}</p>
            ${member ? `<form class="lab-grid" data-action="poll">
            <label>응원 종족<select name="race" required><option value="">종족 선택</option>${options(race, myPoll?.race)}</select></label>
            <label>우승 후보<select name="candidate" required><option value="">선수 선택</option>
            ${options(Object.fromEntries(candidates.map(c => [c, c])), myPoll?.candidate)}</select></label>
            <button class="lab-primary">${myPoll ? '내 투표 변경' : '응원 투표하기'}</button></form>` : ''}
            <p role="status" class="saved"></p>
            <h3>종족별 응원 비율</h3>${distribution(races, race)}
            <h3>우승 후보 인기 순위</h3>${distribution(popularity)}</section>
            <h3>승자 적중률 순위</h3>
            ${member ? `<div class="lab-stats"><div>내 적중<strong>${hits} / ${played.length}</strong></div>
            <div>스코어 적중<strong>${exact}회</strong></div><div>승자 적중률<strong>${percent(hits, played.length)}</strong></div></div>` : ''}
            <p>결과가 확정된 경기만 집계합니다. 승자 적중률이 같으면 스코어 적중 수, 참여 수 순으로 상위 20명을 표시합니다.</p>
            ${leaders.length ? resultTable(['순위', '닉네임', '승자', '적중률', '스코어 적중'], leaders.map(item =>
                [leaders.findIndex(other => other.correct === item.correct && other.attempts === item.attempts && other.exact === item.exact) + 1,
                    item.nickname, item.correct + '/' + item.attempts, percent(item.correct, item.attempts), item.exact + '회'])) :
                '<p>결과가 확정된 예측이 아직 없어요.</p>'}
            <button id="shareAsl">친구에게 공유</button><p id="shareStatus" role="status"></p>`;
        $('#refresh').onclick = () => load();
        $('#shareAsl').onclick = () => share('ASL 시즌' + data.season + ' 누구를 응원하세요?', location.origin + location.pathname, $('#shareStatus'));
        if (admin && location.hash === '#manage') $('#manage').open = true;
    }
    let busy = false;
    app.onsubmit = async e => {
        e.preventDefault();
        if (busy) return;
        const form = e.target;
        const { action, id } = form.dataset;
        const body = Object.fromEntries(new FormData(form));
        if (action === 'practice') {
            const result = body.score === '4-3' ? '스코어까지 적중!' : body.score.startsWith('4') ? '승자 적중!' : '아쉽네요!';
            $('#practiceResult').innerHTML = result + ' 김민철이 4 대 3으로 우승했습니다. '
                + guide('https://game.mk.co.kr/news/it/12179310', '결승 기사');
            return;
        }
        const management = ['fixtures', 'result', 'cancel'].includes(action);
        if (management) {
            if (!admin || !confirm(action === 'cancel' ? '경기를 취소하고 순위에서 제외할까요? 되돌릴 수 없습니다.' :
                action === 'result' ? '결과를 공개하고 순위를 다시 계산할까요?' : '이 대진을 공개할까요?')) return;
            if (action === 'fixtures') body.bestOf = Number(body.bestOf);
        }
        const paths = { fixtures: 'fixtures', cancel: 'fixtures/' + id + '/cancel', result: 'fixtures/' + id + '/result',
            predict: 'predict/' + id, poll: 'poll' };
        const target = id ? '#game-' + id : action === 'poll' ? '#poll' : '#manage';
        const message = $(target + ' .saved');
        const button = form.querySelector('button');
        busy = true;
        button.disabled = true;
        message.textContent = '저장 중입니다.';
        try {
            await api('asl/' + paths[action], body, management);
            if (!management) window.scTools.track(action === 'poll' ? 'asl_vote' : 'asl_predict');
            await load(target);
        } catch (error) {
            message.textContent = error.message;
        } finally {
            button.disabled = false;
            busy = false;
        }
    };
    async function load(target) {
        if (busy && !target) return;
        try {
            const data = await api('asl');
            render(data);
            if (target && $(target)) {
                $(target + ' .saved').textContent = '반영했습니다.';
                const details = $(target).closest('details');
                if (details) details.open = true;
                $(target).scrollIntoView({ block: 'center' });
            }
        } catch {
            app.innerHTML = '<p>최신 투표 현황을 불러오지 못했어요. 새로고침으로 확인해 주세요.</p><button>새로고침</button>';
            $('button').onclick = () => load();
        }
    }
    load();
})();
