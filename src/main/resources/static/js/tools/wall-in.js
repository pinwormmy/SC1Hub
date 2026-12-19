(() => {
    const { $, guide, share, options } = window.scTools;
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
    const hash = new URLSearchParams(location.hash.slice(1));
    const query = new URLSearchParams(location.search);
    function filter(at) {
        const times = [...$('#wallTimes').querySelectorAll('button')];
        if (!times.some(b => b.dataset.time === at)) at = 'all';
        times.forEach(b => b.setAttribute('aria-pressed', b.dataset.time === at));
        $('.wall-grid').classList.toggle('wall-one', at !== 'all');
        for (const figure of $('.wall-grid').children) figure.hidden = at !== 'all' && figure.dataset.at !== at;
        replaceHash({ at });
    }
    function replaceHash(settings) {
        history.replaceState(null, '', '#' + new URLSearchParams(settings));
        $('#wallStatus').textContent = '';
    }
    function video() {
        const name = map.selectedOptions[0].text;
        const board = match.value === 't' ? 'tvszboard' : 'zvspboard';
        heading.textContent = name + (match.value === 't' ? ' 테란' : ' 저그') + ' 심시티';
        $('#wallVideo').innerHTML = `<h2>${name} 심시티 강의</h2>
            <p>이 종족전은 영상으로 확인할 수 있어요. 영상에 나온 맵 버전과 실제 입구 지형을 대조하세요.</p>
            <div class="lab-row">${guide('https://www.youtube.com/watch?v=' + map.value, '영상 강의 보기')}
            ${guide('/boards/' + board + '/readPost?postNum=6', 'SC1Hub 원문')}</div>`;
        replaceHash({ race: match.value, video: map.value });
    }
    function changeMatch(preferred) {
        const photos = match.value === 'p';
        $('#wallVideo').hidden = photos;
        $('#wallPhotos').hidden = !photos;
        if (photos) {
            heading.textContent = initialHeading;
            map.innerHTML = options(Object.fromEntries(originals), initial);
            filter(hash.get('at') || query.get('at'));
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
        const url = new URL('/tools/wall-in', location.origin);
        if (match.value === 'p') {
            url.pathname += '/' + map.value;
            const at = $('#wallTimes [aria-pressed=true]').dataset.time;
            if (at !== 'all') url.searchParams.set('at', at);
        } else url.hash = location.hash;
        share(map.selectedOptions[0].text + ' ' + match.selectedOptions[0].text.split(' · ')[0] + ' 심시티',
            url.href, $('#wallStatus'));
    };
    for (const img of $('.wall-grid').querySelectorAll('img')) {
        const fail = () => { img.alt = '이미지를 불러올 수 없습니다. 아래 원문에서 확인하세요.'; };
        img.onerror = fail;
        if (img.complete && !img.naturalWidth) fail();
    }
    if (['t', 'z'].includes(hash.get('race'))) match.value = hash.get('race');
    changeMatch(hash.get('video'));
})();
