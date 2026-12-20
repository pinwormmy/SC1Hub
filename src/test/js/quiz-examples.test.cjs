const { test } = require('node:test');
const assert = require('node:assert/strict');
const questions = require('../../main/resources/tools/quiz.json');
const builds = require('../../main/resources/buildtimer/builds.json');
const calc = require('../../main/resources/static/js/tools/calculation.js');

test('quiz examples use known builds or valid calculator inputs without changing the daily rotation', () => {
    assert.equal(questions.length, 64);
    assert.equal(new Set(questions.map(q => q.prompt)).size, questions.length);
    assert.equal(questions.filter(q => q.example).length, 61);
    const origin = 'https://sc1hub.com';
    for (const q of questions) {
        if (!q.example) continue;
        const url = new URL(q.example, origin);
        assert.equal(url.origin, origin);
        if (url.pathname === '/build-timer') {
            assert.ok(builds.some(b => b.id === url.searchParams.get('build')), q.prompt);
            continue;
        }
        const params = new URLSearchParams(url.hash.slice(1));
        const mode = url.pathname.split('/').at(-1);
        const n = Number(params.get('v1'));
        switch (mode) {
            case 'time':
            case 'cost':
                assert.ok(n > 0);
                assert.equal(params.size, mode === 'time' ? 4 + 3 * n : 1 + 2 * n);
                for (let i = 0; i < n; i++) {
                    const unit = params.get('item' + i);
                    const count = Number(params.get('count' + i));
                    assert.ok(count > 0);
                    if (mode === 'time') {
                        assert.equal(params.get('mode'), 'together');
                        assert.ok(calc.time(unit, count, Number(params.get('parallel' + i))) > 0);
                    } else assert.ok(calc.production(unit, count).amount >= count);
                }
                break;
            case 'damage':
            case 'hits': {
                const [power, type, hits] = calc.attacks[params.get('attack')];
                const [hp, armor, size, shield] = calc.targets[params.get('target')];
                assert.equal(params.size, 11);
                for (const [name, value] of Object.entries({ power, type, hits, hp, armor, size, shield, plasma: 0 })) {
                    assert.equal(params.get(name), String(value));
                }
                break;
            }
            case 'workers':
                assert.equal(params.size, 4);
                assert.equal(Number(params.get('geysers')) * 3, parseInt(q.choices[0], 10));
                break;
            default:
                assert.fail(q.example);
        }
    }
});
