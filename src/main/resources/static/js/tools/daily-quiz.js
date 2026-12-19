(() => {
    const { app, $, esc, api, member, shift, store, share, guide, resultTable } = window.scTools;
    const key = 'daily.v1';
    const history = store.read(key, {});
    let loadedDay;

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
                <form id="quiz"><fieldset class="lab-choices"><legend class="sc-visually-hidden">정답 선택</legend>
                ${q.choices.map((name, i) => `<label><input type="radio" name="choice" required value="${i}"> ${esc(name)}</label>`).join('')}
                </fieldset><div id="quizActions">
                ${member ? '<label><input type="checkbox" name="ranked"> 오늘 월간 순위에 참여하기 (닉네임과 점수 공개)</label>' :
                    '<p>개인 기록은 이 브라우저에 저장됩니다. 월간 순위에 참여하려면 답하기 전에 <a href="/login">로그인</a>하세요.</p>'}
                <button class="lab-primary">정답 확인</button></div></form>
                <div id="answer" role="status"></div>
                <h3>이 브라우저의 기록</h3><div id="stats">${stats(q.day)}</div>
                <h3>이달의 순위</h3><p>한국 시간 기준 하루 한 번 · 같은 점수면 참여 횟수가 적은 순 · 상위 20명</p>
                <div id="leaders" aria-live="polite"></div>`;
            const form = $('#quiz');
            function reveal(result) {
                $('#quizActions').hidden = true;
                form.querySelector('fieldset').disabled = true;
                const correct = result.choice === result.correct;
                const labels = form.querySelectorAll('.lab-choices label');
                labels[result.choice].querySelector('input').checked = true;
                labels[result.correct].classList.add('lab-good');
                if (!correct) labels[result.choice].classList.add('lab-bad');
                history[q.day] = { ...result, prompt: q.prompt, member };
                const saved = store.write(key, history);
                $('#stats').innerHTML = stats(q.day);
                $('#answer').innerHTML = `<div class="lab-output"><h3>${correct ? '정답입니다! +10점' : '아쉽네요. 정답은 ' + esc(q.choices[result.correct])}</h3>
                    <p>${esc(result.explanation)}</p>${guide(result.guide, '공략에서 확인')}
                    <p>${result.ranked ? '월간 순위에 참여했습니다.' : '개인 연습 결과입니다.'} ${saved ? '' : '이 브라우저에 기록을 저장할 수 없어요.'}</p>
                    <button id="quizShare">결과 공유</button> <a href="/skill-test">실력 테스트도 해보기 →</a>
                    <p id="shared" role="status"></p></div>`;
                $('#quizShare').onclick = () => share(`오늘의 스타 퀴즈 · ${q.day} · ${correct ? '정답!' : '다음엔 맞힌다!'}`,
                    location.origin + location.pathname, $('#shared'));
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
