(() => {
    const { app, $, esc, api, member, shift, store, share, guide, resultTable } = window.scTools;
    const key = 'daily.v1';
    const history = store.read(key, {});
    const reviewKey = 'daily.practice.v1';
    let loadedDay;

    function choices(q) {
        return `<fieldset class="lab-choices"><legend class="sc-visually-hidden">정답 선택</legend>
            ${q.choices.map((name, i) => `<label><input type="radio" name="choice" required value="${i}"> ${esc(name)}</label>`).join('')}
            </fieldset>`;
    }

    function mark(form, result) {
        form.querySelector('fieldset').disabled = true;
        const labels = form.querySelectorAll('.lab-choices label');
        labels[result.choice].querySelector('input').checked = true;
        labels[result.correct].classList.add('lab-good');
        if (result.choice !== result.correct) labels[result.choice].classList.add('lab-bad');
    }

    function explanation(q, result, rankedDay) {
        const correct = result.choice === result.correct;
        const label = correct ? '정답입니다!' + (rankedDay ? ' +10점' : '') : '아쉽네요. 정답은 ' + esc(q.choices[result.correct]);
        const example = typeof result.example === 'string' && /^\/(?:build-timer\?build=[a-z0-9-]+|tools\/calculators\/(?:cost|time|workers|damage|hits)#v1=[a-zA-Z0-9가-힣&=+]+)$/.test(result.example)
            ? guide(result.example, result.example.startsWith('/build-timer') ? '빌드 순서 보기' : '계산기로 확인') : '';
        return `<h3>${label}</h3><p>${esc(result.explanation)}</p>
            <div class="lab-row">${guide(result.guide, '공략에서 확인')}
            ${example}</div>`;
    }

    function cards(parent, q, result) {
        const group = document.createElement('details');
        group.className = 'quiz-cards';
        group.innerHTML = `<summary>세로 카드 저장 · 9:16</summary>
            <p>문제 카드는 답을 표시하지 않아요. 해설 카드에는 정답과 풀이가 들어갑니다.</p>
            <div class="lab-row"><button type="button">문제 PNG</button><button type="button">해설 PNG</button></div>
            <span role="status"></span>`;
        parent.append(group);
        group.querySelectorAll('button').forEach((button, i) => button.onclick = () => {
            const status = group.querySelector('[role=status]');
            try {
                const canvas = scQuizCard.draw(q, i ? result : null);
                canvas.toBlob(blob => {
                    if (!blob) {
                        status.textContent = '카드를 만들지 못했어요. 다른 브라우저에서 다시 시도해 주세요.';
                        return;
                    }
                    const url = URL.createObjectURL(blob);
                    window.scTools.download(url, 'sc1hub-quiz-' + q.day + (i ? '-answer' : '-question') + '.png');
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                    status.textContent = (i ? '해설' : '문제') + ' 카드를 만들었어요.';
                }, 'image/png');
            } catch {
                status.textContent = '카드를 만들지 못했어요. 브라우저의 이미지 저장 기능을 확인해 주세요.';
            }
        });
    }

    function practice(today) {
        const panel = $('#quizReview');
        const content = $('#reviewContent');
        const requested = new URLSearchParams(location.hash.slice(1)).get('review');
        let pending = false;
        let questions;
        const saved = store.read(reviewKey, {});
        const results = {};

        function pick(q, follow = false) {
            const buttons = panel.querySelectorAll('[data-day]');
            buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.day === q.day)));
            const target = $('#reviewQuestion');
            target.innerHTML = `<div class="lab-kicker">${esc(q.day)} · ${esc(q.category)} · 복습</div>
                <h3 tabindex="-1">${esc(q.prompt)}</h3>
                <form id="reviewForm">${choices(q)}
                    <button class="lab-primary">복습 정답 확인</button></form>
                <div id="reviewAnswer" role="status" tabindex="-1"></div>`;
            const form = $('#reviewForm');
            const feedback = $('#reviewAnswer');
            target.querySelector('h3').focus({ preventScroll: !follow });
            if (follow) target.scrollIntoView({ block: 'start' });
            form.onsubmit = async event => {
                event.preventDefault();
                if (form.querySelector('button').disabled) return;
                const button = form.querySelector('button');
                button.disabled = true;
                try {
                    const choice = Number(new FormData(form).get('choice'));
                    const result = await api('quiz/practice/check', { day: q.day, choice, ranked: false });
                    if (!form.isConnected) return;
                    mark(form, result);
                    button.hidden = true;
                    results[q.day] = result.correct === choice;
                    const persisted = store.write(reviewKey, results);
                    update();
                    const next = questions.find(item => results[item.day] === undefined)
                        ?? questions.find(item => !results[item.day] && item.day !== q.day);
                    feedback.innerHTML = `<div class="lab-output">${explanation(q, result, false)}
                        ${persisted ? '' : '<p>이 브라우저에서는 복습 기록을 저장할 수 없어요.</p>'}
                        <div class="lab-row">
                        ${results[q.day] ? '' : '<button id="reviewRetry">다시 풀기</button>'}
                        ${next ? '<button class="lab-primary" id="reviewNext">다음 복습 →</button>' : ''}
                        <button id="reviewShare">문제 공유</button></div><p id="reviewShared" role="status"></p></div>`;
                    if ($('#reviewRetry')) $('#reviewRetry').onclick = () => pick(q, true);
                    if (next) $('#reviewNext').onclick = () => pick(next, true);
                    $('#reviewShare').onclick = () => share('스타 퀴즈 · ' + q.day + ' · ' + q.category,
                        location.origin + location.pathname + '#review=' + q.day, $('#reviewShared'));
                    cards(feedback.firstElementChild, q, result);
                    feedback.focus();
                } catch (error) {
                    feedback.textContent = error.message;
                    button.disabled = false;
                }
            };
        }

        function update() {
            const done = questions.filter(q => results[q.day] === true).length;
            $('#reviewScore').textContent = `${done} / ${questions.length} 정답`;
            for (const button of panel.querySelectorAll('[data-day]')) {
                const date = button.dataset.day;
                const status = results[date];
                button.querySelector('span').textContent = status === undefined ? '풀기' : status ? '정답' : '오답';
            }
        }

        async function open() {
            if (!panel.open || pending || questions) return;
            pending = true;
            content.textContent = '지난 문제를 불러오는 중입니다.';
            try {
                const list = await api('quiz/practice');
                if (!panel.isConnected) return;
                if (list[0]?.day !== shift(today, -1)) return load();
                questions = list;
                for (const q of questions) {
                    if (typeof saved[q.day] === 'boolean') results[q.day] = saved[q.day];
                }
                const linked = questions.find(q => q.day === requested);
                content.innerHTML = `<p>어제부터 7일치입니다. 복습 결과는 이 브라우저에만 저장하며 연속 정답과 순위에는 반영하지 않아요.</p>
                    ${requested && !linked ? '<p>이 날짜는 복습 기간이 지났거나 아직 열리지 않았어요.</p>' : ''}
                    <strong id="reviewScore" role="status"></strong>
                    <div class="quiz-days">${questions.map(q => `<button data-day="${esc(q.day)}">${esc(q.day.slice(5).replace('-', '/'))}<span></span></button>`).join('')}</div>
                    <div id="reviewQuestion"></div>`;
                panel.querySelectorAll('[data-day]').forEach((button, i) => button.onclick = () => pick(questions[i]));
                update();
                pick(linked ?? questions.find(q => !results[q.day]) ?? questions[0]);
                if (linked) panel.scrollIntoView({ block: 'start' });
            } catch {
                questions = null;
                content.innerHTML = '<p>복습 문제를 불러오지 못했어요.</p><button>다시 시도</button>';
                content.querySelector('button').onclick = open;
            } finally { pending = false; }
        }
        panel.ontoggle = open;
        if (requested) panel.open = true;
    }

    function stats(date) {
        const dates = Object.keys(history).filter(d => /^\d{4}-\d\d-\d\d$/.test(d) && d <= date);
        let streak = 0;
        let current = history[date] ? date : shift(date, -1);
        while (history[current]?.points === 10) {
            streak++;
            current = shift(current, -1);
        }
        return `<div class="lab-stats">
            <div>연속 정답<strong>${streak}일</strong></div>
            <div>누적 점수<strong>${dates.filter(d => history[d]?.points === 10).length * 10}점</strong></div>
            <div>참여 일수<strong>${dates.length}일</strong></div></div>`;
    }

    async function leaders() {
        const target = $('#leaders');
        try {
            const list = await api('quiz/leaders');
            target.innerHTML = list.length ? resultTable(['순위', '닉네임', '점수', '참여'], list.map((item, i) =>
                [list.findIndex(r => r.points === item.points && r.attempts === item.attempts) + 1,
                    item.nickname, item.points + '점', item.attempts + '일'])) : '<p>아직 이번 달 순위에 참가한 회원이 없어요.</p>';
        } catch { target.textContent = '순위를 불러오지 못했어요.'; }
    }

    async function load() {
        try {
            const q = await api('quiz');
            loadedDay = q.day;
            const local = history[q.day];
            // A ranking belongs to the authenticated account. A shared device's history is only for practice stats.
            const played = q.played || (local?.prompt === q.prompt && local.ranked === false
                && !!local.member === member ? local : null);
            app.innerHTML = `<div class="lab-kicker">${esc(q.day)} · ${esc(q.category)} · 10점</div>
                <h2>${esc(q.prompt)}</h2>
                <form id="quiz">${choices(q)}<div id="quizActions">
                ${member ? '<label><input type="checkbox" name="ranked"> 오늘 월간 순위에 참여하기 (닉네임과 점수 공개)</label>' :
                    '<p>개인 기록은 이 브라우저에 저장됩니다. 월간 순위에 참여하려면 답하기 전에 <a href="/login">로그인</a>하세요.</p>'}
                <button class="lab-primary">정답 확인</button></div></form>
                <div id="answer" role="status"></div>
                <h3>이 브라우저의 기록</h3><div id="stats">${stats(q.day)}</div>
                <details id="quizReview"><summary>지난 7일 퀴즈 복습</summary><div id="reviewContent"></div></details>
                <h3>이달의 순위</h3><p>한국 시간 기준 하루 한 번 · 같은 점수면 참여 횟수가 적은 순 · 상위 20명</p>
                <div id="leaders" aria-live="polite"></div>`;
            const form = $('#quiz');
            practice(q.day);
            function reveal(result) {
                $('#quizActions').hidden = true;
                const correct = result.choice === result.correct;
                mark(form, result);
                history[q.day] = { ...result, prompt: q.prompt, member };
                const saved = store.write(key, history);
                $('#stats').innerHTML = stats(q.day);
                $('#answer').innerHTML = `<div class="lab-output">${explanation(q, result, true)}
                    <p>${result.ranked ? '월간 순위에 참여했습니다.' : '개인 연습 결과입니다.'} ${saved ? '' : '이 브라우저에 기록을 저장할 수 없어요.'}</p>
                    <button id="quizShare">결과 공유</button> <a href="/skill-test">실력 테스트도 해보기 →</a>
                    <p id="shared" role="status"></p></div>`;
                $('#quizShare').onclick = () => share(`오늘의 스타 퀴즈 · ${q.day} · ${correct ? '정답!' : '다음엔 맞힌다!'}`,
                    location.origin + location.pathname, $('#shared'));
                cards($('#answer .lab-output'), q, result);
            }
            if (played) {
                // Only use a guide URL that belongs to the site's own board routes.
                if (typeof played.guide !== 'string' || !/^\/boards\/[a-z]+\/readPost\?postNum=\d+$/.test(played.guide)
                    || !Number.isInteger(played.correct) || !q.choices[played.correct]
                    || !Number.isInteger(played.choice) || !q.choices[played.choice]) {
                    delete history[q.day];
                } else reveal(played);
            }
            form.onsubmit = async event => {
                event.preventDefault();
                const data = new FormData(form);
                const button = form.querySelector('button');
                if (button.disabled || form.querySelector('fieldset').disabled) return;
                button.disabled = true;
                try {
                    const ranked = data.has('ranked');
                    const result = await api(ranked ? 'quiz/answer' : 'quiz/check', { day: q.day, choice: Number(data.get('choice')), ranked });
                    if (loadedDay !== q.day) return;
                    reveal(result);
                    window.scTools.track('quiz_complete');
                    if (result.ranked) leaders();
                } catch (error) {
                    $('#answer').textContent = error.message;
                    button.disabled = false;
                }
            };
            leaders();
        } catch {
            app.innerHTML = '<p>오늘의 문제를 불러오지 못했어요.</p><button>다시 시도</button>';
            $('button').onclick = load;
        }
    }
    load();
    const refresh = () => { if (!document.hidden && loadedDay && loadedDay !== window.scTools.day()) load(); };
    document.addEventListener('visibilitychange', refresh);
    setInterval(refresh, 30000);
})();
