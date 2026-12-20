// Compare command timestamps only. An order may be cancelled or fail in game.
const scReplay = (() => {
    const clock = seconds => seconds == null ? '기록 없음' :
        Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

    // IDs follow the command decoder in replay-worker.js. A landing is group 'etc'.
    const milestones = [
        ['인구수 확보', e => (e.group === 'unit' && e.unit === 42) || (e.group === 'build' && [109, 156].includes(e.unit))],
        ['배럭·풀·게이트', e => e.group === 'build' && [111, 142, 160].includes(e.unit)],
        ['가스 건물', e => e.group === 'build' && [110, 149, 157].includes(e.unit)],
        ['첫 병력', e => e.group === 'unit' && [0, 1, 2, 3, 5, 8, 12, 32, 37, 38, 39, 43, 44, 47, 58, 60, 61, 62, 65, 66, 70, 72, 83, 103].includes(e.unit)],
        ['첫 멀티 후보', e => e.group === 'build' && [106, 131, 154].includes(e.unit)],
        ['팩토리·레어·코어', e => e.group === 'build' && [113, 132, 164].includes(e.unit)],
        ['연구·업그레이드', e => e.group === 'tech']
    ];

    function compare(players) {
        return milestones.map(([label, test]) => {
            const events = players.map(p => p.timeline.find(test));
            const [a, b] = events;
            // Match the seconds displayed in the table.
            const delta = a && b ? Math.floor(a.at) - Math.floor(b.at) : null;
            const difference = delta === null ? '비교 불가' : delta === 0 ? '같은 초' :
                (delta < 0 ? 'A' : 'B') + ' ' + Math.abs(delta) + '초 먼저';
            return { label, events, difference };
        });
    }

    // Only the first occurrence of each supported type is comparable. A second order
    // could be a retry rather than a second building. Use the original timer's supply.
    const stepRules = [
        [/^서플$/, 109], [/^배럭$/, 111], [/^(앞마당 커맨드|커맨드 \(앞마당\))$/, 106],
        [/^아카데미/, 112], [/^메딕/, 34], [/^컴샛/, 107], [/^엔베/, 122], [/^팩토리$/, 113],
        [/^마린/, 0], [/^벙커/, 125], [/^(첫 )?벌처$/, 2], [/^(머신샵|팩토리 애드온)$/, 120],
        [/^스타포트 2개$/, 114], [/^사이언스 퍼실리티$/, 116],
        [/^오버로드$/, 42], [/^(앞마당 해처리|해처리 \(앞마당\))$/, 131],
        [/^스포닝 풀$/, 142], [/^저글링 \d/, 37], [/^레어$/, 132], [/^스파이어$/, 141],
        [/^뮤탈 \d/, 43], [/^스커지 \d/, 47], [/^히드라 덴/, 135], [/^히드라 \d/, 38],
        [/^퀸즈 네스트$/, 138], [/^하이브$/, 133], [/^디파일러 마운드$/, 136],
        [/^챔버$/, 139], [/^울트라리스크 캐번$/, 140],
        [/^파일런$/, 156], [/^게이트웨이$/, 160], [/^사이버네틱스 코어$/, 164],
        [/^질럿$/, 65], [/^드라군( \(계속 생산\))?$/, 66], [/^넥서스$/, 154],
        [/^포지 /, 166], [/^캐논 /, 162], [/^로보틱스$/, 155], [/^옵저버터리$/, 159],
        [/^옵저버[ ,]/, 84], [/^아둔$/, 163], [/^스타게이트$/, 167],
        [/^템플러 아카이브$/, 165], [/^아비터 트리뷰널 /, 170]
    ];
    const gas = { t: 110, z: 149, p: 157 };
    const times = {
        'tvz-2barracks-academy': { 106: '앞마당 커맨드 착공', 34: '메딕 생산' },
        'tvt-standard': { 113: '첫 팩토리', 106: '앞마당 커맨드', 2: '첫 벌처' },
        'zvt-2hatch-muta': { 132: '레어 착공' },
        'pvt-23nexus': { 154: '앞마당 넥서스' }
    };

    function compareBuild(build, timeline) {
        const first = new Map();
        for (const event of timeline) {
            if (['build', 'unit'].includes(event.group) && !first.has(event.unit)) first.set(event.unit, event);
        }
        const seen = new Set();
        const steps = [];
        for (const step of build.steps) {
            const unit = step.action === '가스' ? gas[build.id[0]] : stepRules.find(([pattern]) => pattern.test(step.action))?.[1];
            if (unit == null || seen.has(unit)) continue;
            seen.add(unit);
            const target = times[build.id]?.[unit];
            const checkpoint = target && build.checkpoints.find(item => item.text === target);
            const event = first.get(unit);
            let offset = '';
            if (event && checkpoint) {
                const range = checkpoint.time.match(/~(\d+):(\d+)/);
                const end = range ? Number(range[1]) * 60 + Number(range[2]) : checkpoint.at;
                const at = Math.floor(event.at);
                if (at < checkpoint.at) offset = (checkpoint.at - at) + '초 전';
                else if (at > end) offset = (at - end) + '초 후';
                else offset = range ? '범위 안' : '일치';
            }
            steps.push({ unit, step, event, checkpoint, offset });
        }
        return steps;
    }

    const searchKey = value => value.replace(/\s/g, '').toLowerCase();
    function filter(events, { owner, kind, minute, keyword, lastMinute }) {
        const pattern = searchKey(keyword);
        return events.filter(e => (owner === -1 || e.n === owner) && (kind === 'all' || e.group === kind)
            && (minute === -1 || Math.min(lastMinute, Math.floor(e.at / 60)) === minute)
            && (!pattern || searchKey(e.text).includes(pattern)));
    }

    // The download is plain text. No filenames, map, player names, chat, or input fields.
    function report(players, events) {
        const lines = ['SC1Hub · 리플레이 명령 기록', '시각은 명령 기준입니다. 생산·건설 성공 여부는 확인할 수 없습니다.', ''];
        const names = ['A', 'B'];
        players.forEach((p, i) => {
            lines.push(`선수 ${names[i]} · ${p.apm} APM · 명령 ${p.count}건 · 첫 멀티 후보 ${clock(p.expansion)}`);
        });
        if (players.some(p => p.truncated)) lines.push('선수당 처음 5,000건의 주요 명령까지만 분석했습니다.');
        lines.push('', '첫 명령 비교');
        for (const row of compare(players)) {
            lines.push([row.label, ...row.events.map((e, i) => names[i] + ' ' + clock(e?.at))].join('    '));
        }
        if (players[0]?.buckets?.length) {
            lines.push('', '분당 행동 수 · 마지막 구간은 실제 길이 기준');
            players[0].buckets.forEach((_, i) => {
                lines.push([clock(i * 60), ...players.map((p, n) => names[n] + ' ' + p.buckets[i])].join('    '));
            });
        }
        lines.push('', '선택한 주요 명령 ' + events.length + '건');
        for (const e of events) lines.push(`${clock(e.at)}  ${names[e.n]}  ${e.text}`);
        return lines.join('\n');
    }
    return { clock, compare, compareBuild, filter, report };
})();
if (typeof module !== 'undefined') module.exports = scReplay;
