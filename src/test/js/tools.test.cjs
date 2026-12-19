const { test } = require('node:test');
const assert = require('node:assert/strict');
const calc = require('../../main/resources/static/js/tools/calculation.js');
const practice = require('../../main/resources/static/js/tools/practice.js');

test('damage modifiers apply after armor and separately to every hit', () => {
    const atk = { type: 'explosive', size: 'small', armor: 2, power: 10, hp: 40, shield: 0, plasma: 0, hits: 1 };
    assert.equal(calc.combat(atk).damage, 4);
    assert.equal(calc.combat(atk).volleys, 10);
    assert.equal(calc.combat({ ...atk, type: 'concussive', size: 'large' }).damage, 2);
    assert.equal(calc.combat({ ...atk, armor: 15 }).damage, .5);
    const zealot = calc.combat({ ...atk, power: 8, type: 'normal', hits: 2, armor: 1, hp: 15 });
    assert.equal(zealot.strikes, 3);
    assert.equal(zealot.volleys, 2);
});

test('shields absorb damage before the health size multiplier', () => {
    const atk = { type: 'explosive', size: 'small', armor: 0, power: 20, hp: 100, shield: 60, plasma: 0, hits: 1 };
    assert.equal(calc.combat(atk).volleys, 13);
    assert.equal(calc.combat({ ...atk, hp: 5, shield: 10 }).volleys, 1);
    assert.equal(calc.combat({ ...atk, hp: 5, shield: 10, plasma: 2 }).volleys, 2);
});

test('production rounds up eggs, preserves supplied population, and counts parallel queues', () => {
    assert.equal(calc.production('저글링', 3).amount, 4);
    assert.equal(calc.production('저글링', 3).mineral, 100);
    assert.equal(calc.production('스커지', 5).gas, 225);
    assert.equal(calc.production('오버로드', 2).provided, 16);
    assert.equal(calc.time('저글링', 6, 2), 36);
    assert.equal(calc.time('마린', 8, 2), 60);
    assert.equal(calc.time('배럭', 1, 1), 51);
    assert.throws(() => calc.time('배럭', 1, 0), RangeError);
    assert.deepEqual(calc.workers(9, 1), { min: 17, max: 21 });
    assert.equal(calc.sensitivity(800, .8, 1600), .4);
    assert.throws(() => calc.sensitivity(0, 10, 0), RangeError);
});

const midnight = Date.parse('2026-12-31T15:00Z');
const day = 86400000;
const build = 'pvt-23nexus';
const run = (at, duration = 90000, adjusted = false) => ({ at, build, duration, adjusted });

test('streak counts Seoul calendar dates, keeps yesterday alive until midnight, skips gaps', () => {
    assert.equal(practice.stamp(practice.dayIndex(midnight)), '2027-01-01');
    assert.equal(practice.stamp(practice.dayIndex(midnight - 1)), '2026-12-31');
    const sessions = Array.from({ length: 7 }, (_, i) => run(midnight - i * day));
    const history = [run(midnight, 1000, true), ...sessions, run(midnight - 8 * day)];
    const stats = practice.overview(history, midnight);
    assert.equal(stats.streak, 7);
    assert.equal(stats.longest, 7);
    assert.equal(stats.perBuild.get(build).best, 90000);
    assert.equal(stats.perBuild.get(build).runs, 9);
    assert.equal(stats.dates.size, 8);
    assert.equal(practice.overview(history, midnight + day).streak, 7);
    assert.equal(practice.overview(history, midnight + 2 * day).streak, 0);
    assert.equal(practice.overview(history, midnight + 2 * day).longest, 7);
});

test('invalid local data and adjusted times cannot supply a personal best', () => {
    const stats = practice.overview([null, {}, { ...run(5), build: '<untrusted>' }, run(midnight, 150, true)], midnight);
    assert.equal(stats.rows.length, 1);
    assert.equal(stats.perBuild.get(build).best, null);
});

test('practice storage tolerates unavailable and corrupt browser storage', t => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    t.after(() => {
        if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
        else delete globalThis.localStorage;
    });
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('disabled'); } });
    assert.equal(practice.record(build, 90000, false), false);
    assert.deepEqual(practice.read(), []);
    const data = new Map([[practice.key, 'broken']]);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem: k => data.get(k), setItem: (k, v) => data.set(k, v)
    } });
    assert.deepEqual(practice.read(), []);
    assert.equal(practice.record(build, 90000, false), true);
    assert.equal(practice.record(build, 48000, true), true);
    assert.equal(practice.overview(practice.read()).perBuild.get(build).best, 90000);
});
