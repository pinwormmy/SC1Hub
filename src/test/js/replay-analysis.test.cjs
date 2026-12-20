const { test } = require('node:test');
const assert = require('node:assert/strict');
const { clock, compare, compareBuild, filter, report } = require('../../main/resources/static/js/tools/replay-analysis.js');
const builds = require('../../main/resources/buildtimer/builds.json');

const a = {
    name: 'private player name', apm: 267, count: 1243, expansion: 255.5, timeline: [
        { at: 0, group: 'unit', unit: 64, text: '프로브 생산' },
        { at: 47.4, group: 'build', unit: 156, text: '파일런 (14, 15)' },
        { at: 50, group: 'build', unit: 156, text: '파일런 (16, 17)' },
        { at: 166.8, group: 'unit', unit: 66, text: '드라군 생산' },
        { at: 177, group: 'tech', text: '업그레이드 · 드라군 사거리' },
        { at: 255.5, group: 'build', unit: 154, text: '넥서스 (24, 32)' }
    ]
};
const b = {
    name: 'opponent name', apm: 155, count: 777, expansion: null, timeline: [
        { at: 56.1, group: 'build', unit: 109, text: '서플라이 디포 (19, 9)' },
        { at: 135, group: 'etc', unit: 106, text: '커맨드 센터 착륙 (15, 12)' },
        { at: 146, group: 'unit', unit: 0, text: '마린 생산' }
    ]
};

test('first commands ignore workers, repeated orders and landing, and use displayed seconds', () => {
    const rows = compare([a, b]);
    assert.equal(rows[0].difference, 'A 9초 먼저');
    assert.equal(rows[3].difference, 'B 20초 먼저');
    assert.equal(rows[4].difference, '비교 불가');
    assert.equal(rows[4].events[1], undefined);
    assert.equal(rows[6].events[0].at, 177);
    assert.equal(compare([a])[4].events.length, 1);
    assert.equal(compare([a, a])[0].difference, '같은 초');
    const z = { timeline: [{ group: 'unit', unit: 42, at: 0 }, { group: 'unit', unit: 37, at: 12 }] };
    assert.equal(compare([z])[0].events[0].at, 0);
    assert.equal(compare([z])[3].events[0].at, 12);
    assert.equal(clock(0), '0:00');
    assert.equal(clock(a.expansion), '4:15');
    assert.equal(clock(null), '기록 없음');
});

test('all build plans use existing steps and only explicit comparable checkpoints', () => {
    const byId = {};
    const timed = [];
    for (const build of builds) {
        const items = compareBuild(build, a.timeline);
        byId[build.id] = items;
        assert.ok(items.length >= 5);
        assert.equal(items.length, new Set(items.map(item => item.unit)).size);
        assert.ok(items.every(item => build.steps.includes(item.step)));
        timed.push(...items.filter(item => item.checkpoint));
    }
    assert.equal(timed.length, 7);
    assert.equal(byId['pvt-23nexus'].find(step => step.unit === 154).offset, '45초 후');
    assert.equal(byId['pvt-23nexus'].find(step => step.unit === 156).event.at, 47.4);
    assert.deepEqual(byId['zvz-9lair'].map(s => s.unit), [142, 149, 42, 37, 132]);
    assert.deepEqual(byId['pvz-forge-double-vs-9pool'].map(s => s.unit), [156, 166, 162, 154, 160]);
    assert.deepEqual(byId['pvz-forge-double-vs-overpool'].map(s => s.unit), [156, 166, 154, 162, 160]);
    assert.equal(byId['tvt-standard'].find(s => s.unit === 106).offset, '');
    const tvt = builds.find(p => p.id === 'tvt-standard');
    for (const [at, expected] of [[194, '1초 전'], [195, '범위 안'], [205.5, '범위 안'], [206, '1초 후']]) {
        const steps = compareBuild(tvt, [{ group: 'build', unit: 106, at }]);
        assert.equal(steps.find(s => s.unit === 106).offset, expected);
    }
});

test('owner, interval, type and command search compose and export only matching events without names', () => {
    const events = [a, b].flatMap((p, n) => p.timeline.map(e => ({ ...e, n })));
    const all = { owner: -1, kind: 'all', minute: -1, keyword: '', lastMinute: 4 };
    assert.equal(filter(events, all).length, 9);
    const subset = filter(events, { ...all, keyword: '드라군사거리', owner: 0, minute: 2, kind: 'tech' });
    assert.equal(subset.length, 1);
    assert.equal(filter(events, { ...all, keyword: '드라군', owner: 1 }).length, 0);
    assert.equal(filter([{ at: 300 }], { ...all, minute: 4 }).length, 1);
    const text = report([{ ...a, buckets: [35, 19] }, { ...b, buckets: [71, 24] }], subset);
    assert.match(text, /1:00    A 19    B 24/);
    assert.match(text, /2:57  A  업그레이드 · 드라군 사거리/);
    assert.doesNotMatch(text, /player name|opponent name|프로브 생산|착륙/);
});
