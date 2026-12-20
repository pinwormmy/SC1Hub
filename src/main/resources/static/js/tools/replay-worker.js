import init, { parseReplay } from '../vendor/broodrep-0.6.0/broodrep_wasm.js';

const plain = text => text.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim();

// Brood War unit IDs as stored in command packets. Leave unsupported IDs visible.
const names = {
    0: '마린', 1: '고스트', 2: '벌처', 3: '골리앗', 5: '시즈 탱크', 7: 'SCV', 8: '레이스',
    9: '사이언스 베슬', 11: '드랍쉽', 12: '배틀크루저', 32: '파이어뱃', 34: '메딕',
    37: '저글링', 38: '히드라', 39: '울트라', 41: '드론', 42: '오버로드', 43: '뮤탈',
    44: '가디언', 45: '퀸', 46: '디파일러', 47: '스커지', 58: '발키리', 60: '커세어',
    61: '다크 템플러', 62: '디바우러', 64: '프로브', 65: '질럿', 66: '드라군', 67: '하이 템플러',
    69: '셔틀', 70: '스카우트', 71: '아비터', 72: '캐리어', 83: '리버', 84: '옵저버', 103: '럴커',
    106: '커맨드 센터', 107: '컴샛', 108: '뉴클리어 사일로', 109: '서플라이 디포',
    110: '리파이너리', 111: '배럭', 112: '아카데미', 113: '팩토리', 114: '스타포트',
    115: '컨트롤 타워', 116: '사이언스 퍼실리티', 117: '코버트 옵스', 118: '피직스 랩',
    120: '머신샵', 122: '엔지니어링 베이', 123: '아머리', 124: '미사일 터렛', 125: '벙커',
    131: '해처리', 132: '레어', 133: '하이브', 134: '나이더스 커널', 135: '히드라 덴',
    136: '디파일러 마운드', 137: '그레이터 스파이어', 138: '퀸즈 네스트', 139: '에볼루션 챔버',
    140: '울트라리스크 캐번', 141: '스파이어', 142: '스포닝 풀', 143: '크립 콜로니',
    144: '스포어', 146: '성큰', 149: '익스트랙터', 154: '넥서스', 155: '로보틱스',
    156: '파일런', 157: '어시밀레이터', 159: '옵저버토리', 160: '게이트', 162: '포톤 캐논',
    163: '아둔', 164: '코어', 165: '템플러 아카이브', 166: '포지', 167: '스타게이트',
    169: '플릿 비콘', 170: '아비터 트리뷰널', 171: '로보틱스 서포트 베이', 172: '실드 배터리'
};
// Replay IDs per the Korean tables at seokma.blogspot.com/2015/03/eud.html and /2015/03/1.html.
const technologies = {
    0: '스팀팩', 1: '락다운', 2: 'EMP', 3: '스파이더 마인', 5: '시즈 모드', 7: '이레디에이트',
    8: '야마토 포', 9: '레이스 클로킹', 10: '고스트 클로킹', 11: '버로우', 13: '브루들링',
    15: '플레이그', 16: '컨슘', 17: '인스네어', 19: '사이오닉 스톰', 20: '할루시네이션',
    21: '리콜', 22: '스테이시스 필드', 24: '리스토레이션', 25: '디스럽션 웹',
    27: '마인드 컨트롤', 30: '옵티컬 플레어', 31: '마엘스트롬', 32: '럴커 변태'
};
const upgrades = {
    0: '테란 보병 방어력', 1: '테란 차량 방어력', 2: '테란 공중 방어력', 3: '저그 지상 방어력',
    4: '저그 공중 방어력', 5: '프로토스 지상 방어력', 6: '프로토스 공중 방어력', 7: '테란 보병 공격력',
    8: '테란 차량 공격력', 9: '테란 공중 공격력', 10: '저그 근접 공격력', 11: '저그 원거리 공격력',
    12: '저그 공중 공격력', 13: '프로토스 지상 공격력', 14: '프로토스 공중 공격력', 15: '프로토스 보호막',
    16: '마린 사거리', 17: '벌처 속도', 19: '사이언스 베슬 에너지', 20: '고스트 시야', 21: '고스트 에너지',
    22: '레이스 에너지', 23: '배틀크루저 에너지', 24: '오버로드 수송', 25: '오버로드 시야',
    26: '오버로드 속도', 27: '저글링 발업', 28: '저글링 공격 속도', 29: '히드라 속도', 30: '히드라 사거리',
    31: '퀸 에너지', 32: '디파일러 에너지', 33: '드라군 사거리', 34: '질럿 발업', 35: '스캐럽 공격력',
    36: '리버 저장량', 37: '셔틀 속도', 38: '옵저버 시야', 39: '옵저버 속도', 40: '하이 템플러 에너지',
    41: '스카우트 시야', 42: '스카우트 속도', 43: '캐리어 수용량', 44: '아비터 에너지',
    47: '커세어 에너지', 49: '다크 아칸 에너지', 51: '메딕 에너지', 52: '울트라 추가 방어력',
    53: '울트라 속도', 54: '골리앗 공중 사거리'
};
const extra = {
    cancelBuild: '건설 취소', cancelTrain: '생산 취소', cancelAddon: '애드온 취소',
    cancelMorph: '변태 취소', cancelTech: '연구 취소', cancelUpgrade: '업그레이드 취소',
    liftOff: '이륙', siege: '시즈 모드', unsiege: '시즈 해제', mergeArchon: '아칸 합체',
    mergeDarkArchon: '다크 아칸 합체', stim: '스팀팩', trainFighter: '인터셉터·스캐럽 생산'
};
function event(c) {
    const unit = names[c.unitType] ?? '유닛 #' + c.unitType;
    switch (c.type) {
        case 'build': return { group: c.order === 71 ? 'etc' : 'build',
            text: `${unit}${c.order === 71 ? ' 착륙' : ''} (${c.x}, ${c.y})`,
            expansion: c.order !== 71 && [106, 131, 154].includes(c.unitType) };
        case 'buildingMorph': return { group: 'build', text: unit + ' 변태' };
        case 'train': case 'unitMorph': return { group: 'unit', text: unit + ' 생산' };
        case 'tech': return { group: 'tech', text: '연구 · ' + (technologies[c.techId] ?? '#' + c.techId) };
        case 'upgrade': return { group: 'tech', text: '업그레이드 · ' + (upgrades[c.upgradeId] ?? '#' + c.upgradeId) };
        default: return Object.hasOwn(extra, c.type) ? { group: 'etc', text: extra[c.type] } : null;
    }
}

function summarize(commands, player, summary) {
    const playerId = player.networkId;
    const stats = summary.players.find(p => p.playerId === playerId);
    const minutes = summary.durationMinutes;
    const buckets = Array(Math.ceil(minutes)).fill(0);
    const timeline = [];
    let expansion = null;
    let lastBuild;
    let truncated = false;
    // Network ID can differ from slot ID after randomizing player positions.
    const actions = commands.query({
        playerIds: [playerId], includeCategories: ['selection', 'order', 'production', 'ability', 'research', 'hotkey'],
        includeKinds: ['minimapPing']
    });
    for (const { frame, command } of actions) {
        const at = frame * minutes * 60 / summary.frames;
        if (frame > summary.frames) continue;
        buckets[Math.min(Math.floor(at / 60), buckets.length - 1)]++;
        const item = event(command);
        if (!item) continue;
        if (command.type === 'build') {
            const repeated = lastBuild?.text === item.text && at - lastBuild.at < 2;
            lastBuild = { at, text: item.text };
            if (repeated) continue;
            if (item.expansion && expansion === null) expansion = at;
        } else if (command.type === 'cancelBuild') lastBuild = null;
        if (timeline.length < 5000) timeline.push({ at, group: item.group, text: item.text, unit: command.unitType });
        else truncated = true;
    }
    return { name: plain(player.name) || '선수 ' + (playerId + 1), race: player.race, expansion, timeline, truncated,
        apm: Math.round(stats?.apm ?? 0), count: stats?.actions ?? 0, buckets };
}

self.onmessage = async ({ data }) => {
    let replay, commands;
    try {
        await init();
        replay = parseReplay(new Uint8Array(data), { maxDecompressedSize: 32 * 1024 * 1024, maxCompressionRatio: 500 });
        const { mapName, speed } = replay.header;
        commands = replay.loadCommands({ maxCommands: 200000, maxOwnedDataBytes: 12 * 1024 * 1024 });
        const summary = commands.getPlayerApm();
        if (!summary.frames || !(summary.durationMinutes > 0 && summary.durationMinutes <= 360) || !commands.length) {
            throw Error('no command data');
        }
        const players = replay.players()
            .filter(p => !p.isObserver && !p.isEmpty && p.networkId < 128 && p.playerType === 'human')
            .map(p => summarize(commands, p, summary));
        if (!players.length) throw Error('no players');
        self.postMessage({ mapName: plain(mapName) || '맵 미상', speed, players, seconds: summary.durationMinutes * 60 });
    } catch {
        self.postMessage({ error: '파일을 읽지 못했습니다. 손상되었거나 명령 기록이 없거나 분석 한도를 넘은 리플레이일 수 있습니다.' });
    } finally {
        commands?.free();
        replay?.free();
    }
};
