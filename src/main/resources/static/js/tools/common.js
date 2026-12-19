// Shared by the tool pages. No player data leaves the browser unless explicitly submitted.
window.scTools = (() => {
    const app = document.getElementById('labApp');
    const root = document.getElementById('scTools');
    const builds = JSON.parse(document.getElementById('labBuilds').textContent);
    const $ = selector => app.querySelector(selector);
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const day = (time = Date.now()) => new Date(time + 9 * 3600000).toISOString().slice(0, 10);
    const shift = (date, days) => new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);
    const race = { t: '테란', z: '저그', p: '프로토스' };
    // Only fixed event names and the catalog slug. Never send form values, player details or local records.
    function track(action) {
        const tool = root.dataset.toolId;
        if (tool === 'replay' || tool === 'match-log' || typeof window.gtag !== 'function') return;
        window.gtag('event', 'tool_' + action, { tool_id: tool });
    }
    const options = (items, selected) => Object.entries(items).map(([key, name]) =>
        `<option value="${esc(key)}" ${key === selected ? 'selected' : ''}>${esc(name)}</option>`).join('');
    const store = {
        read(key, fallback = []) {
            try {
                const value = JSON.parse(localStorage.getItem('sc1hub.' + key));
                return value && Array.isArray(value) === Array.isArray(fallback) && typeof value === 'object' ? value : fallback;
            } catch { return fallback; }
        },
        write(key, value) {
            try {
                localStorage.setItem('sc1hub.' + key, JSON.stringify(value));
                return true;
            } catch { return false; }
        }
    };
    async function api(path, body, admin = false) {
        const response = await fetch((admin ? '/api/admin/tools/' : '/api/tools/') + path, {
            cache: 'no-store',
            ...(body === undefined ? {} : {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
            })
        });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data) throw Error(data?.error || data?.message || '요청에 실패했어요. 잠시 후 다시 시도해 주세요.');
        return data;
    }
    function download(url, name) {
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        link.click();
    }
    async function share(title, url, status) {
        try {
            if (navigator.share) {
                await navigator.share({ text: title, url });
                track('share');
                return;
            }
            await navigator.clipboard.writeText(title + '\n' + url);
            track('copy');
            status.textContent = '클립보드에 복사했어요.';
        } catch (e) {
            if (e.name === 'AbortError') return;
            const input = document.createElement('input');
            input.readOnly = true;
            input.value = title + ' ' + url;
            input.setAttribute('aria-label', '공유할 내용');
            status.textContent = '선택된 내용을 복사하세요.';
            status.append(input);
            input.select();
        }
    }
    const guide = (href, name) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(name)} ↗</a>`;
    const practice = id => guide('/build-timer?build=' + encodeURIComponent(id), '타이머로 연습');
    const query = new URLSearchParams(location.search);
    const initialRace = (param, fallback) => Object.hasOwn(race, query.get(param)) ? query.get(param) : fallback;
    const matchup = (me, vs) => race[me] + ' vs ' + race[vs];
    const matchupGuide = (me, vs, post, label) => {
        const general = { tt: 11, tp: 20, tz: 13, pt: 12, pp: 4, pz: 17, zt: 5, zp: 3, zz: 9 };
        return guide('/boards/' + me + 'vs' + vs + 'board/readPost?postNum=' + (post || general[me + vs]),
            label || matchup(me, vs) + ' 공략');
    };
    function resultTable(headers, rows) {
        return `<div class="lab-scroll"><table><thead><tr>${headers.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    return { app, $, builds, topic: root.dataset.topic, example: root.dataset.example,
        member: root.dataset.member === 'true', admin: root.dataset.admin === 'true', version: root.dataset.version,
        api, day, shift, esc, store, race, options, download, share, guide, practice, resultTable, track,
        initialRace, matchup, matchupGuide };
})();
