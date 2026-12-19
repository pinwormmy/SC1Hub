// Shared by the build timer and the seven-day challenge. Only final-step completions reach record().
const scPractice = (() => {
    const key = 'sc1hub.practice.v1';
    const dayMs = 86400000;
    const dayIndex = ms => Math.floor((ms + 9 * 3600000) / dayMs);
    const stamp = index => new Date(index * dayMs).toISOString().slice(0, 10);
    function valid(item) {
        return item && typeof item.build === 'string' && /^[a-z0-9-]{1,96}$/.test(item.build)
            && Number.isSafeInteger(item.at) && item.at > 0 && item.at < 8640000000000000 - dayMs
            && Number.isSafeInteger(item.duration) && item.duration >= 0 && item.duration <= 7 * dayMs
            && typeof item.adjusted === 'boolean';
    }
    function read() {
        try {
            const raw = JSON.parse(localStorage.getItem(key));
            return Array.isArray(raw) ? raw.filter(valid).slice(0, 5000) : [];
        } catch { return []; }
    }
    function record(build, ms, adjusted) {
        const item = { build, duration: Math.round(ms), at: Date.now(), adjusted };
        if (!valid(item)) return false;
        try {
            localStorage.setItem(key, JSON.stringify([item, ...read()].slice(0, 5000)));
            return true;
        } catch { return false; }
    }
    function overview(history, now = Date.now()) {
        const today = dayIndex(now);
        const rows = history.filter(r => valid(r) && dayIndex(r.at) <= today);
        const dates = new Set(rows.map(r => dayIndex(r.at)));
        let streak = 0;
        let longest = 0;
        const last = dates.has(today) ? today : today - 1;
        while (dates.has(last - streak)) streak++;
        for (const date of dates) {
            if (dates.has(date - 1)) continue;
            let count = 1;
            while (dates.has(date + count)) count++;
            longest = Math.max(longest, count);
        }
        const perBuild = new Map();
        for (const row of rows) {
            if (!perBuild.has(row.build)) perBuild.set(row.build, { dates: new Set(), runs: 0, best: null });
            const item = perBuild.get(row.build);
            item.runs++;
            item.dates.add(dayIndex(row.at));
            if (!row.adjusted && row.duration > 0 && (item.best == null || row.duration < item.best)) item.best = row.duration;
        }
        return { today, dates, rows, streak, longest, perBuild };
    }
    return { dayIndex, stamp, read, record, overview, key };
})();
if (typeof module !== 'undefined') module.exports = scPractice;
