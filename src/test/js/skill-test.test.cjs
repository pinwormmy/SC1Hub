const { test } = require('node:test');
const assert = require('node:assert/strict');
const { races, isRace, questionsFor, matchupName, scoresFor, parseInvite, inviteHash, validHistory, addResult }
    = require('../../main/resources/static/js/skill-test-core.js');
const builds = require('../../main/resources/buildtimer/builds.json');

const catalog = new Map(builds.map(build => [build.id, build]));
const perfect = [100, 100, 100, 100];

test('practice covers every matchup, reopens scout and combat tools, and stays outside scoring', () => {
    const { practiceFor, shuffledOrder } = require('../../main/resources/static/js/skill-test-core.js');
    const calc = require('../../main/resources/static/js/tools/calculation.js');
    assert.deepEqual(practiceFor('constructor', calc), []);
    for (const race of Object.keys(races)) {
        const items = practiceFor(race, calc);
        assert.equal(items.length, 6);
        for (const opponent of Object.keys(races)) {
            const matchup = race + 'v' + opponent;
            const [scout, damage] = items.filter(item => item.matchup === matchup);
            assert.ok(scout.href.startsWith('/tools/scout/' + matchup + '#'));
            assert.match(damage.href, /^\/tools\/calculators\/damage#v1=0&/);
            const params = new URLSearchParams(damage.href.split('#')[1]);
            const [power, type, hits] = calc.attacks[params.get('attack')];
            const [hp, armor, size] = calc.targets[params.get('target')];
            assert.equal(params.get('shield'), '0');
            assert.equal(params.size, 11);
            assert.equal(damage.options[0], calc.combat({ power, type, hits, hp, armor, size, shield: 0, plasma: 0 }).damage * hits + ' 피해');
        }
        for (const item of items) {
            assert.equal(new Set(item.options).size, 3);
            assert.deepEqual(shuffledOrder(item.options).sort(), [0, 1, 2]);
        }
        assert.equal(questionsFor(race).length, 9);
    }
});
const drills = [{ score: 100 }, { score: 100 }];

for (const [race, name] of Object.entries({ t: '테란', z: '저그', p: '프로토스' })) {
    test(name + ' has three questions per area, one for each opponent', () => {
        assert.equal(races[race], name);
        const questions = questionsFor(race);
        assert.equal(questions.length, 9);
        assert.equal(questions.filter(q => q.map).length, 1);
        assert.equal(questions.find(q => q.map).area, 1);
        for (const area of [0, 1, 2]) {
            const matchups = questions.filter(q => q.area === area).map(q => q.matchup);
            assert.deepEqual(matchups.sort(), [race + 'vp', race + 'vt', race + 'vz']);
        }
        for (const q of questions) {
            assert.match(matchupName(q.matchup), /^[테저프]{2}전$/);
            assert.ok(q.title.trim() && q.reason.trim());
            assert.equal(q.options.length, 4);
            assert.deepEqual([...q.order].sort(), [0, 1, 2, 3]);
            assert.equal(new Set(q.options.map(v => v.trim())).size, 4);
            assert.ok(q.options.every(v => v.trim()));
            if (q.build) {
                const build = catalog.get(q.build);
                assert.ok(build, q.build);
                assert.equal(build.race[0], race);
                assert.equal(build.matchup, matchupName(q.matchup));
            } else {
                assert.ok(Number.isInteger(q.guide) && q.guide > 0);
            }
        }
    });

    test(name + ' keeps scoring and shareable results consistent across all possible answer patterns', () => {
        const questions = questionsFor(race);
        for (let mask = 0; mask < 512; mask++) {
            const answers = questions.map((q, index) => (mask >> index) & 1);
            const scores = scoresFor(questions, answers, drills);
            for (let i = 0; i < 3; i++) {
                const correct = answers.slice(i * 3, i * 3 + 3).filter(x => x === 0).length;
                assert.equal(scores[i], Math.round(correct / 3 * 100));
            }
            assert.equal(scores[3], 100);
            assert.deepEqual(parseInvite(inviteHash(scores, race)), { race, scores });
        }
        assert.deepEqual(scoresFor(questions, Array(9).fill(0), [{ score: 56 }, { score: 99 }]), [100, 100, 100, 78]);
    });
}

test('no mixed or fallback bank is exposed before choosing a valid race', () => {
    for (const invalid of [undefined, '', null, 'x', '__proto__', 'constructor', ['t']]) {
        assert.equal(isRace(invalid), false);
        assert.deepEqual(questionsFor(invalid), []);
    }
    const titles = Object.keys(races).flatMap(race => questionsFor(race).map(q => q.title));
    assert.equal(new Set(titles).size, 27);
});

test('old score-only invites remain readable and malformed challenges do not enter the comparison', () => {
    assert.deepEqual(parseInvite('#vs=0-33-67-9'), { race: undefined, scores: [0, 33, 67, 9] });
    for (const hash of ['', '#vs=50-33-67-0', '#vs=0-33-67-101', '#vs=0-33-67-7&race=x',
        '#vs=0-33-67-7&race=p&race=t', '#vs=0-33-67-7&race=__proto__']) {
        assert.equal(parseInvite(hash), null);
    }
});

test('legacy scores are preserved but only the same race can set the previous score and best', () => {
    const legacy = { date: 1, scores: perfect };
    const other = { date: 4, race: 't', scores: perfect };
    const last = { date: 3, race: 'z', scores: [0, 0, 0, 100] };
    const best = { date: 2, race: 'z', scores: [100, 100, 0, 100] };
    const previous = validHistory([other, last, best, legacy, null, { ...other, race: 'unknown' },
        { ...other, race: ['p'] }, { ...last, scores: [-1, 10, 10, 10] }]);
    assert.deepEqual(previous, [other, last, best, legacy]);
    const zerg = addResult(previous, 'z', [0, 0, 100, 100]);
    assert.equal(zerg.best, 75);
    assert.deepEqual(zerg.last, last);
    assert.equal(zerg.entries[0].race, 'z');
    const protoss = addResult(previous, 'p', [0, 0, 0, 0]);
    assert.equal(protoss.last, undefined);
    assert.equal(protoss.best, 0);
    assert.equal(addResult(Array(10).fill(other), 't', perfect).entries.length, 10);
    assert.deepEqual(validHistory({}), []);
});
