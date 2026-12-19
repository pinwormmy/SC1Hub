(() => {
    const { app, $, initialRace, matchup, matchupGuide, race, options, practice, builds, share, topic, example } = window.scTools;
    const clues = {
        t: {
            rax: '배럭 1개', raxes: '배럭 2개 이상', proxy: '전진 배럭', gas: '가스 채취 중',
            fact: '팩토리 1개', factories: '팩토리 2개 이상', shop: '머신샵', star: '스타포트',
            air: '레이스 확인', bio: '아카데미·메딕', lateGas: '가스가 늦음'
        },
        p: {
            forge: '앞마당 포지·캐논', gate: '게이트 1개', gates: '게이트 2개 이상', zeal: '초반 질럿 다수',
            core: '코어', robo: '로보틱스', bay: '서포트 베이·셔틀', obs: '옵저버토리',
            citadel: '빠른 아둔', temple: '템플러 아카이브', star: '스타게이트', beacon: '플릿 비콘'
        },
        z: {
            pool: '빠른 스포닝 풀', ling: '초반 저글링 다수', gas: '빠른 가스', lair: '레어',
            spire: '스파이어', den: '히드라 덴', hydra: '히드라 다수', third: '세 번째 해처리',
            few: '드론 생산 중단', eco: '드론 계속 생산'
        }
    };
    const exclusive = [['rax', 'raxes'], ['fact', 'factories'], ['gate', 'gates'], ['few', 'eco'], ['gas', 'lateGas']];
    // A visible signature is required. Secondary clues only affect ordering, never a probability.
    // Each race's response points to a Korean SC1Hub matchup guide.
    const rules = {
        t: [
            {
                name: '전진 배럭 압박', signs: ['proxy'], extra: ['raxes', 'empty'],
                next: '센터의 두 번째 배럭과 따라오는 SCV를 확인하세요.', risk: '벙커 자리 선점과 연속 마린 증원',
                z: [23, '전진 투배럭이면 본진 수비부터 정하고 성큰과 저글링이 따로 싸우지 않게 모으세요.'],
                t: [11, '마린과 수리할 SCV를 붙여 입구를 지키고 배럭 수를 다시 보세요.'],
                p: [15, '질럿과 프로브로 벙커가 지어질 길을 가로막고 뒤따라오는 마린을 끊으세요.']
            },
            {
                name: '배럭 더블', signs: ['expand'], extra: ['rax', 'lateGas'], against: ['factories', 'star', 'bio'],
                next: '커맨드와 가스 중 무엇이 먼저였는지, 추가 배럭이 올라가는지 보세요.', risk: '빠른 자원 확보 뒤 대량 생산',
                p: [4, '벙커가 완성된 정면을 고집하지 말고 내 확장을 맞추거나 셔틀 견제 경로를 찾으세요.'],
                t: [8, '커맨드를 따라갈지 먼저 나온 벌처로 길을 잡을지 생산 상황을 보고 결정하세요.'],
                z: [5, '저글링으로 앞마당 입구를 보고 배럭이 늘기 전까지 드론을 확보하세요.']
            },
            {
                name: '팩토리 더블', signs: ['fact', 'shop'], extra: ['rax', 'gas', 'expand'], against: ['star', 'empty', 'factories'],
                next: '앞마당뿐 아니라 본진 안쪽의 커맨드도 확인하세요. 두 번째 팩토리가 먼저면 공격을 의심하세요.', risk: '첫 벌처 견제 뒤 확장',
                p: [2, '드라군으로 벌처가 들어오는 길을 지키고 넥서스와 옵저버를 준비하세요.'],
                t: [2, '진출로에 벌처를 두고 상대 앞마당과 마인 위치를 확인하며 확장을 맞추세요.'],
                z: [15, '첫 벌처를 막을 입구를 만들고 팩토리 추가와 아머리를 보면서 골리앗 전환을 경계하세요.']
            },
            {
                name: '다팩토리 지상 압박', signs: ['factories'], extra: ['gas', 'empty', 'shop'],
                next: '추가 커맨드 유무와 벌처·탱크·골리앗 중 무엇을 모으는지 확인하세요.', risk: '앞마당 조이기 또는 벌처 난입',
                p: [6, '멀티가 늦으면 드라군 숫자를 우선 맞추고 탱크가 앞마당에 자리 잡기 전에 진출로를 보세요.'],
                t: [10, '벌처를 따로 내주지 말고 마인과 탱크로 좁은 길을 확보하세요.'],
                z: [15, '골리앗 양산이 보이면 뮤탈을 무리하게 잃지 말고 지상 병력을 보충하세요.']
            },
            {
                name: '원팩 원스타·공중 견제', signs: ['star', 'air'], extra: ['fact', 'gas', 'empty', 'rax'],
                next: '컨트롤 타워와 추가 스타포트, 드랍쉽·레이스 중 첫 생산을 확인하세요.', risk: '본진 공중 견제와 정면 벌처의 동시 공격',
                p: [12, '드라군 일부를 본진에 두고 옵저버로 이동 경로를 확인하세요.'],
                t: [13, '미네랄 근처 터렛으로 시간을 벌면서 골리앗과 스캔을 준비하세요.'],
                z: [9, '성큰으로 벌처 길을 좁히고 뮤탈을 수비에 남겨 레이스와 드랍을 먼저 끊으세요.']
            },
            {
                name: '바이오닉 압박', signs: ['bio', 'raxes'], extra: ['expand', 'gas'], against: ['proxy'],
                next: '앞마당과 아카데미를 함께 보고 본대가 언제 출발하는지 확인하세요.', risk: '스팀팩을 쓴 마린·메딕의 돌파',
                z: [3, '저글링으로 진출을 미리 보고 성큰을 맞춘 뒤 뮤탈로 증원 병력을 노리세요.'],
                p: [12, '마린이 몰려오는 좁은 길에서 병력이 각개격파되지 않게 질럿과 드라군을 모으세요.'],
                t: [11, '입구를 지키고 팩토리 후속 병력을 모은 뒤 벙커와 마린이 분리될 때 대응하세요.']
            }
        ],
        p: [
            {
                name: '포지 더블·빠른 확장', signs: ['forge', 'expand'], extra: ['gate'], against: ['gates', 'zeal', 'empty'],
                next: '넥서스, 앞마당 가스와 추가 게이트 순서를 확인하세요.', risk: '확장 뒤 물량 우위',
                p: [10, '캐논에 병력을 흘리지 말고 입구 빈틈과 상대 가스 타이밍을 보고 확장을 맞추세요.'],
                t: [20, '스캔으로 게이트 숫자와 가스 채취를 확인한 뒤 압박과 추가 확장 중 하나를 택하세요.'],
                z: [3, '캐논 수를 보고 저글링을 아끼면서 해처리와 드론을 늘리세요. 커세어 정찰에 대비하세요.']
            },
            {
                name: '게이트 중심 지상 압박', signs: ['gates', 'zeal'], extra: ['empty'], against: ['obs'],
                next: '프로브가 계속 나오는지, 가스와 코어가 올라가는지 보세요.', risk: '초반 질럿 난입 또는 이어지는 드라군 압박',
                p: [5, '질럿이 빠르면 넥서스 근처에서 배터리로 시간을 벌고 드라군이 나올 때 함께 막으세요.'],
                t: [8, '입구 틈을 막고 첫 마린을 살리세요. 질럿이 닿는 쪽에 SCV를 붙여 시간을 버세요.'],
                z: [7, '오버로드로 게이트를 계속 보고 필요한 저글링만 모아 한꺼번에 둘러싸세요.']
            },
            {
                name: '로보틱스 운영·셔틀 견제', signs: ['robo', 'bay', 'obs'], extra: ['core'],
                next: '옵저버토리면 정찰, 서포트 베이와 셔틀이면 리버 가능성이 높습니다.', risk: '리버 드랍 또는 옵저버 동반 지상 진출',
                p: [4, '무리하게 입구를 뚫지 말고 셔틀 경로에 드라군을 두고 상대 멀티를 재확인하세요.'],
                t: [20, '서포트 베이가 보이면 미네랄 쪽 시야와 대공을 확보하세요. 옵저버만 보이면 지상군을 확인하세요.'],
                z: [6, '본진과 앞마당 사이의 셔틀 경로를 밝히고 드론이 피할 공간을 남겨 두세요.']
            },
            {
                name: '빠른 템플러 테크', signs: ['citadel', 'temple'], extra: ['empty', 'core'],
                next: '아둔만으로는 다크를 확정할 수 없습니다. 아카이브와 게이트 숫자를 보세요.', risk: '다크 템플러 침투 또는 발업 질럿 진출',
                p: [12, '옵저버를 확보하고 본진과 앞마당에 탐지 공백이 없게 하세요.'],
                t: [20, '스캔을 남기고 입구와 멀티에 탐지 수단을 확보하세요.'],
                z: [9, '오버로드를 입구와 멀티로 나누고 추가 게이트가 많으면 지상 병력을 모으세요.']
            },
            {
                name: '스타게이트 공중 전환', signs: ['star', 'beacon'], extra: ['expand'],
                next: '첫 공중 유닛과 스타게이트 수, 플릿 비콘 유무를 확인하세요.', risk: '공중 시야 장악과 지상군 동시 압박',
                t: [4, '캐리어가 확인되면 골리앗과 사거리 업그레이드를 준비하고 상대 자원줄을 압박하세요.'],
                z: [11, '커세어에 오버로드를 하나씩 내주지 않도록 히드라나 스포어 근처로 모으세요.'],
                p: [4, '드라군을 확보하고 상대가 지상 병력을 줄인 시점에 멀티 상황을 확인하세요.']
            }
        ],
        z: [
            {
                name: '빠른 풀·저글링 압박', signs: ['pool', 'ling'], extra: ['empty', 'few'], against: ['third', 'lair'],
                next: '풀 진행도, 알 개수와 추가 드론을 함께 보세요.', risk: '입구 빈틈과 앞마당을 노리는 연속 저글링',
                p: [5, '건물 사이 틈을 질럿과 프로브로 좁히고 저글링 도착 전에 캐논을 확보하세요.'],
                t: [6, '서플과 배럭 사이 길을 확인하고 마린이 밖에서 끊기지 않게 입구 안으로 모으세요.'],
                z: [9, '드론을 잠깐 쉬더라도 첫 저글링 수를 맞추고 상대 가스와 레어를 다시 보세요.']
            },
            {
                name: '빠른 레어·뮤탈 가능성', signs: ['lair', 'spire'], extra: ['gas', 'empty'], against: ['den', 'hydra'],
                next: '스파이어와 히드라 덴을 구분하고 두 번째 가스와 해처리 수를 보세요.', risk: '일꾼 공중 견제와 저글링 난입',
                p: [4, '커세어를 살리고 미네랄 근처 캐논과 입구 수비를 따로 점검하세요.'],
                t: [20, '스파이어가 빠르면 미네랄과 생산 건물 주변 터렛을 먼저 맞추고 마린을 나눠 지키세요.'],
                z: [3, '뮤탈을 합쳐 싸우고 스커지 접근과 저글링 난입을 동시에 확인하세요.']
            },
            {
                name: '히드라 압박·럴커 전환', signs: ['den', 'hydra'], extra: ['few', 'third', 'lair'],
                next: '레어가 올라가는지, 해처리에서 드론 대신 히드라를 계속 찍는지 확인하세요.', risk: '초반 사거리 압박이나 럴커 매복',
                p: [3, '드론이 적고 히드라가 모이면 973류를 의심하세요. 캐논을 보강하고 포지와 파일런을 지키세요.'],
                t: [14, '레어와 덴이 같이 보이면 스캔을 아끼고 앞마당의 럴커 진입로를 확보하세요.'],
                z: [7, '히드라와 정면으로만 싸우지 말고 기동력을 살려 빈 멀티를 확인하세요.']
            },
            {
                name: '해처리 확장 운영', signs: ['expand', 'third', 'eco'], extra: ['gas'], against: ['few', 'ling', 'empty'],
                next: '세 번째 해처리가 본진인지 자원 지대인지, 드론이 계속 생산되는지 확인하세요.', risk: '드론 우위 이후 대량 생산',
                p: [17, '커세어로 해처리와 드론을 다시 확인하고 지상군 진출 전에 히드라 숫자를 보세요.'],
                t: [13, '앞마당 해처리 진행도를 보고 추가 정찰로 레어와 가스 시점을 구분하세요.'],
                z: [2, '첫 저글링 숫자를 비교하고 상대가 드론을 늘리는 동안 압박하거나 테크를 확보하세요.']
            }
        ]
    };

    app.innerHTML = `<div class="lab-grid">
        <label>내 종족<select id="me">${options(race, initialRace('me', 'p'))}</select></label>
        <label>상대 종족<select id="vs">${options(race, initialRace('vs', 't'))}</select></label></div>
        <form id="scout"><label>상대 앞마당<select id="base">${options({ unknown: '아직 못 봄', expand: '확장 건물 확인', empty: '빈 앞마당 확인' })}</select></label>
        <h3>초반 정찰에서 본 것만 선택하세요</h3>
        <fieldset class="lab-choices lab-grid" id="clues" aria-label="정찰 단서"></fieldset>
        <div class="lab-row"><button class="lab-primary">가능한 빌드 확인</button><button type="reset">단서 지우기</button></div></form>
        <section id="report" aria-live="polite" tabindex="-1"></section>`;
    const report = $('#report');
    const me = $('#me');
    const vs = $('#vs');
    const base = $('#base');
    function refresh() {
        $('#clues').innerHTML = Object.entries(clues[vs.value]).map(([id, label]) =>
            `<label><input type="checkbox" name="seen" value="${id}">${label}</label>`).join('');
        base.value = 'unknown';
        report.replaceChildren();
    }
    function analyze() {
        const id = vs.value;
        const pair = me.value + 'v' + id;
        const selected = new Set(new FormData($('#scout')).getAll('seen'));
        const labels = { ...clues[id], expand: '앞마당 확인', empty: '빈 앞마당' };
        if (base.value !== 'unknown') selected.add(base.value);
        const hits = list => (list || []).filter(key => selected.has(key));
        const found = rules[id].map(r => {
            const signs = hits(r.signs);
            const extra = hits(r.extra);
            const caveats = hits(r.against);
            return { ...r, signs, extra, caveats, score: signs.length * 3 + extra.length - caveats.length * 2 };
        }).filter(r => r.signs.length && r.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
        const needed = { t: '팩토리와 스타포트 수, 본진 안쪽 커맨드', p: '게이트 수와 코어 다음 건물', z: '풀 진행도, 해처리 수와 레어·덴' };
        report.innerHTML = `<h2>${matchup(me.value, id)} · ${found.length ? '확인할 빌드' : '단서가 더 필요해요'}</h2>
            <p>${found.length ? '눈에 띄는 단서가 많이 맞는 순서입니다. 숨긴 건물이나 이후 테크 전환에 따라 달라집니다.' : needed[id] + ' 등을 다시 정찰해 보세요.'}</p>`
            + found.map(r => {
                const [post, advice] = r[me.value];
                return `<article class="lab-output"><h3>${r.name}</h3>
                    <p>${[...r.signs, ...r.extra].map(k => labels[k]).join(' · ')}</p>
                    ${r.caveats.length ? `<p class="lab-bad">다른 빌드도 의심할 단서 · ${r.caveats.map(k => labels[k]).join(' · ')}</p>` : ''}
                    <p><b>다음 정찰</b>　${r.next}</p><p><b>주의</b>　${r.risk}</p><p><b>대응</b>　${advice}</p>
                    ${matchupGuide(me.value, id, post, '대응 공략 읽기')}</article>`;
            }).join('') + `<div class="lab-row">${matchupGuide(me.value, id)}
                ${builds.filter(b => b.id.startsWith(pair + '-')).slice(0, 1).map(b => practice(b.id)).join('')}
                ${found.length ? '<button id="scoutShare">정찰 상황 공유</button>' : ''}</div><p role="status" id="copied"></p>`;
        if ($('#scoutShare')) {
            const link = new URL('/tools/scout/' + pair, location.origin);
            link.hash = Array.from(selected).join(',');
            $('#scoutShare').onclick = () => share(matchup(me.value, id) + ' 정찰 결과 · ' + found[0].name, link.href, $('#copied'));
        }
    }
    if (topic) {
        me.value = topic[0];
        vs.value = topic[2];
    }
    refresh();
    me.onchange = () => report.replaceChildren();
    vs.onchange = refresh;
    $('#scout').onreset = () => report.replaceChildren();
    $('#scout').onchange = e => {
        report.replaceChildren();
        for (const pair of exclusive) {
            if (e.target.checked && pair.includes(e.target.value)) {
                const other = pair.find(key => key !== e.target.value);
                const conflict = $('#clues input[value="' + other + '"]');
                if (conflict) conflict.checked = false;
            }
        }
    };
    $('#scout').onsubmit = e => {
        e.preventDefault();
        analyze();
        if ($('#scoutShare')) window.scTools.track('scout_result');
        report.focus();
    };
    function restore(input) {
        const selected = new Set(input.split(','));
        if (selected.has('expand')) base.value = 'expand';
        else if (selected.has('empty')) base.value = 'empty';
        for (const box of $('#clues').querySelectorAll('input')) if (selected.has(box.value)) box.click();
        if (base.value !== 'unknown' || $('#clues :checked')) analyze();
    }
    if (topic) document.getElementById('loadExample').onclick = () => {
        me.value = topic[0];
        vs.value = topic[2];
        refresh();
        restore(example);
        report.focus();
    };
    if (location.hash) restore(location.hash.slice(1));
})();
