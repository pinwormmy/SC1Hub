(() => {
    const { $, app, options, guide, resultTable, share, topic } = window.scTools;
    const calc = scCalculation;
    const names = { damage: '공격력·방어력', hits: '필요 공격 횟수', cost: '유닛 생산 비용',
        time: '빌드 타임', workers: '적정 일꾼 수', dpi: '마우스 DPI' };
    const type = { normal: '일반형', explosive: '폭발형', concussive: '진동형' };
    const size = { small: '소형', medium: '중형', large: '대형' };
    const list = data => Object.fromEntries(Object.keys(data).map(key => [key, key]));
    const num = (id, name, value, min = 0, max = 999, step = 1) => `<label>${name}
        <input type="number" name="${id}" min="${min}" max="${max}" step="${step}" value="${value}" required></label>`;
    const select = (id, name, values, selected) => `<label>${name}<select name="${id}">${options(values, selected)}</select></label>`;
    const source = (n, title) => guide('/boards/tipboard/readPost?postNum=' + n, title);
    const seconds = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
    const unitLinks = [source(17, '테란 능력치'), source(18, '저그 능력치'), source(19, '프로토스 능력치')].join(' · ');
    const tabs = Object.entries(names).map(([id, title]) => `<button type="button" data-tool="${id}">${title}</button>`).join('');
    app.innerHTML = `<nav class="lab-row" aria-label="계산기 선택">${tabs}</nav>
        <h2 id="calcTitle"></h2><form id="calculator"></form>
        <div id="calculated" role="status" class="lab-output"></div><div id="notes"></div>
        <div class="lab-row"><button id="calcReset">초깃값으로</button><button id="calcShare">계산 결과 공유</button>
        <span role="status" id="copied"></span></div>`;
    const form = $('#calculator');
    const out = $('#calculated');
    let tool;
    const inputs = () => Object.fromEntries([...new FormData(form)].map(([name, v]) => [name,
        form.elements.namedItem(name).type === 'number' ? Number(v) : v]));
    const set = (fields, values) => fields.forEach((name, i) => { form.elements.namedItem(name).value = values[i]; });

    function combatUI() {
        form.innerHTML = `<div class="lab-grid">${select('attack', '공격 유닛', list(calc.attacks), '드라군')}
            ${select('target', '지상 목표', list(calc.targets), '저글링')}</div>
            <p>유닛을 고르면 노업 값이 들어갑니다. 업그레이드 후 수치로 직접 바꿀 수도 있어요.</p>
            <div class="lab-grid">${num('power', '한 타 공격력', 20, 1)}${num('hits', '한 번에 타격 수', 1, 1, 16)}
            ${select('type', '피해 유형', type, 'explosive')}${select('size', '목표 크기', size, 'small')}
            ${num('hp', '목표 체력', 35, 1, 10000)}${num('armor', '방어력', 0, 0, 255)}
            ${num('shield', '보호막', 0, 0, 10000)}${num('plasma', '보호막 방어력', 0, 0, 255)}</div>`;
        $('#notes').innerHTML = `<p>한 타마다 방어력을 빼고 크기 배율을 곱합니다. 체력에 주는 일반 타격은 최소 0.5입니다.
            보호막은 크기 배율을 무시하며 초과 피해가 체력에 적용됩니다. 다단 공격은 타격마다 계산합니다.</p>
            <p>정지한 단일 지상 목표를 계속 명중시키는 근사치입니다. 회복, 수리, 고저차, 특수 능력, 방사 피해와 게임 내부 소수점 처리는 제외합니다.</p>
            <p>${source(16, '크기별 배율')} · ${unitLinks}</p>`;
    }
    function addLine() {
        const row = document.createElement('div');
        row.className = 'lab-grid calc-item';
        const n = form.querySelectorAll('.calc-item').length;
        const timing = tool === 'time';
        row.innerHTML = select('item' + n, timing ? '생산·건설·연구' : '유닛', list(timing ? calc.durations : calc.units),
            timing ? (n ? '마린' : '배럭') : (n ? '메딕' : '마린'))
            + num('count' + n, '필요 수량', n || timing ? 1 : 8, 1)
            + (timing ? num('parallel' + n, '동시 진행 수', 1, 1, 99) : '')
            + '<button type="button" data-remove>이 줄 삭제</button>';
        $('#calcItems').append(row);
        lineState();
    }
    function lineState() {
        const rows = form.querySelectorAll('.calc-item');
        rows.forEach((row, i) => {
            row.querySelectorAll('input,select').forEach(el => { el.name = el.name.replace(/\d+$/, i); });
            row.querySelector('button').disabled = rows.length === 1;
        });
        $('#addLine').disabled = rows.length >= 20;
    }
    function listUI() {
        const timing = tool === 'time';
        form.innerHTML = (timing ? `<div class="lab-grid">${num('min', '시작 시각 (분)', 0, 0, 360)}
            ${num('sec', '시작 시각 (초)', 0, 0, 59)}${select('mode', '각 줄의 시작', { serial: '앞줄 완료 후', together: '모두 동시에' })}</div>` : '')
            + '<div id="calcItems"></div><button type="button" id="addLine">+ 항목 추가</button>';
        addLine();
        $('#notes').innerHTML = timing ? `<p>소요 시간은 공략에 정리된 초 단위 근삿값입니다. 시작 시각에 각 항목이 필요한 조건과 자원을 이미 갖춘 것으로 계산합니다.
            동시 진행 수에는 사용 가능한 생산 건물 수나 동시에 변태시킬 라바 수를 넣으세요. 이동, 라바 보충과 선행 조건은 자동 계산하지 않습니다.</p>
            ${source(4, '종족별 빌드 타임 표')} · ${guide('/build-timer', '빌드 타이머로 연습')}`
            : `<p>유닛 생산에 직접 필요한 비용과 인구수입니다. 저글링과 스커지는 두 기씩 생산해 홀수 요청을 올림합니다.
            생산 건물, 선행 업그레이드 및 탄약은 별도로 계산하세요.</p>${unitLinks}`;
    }
    function buildTotal(v) {
        let mineral = 0, gas = 0, supply = 0, provided = 0, end = 0;
        const start = v.min * 60 + v.sec;
        const rows = Array.from(form.querySelectorAll('.calc-item'), (_, n) => {
            const name = v['item' + n], count = v['count' + n];
            if (tool === 'time') {
                const from = start + (v.mode === 'serial' ? end : 0);
                const duration = calc.time(name, count, v['parallel' + n]);
                end = Math.max(end, from - start + duration);
                return [name + ' × ' + count, seconds(from), seconds(duration), seconds(from + duration)];
            }
            const cost = calc.production(name, count);
            mineral += cost.mineral;
            gas += cost.gas;
            supply += cost.supply;
            provided += cost.provided;
            return [name + ' × ' + cost.amount, cost.mineral, cost.gas, cost.supply];
        });
        if (tool === 'time') return `<h3>완료 약 ${seconds(start + end)} · 소요 ${seconds(end)}</h3>`
            + resultTable(['항목', '시작', '소요', '완료'], rows);
        return `<h3>미네랄 ${mineral.toLocaleString()} · 가스 ${gas.toLocaleString()}</h3>
            <p>필요 인구수 ${supply}${provided ? ' · 공급 증가 +' + provided : ''}</p>`
            + resultTable(['생산 수', '미네랄', '가스', '인구'], rows);
    }
    function update() {
        $('#copied').textContent = '';
        $('#calcShare').disabled = !form.checkValidity();
        if ($('#calcShare').disabled) {
            out.textContent = '각 항목의 허용 범위 안에서 값을 입력하세요.';
            return;
        }
        const v = inputs();
        if (tool === 'cost' || tool === 'time') {
            out.innerHTML = buildTotal(v);
        } else if (tool === 'workers') {
            const { min, max } = calc.workers(v.patches, v.geysers);
            const gas = v.geysers * 3;
            const diff = v.current < min ? '최소 ' + (min - v.current) + '기 더 필요해요.'
                : v.current > max ? (v.current - max) + '기를 다른 기지로 옮길 수 있어요.' : '권장 범위 안입니다.';
            out.innerHTML = `<h3>권장 일꾼 ${min}~${max}기</h3><p>미네랄 ${min - gas}~${max - gas}기 · 가스 ${gas}기</p><p>${diff}</p>`;
        } else if (tool === 'dpi') {
            const converted = calc.sensitivity(v.oldDpi, v.sensitivity, v.newDpi);
            out.innerHTML = `<h3>환산 감도 ${Number(converted.toPrecision(6))}</h3>
                <p>${v.oldDpi} × ${v.sensitivity} ÷ ${v.newDpi} · 동일 감도에서 커서 이동량은 약 ${(v.newDpi / v.oldDpi * 100).toFixed(1)}%입니다.</p>`;
        } else {
            const result = calc.combat(v);
            const damage = `한 번 공격 시 체력 피해 ${result.damage * v.hits}`;
            const hits = `처치까지 약 ${result.volleys}회 공격`;
            out.innerHTML = `<h3>${tool === 'damage' ? damage : hits}</h3>
                <p>${tool === 'damage' ? hits : damage} · 총 ${result.strikes}타 명중 기준</p>
                <p>체력 한 타　(${v.power} − ${v.armor}) × ${result.factor * 100}% → ${result.damage}</p>
                ${v.shield ? `<p>보호막 한 타　${result.shieldDamage}</p>` : ''}`;
        }
    }
    // Rebuild only whitelisted controls, never HTML, from a shared calculator link.
    function restore(key) {
        if (key.length > 6000) return false;
        const params = new URLSearchParams(key);
        const count = Number(params.get('v1'));
        const rows = tool === 'cost' || tool === 'time';
        if (!Number.isInteger(count) || (rows ? count < 1 || count > 20 : count !== 0)) return false;
        if (rows) {
            $('#calcItems').replaceChildren();
            for (let i = 0; i < count; i++) addLine();
        }
        const fields = Array.from(form.elements).filter(el => el.name);
        if (params.size !== fields.length + 1) return false;
        for (const field of fields) {
            const value = params.get(field.name);
            if (!value || value.length > 50) return false;
            field.value = value;
            if (!field.value || !field.validity.valid) return false;
        }
        return true;
    }
    function show() {
        const key = location.hash.slice(1);
        tool = topic || (Object.hasOwn(names, key) ? key : 'damage');
        for (const button of app.querySelectorAll('[data-tool]')) {
            button.setAttribute('aria-pressed', button.dataset.tool === tool);
        }
        $('#calcTitle').textContent = names[tool] + ' 계산기';
        $('#copied').textContent = '';
        if (tool === 'cost' || tool === 'time') listUI();
        else if (tool === 'workers') {
            form.innerHTML = `<div class="lab-grid">${num('patches', '채취할 미네랄 덩이', 9, 0, 200)}
                ${num('geysers', '가동할 가스통', 1, 0, 20)}${num('current', '현재 채취 일꾼', 12, 0, 200)}</div>`;
            $('#notes').innerHTML = `<p>일반 맵에서 미네랄 한 덩이당 1.5~2기, 가스통당 3기로 잡은 참고 범위입니다.
                이동 거리, 멀티 활성화 시점과 자원 고갈에 맞춰 조절하세요. 빠른무한에는 적용하지 않습니다.</p>${source(98, '종족별 최적화 공략')}`;
        } else if (tool === 'dpi') {
            form.innerHTML = `<div class="lab-grid">${num('oldDpi', '기존 DPI', 800, 1, 100000)}
                ${num('sensitivity', '기존 감도', 1, .001, 1000, .001)}${num('newDpi', '변경 DPI', 1600, 1, 100000)}</div>`;
            $('#notes').innerHTML = `<p>감도와 이동량이 비례하는 환경의 환산값입니다. 윈도우 포인터 속도, 가속과 리마스터 감도 슬라이더는
                같은 비율로 움직이지 않을 수 있어요. 실제 게임에서 이동 거리를 비교하세요.</p>${guide('/tools/gear', '선수별 장비·감도')}`;
        } else combatUI();
        if (topic === 'hits') {
            set(['attack', 'power', 'type', 'hits'], ['질럿', ...calc.attacks['질럿']]);
        } else if (topic === 'time' || topic === 'cost') {
            addLine();
            if (topic === 'cost') set(['count1'], [2]);
        }
        const shared = topic && key.startsWith('v1=');
        if (shared && !restore(key)) {
            history.replaceState(null, '', location.pathname);
            show();
            $('#copied').textContent = '공유받은 값이 유효하지 않아 기본 예시로 열었습니다.';
            return;
        }
        update();
        if (shared) $('#copied').textContent = '공유받은 수치로 계산했습니다.';
    }
    form.onsubmit = e => e.preventDefault();
    form.addEventListener('change', () => window.scTools.track('calculate'), { once: true });
    form.oninput = e => {
        const { name, value } = e.target;
        if (name === 'attack') set(['power', 'type', 'hits'], calc.attacks[value]);
        if (name === 'target') {
            set(['hp', 'armor', 'size', 'shield'], calc.targets[value]);
            set(['plasma'], [0]);
        }
        update();
    };
    form.onclick = e => {
        if (e.target.id === 'addLine') addLine();
        else if (e.target.hasAttribute('data-remove')) {
            e.target.closest('.calc-item').remove();
            lineState();
        } else return;
        update();
    };
    $('nav').onclick = e => {
        const selected = e.target.dataset.tool;
        if (!selected || selected === tool) return;
        if (topic) location.href = '/tools/calculators/' + selected;
        else location.hash = selected;
    };
    $('#calcReset').onclick = () => {
        if (topic) history.replaceState(null, '', location.pathname);
        show();
    };
    $('#calcShare').onclick = () => {
        if (!form.reportValidity()) return;
        const url = new URL('/tools/calculators/' + tool, location.origin);
        const values = new URLSearchParams({ v1: form.querySelectorAll('.calc-item').length });
        for (const [name, value] of new FormData(form)) values.set(name, value);
        url.hash = values.toString();
        share('스타1 ' + names[tool] + ' · ' + $('#calculated h3').textContent, url.href, $('#copied'));
    };
    window.addEventListener('hashchange', show);
    show();
})();
