(() => {
    const { $, guide, share, options, store, esc } = window.scTools;
    const lectures = {
        t: { '투혼': 'eZfu-7KDDMI', '폴리포이드 1.75': 'B7mkc16QwXE', '인베이더': 'eK6G3Igud-U',
            '네오 다크 오리진': 'zXMW6SklpyA', '템페스트': 'ptNeGK59mHU', '아포칼립스': 'Mc3IMyBduwU',
            '라 캄파넬라': 'ogKlKqN4du8', '버미어': 'zpc0ew_OTZY', '레트로': 'Z07ZmMKI_l8' },
        z: { '투혼': '8RYgm1Up5N8' }
    };
    const match = $('#wallMatch');
    const map = $('#wallMap');
    const originals = Array.from(map.options, o => [o.value, o.text]);
    const initial = map.value;
    const heading = document.querySelector('.lab-intro h1');
    const initialHeading = heading.textContent;
    const figures = [...$('.wall-grid').querySelectorAll('figure')];
    // Only catalog-backed keys may become saved links. Never restore a URL directly from storage.
    const layouts = new Map();
    for (const item of map.options) {
        for (const at of ['all', ...item.dataset.positions.split(',')]) {
            const url = '/tools/wall-in/' + item.value + (at === 'all' ? '' : '?at=' + encodeURIComponent(at));
            const label = item.text + ' · 프저전 ' + (at === 'all' ? '전체' : at);
            layouts.set('p/' + item.value + '/' + at, { url, label });
        }
    }
    for (const [race, videos] of Object.entries(lectures)) {
        for (const [name, id] of Object.entries(videos)) {
            layouts.set(race + '/' + id, {
                url: '/tools/wall-in#' + new URLSearchParams({ race, video: id }),
                label: name + (race === 't' ? ' · 테저전' : ' · 저프전') + ' 강의'
            });
        }
    }
    const bookmarkKey = 'walls.saved.v1';
    const saved = new Set(store.read(bookmarkKey).filter(key => layouts.has(key)));
    let position = 'all';
    let current;
    function bookmarks() {
        $('#wallBookmarks').hidden = !saved.size;
        $('#wallSavedCount').textContent = saved.size + '개';
        $('#wallSaved').innerHTML = [...saved].reverse().map(key => {
            const { url, label } = layouts.get(key);
            return `<div><a href="${esc(url)}">${esc(label)}</a><button data-remove="${esc(key)}" aria-label="${esc(label)} 저장 해제">해제</button></div>`;
        }).join('');
        const active = saved.has(current);
        $('#wallSave').setAttribute('aria-pressed', String(active));
        $('#wallSave').textContent = (active ? '★ ' : '☆ ') + (match.value !== 'p' ? '강의' : position === 'all' ? '맵 전체' : position)
            + (active ? ' 저장 해제' : ' 저장');
    }
    function toggle(key) {
        if (!layouts.has(key)) return;
        const next = new Set(saved);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        if (!store.write(bookmarkKey, [...next])) {
            $('#wallStatus').textContent = '이 브라우저에는 저장할 수 없어요.';
            return;
        }
        saved.clear();
        next.forEach(entry => saved.add(entry));
        bookmarks();
        $('#wallStatus').textContent = saved.has(key) ? '이 브라우저에 저장했어요.' : '저장을 해제했어요.';
    }
    $('#wallSave').onclick = () => toggle(current);
    $('#wallSaved').onclick = e => {
        if (e.target.dataset.remove) {
            toggle(e.target.dataset.remove);
            $('#wallSave').focus();
        }
    };
    function sync(key) {
        current = key;
        const url = new URL(layouts.get(key).url, location.origin);
        const local = new URL(location.href);
        local.searchParams.delete('at');
        if (url.searchParams.has('at')) local.searchParams.set('at', position);
        local.hash = url.hash;
        history.replaceState(history.state, '', local.href);
        $('#wallStatus').textContent = '';
        bookmarks();
    }
    function filter(at) {
        const times = [...$('#wallTimes').querySelectorAll('button')];
        if (!times.some(b => b.dataset.time === at)) at = 'all';
        times.forEach(b => b.setAttribute('aria-pressed', b.dataset.time === at));
        $('.wall-grid').classList.toggle('wall-one', at !== 'all');
        for (const figure of $('.wall-grid').children) figure.hidden = at !== 'all' && figure.dataset.at !== at;
        position = at;
        sync('p/' + initial + '/' + at);
    }
    function video() {
        const name = map.selectedOptions[0].text;
        const board = match.value === 't' ? 'tvszboard' : 'zvspboard';
        heading.textContent = name + (match.value === 't' ? ' 테란' : ' 저그') + ' 심시티';
        $('#wallVideo').innerHTML = `<h2>${name} 심시티 강의</h2>
            <p>이 종족전은 영상으로 확인할 수 있어요. 영상에 나온 맵 버전과 실제 입구 지형을 대조하세요.</p>
            <div class="lab-row">${guide('https://www.youtube.com/watch?v=' + map.value, '영상 강의 보기')}
            ${guide('/boards/' + board + '/readPost?postNum=6', 'SC1Hub 원문')}</div>`;
        sync(match.value + '/' + map.value);
    }
    function changeMatch(preferred) {
        const photos = match.value === 'p';
        $('#wallVideo').hidden = photos;
        $('#wallPhotos').hidden = !photos;
        if (photos) {
            heading.textContent = initialHeading;
            map.innerHTML = options(Object.fromEntries(originals), initial);
            filter(position);
        } else {
            map.innerHTML = options(Object.fromEntries(Object.entries(lectures[match.value]).map(([k, v]) => [v, k])), preferred);
            video();
        }
    }
    map.onchange = () => {
        if (match.value === 'p') location.href = '/tools/wall-in/' + map.value;
        else video();
    };
    match.onchange = () => changeMatch();
    $('#wallTimes').onclick = event => {
        if (event.target.dataset.time) {
            filter(event.target.dataset.time);
            window.scTools.track('wall_position');
        }
    };
    $('#wallShare').onclick = () => {
        const layout = layouts.get(current);
        share(layout.label + ' 심시티', new URL(layout.url, location.origin).href, $('#wallStatus'));
    };
    const dialog = $('#wallViewer');
    const viewport = $('#wallViewport');
    const zoom = $('#wallZoom');
    let index;
    function magnify(enabled) {
        viewport.classList.toggle('magnified', enabled);
        zoom.setAttribute('aria-pressed', String(enabled));
        zoom.textContent = enabled ? '화면 맞춤' : '2배 확대';
        viewport.scrollLeft = enabled ? (viewport.scrollWidth - viewport.clientWidth) / 2 : 0;
        viewport.scrollTop = enabled ? (viewport.scrollHeight - viewport.clientHeight) / 2 : 0;
    }
    function view(i) {
        index = (i + figures.length) % figures.length;
        const figure = figures[index];
        const img = figure.querySelector('img');
        $('#wallCaption').textContent = map.selectedOptions[0].text + ' ' + figure.dataset.at + ' · ' + (index + 1) + ' / ' + figures.length;
        $('#wallImage').src = img.src;
        $('#wallImage').alt = img.alt;
        $('#wallOriginal').href = img.src;
        $('#wallHint').textContent = figure.querySelector('figcaption').textContent;
        magnify(false);
        if (!dialog.open) dialog.showModal();
    }
    $('#wallPrevious').onclick = () => view(index - 1);
    $('#wallNext').onclick = () => view(index + 1);
    $('#wallClose').onclick = () => dialog.close();
    zoom.onclick = () => magnify(!viewport.classList.contains('magnified'));
    dialog.onkeydown = e => {
        if (e.target === viewport && viewport.classList.contains('magnified')) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            view(index + (e.key === 'ArrowLeft' ? -1 : 1));
        }
    };

    function trials(figure) {
        const key = 'walls.test.v1.' + initial + '.' + figure.dataset.at;
        const saved = store.read(key, {});
        const fields = [...figure.querySelectorAll('select[data-trial]')];
        const update = () => {
            const n = fields.filter(field => field.value).length;
            figure.querySelector('summary span').textContent = n ? `· 내 기록 ${n}/2` : '';
        };
        for (const field of fields) {
            const value = saved[field.dataset.trial];
            if (['open', 'closed'].includes(value)) field.value = value;
            field.onchange = () => {
                const data = Object.fromEntries(fields.map(el => [el.dataset.trial, el.value]));
                figure.querySelector('small').textContent = store.write(key, data)
                    ? '내 실험 결과를 저장했어요.' : '이 브라우저에 저장할 수 없어요.';
                update();
            };
        }
        update();
    }
    for (const [i, figure] of figures.entries()) {
        trials(figure);
        const img = figure.querySelector('img');
        figure.querySelector('a').onclick = event => {
            if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            view(i);
        };
        const fail = () => { img.alt = '이미지를 불러올 수 없습니다. 아래 원문에서 확인하세요.'; };
        img.onerror = fail;
        if (img.complete && !img.naturalWidth) fail();
    }
    function restore() {
        const hash = new URLSearchParams(location.hash.slice(1));
        match.value = ['t', 'z'].includes(hash.get('race')) ? hash.get('race') : 'p';
        if (match.value === 'p') position = hash.get('at') || new URLSearchParams(location.search).get('at') || 'all';
        changeMatch(hash.get('video'));
    }
    window.addEventListener('hashchange', restore);
    restore();
})();
