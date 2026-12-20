const scGear = (() => {
    const compact = text => text.toLowerCase().replace(/[\s._-]/g, '');
    const normalize = text => compact(text)
        .replaceAll('logitech', '로지텍').replaceAll('minioptical', '미니옵')
        .replaceAll('자오핀', 'zaopin').replaceAll('조위기어', 'zowie').replaceAll('미코', 'mico')
        .replaceAll('레이저', 'razer').replaceAll('오로치', 'orochi').replaceAll('독거미', 'aula')
        .replaceAll('큐센', 'qsenn').replaceAll('필코', 'filco').replaceAll('레오폴드', 'leopold');
    const sourcePeriod = key => ['list', 'broadcast', 'flash', 'bisu'].includes(key) ? 'archive' : 'profile';

    const subjects = ['마우스패드', '마우스', '키보드', '패드', '감도', 'dpi', '장비'];
    function matches(record, query, race, period) {
        if ((race && record.race !== race) || (period && sourcePeriod(record.source) !== period)) return false;
        const fields = [record.name, record.tag, record.alias, record.race, ...record.items, record.label]
            .filter(Boolean).flatMap(value => [normalize(value), compact(value)]);
        const tokens = query.trim().replace(/mini\s+optical/gi, '미니옵').split(/\s+/).filter(Boolean);
        return tokens.every(token => {
            let term = normalize(token);
            for (const word of subjects) {
                if (term.endsWith(word)) {
                    term = term.slice(0, -word.length);
                    break;
                }
            }
            return !term || fields.some(field => field.includes(term) || field.includes(compact(token)));
        });
    }

    function search(records, query, race, period) {
        const matching = records.filter(record => matches(record, query, race, period));
        const subject = subjects.find(name => normalize(query).endsWith(name));
        const column = { 마우스: 0, 키보드: 1, 마우스패드: 2, 패드: 2, 감도: 3, dpi: 3 }[subject];
        if (column == null) return matching;
        // Prefer a source that actually reports the requested item. Keep unknowns for named players.
        const known = matching.filter(r => r.items[column] !== '미확인');
        if (normalize(query) === subject) return known;
        return known.concat(matching.filter(r => r.items[column] === '미확인'));
    }

    // A player may have appeared in multiple sources with the same model.
    function counts(records, column) {
        const byModel = new Map();
        for (const row of records) {
            for (const model of row.items[column].split(' · ')) {
                if (model === '미확인') continue;
                if (!byModel.has(model)) byModel.set(model, new Set());
                byModel.get(model).add(row.id);
            }
        }
        return [...byModel].map(([name, players]) => [name, players.size])
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'));
    }

    function fromHash(hash, records) {
        const value = new URLSearchParams(hash.slice(1)).get('compare');
        const selected = [];
        for (const token of (value || '').slice(0, 150).split(',')) {
            const match = /^([a-z0-9-]+)(?:\.([a-zA-Z]+))?$/.exec(token);
            if (!match || selected.some(row => row.id === match[1])) continue;
            const record = records.find(row => row.id === match[1] && (!match[2] || row.source === match[2]));
            if (record) selected.push(record);
            if (selected.length === 3) break;
        }
        return selected;
    }
    const toHash = records => records.length ? '#compare=' + records.map(r => r.id + '.' + r.source).join(',') : '';
    return { normalize, search, counts, fromHash, toHash };
})();
if (typeof module !== 'undefined') module.exports = scGear;
