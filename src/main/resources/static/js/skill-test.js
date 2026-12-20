const root = document.getElementById('skillTest');
const intro = document.getElementById('stIntro');
const stage = document.getElementById('stStage');
const start = document.getElementById('stStart');
const warmup = document.getElementById('stWarmup');
const training = document.getElementById('stPractice');

const racesField = document.getElementById('stRaces');
const startLabel = document.getElementById('stStartLabel');
const inviteText = document.getElementById('stInvite');
const { races, isRace, questionsFor, matchupName, average, scoresFor, parseInvite, inviteHash, validHistory, addResult } = scSkill;

const areas = ['빌드 이해도', '상황 판단력', '운영 능력', '컨트롤'];
const drills = ['조준 정확도', '단축키 반응'];
const commands = { A: '공격', S: '정지', H: '위치 사수', P: '순찰' };
const answers = [];
const records = [];
let race, questions, friend;
const grade = score => score >= 90 ? 'S' : score >= 80 ? 'A' : score >= 70 ? 'B' : score >= 60 ? 'C' : score >= 50 ? 'D' : 'E';

function track(event) {
    if (typeof window.gtag === 'function') window.gtag('event', 'skill_test_' + event);
}

function display(html) {
    stage.innerHTML = html;
    stage.querySelector('h2').focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
}

function progress(label, index) {
    const total = questions.length + drills.length;
    return `<div class="st-status"><strong>${races[race]} · ${label}</strong><span>${index + 1} / ${total}</span></div>
        <progress aria-label="테스트 진행 상황" value="${index + 1}" max="${total}"></progress>`;
}

function minimap(enemy) {
    const lower = enemy === '셔틀';
    const army = enemy === '커세어' ? '히드라' : '주력';
    const description = `적 ${enemy} 이동 경로는 왼쪽 ${lower ? '아래' : '위'}에서 오른쪽입니다. 오른쪽 위에는 본진, 오른쪽 아래에는 앞마당, 중앙에는 ${army} 부대가 있습니다.`;
    return `<svg class="st-map" viewBox="0 0 330 146" role="img" aria-label="${description}">
        <path fill="#193959" d="M0 0H102L76 38L30 47L0 80ZM330 0V146H205L222 123L207 102L240 70L224 37L257 0Z"/>
        <path stroke="#3a5b73" fill="none" d="M15 146L124 55L182 55L210 86L163 146M0 96L48 61L76 70M242 146L263 124L264 86L330 86"/>
        <g fill="#57dfec"><rect x="269" y="34" width="14" height="14"/><rect x="244" y="100" width="12" height="12"/>
        <path d="M124 72h7v7h-7zM136 65h7v7h-7zM136 79h7v7h-7zM148 72h7v7h-7z"/></g>
        <path d="M245 16H307M236 130H298" stroke="#6badff" stroke-width="9" stroke-dasharray="6 3"/>
        <g transform="translate(0 ${lower ? 110 : 0})">
            <path d="M24 18H211" stroke="#ff995a" stroke-width="2" stroke-dasharray="5 4"/>
            <path d="M224 18L209 11V25ZM126 18L103 7L108 18L103 29Z" fill="#ff995a"/>
        </g>
        <g fill="#e6f5ff" font-size="13" text-anchor="middle">
            <text x="75" y="${lower ? 109 : 44}" fill="#ffb887">적 ${enemy}</text>
            <text x="276" y="66">본진</text><text x="284" y="110">앞마당</text><text x="139" y="106">${army}</text>
        </g>
    </svg>`;
}

function question(index) {
    const q = questions[index];
    const options = q.order;
    display(`${progress(matchupName(q.matchup) + ' · ' + areas[q.area], index)}
        <h2 tabindex="-1">${q.title}</h2>
        ${index === 0 ? '<p>빌드 순서는 SC1Hub 빌드 타이머와 공략을 기준으로 합니다.</p>' : ''}
        ${q.map ? minimap(q.map) : ''}
        <div class="st-options">${options.map((n, i) => `<button aria-pressed="false"><span>${i + 1}</span>${q.options[n]}</button>`).join('')}</div>
        <div class="st-actions">
            <button id="stBack">${index ? '이전 문제' : '종족 변경'}</button>
            <button id="stNext" class="st-primary" disabled>${index === questions.length - 1 ? '실습으로' : '다음 문제'} →</button>
        </div>`);
    const next = stage.querySelector('#stNext');
    const buttons = stage.querySelectorAll('.st-options button');
    function select(n) {
        answers[index] = n;
        buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', options[i] === n));
        next.disabled = false;
    }
    buttons.forEach((btn, i) => btn.onclick = () => select(options[i]));
    if (answers[index] !== undefined) select(answers[index]);
    stage.querySelector('#stBack').onclick = () => {
        if (index) return question(index - 1);
        showIntro();
    };
    next.onclick = () => index + 1 === questions.length ? prepare(0) : question(index + 1);
}

const rounds = 8;
const timeout = 1800;

function prepare(index, interrupted = false) {
    const description = index
        ? '명령에 맞는 키를 누르세요. 키보드와 화면 버튼 모두 사용할 수 있어요.'
        : '격자에 뜨는 둥근 표적을 마우스로 클릭하거나 손가락으로 터치하세요.';
    display(`${progress(drills[index], questions.length + index)}
        <h2 tabindex="-1">${interrupted ? '실습이 중단됐어요. 다시 시작할까요?' : drills[index]}</h2>
        <p>${description}</p>
        ${index ? commandPad(false) : '<div class="st-demo"><span class="st-target"></span></div>'}
        <p>총 ${rounds}회 · 한 번에 1.8초<br>빠르고 정확할수록 점수가 높아요. 잘못 누르면 그 회차는 0점입니다.</p>
        <div class="st-actions">
            ${index ? '' : '<button id="stBack">이전 문제</button>'}
            <button id="stRun" class="st-primary">실습 시작 →</button>
        </div>`);
    if (!index) stage.querySelector('#stBack').onclick = () => question(questions.length - 1);
    stage.querySelector('#stRun').onclick = () => runDrill(index);
}

function commandPad(active) {
    return `<div class="st-pad">${Object.entries(commands).map(([key, name]) =>
        `<button data-key="${key}" ${active ? '' : 'disabled'}><b>${key}</b>${name}</button>`).join('')}</div>`;
}

function runDrill(index) {
    display(`${progress(drills[index], questions.length + index)}
        <h2 tabindex="-1" class="st-round">${drills[index]} <span id="stCount"></span></h2>
        <div class="st-field ${index ? 'st-keyfield' : ''}">
            <div class="st-cue" aria-live="polite"></div>
            ${index ? commandPad(true) : ''}
        </div>
        <div class="st-actions"><button id="stStop">실습 중단</button><span>총 ${rounds}회</span></div>`);
    const field = stage.querySelector('.st-field');
    const cue = field.querySelector('.st-cue');
    field.scrollIntoView({ block: 'center', behavior: 'instant' });
    const controller = new AbortController();
    const listeners = { signal: controller.signal };
    const times = [];
    let timer, active = false, began, last;

    function stop() {
        active = false;
        clearTimeout(timer);
        controller.abort();
    }

    function cancel() {
        stop();
        prepare(index, true);
    }

    function next() {
        if (times.length === rounds) {
            stop();
            finishDrill(index, times);
            return;
        }
        stage.querySelector('#stCount').textContent = `${times.length + 1} / ${rounds}`;
        cue.className = 'st-cue';
        if (index) {
            const keys = Object.keys(commands).filter(key => key !== last);
            last = keys[Math.floor(Math.random() * keys.length)];
            cue.textContent = commands[last];
        } else {
            const cells = Array.from({ length: 12 }, (_, i) => i).filter(n => n !== last);
            last = cells[Math.floor(Math.random() * cells.length)];
            cue.innerHTML = `<span class="st-target" style="left:${12.5 + 25 * (last % 4)}%;top:${16.67 + 33.33 * Math.floor(last / 4)}%"></span>`;
        }
        active = true;
        began = performance.now();
        timer = setTimeout(() => respond(false), timeout);
    }

    function respond(correct) {
        if (!active) return;
        active = false;
        clearTimeout(timer);
        const elapsed = Math.round(performance.now() - began);
        const hit = correct && elapsed < timeout;
        times.push(hit ? elapsed : null);
        cue.className = 'st-cue ' + (hit ? 'st-hit' : 'st-miss');
        cue.textContent = hit ? elapsed + ' ms' : elapsed >= timeout ? '시간 초과' : '빗나감';
        timer = setTimeout(next, 380);
    }

    field.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary) return;
        if (index) {
            const key = event.target.closest('[data-key]');
            if (key) respond(key.dataset.key === last);
        } else {
            respond(event.target.classList.contains('st-target'));
        }
    }, listeners);
    if (index) {
        field.addEventListener('click', event => {
            if (!event.detail) respond(event.target.closest('[data-key]')?.dataset.key === last);
        }, listeners);
        document.addEventListener('keydown', event => {
            if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || !/^Key[A-Z]$/.test(event.code)) return;
            if (!stage.contains(document.activeElement) && document.activeElement !== document.body) return;
            event.preventDefault();
            respond(event.code === 'Key' + last);
        }, listeners);
    }
    window.addEventListener('blur', cancel, listeners);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) cancel();
    }, listeners);
    stage.querySelector('#stStop').onclick = cancel;
    function countDown(n) {
        if (!n) return next();
        cue.textContent = n;
        timer = setTimeout(() => countDown(n - 1), 650);
    }
    countDown(3);
}

function finishDrill(index, times) {
    const hits = times.filter(time => time !== null);
    // Each correct response earns 50 accuracy points plus up to 50 for speed.
    const score = average(times.map(time => time === null ? 0 :
        50 + 50 * Math.min(1, (timeout - time) / (timeout - 450))));
    const summary = `${drills[index]} · ${hits.length}/${rounds} 성공${hits.length ? ' · 평균 ' + average(hits) + ' ms' : ''}`;
    records[index] = { score, summary };
    display(`${progress(drills[index], questions.length + index)}
        <h2 tabindex="-1">${summary}</h2>
        <p>실습 점수 ${score}점 · 반응 시간은 성공한 시도만 집계합니다.</p>
        <div class="st-actions"><button class="st-primary">${index ? '최종 결과 보기' : '단축키 실습으로'} →</button></div>`);
    stage.querySelector('button').onclick = () => index ? finish() : prepare(1);
}

const storageKey = 'sc1hub.skill.v1';
function historyScores() {
    try {
        return validHistory(JSON.parse(localStorage.getItem(storageKey)));
    } catch { /* Private browsing or damaged data. */ }
    return [];
}

function historyTable(entries) {
    if (!entries.length) return '';
    return `<details class="st-history"><summary>이 기기의 최근 기록 · ${entries.length}회</summary>
        <table><thead><tr><th>종족 / 날짜</th><th>총점</th><th>빌드</th><th>판단</th><th>운영</th><th>컨트롤</th></tr></thead>
        <tbody>${entries.map(({ date, race, scores }) => {
            const d = new Date(date);
            return `<tr><td><span class="st-race-name">${races[race] ?? '종합'}</span>${d.getMonth() + 1}/${d.getDate()} <small>${d.toTimeString().slice(0, 5)}</small></td><td><b>${average(scores)}</b></td>${scores.map(n => `<td>${n}</td>`).join('')}</tr>`;
        }).join('')}</tbody></table>
        <button class="st-clear">기록 지우기</button></details>`;
}

function bindHistory() {
    const clear = root.querySelector('.st-clear');
    if (!clear) return;
    clear.onclick = () => {
        if (!confirm('이 브라우저에 저장된 실력 테스트 기록을 모두 지울까요?')) return;
        try {
            localStorage.removeItem(storageKey);
            root.querySelector('.st-history').remove();
            root.querySelectorAll('.st-previous').forEach(el => el.remove());
        } catch { clear.textContent = '기록을 지울 수 없어요'; }
    };
}

function profile(scores) {
    const max = Math.max(...scores);
    if (max === 0) return '오늘은 손 풀기 모드';
    if (Math.min(...scores) >= 90) return '빈틈없는 전장 지휘관';
    if (scores.filter(n => n === max).length > 1) return '멀티태스킹 올라운더';
    return ['빌드가 입에서 술술, 인간 타이머', '미니맵에 눈 하나 더 있는 정찰왕',
        '한눈팔면 멀티가 늘어나는 운영왕', '생각보다 손이 먼저 나가는 컨트롤러'][scores.indexOf(max)];
}

function comparison(label, scores, other) {
    const diff = average(scores) - average(other);
    return `${label} ${average(other)}점 · ${diff === 0 ? '동점' : (diff > 0 ? '+' : '') + diff + '점'}`;
}

function studyLink(q) {
    if (q.href) return `<a target="_blank" rel="noopener" href="${q.href}">${q.link} ↗</a>`;
    const href = q.build ? '/build-timer?build=' + q.build : `/boards/${q.matchup[0]}vs${q.matchup[2]}board/readPost?postNum=${q.guide}`;
    const label = q.build ? '빌드 순서와 원문 공략 보기' : matchupName(q.matchup) + ' 공략 보기';
    return `<a target="_blank" rel="noopener" href="${href}">${label} ↗</a>`;
}

// Keep the original result and its listeners intact so reviewing never saves a second score.
function practiceRound(button, choice, items) {
    if (!isRace(choice) || !items.length) return;
    const source = intro.hidden ? stage : intro;
    const history = root.querySelector(':scope > .st-history');
    source.hidden = true;
    if (history) history.hidden = true;
    training.hidden = false;
    const missed = [];
    const exitLabel = source === intro ? '종족 선택으로' : '결과로 돌아가기';
    function close() {
        training.replaceChildren();
        training.hidden = true;
        source.hidden = false;
        if (history) history.hidden = false;
        if (source === intro) updateSelection();
        button.focus();
    }
    function render(body) {
        training.innerHTML = body;
        training.querySelector('#stExit').onclick = close;
        training.querySelector('h2').focus({ preventScroll: true });
        if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
    }
    function next(index) {
        if (index === items.length) {
            render(`<div class="st-status">${races[choice]} · 연습 완료</div>
                <h2 tabindex="-1">${items.length}문제 중 ${items.length - missed.length}문제 정답</h2>
                <p>${missed.length ? '헷갈렸던 문제만 한 번 더 풀어보세요.' : '모두 맞혔어요!'}</p>
                <div class="st-actions"><button id="stExit">${exitLabel}</button>
                ${missed.length ? `<button class="st-primary" id="stAgain">오답 ${missed.length}문제 다시 풀기</button>` : ''}</div>`);
            if (missed.length) training.querySelector('#stAgain').onclick = () => {
                items = missed.splice(0);
                next(0);
            };
            return;
        }
        const q = items[index];
        const order = scSkill.shuffledOrder(q.options);
        render(`<div class="st-status"><strong>${races[choice]} · ${matchupName(q.matchup)} ${q.category ?? areas[q.area]}</strong>
            <span>${index + 1} / ${items.length}</span></div>
            <p>자율 연습 · 테스트 점수와 기록에 반영되지 않아요.</p>
            <h2 tabindex="-1">${q.title}</h2>
            ${q.map ? minimap(q.map) : ''}${q.hint ? `<p>${q.hint}</p>` : ''}
            <div class="st-options">${order.map((n, i) => `<button><span>${i + 1}</span>${q.options[n]}</button>`).join('')}</div>
            <div id="stExplanation" role="status" tabindex="-1"></div>
            <div class="st-actions"><button id="stExit">${exitLabel}</button>
            <button id="stContinue" class="st-primary" hidden>${index + 1 === items.length ? '연습 결과' : '다음 문제'} →</button></div>`);
        const buttons = training.querySelectorAll('.st-options button');
        const advance = training.querySelector('#stContinue');
        buttons.forEach((btn, i) => btn.onclick = () => {
            const correct = order[i] === 0;
            if (!correct) missed.push(q);
            buttons.forEach(b => { b.disabled = true; });
            btn.setAttribute('aria-pressed', 'true');
            buttons[order.indexOf(0)].classList.add('st-correct');
            const explanation = training.querySelector('#stExplanation');
            explanation.innerHTML = `<strong class="${correct ? 'st-right' : 'st-wrong'}">${correct ? '정답이에요!' : '오답 · 정답은 ' + q.options[0]}</strong>
                <p>${q.reason}</p>${studyLink(q)}`;
            advance.hidden = false;
            explanation.focus();
        });
        advance.onclick = () => next(index + 1);
    }
    next(0);
}

function finish() {
    const scores = scoresFor(questions, answers, records);
    const score = average(scores);
    const { entries, last, best } = addResult(historyScores(), race, scores);
    let saved = false;
    try {
        localStorage.setItem(storageKey, JSON.stringify(entries));
        saved = true;
    } catch { /* Allow sharing without storage. */ }
    const wrong = questions.filter((q, i) => answers[i] !== 0);
    const weakest = scores.indexOf(Math.min(...scores));
    const practice = wrong.find(q => q.area === weakest);
    const [nextUrl, nextLabel] = [
        ['challenge', '7일 빌드 연습 시작하기'],
        practice?.build === 'pvz-forge-double-vs-9pool'
            ? ['wall-in', '맵별 심시티 사진 보기']
            : ['scout/' + practice?.matchup, '정찰 단서로 빌드 판독하기'],
        ['replay', '리플레이로 내 멀티 타이밍 확인하기'],
        ['gear', '프로게이머 장비와 감도 비교하기']
    ][weakest];
    display(`<div class="st-result">
            <div class="st-grade">${grade(score)}</div>
            <div><div class="st-label">${races[race]} &nbsp; / &nbsp; ${score}점</div>
            <h2 tabindex="-1">${profile(scores)}</h2>
            ${friend ? `<p>${comparison('친구 ' + (races[friend.race] ?? '종합'), scores, friend.scores)}</p>` : ''}
            ${last ? `<p class="st-previous">${comparison(races[race] + ' 직전 기록', scores, last.scores)} · 최근 최고 ${best}점</p>` : ''}
            </div>
        </div>
        <div class="st-scores">${scores.map((value, i) => `<div>
            <span>${areas[i]}</span><meter aria-label="${areas[i]}" min="0" max="100" value="${value}"></meter>
            <b>${value}</b>${friend ? `<span>친구 ${friend.scores[i]}</span>` : ''}
        </div>`).join('')}</div>
        ${records.map(r => `<p class="st-record">${r.summary} · ${r.score}점</p>`).join('')}
        <div class="st-actions">
            <button class="st-primary" id="stShare">친구에게 도전장 보내기</button>
            <button id="stSave">이미지 저장</button><button id="stRetry">${races[race]} 재도전</button>
            <button id="stChangeRace">종족 변경</button>
        </div>
        <p id="stFeedback" role="status"></p>
        <h3>${scores[weakest] === 100 ? '전 영역 만점!' : areas[weakest] + ' 연습 포인트'}</h3>
        ${practice ? `<p>${practice.reason}</p>${studyLink(practice)}` :
            `<p>${records[0].score < records[1].score ? '표적 중앙을 보고 한 번씩만 눌러 정확도부터 올려 보세요.' : '공격 A, 정지 S, 위치 사수 H, 순찰 P를 번갈아 눌러 보세요.'}</p>
            <a target="_blank" rel="noopener" href="/keyboard-test">키보드 입력 점검 ↗</a>`}
        <p>${score < 100 ? `<a href="/tools/${nextUrl}">${nextLabel} →</a>　` : ''}
            <a href="/tools/daily-quiz">오늘의 스타 퀴즈 풀기 →</a></p>
        <h3>퀴즈 복습 · ${questions.length - wrong.length}/${questions.length} 정답</h3>
        <div class="st-actions st-revise">
            ${wrong.length ? `<button id="stReview">오답 ${wrong.length}문제 다시 풀기</button>` : ''}
            <button id="stExtra">정찰·상성 연습 6문제</button>
        </div>
        ${questions.map((q, i) => `<details><summary><b class="${answers[i] ? 'st-wrong' : 'st-right'}">${answers[i] ? '오답' : '정답'}</b> ${i + 1}. ${matchupName(q.matchup)} · ${q.title}</summary>
            ${q.map ? minimap(q.map) : ''}
            ${answers[i] ? `<p>내 선택 · ${q.options[answers[i]]}</p>` : ''}
            <p><strong>정답 · ${q.options[0]}</strong></p>
            <p>${q.reason}</p>${studyLink(q)}
        </details>`).join('')}
        <details><summary>채점 기준</summary>
            <p>빌드·판단·운영은 각 3문제의 정답률입니다. 실습은 회당 적중 50점에 반응 속도 0~50점을 더해요. 450ms 이하는 만점, 1,800ms부터는 시간 초과입니다. 두 실습의 평균이 컨트롤 점수입니다.</p>
            <p>영역별 점수를 반올림한 뒤 네 영역의 평균을 반올림합니다. S 90점, A 80점, B 70점, C 60점, D 50점 이상이며 50점 미만은 E입니다. 기기와 입력 방식에 따라 결과가 달라질 수 있어요.</p>
        </details>
        ${saved ? historyTable(entries) : '<p>이 브라우저에는 기록을 저장할 수 없어요. 이미지로 저장해 주세요.</p>'}`);
    bindHistory();
    stage.querySelector('#stRetry').onclick = () => begin(race);
    stage.querySelector('#stChangeRace').onclick = () => showIntro();
    stage.querySelector('#stShare').onclick = () => share(scores);
    stage.querySelector('#stSave').onclick = () => saveImage(scores);
    if (wrong.length) stage.querySelector('#stReview').onclick = e => practiceRound(e.currentTarget, race, wrong);
    stage.querySelector('#stExtra').onclick = e => practiceRound(e.currentTarget, race, scSkill.practiceFor(race, scCalculation));
    track('complete');
}

async function share(scores) {
    const feedback = stage.querySelector('#stFeedback');
    const url = location.origin + location.pathname + inviteHash(scores, race);
    const text = `스타 실력 테스트 ${races[race]} ${grade(average(scores))}등급 · ${average(scores)}점! 내 기록에 도전해 봐.`;
    if (navigator.share) {
        try {
            await navigator.share({ title: '스타 실력 테스트 · ' + races[race], text, url });
            track('share');
            return;
        } catch (error) {
            if (error.name === 'AbortError') return;
        }
    }
    try {
        await navigator.clipboard.writeText(url);
        feedback.textContent = '도전 링크를 복사했어요. 친구에게 붙여넣어 보세요.';
        track('copy');
    } catch {
        const input = document.createElement('input');
        input.readOnly = true;
        input.value = url;
        input.setAttribute('aria-label', '친구 도전 링크');
        feedback.textContent = '이 링크를 복사해 주세요.';
        feedback.append(input);
        input.select();
    }
}

function saveImage(scores) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    const score = average(scores);
    function label(text, x, y, size, color = '#f1f8ff') {
        ctx.fillStyle = color;
        ctx.font = `bold ${size}px ${getComputedStyle(root).fontFamily}`;
        ctx.fillText(text, x, y, 920);
    }
    ctx.fillStyle = '#091a30';
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.fillStyle = '#112941';
    for (let i = 0; i < 1080; i += 45) {
        ctx.fillRect(i, 0, 1, 1080);
        ctx.fillRect(0, i, 1080, 1);
    }
    label('SC1Hub   /   스타 실력 테스트   ·   ' + races[race], 80, 115, 42, '#7deaff');
    label(grade(score), 75, 365, 210, '#ffce70');
    label(score + '점', 300, 355, 108);
    label(profile(scores), 80, 480, 50);
    scores.forEach((value, i) => {
        const y = 610 + i * 88;
        label(areas[i], 80, y, 36);
        ctx.fillStyle = '#29445e';
        ctx.fillRect(320, y - 26, 540, 22);
        ctx.fillStyle = '#68deff';
        ctx.fillRect(320, y - 26, 5.4 * value, 22);
        label(value, 905, y, 38);
    });
    label('내 기록에 도전하기   →   sc1hub.com/skill-test', 80, 1000, 36, '#7deaff');
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `sc1hub-skill-${race}-${score}.png`;
    link.click();
    track('image');
}

function selectedRace() {
    return racesField.querySelector('input:checked')?.value;
}

function updateSelection() {
    const choice = selectedRace();
    start.disabled = !isRace(choice);
    warmup.disabled = start.disabled;
    startLabel.textContent = start.disabled ? '테스트 시작' : races[choice] + ' 테스트 시작';

    const invite = parseInvite(location.hash);
    inviteText.hidden = !invite;
    if (!invite) return;
    const score = average(invite.scores);
    const result = `친구의 ${races[invite.race] ?? '종합'} 기록 · ${grade(score)}등급 ${score}점`;
    if (!invite.race) inviteText.textContent = result + ' (종족 선택 도입 전)';
    else if (choice && choice !== invite.race) inviteText.textContent = result + ' · 다른 종족은 내 기록만 표시해요.';
    else inviteText.textContent = result + '에 도전하세요!';
}

function begin(choice) {
    if (!isRace(choice)) return;
    race = choice;
    questions = questionsFor(race);
    const invite = parseInvite(location.hash);
    friend = invite?.race && invite.race !== race ? null : invite;
    answers.length = 0;
    records.length = 0;
    intro.hidden = true;
    root.querySelector('.st-history')?.remove();
    stage.hidden = false;
    question(0);
    track('start');
}

function showIntro() {
    stage.hidden = true;
    stage.replaceChildren();
    intro.hidden = false;
    updateSelection();
    intro.insertAdjacentHTML('afterend', historyTable(historyScores()));
    bindHistory();
    if (race) {
        racesField.querySelector('input:checked')?.focus({ preventScroll: true });
        root.scrollIntoView({ block: 'start' });
    }
}

window.addEventListener('hashchange', () => {
    if (!intro.hidden) updateSelection();
});
racesField.addEventListener('change', updateSelection);
start.onclick = () => begin(selectedRace());
warmup.onclick = () => practiceRound(warmup, selectedRace(), scSkill.practiceFor(selectedRace(), scCalculation));
showIntro();
