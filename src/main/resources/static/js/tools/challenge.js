(() => {
    const { $, app, builds, esc, download, guide, resultTable, share } = window.scTools;
    const { read, dayIndex, stamp, overview } = scPractice;
    const title = b => b.matchup + ' · ' + b.name;
    const timer = b => '/build-timer?build=' + encodeURIComponent(b.id);
    const byId = new Map(builds.map(b => [b.id, b]));
    function time(ms) {
        if (ms == null) return '—';
        return Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0')
            + '.' + Math.floor(ms % 1000 / 100);
    }

    function draw(stats, build, latest) {
        const canvas = $('#card');
        const ctx = canvas.getContext('2d');
        const gradient = ctx.createLinearGradient(0, 0, 1080, 660);
        gradient.addColorStop(0, '#10192d');
        gradient.addColorStop(1, '#064861');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 1080, 660);
        ctx.strokeStyle = '#74c9f332';
        for (let radius = 65; radius <= 760; radius += 65) {
            ctx.beginPath();
            ctx.arc(960, 128, radius, 0, 2 * Math.PI);
            ctx.stroke();
        }
        const line = (label, y, font, color = '#ffffff') => {
            ctx.font = font + ' system-ui, sans-serif';
            ctx.fillStyle = color;
            ctx.fillText(label, 64, y, 950);
        };
        line('SC1HUB     /     7일 빌드 챌린지', 85, '700 33px', '#7feeff');
        line(stats.streak >= 7 ? stats.streak + '일 연속 완주!' : stats.streak + '일 연속 연습', 214, '800 88px');
        for (let i = 0; i < 7; i++) {
            ctx.fillStyle = stats.dates.has(stats.today - 6 + i) ? '#7feeff' : '#39546f';
            ctx.fillRect(64 + i * 138, 265, 122, 24);
        }
        line('최근 완주   ·   ' + stamp(dayIndex(latest.at)), 366, '500 31px', '#bbd9f3');
        line(title(build), 435, '700 48px');
        line(time(latest.duration) + (latest.adjusted ? '  (시간 보정)' : '')
            + '    /    최고 연속 ' + stats.longest + '일', 507, '600 36px');
        line('sc1hub.com/tools/challenge', 600, '600 30px', '#7feeff');
        return canvas;
    }
    let renderedDay;
    function render() {
        const stats = overview(read().filter(item => byId.has(item.build)));
        const { today, dates, rows, streak, longest, perBuild } = stats;
        renderedDay = today;
        const pick = builds[today % builds.length];
        const latest = rows[0];
        const recent = latest && byId.get(latest.build);
        const progress = Array.from({ length: 7 }, (_, i) => today - 6 + i);
        app.innerHTML = `<div class="lab-kicker">${stamp(today)} · 한국 시간 기준</div>
            <h2>${streak >= 7 ? '7일 도전 성공! ' + streak + '일째 연습 중' :
                streak ? '연속 ' + streak + '일 · 목표까지 ' + (7 - streak) + '일' : '첫 완주로 7일 도전을 시작하세요'}</h2>
            <div class="lab-week">${progress.map(d => `<div class="${dates.has(d) ? 'done' : ''}">
                <span>${today === d ? '오늘' : stamp(d).slice(5).replace('-', '/')}</span>
                <strong aria-label="${dates.has(d) ? '완주' : '기록 없음'}">${dates.has(d) ? '✓' : '·'}</strong></div>`).join('')}</div>
            <p>${dates.has(today) ? '오늘 연습 완료! 다른 빌드도 연습해 보세요.' :
                '오늘 자정 전까지 원하는 빌드의 마지막 단계에 체크하면 하루가 채워집니다.'}</p>
            <div class="lab-output"><div class="lab-kicker">오늘의 추천 빌드</div>
                <h3>${esc(title(pick))}</h3><p>${esc(pick.summary)}</p>
                <div class="lab-row"><a class="lab-primary" id="todayBuild" href="${timer(pick)}">${pick.steps.length}단계 연습 시작 →</a>
                ${guide(pick.sourceUrl, '공략 보기')}</div>
            </div>
            <div class="lab-stats"><div>최장 연속<strong>${longest}일</strong></div>
            <div>연습한 날<strong>${dates.size}일</strong></div><div>완주 횟수<strong>${rows.length}회</strong></div></div>
            ${recent ? `<section id="result"><h3>최근 완주 이미지</h3>
            <canvas id="card" width="1080" height="660" role="img" aria-label="${esc(title(recent))} 완주 ${time(latest.duration)} · 연속 ${streak}일"></canvas>
            <div class="lab-row"><button id="png">이미지 저장</button><button id="shareResult" class="lab-primary">기록 공유</button>
            <a href="${timer(recent)}">같은 빌드 재도전</a></div>
            <p id="status" role="status"></p></section>` : ''}
            <h3>빌드별 숙련도와 개인 최고 기록</h3>
            <p>같은 빌드를 서로 다른 7일에 완주하면 숙련도가 가득 찹니다. 시간 보정도 연습일에 포함되며 최고 기록은 보정 없이 마지막 단계까지 체크한 최단 시간입니다.</p>
            <div class="lab-mastery">${builds.map(b => {
                const item = perBuild.get(b.id);
                const level = Math.min(item?.dates.size || 0, 7);
                return `<div><a href="${timer(b)}">${esc(title(b))} →</a>
                    <progress max="7" value="${level}" aria-label="${esc(b.name)} 숙련도"></progress>
                    <span>${level} / 7일 · ${item?.runs || 0}회 · 최고 ${time(item?.best)}</span></div>`;
            }).join('')}</div>
            ${rows.length ? `<details><summary>최근 20회 기록</summary>${resultTable(['날짜', '빌드', '완주'],
            rows.slice(0, 20).map(r => [stamp(dayIndex(r.at)), title(byId.get(r.build)), time(r.duration) + (r.adjusted ? ' (보정)' : '')]))}</details>` : ''}
            <p class="lab-sub">이 브라우저에 최근 5,000회까지 저장합니다. 중간에 종료한 연습과 같은 회차에서 이전 단계로 돌아갔다 다시 완료한 기록은 중복 집계하지 않습니다. 숙련도는 연습 빈도 지표입니다.</p>`;
        $('#todayBuild').onclick = () => window.scTools.track('challenge_start');
        if (!recent) return;
        const card = draw(stats, recent, latest);
        const filename = 'sc1hub-' + stamp(today) + '.png';
        $('#png').onclick = () => {
            download(card.toDataURL('image/png'), filename);
            window.scTools.track('challenge_download');
        };
        const titleText = `SC1Hub 빌드 챌린지 · ${streak}일 연속 · ${title(recent)} ${time(latest.duration)}${latest.adjusted ? ' (보정)' : ''}`;
        const url = location.origin + location.pathname;
        const status = $('#status');
        $('#shareResult').onclick = () => {
            if (!navigator.canShare || !navigator.share) return share(titleText, url, status);
            card.toBlob(async blob => {
                try {
                    const file = new File([blob], filename, { type: 'image/png' });
                    if (blob && navigator.canShare({ files: [file] })) {
                        await navigator.share({ files: [file], text: titleText + '\n' + url });
                        window.scTools.track('share');
                        return;
                    }
                } catch (error) { if (error.name === 'AbortError') return; }
                await share(titleText, url, status);
            });
        };
    }
    render();
    if (location.hash === '#result') $('#result')?.scrollIntoView();
    window.addEventListener('pageshow', e => { if (e.persisted) render(); });
    window.addEventListener('storage', e => { if (e.key === scPractice.key || e.key === null) render(); });
    const rollover = () => { if (!document.hidden && renderedDay !== dayIndex(Date.now())) render(); };
    document.addEventListener('visibilitychange', rollover);
    setInterval(rollover, 30000);
})();
