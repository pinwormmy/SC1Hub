const { test } = require('node:test');
const assert = require('node:assert/strict');
const { normalize, search, counts, fromHash, toHash } = require('../../main/resources/static/js/tools/gear-model.js');
const gear = require('../../main/resources/tools/gear.json');
const records = gear.players.flatMap(p => p.records.map(record => ({
    id: p.tag.toLowerCase().replaceAll('.', ''), tag: p.tag, name: p.name, alias: p.alias, race: p.race,
    source: record.sources[0], label: gear.sources[record.sources[0]].name,
    items: [record.mouse, record.keyboard, record.pad, record.dpi].map(item => String(item || '미확인'))
})));

test('player search respects source and race, including Korean and English gear aliases', () => {
    assert.equal(new Set(records.map(r => r.id)).size, 20);
    assert.equal(records.length, 43);
    assert.equal(search(records, '이영호 키보드', '테란', 'profile').length, 2);
    assert.equal(search(records, 'Flash', '저그').length, 0);
    assert.equal(search(records, '김성현 마우스 감도')[0].items[3], '미확인');
    assert.equal(search(records, '이영호 감도')[0].items[3], '800');
    assert.equal(search(records, '이제동키보드')[0].items[1], 'DT-35');
    assert.equal(search(records, 'DPI').length, 3);
    assert.equal(search(records, '도재욱 독거미')[0].source, 'play');
    assert.equal(search(records, '도재욱 독거미', '', 'archive').length, 0);
    assert.equal(search(records, '홍구')[0].id, 'larva');
    assert.equal(normalize('로지텍 미니옵'), normalize('Logitech Mini Optical'));
    assert.equal(normalize('자오핀 Z1 Pro'), normalize('Zaopin Z1-PRO'));
    for (const row of records) {
        for (const model of row.items.slice(0, 2)) {
            if (model !== '미확인') assert.ok(search(records, model).includes(row), model);
        }
    }
});

test('popular models count unique players across sources and split combined entries', () => {
    const ranked = counts(records, 0);
    assert.equal(new Map(ranked).get('로지텍 Mini Optical'), 9);
    assert.equal(new Map(counts(records, 1)).get('DT-35'), 7);
    assert.ok(!new Map(ranked).has('미확인'));
    assert.equal(counts(search(records, '이영호'), 0).find(([name]) => name.includes('Optical'))[1], 1);
});

test('comparison links recover a particular setup, skip unknown IDs and cap unique players', () => {
    for (const row of records) assert.deepEqual(fromHash(toHash([row]), records), [row]);
    const picked = fromHash('#compare=flash.settings,bisu.temp,flash,larva,jaedong', records);
    assert.deepEqual(picked.map(r => r.id), ['flash', 'bisu', 'larva']);
    assert.deepEqual(fromHash(toHash(picked), records), picked);
    assert.deepEqual(fromHash('#compare=flash.bad,%3Cimg%3E,__proto__,constructor', records), []);
});
