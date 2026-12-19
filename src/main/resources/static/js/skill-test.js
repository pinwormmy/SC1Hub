const root = document.getElementById('skillTest');
const intro = document.getElementById('stIntro');
const stage = document.getElementById('stStage');
const start = document.getElementById('stStart');

const areas = ['빌드 이해도', '상황 판단력', '운영 능력', '컨트롤'];
// SC1Hub 빌드 타이머(builds.json)의 추천 순서 기준. 첫 보기가 정답이며 표시할 때 섞는다.
const questions = [
    {
        area: 0, build: 'tvz-2barracks-academy',
        title: '테저전 투배럭 아카, 9서플 → 11배럭 다음은?',
        options: ['15 앞마당 커맨드', '15 팩토리', '13 두 번째 배럭', '12 가스'],
        reason: '원배럭 더블로 출발해요. 15에 앞마당을 짓고 16서플 → 18배럭 → 22가스 → 23아카데미로 이어갑니다.'
    },
    {
        area: 0, build: 'zvt-2hatch-muta',
        title: '저테전 투해처리 뮤탈, 12앞마당 이후 순서는?',
        options: ['스포닝 풀 → 가스 → 레어 → 스파이어', '가스 → 레어 → 스포닝 풀 → 스파이어',
            '스포닝 풀 → 세 번째 해처리 → 가스 → 레어', '가스 → 스포닝 풀 → 스파이어 → 레어'],
        reason: '12해처리 → 11풀 → 10가스 순서예요. 저글링을 확보하고 15레어, 23스파이어로 뮤탈을 준비합니다.'
    },
    {
        area: 0, build: 'pvt-23nexus',
        title: '프테전 23넥에서 첫 드라군을 찍었습니다. 사업은 언제 누를까요?',
        options: ['두 번째 드라군 전에', '두 번째 드라군 직후', '넥서스를 지은 직후', '로보틱스를 지은 뒤'],
        reason: '16드라군 → 19사거리 업그레이드 → 21드라군 → 23넥서스 순서입니다.'
    },
    {
        area: 1, build: 'pvz-forge-double-vs-9pool',
        title: '포지 더블을 준비하는데 상대가 9풀입니다. 넥서스보다 먼저 지을 건?',
        options: ['포톤 캐논 2개', '게이트웨이 2개', '어시밀레이터', '포톤 캐논 없이 바로 넥서스'],
        reason: '9풀은 첫 저글링이 빨라요. 13에 캐논 두 개를 먼저 짓고 넥서스로 이어갑니다. 오버풀 상대라면 넥서스를 먼저 짓는 순서도 있어요.'
    },
    {
        area: 1, build: 'pvt-23nexus',
        title: '23넥 이후 정찰해 보니 테란 앞마당이 비었고 본진엔 팩토리가 두 개입니다. 먼저 대비할 것은?',
        options: ['투팩 압박에 맞춰 3게이트 확보', '상대 트리플에 맞춰 바로 세 번째 넥서스', '게이트 추가보다 아비터 테크 우선', '드라군 생산을 멈추고 프로브에 집중'],
        reason: '앞마당 대신 병력에 투자했을 가능성이 큽니다. 게이트를 늘리고 드라군을 모아 첫 진출부터 버텨요.'
    },
    {
        area: 1, build: 'pvt-23nexus', map: true,
        title: '미니맵에 적 드랍쉽이 보입니다. 주력은 중앙에 있고 본진은 비었습니다. 어디로 드라군을 보낼까요?',
        options: ['본진 미네랄 뒤쪽', '앞마당 입구', '중앙의 주력 병력 옆', '상대 앞마당'],
        reason: '드랍쉽이 중앙을 돌아 본진 뒤로 향하고 있어요. 드라군 일부를 예상 하차 지점에 미리 보내고 주력은 중앙을 지킵니다.'
    },
    {
        area: 2, build: 'zvp-5hatch-hydra',
        title: '저프전 5해처리 히드라 운영 중입니다. 초반 커세어와 뒤이은 발업 질럿에 각각 어떻게 대응할까요?',
        options: ['스커지로 커세어 견제 → 히드라 확보', '스커지로 커세어 견제 → 드론만 보충', '히드라 덴보다 뮤탈 다수 확보', '스파이어를 생략하고 바로 럴커 전환'],
        reason: '스커지 한 알로 커세어를 견제하고 히드라를 10기 이상 모아 발업 질럿을 받아내는 흐름입니다.'
    },
    {
        area: 2, build: 'tvt-standard',
        title: '테테전에서 속업 벌처와 마인으로 중앙을 장악했습니다. 수비가 안정됐을 때 자원 격차를 벌릴 다음 수는?',
        options: ['삼룡이에 커맨드 추가', '멀티를 미루고 투스타 레이스 전환', 'SCV 생산을 끊고 팩토리부터 추가', '중앙을 비우고 전 병력으로 본진 수비'],
        reason: '센터를 잡아 상대 진출이 늦어지면 그 시간을 세 번째 자원 기지 확보에 씁니다. 빠른 투팩에 밀리면 먼저 탱크와 시즈모드로 버텨야 해요.'
    },
    {
        area: 2, build: 'zvt-2hatch-muta',
        title: '투해처리 뮤탈로 시간을 벌었습니다. 테란의 바이오닉 진출을 막으며 하이브로 넘어가려면?',
        options: ['히드라 덴과 럴커를 준비한 뒤 하이브', '럴커를 건너뛰고 바로 울트라리스크', '추가 멀티 없이 뮤탈만 계속 생산', '앞마당 가스를 포기하고 저글링만 생산'],
        reason: '뮤탈로 흔드는 동안 멀티와 히드라 덴을 준비해요. 럴커로 진출로를 좁히고 퀸즈 네스트 → 하이브 → 디파일러로 이어갑니다.'
    }
];

const drills = ['조준 정확도', '단축키 반응'];
const commands = { A: '공격', S: '정지', H: '위치 사수', P: '순찰' };
const total = questions.length + drills.length;
const answers = [];
const records = [];
let friend;
const average = values => Math.round(values.reduce((sum, n) => sum + n, 0) / values.length);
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
    return `<div class="st-status"><strong>${label}</strong><span>${index + 1} / ${total}</span></div>
        <progress aria-label="테스트 진행 상황" value="${index + 1}" max="${total}"></progress>`;
}

function minimap() {
    return `<svg class="st-map" viewBox="0 0 330 146" role="img" aria-label="적 드랍쉽이 왼쪽 위에서 오른쪽으로 이동 중입니다. 오른쪽 위에는 본진 미네랄, 오른쪽 아래에는 앞마당이 있습니다.">
        <path fill="#193959" d="M0 0H102L76 38L30 47L0 80ZM330 0V146H205L222 123L207 102L240 70L224 37L257 0Z"/>
        <path stroke="#3a5b73" fill="none" d="M15 146L124 55L182 55L210 86L163 146M0 96L48 61L76 70M242 146L263 124L264 86L330 86"/>
        <g fill="#57dfec"><rect x="269" y="34" width="14" height="14"/><rect x="244" y="100" width="12" height="12"/>
        <path d="M124 72h7v7h-7zM136 65h7v7h-7zM136 79h7v7h-7zM148 72h7v7h-7z"/></g>
        <path d="M245 16H307" stroke="#6badff" stroke-width="9" stroke-dasharray="6 3"/>
        <path d="M24 18H211" stroke="#ff995a" stroke-width="2" stroke-dasharray="5 4"/>
        <path d="M224 18L209 11V25ZM126 18L103 7L108 18L103 29Z" fill="#ff995a"/>
        <g fill="#e6f5ff" font-size="13" text-anchor="middle"><text x="114" y="44" fill="#ffb887">적 드랍쉽</text>
        <text x="276" y="66">본진</text><text x="250" y="130">앞마당</text><text x="139" y="106">주력</text></g>
    </svg>`;
}

function question(index) {
    const q = questions[index];
    const options = q.options.map((_, i) => i);
    for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
    }
    display(`${progress(areas[q.area], index)}
        <h2 tabindex="-1">${q.title}</h2>
        ${index === 0 ? '<p>빌드 순서는 SC1Hub 빌드 타이머의 추천 순서를 기준으로 합니다.</p>' : ''}
        ${q.map ? minimap() : ''}
        <div class="st-options">${options.map((n, i) => `<button aria-pressed="false"><span>${i + 1}</span>${q.options[n]}</button>`).join('')}</div>
        <div class="st-actions">
            <button id="stBack">${index ? '이전 문제' : '처음으로'}</button>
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
        start.focus();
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
        const entries = JSON.parse(localStorage.getItem(storageKey));
        if (Array.isArray(entries)) return entries.filter(entry =>
            Number.isSafeInteger(entry?.date) && entry.date > 0 && entry.date < 8640000000000000 &&
            Array.isArray(entry.scores) && entry.scores.length === 4 &&
            entry.scores.every(x => Number.isInteger(x) && x >= 0 && x <= 100)).slice(0, 10);
    } catch { /* Private browsing or damaged data. */ }
    return [];
}

function historyTable(entries) {
    if (!entries.length) return '';
    return `<details class="st-history"><summary>이 기기의 최근 기록 · ${entries.length}회</summary>
        <table><thead><tr><th>날짜</th><th>총점</th><th>빌드</th><th>판단</th><th>운영</th><th>컨트롤</th></tr></thead>
        <tbody>${entries.map(({ date, scores }) => {
            const d = new Date(date);
            return `<tr><td>${d.getMonth() + 1}/${d.getDate()} <small>${d.toTimeString().slice(0, 5)}</small></td><td><b>${average(scores)}</b></td>${scores.map(n => `<td>${n}</td>`).join('')}</tr>`;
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

function finish() {
    const scores = areas.slice(0, 3).map((_, i) => average(questions.flatMap((q, n) =>
        q.area === i ? [answers[n] === 0 ? 100 : 0] : [])));
    scores.push(average(records.map(r => r.score)));
    const score = average(scores);
    const previous = historyScores();
    const best = Math.max(score, ...previous.slice(0, 9).map(entry => average(entry.scores)));
    const entries = [{ date: Date.now(), scores }, ...previous].slice(0, 10);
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
        [practice?.build === 'pvz-forge-double-vs-9pool' ? 'wall-in' : 'scout', practice?.build === 'pvz-forge-double-vs-9pool'
            ? '맵별 심시티 사진 보기' : '정찰 단서로 빌드 판독하기'],
        ['replay', '리플레이로 내 멀티 타이밍 확인하기'],
        ['gear', '프로게이머 장비와 감도 비교하기']
    ][weakest];
    display(`<div class="st-result">
            <div class="st-grade">${grade(score)}</div>
            <div><div class="st-label">SC1HUB &nbsp; / &nbsp; ${score}점</div>
            <h2 tabindex="-1">${profile(scores)}</h2>
            ${friend ? `<p>${comparison('친구', scores, friend)}</p>` : ''}
            ${previous.length ? `<p class="st-previous">${comparison('직전 기록', scores, previous[0].scores)} · 최근 최고 ${best}점</p>` : ''}
            </div>
        </div>
        <div class="st-scores">${scores.map((value, i) => `<div>
            <span>${areas[i]}</span><meter aria-label="${areas[i]}" min="0" max="100" value="${value}"></meter>
            <b>${value}</b>${friend ? `<span>친구 ${friend[i]}</span>` : ''}
        </div>`).join('')}</div>
        ${records.map(r => `<p class="st-record">${r.summary} · ${r.score}점</p>`).join('')}
        <div class="st-actions">
            <button class="st-primary" id="stShare">친구에게 도전장 보내기</button>
            <button id="stSave">이미지 저장</button><button id="stRetry">다시 도전</button>
        </div>
        <p id="stFeedback" role="status"></p>
        <h3>${scores[weakest] === 100 ? '전 영역 만점!' : areas[weakest] + ' 연습 포인트'}</h3>
        ${practice ? `<p>${practice.reason}</p><a target="_blank" rel="noopener" href="/build-timer?build=${practice.build}">이 빌드로 타이머 연습 ↗</a>` :
            `<p>${records[0].score < records[1].score ? '표적 중앙을 보고 한 번씩만 눌러 정확도부터 올려 보세요.' : '공격 A, 정지 S, 위치 사수 H, 순찰 P를 번갈아 눌러 보세요.'}</p>
            <a target="_blank" rel="noopener" href="/keyboard-test">키보드 입력 점검 ↗</a>`}
        <p>${score < 100 ? `<a href="/tools/${nextUrl}">${nextLabel} →</a>　` : ''}
            <a href="/tools/daily-quiz">오늘의 스타 퀴즈 풀기 →</a></p>
        <h3>퀴즈 복습 · ${questions.length - wrong.length}/${questions.length} 정답</h3>
        ${questions.map((q, i) => `<details><summary><b class="${answers[i] ? 'st-wrong' : 'st-right'}">${answers[i] ? '오답' : '정답'}</b> ${i + 1}. ${q.title}</summary>
            ${q.map ? minimap() : ''}
            ${answers[i] ? `<p>내 선택 · ${q.options[answers[i]]}</p>` : ''}
            <p><strong>정답 · ${q.options[0]}</strong></p>
            <p>${q.reason}</p><a target="_blank" rel="noopener" href="/build-timer?build=${q.build}">빌드 순서와 원문 공략 보기 ↗</a>
        </details>`).join('')}
        <details><summary>채점 기준</summary>
            <p>빌드·판단·운영은 각 3문제의 정답률입니다. 실습은 회당 적중 50점에 반응 속도 0~50점을 더해요. 450ms 이하는 만점, 1,800ms부터는 시간 초과입니다. 두 실습의 평균이 컨트롤 점수입니다.</p>
            <p>영역별 점수를 반올림한 뒤 네 영역의 평균을 반올림합니다. S 90점, A 80점, B 70점, C 60점, D 50점 이상이며 50점 미만은 E입니다. 기기와 입력 방식에 따라 결과가 달라질 수 있어요.</p>
        </details>
        ${saved ? historyTable(entries) : '<p>이 브라우저에는 기록을 저장할 수 없어요. 이미지로 저장해 주세요.</p>'}`);
    bindHistory();
    stage.querySelector('#stRetry').onclick = begin;
    stage.querySelector('#stShare').onclick = () => share(scores);
    stage.querySelector('#stSave').onclick = () => saveImage(scores);
    track('complete');
}

async function share(scores) {
    const feedback = stage.querySelector('#stFeedback');
    const url = location.origin + location.pathname + '#vs=' + scores.join('-');
    const text = `스타 실력 테스트 ${grade(average(scores))}등급 · ${average(scores)}점! 내 기록에 도전해 봐.`;
    if (navigator.share) {
        try {
            await navigator.share({ title: '스타 실력 테스트', text, url });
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
    label('SC1Hub   /   스타 실력 테스트', 80, 115, 42, '#7deaff');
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
    link.download = `sc1hub-skill-${score}.png`;
    link.click();
    track('image');
}

function begin() {
    answers.length = 0;
    records.length = 0;
    intro.hidden = true;
    root.querySelector('.st-history')?.remove();
    stage.hidden = false;
    question(0);
    track('start');
}

function readInvite() {
    const invite = /^#vs=(0|33|67|100)-(0|33|67|100)-(0|33|67|100)-(100|[1-9]?\d)$/.exec(location.hash);
    friend = invite?.slice(1).map(Number);
    const inviteText = document.getElementById('stInvite');
    inviteText.hidden = !friend;
    if (friend) inviteText.textContent = `친구의 기록 ${grade(average(friend))}등급 · ${average(friend)}점에 도전하세요!`;
}

function showIntro() {
    stage.hidden = true;
    intro.hidden = false;
    readInvite();
    intro.insertAdjacentHTML('afterend', historyTable(historyScores()));
    bindHistory();
}

window.addEventListener('hashchange', () => {
    if (!intro.hidden) readInvite();
});
showIntro();
start.disabled = false;
start.onclick = begin;
