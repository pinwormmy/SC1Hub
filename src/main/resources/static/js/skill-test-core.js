// SC1Hub 빌드 타이머(builds.json)와 상대 빌드 판독기(scout.js)의 추천 순서/대응 기준.
// 영역별로 세 종족전을 한 번씩 묻는다. 첫 보기가 정답이며 표시는 매번 섞는다.
const scSkill = (() => {
    const races = { t: '테란', z: '저그', p: '프로토스' };
    const bank = {
        t: [
            {
                area: 0, build: 'tvz-2barracks-academy',
                title: '투배럭 아카를 원배럭 더블로 시작합니다. 9서플 → 11배럭 다음은?',
                options: ['15 앞마당 커맨드', '15 팩토리', '13 두 번째 배럭', '12 가스'],
                reason: '15에 앞마당을 짓고 16서플 → 18배럭 → 22가스 → 23아카데미로 이어갑니다.'
            },
            {
                area: 0, build: 'tvp-factory-double',
                title: '팩더블로 15팩토리를 올리고 마린을 뽑고 있습니다. 첫 벌처보다 먼저 앞마당에 지을 건물은?',
                options: ['벙커', '커맨드 센터', '엔지니어링 베이', '두 번째 팩토리'],
                reason: '19벙커로 앞마당을 지킬 자리를 잡고 21벌처 → 24머신샵 → 24커맨드로 이어가요.'
            },
            {
                area: 0, build: 'tvt-standard',
                title: '앞마당을 먹고 3팩 벌처로 중앙을 잡으려 합니다. 첫 벌처 이후의 순서는?',
                options: ['머신샵 → 팩토리 2개 추가 → 속업과 마인업', '아머리 → 골리앗 → 팩토리 추가',
                    '스타포트 → 레이스 → 머신샵', '머신샵 → 시즈모드 → 스타포트'],
                reason: '먼저 머신샵을 달고 총 3팩토리를 갖춰요. 속업과 마인업으로 벌처가 활동할 공간을 넓힌 뒤 탱크를 섞습니다.'
            },
            {
                area: 1, build: 'tvt-standard',
                title: '내 앞마당을 짓기 전, 상대는 멀티 없이 전진 팩토리에서 탱크를 뽑고 있습니다. 무엇부터 할까요?',
                options: ['앞마당을 늦추고 탱크와 시즈모드 준비', '커맨드부터 짓고 팩토리 생산 중단',
                    '벌처를 전부 상대 본진으로 보내기', '스타포트 두 개에서 레이스부터 생산'],
                reason: '전진 팩토리라면 상대 탱크가 금방 도착해요. 입구를 지킬 탱크와 시즈모드를 먼저 확보하고 확장합니다.'
            },
            {
                area: 1, matchup: 'tvz', guide: 20,
                title: '상대 레어가 빨랐고 스파이어도 올라갑니다. 첫 뮤탈이 오기 전에 어느 쪽 수비를 보강할까요?',
                options: ['미네랄과 생산 건물 근처에 터렛과 마린 배치', '입구 벙커에만 마린 집중',
                    '센터에 마인을 심고 마린 전부 진출', '본진 언덕 입구에 시즈 탱크 배치'],
                reason: '뮤탈은 입구를 거치지 않고 일꾼과 배럭 주변을 노릴 수 있어요. 터렛의 빈틈을 마린이 메울 수 있게 나눠 둡니다.'
            },
            {
                area: 1, matchup: 'tvp', guide: 20, map: '셔틀',
                title: '서포트 베이를 확인했는데 미니맵에 셔틀이 보입니다. 리버에 SCV를 잃지 않으려면 어디부터 살필까요?',
                options: ['앞마당 미네랄 근처', '본진 미네랄 뒤쪽', '중앙 주력 병력 옆', '상대 앞마당'],
                reason: '셔틀이 아래쪽 가장자리를 따라 앞마당으로 향합니다. 일꾼을 뺄 준비를 하고 하차 지점을 견제하세요.'
            },
            {
                area: 2, build: 'tvz-2barracks-academy',
                title: '아카데미가 완성됐습니다. 마린·메딕으로 첫 압박에 나서려면 어떤 업그레이드를 이어 갈까요?',
                options: ['스팀팩 → 마린 사거리', '마린 사거리 → 벌처 속업', '스팀팩 → 시즈모드', '차량 공격력 → 마인업'],
                reason: '투배럭 아카에서는 스팀팩과 마린 사거리 업그레이드를 이어서 누르고 메딕을 합류시켜요.'
            },
            {
                area: 2, matchup: 'tvp', guide: 25,
                title: '앞마당을 돌리기 시작했는데 상대는 추가 게이트보다 템플러 아카이브가 빠릅니다. 다크 난입에 대비한 운영은?',
                options: ['스캔을 남기고 입구와 멀티에 탐지 수단 확보', '스캔을 모두 상대 본진 정찰에 사용',
                    '탐지 없이 탱크를 앞마당에만 배치', '마린을 전부 빼고 커맨드 추가'],
                reason: '다크 템플러가 본진과 앞마당을 번갈아 노릴 수 있어요. 필요한 곳을 바로 밝힐 수 있도록 스캔과 터렛을 준비합니다.'
            },
            {
                area: 2, build: 'tvt-standard',
                title: '속업 벌처와 마인으로 중앙을 장악했습니다. 수비가 안정됐을 때 자원 격차를 벌릴 다음 수는?',
                options: ['삼룡이에 커맨드 추가', '멀티를 미루고 투스타 레이스 전환',
                    'SCV 생산을 끊고 팩토리부터 추가', '중앙을 비우고 전 병력으로 본진 수비'],
                reason: '센터를 잡아 상대 진출이 늦어지면 그 시간을 세 번째 자원 기지 확보에 씁니다.'
            }
        ],
        z: [
            {
                area: 0, build: 'zvt-2hatch-muta',
                title: '투해처리 뮤탈로 출발합니다. 12앞마당 이후 건물 순서는?',
                options: ['스포닝 풀 → 가스 → 레어 → 스파이어', '가스 → 레어 → 스포닝 풀 → 스파이어',
                    '스포닝 풀 → 세 번째 해처리 → 가스 → 레어', '가스 → 스포닝 풀 → 스파이어 → 레어'],
                reason: '12해처리 → 11풀 → 10가스 순서예요. 저글링을 확보하고 15레어, 23스파이어로 뮤탈을 준비합니다.'
            },
            {
                area: 0, build: 'zvp-5hatch-hydra',
                title: '9오버풀로 시작하는 5해처리 히드라입니다. 앞마당 해처리 이후 순서는?',
                options: ['가스 → 삼룡이 해처리 → 레어', '레어 → 가스 → 삼룡이 해처리',
                    '히드라 덴 → 가스 → 레어', '가스 → 레어 → 스파이어 → 삼룡이 해처리'],
                reason: '앞마당을 편 뒤 가스를 짓고 삼룡이에 세 번째 해처리를 먼저 확보해요. 그다음 레어와 스파이어를 준비합니다.'
            },
            {
                area: 0, matchup: 'zvz', guide: 19,
                title: '4드론으로 스포닝 풀을 먼저 지었습니다. 첫 저글링 6기를 한꺼번에 뽑으려면 라바를 몇 개 남겨야 할까요?',
                options: ['3개', '2개', '4개', '6개'],
                reason: '저글링은 라바 한 개에서 두 마리가 나옵니다. 풀 완성에 맞춰 라바 세 개와 미네랄 150을 모아 둡니다.'
            },
            {
                area: 1, matchup: 'zvz', guide: 9,
                title: '첫 오버로드로 보니 상대 드론은 몇 기 안 되고 저글링이 계속 나옵니다. 내 풀은 막 완성됐습니다. 첫 라바를 어떻게 쓸까요?',
                options: ['드론을 잠시 쉬고 저글링 수부터 맞추기', '드론만 뽑아 앞마당에 보내기',
                    '오버로드를 추가로 여러 기 뽑기', '라바를 아껴 뮤탈 생산까지 기다리기'],
                reason: '상대가 일꾼보다 첫 공격에 투자했어요. 저글링을 모아 드론과 함께 막고, 상대의 추가 저글링과 가스를 다시 확인해요.'
            },
            {
                area: 1, build: 'zvt-2hatch-muta',
                title: '첫 뮤탈이 나오기 전 마린·메딕이 출발했습니다. 앞마당을 지키면서 증원을 끊으려면?',
                options: ['성큰으로 앞마당을 지키고 뮤탈로 증원 차단', '성큰을 생략하고 드론만 생산',
                    '저글링을 한두 기씩 정면으로 보내기', '앞마당을 비우고 첫 뮤탈로 상대 본진 공격'],
                reason: '저글링으로 진출을 일찍 보고 성큰으로 시간을 벌어요. 첫 뮤탈로 뒤따라오는 병력을 끊으면 정면 부담이 줄어듭니다.'
            },
            {
                area: 1, build: 'zvp-5hatch-hydra', map: '커세어',
                title: '커세어가 본진 쪽으로 날아옵니다. 스포어가 없다면 노출된 오버로드를 어디로 옮겨야 할까요?',
                options: ['중앙 히드라 부대 위', '본진 미네랄 뒤쪽', '비어 있는 앞마당', '커세어가 지나가는 위쪽 맵 끝'],
                reason: '지도 중앙에 대공 공격이 가능한 히드라가 모여 있어요. 오버로드를 히드라 사거리 안으로 모아서 보호합니다.'
            },
            {
                area: 2, build: 'zvp-5hatch-hydra',
                title: '5해처리 히드라 운영 중입니다. 초반 커세어와 뒤이은 발업 질럿에 각각 어떻게 대응할까요?',
                options: ['스커지로 커세어 견제 → 히드라 확보', '스커지로 커세어 견제 → 드론만 보충',
                    '히드라 덴보다 뮤탈 다수 확보', '스파이어를 생략하고 바로 럴커 전환'],
                reason: '스커지 한 알로 커세어를 견제하고 히드라를 모아 발업 질럿을 받아내는 흐름입니다.'
            },
            {
                area: 2, matchup: 'zvz', guide: 20,
                title: '뮤탈 수가 밀리고 상대가 접근 중입니다. 내 본진에는 스포어가 있고 추가 뮤탈이 곧 나옵니다. 어디서 합류할까요?',
                options: ['내 스포어 사거리 안에서 기다리기', '중앙에서 소수 뮤탈로 먼저 싸우기',
                    '상대 스포어 위에서 기다리기', '뮤탈을 한 기씩 흩어 상대 본진으로 보내기'],
                reason: '숫자가 적을 때는 본진 스포어의 화력을 빌려 드론을 지키면서 추가 뮤탈을 합류시키는 편이 안전합니다.'
            },
            {
                area: 2, build: 'zvt-2hatch-muta',
                title: '투해처리 뮤탈로 시간을 벌었습니다. 테란의 바이오닉 진출을 막으며 하이브로 넘어가려면?',
                options: ['히드라 덴과 럴커를 준비한 뒤 하이브', '럴커를 건너뛰고 바로 울트라리스크',
                    '추가 멀티 없이 뮤탈만 계속 생산', '앞마당 가스를 포기하고 저글링만 생산'],
                reason: '뮤탈로 흔드는 동안 멀티와 히드라 덴을 준비해요. 럴커로 진출로를 좁히고 퀸즈 네스트 → 하이브 → 디파일러로 이어갑니다.'
            }
        ],
        p: [
            {
                area: 0, build: 'pvt-23nexus',
                title: '23넥에서 첫 드라군을 찍었습니다. 사거리 업그레이드는 언제 누를까요?',
                options: ['두 번째 드라군 전에', '두 번째 드라군 직후', '넥서스를 지은 직후', '로보틱스를 지은 뒤'],
                reason: '16드라군 → 19사거리 업그레이드 → 21드라군 → 23넥서스 순서입니다.'
            },
            {
                area: 0, build: 'pvz-forge-double-vs-overpool',
                title: '포지 더블로 출발해 상대의 오버풀을 확인했습니다. 11포지 직후 건설 순서는?',
                options: ['넥서스 → 캐논 → 게이트웨이', '게이트웨이 → 넥서스 → 캐논',
                    '캐논 2개 → 넥서스 → 게이트웨이', '가스 → 게이트웨이 → 넥서스'],
                reason: '오버풀을 상대로는 13넥서스 → 13캐논 → 15게이트웨이 순서예요. 저글링이 여섯 기면 캐논을 두 개 짓습니다.'
            },
            {
                area: 0, build: 'pvp-ob-3gate',
                title: '옵3겟을 준비합니다. 첫 드라군과 사거리 업그레이드를 누른 뒤, 게이트 두 개를 더 짓기 전에 올릴 테크 건물은?',
                options: ['로보틱스 퍼실리티', '스타게이트', '아둔', '템플러 아카이브'],
                reason: '21사업 → 24파일런 → 25로보틱스 → 29게이트 두 개로 이어가요. 옵저버를 준비하면서 드라군 생산력을 갖춥니다.'
            },
            {
                area: 1, build: 'pvz-forge-double-vs-9pool',
                title: '포지 더블을 준비하는데 상대가 9풀입니다. 넥서스보다 먼저 지을 건?',
                options: ['포톤 캐논 2개', '게이트웨이 2개', '어시밀레이터', '포톤 캐논 없이 바로 넥서스'],
                reason: '9풀은 첫 저글링이 빨라요. 13에 캐논 두 개를 먼저 짓고 넥서스로 이어갑니다.'
            },
            {
                area: 1, matchup: 'pvp', guide: 5,
                title: '상대 투게이트에서 질럿이 달려옵니다. 내 첫 드라군이 나올 때까지 시간을 벌려면?',
                options: ['넥서스 근처에 실드 배터리를 짓고 질럿으로 버티기', '내 질럿을 전부 상대 본진에 보내기',
                    '드라군 생산을 멈추고 앞마당부터 확장', '본진 입구를 비우고 스타게이트 건설'],
                reason: '실드 배터리로 질럿의 실드를 채우며 시간을 벌어요. 첫 드라군이 합류하면 함께 밀어낼 수 있습니다.'
            },
            {
                area: 1, build: 'pvt-23nexus', map: '드랍쉽',
                title: '미니맵에 적 드랍쉽이 보입니다. 주력은 중앙에 있고 본진은 비었습니다. 어디로 드라군을 보낼까요?',
                options: ['본진 미네랄 뒤쪽', '앞마당 입구', '중앙의 주력 병력 옆', '상대 앞마당'],
                reason: '드랍쉽이 중앙을 돌아 본진 뒤로 향하고 있어요. 드라군 일부를 예상 하차 지점에 미리 보내고 주력은 중앙을 지킵니다.'
            },
            {
                area: 2, build: 'pvt-23nexus',
                title: '23넥 이후 정찰해 보니 테란 앞마당이 비었고 본진엔 팩토리가 두 개입니다. 생산을 어떻게 조정할까요?',
                options: ['투팩 압박에 맞춰 3게이트 확보', '상대 트리플에 맞춰 바로 세 번째 넥서스',
                    '게이트 추가보다 아비터 테크 우선', '드라군 생산을 멈추고 프로브에 집중'],
                reason: '앞마당 대신 병력에 투자했을 가능성이 큽니다. 게이트를 늘리고 드라군을 모아 첫 진출부터 버텨요.'
            },
            {
                area: 2, matchup: 'pvz', guide: 3,
                title: '저그가 해처리를 세 개까지 늘렸는데 드론은 적고 히드라가 쌓입니다. 앞마당 포지와 파일런을 지키려면?',
                options: ['히드라 진입로에 캐논을 보강하고 병력 합류', '세 번째 넥서스부터 확보',
                    '캐논 추가 없이 커세어만 계속 생산', '입구 질럿을 전부 빼서 상대 앞마당 공격'],
                reason: '해처리 수만 보고 드론을 늘리는 운영이라 판단하면 위험해요. 빠른 히드라 압박에 대비해 캐논을 보강하고 입구를 지킵니다.'
            },
            {
                area: 2, build: 'pvp-ob-3gate',
                title: '옵3겟으로 게이트 두 개를 추가했습니다. 첫 옵저버와 드라군 세 기를 뽑을 자원을 맞추려면 무엇을 잠시 쉴까요?',
                options: ['프로브 생산', '파일런 건설', '옵저버터리 건설', '드라군 생산'],
                reason: '29에 게이트 두 개를 늘리고 잠시 프로브 생산을 쉬어요. 31파일런과 옵저버터리를 갖추고 옵저버와 드라군을 함께 생산합니다.'
            }
        ]
    };

    const isRace = race => typeof race === 'string' && Object.hasOwn(races, race);
    const average = values => Math.round(values.reduce((sum, n) => sum + n, 0) / values.length);

    function shuffledOrder(options) {
        const order = options.map((_, i) => i);
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
        }
        return order;
    }

    // 정찰 단서는 ToolTopics의 종족전 예제와 연결한다. 하나의 단서로 빌드를 확정하지 않는다.
    const scouting = {
        tvt: ['fact,star', '상대가 팩토리와 스타포트를 하나씩 올렸습니다. 다음에 무엇을 볼까요?',
            ['추가 스타포트와 앞마당 커맨드', '머신샵만 보고 탱크 수 확정', '스타포트 하나로 레이스 올인 확정'],
            '레이스와 드랍쉽 모두 가능해요. 추가 스타포트와 확장 여부를 보고 대공에 얼마나 투자할지 정하세요.'],
        tvz: ['gas,lair', '빠른 가스와 레어를 확인했습니다. 뮤탈과 럴커를 구분할 다음 단서는?',
            ['스파이어와 히드라 덴', '오버로드 이동 방향만 확인', '앞마당 미네랄의 드론 수만 확인'],
            '레어만으로는 갈리지 않아요. 후속 테크 건물을 확인하고 터렛과 병력을 어디에 둘지 정하세요.'],
        tvp: ['robo,bay', '로보틱스에 서포트 베이와 셔틀까지 봤습니다. 일꾼 쪽에 대비할 견제는?',
            ['셔틀 리버', '커세어 공중전', '캐리어 다수'],
            '서포트 베이는 리버 생산에 필요한 건물이에요. 셔틀이 미네랄 뒤로 돌아오는 길을 확인하세요.'],
        zvt: ['rax,fact,star', '배럭·팩토리·스타포트가 하나씩 보입니다. 놓치기 쉬운 두 방향은?',
            ['벌처가 들어올 길과 공중 견제 경로', '본진 입구 양쪽의 마린 진형만', '두 번째와 세 번째 멀티 위치만'],
            '지상과 공중 견제가 겹칠 수 있어요. 앞마당 성큰 위치와 첫 뮤탈이 수비할 경로를 같이 보세요.'],
        zvz: ['pool,few,ling', '상대 풀이 빠르고 드론은 안 늘면서 저글링이 계속 나옵니다. 우선할 일은?',
            ['첫 교전에 쓸 저글링 수 맞추기', '첫 교전 전에 드론만 생산하기', '모든 저글링을 따로 보내 정찰하기'],
            '풀 타이밍에 드론 생산 중단과 저글링 증가가 겹쳤어요. 먼저 싸울 병력을 모으고 가스와 알을 다시 보세요.'],
        zvp: ['empty,gates', '상대 앞마당이 비고 본진에 게이트가 두 개입니다. 오버로드로 먼저 볼 것은?',
            ['첫 질럿 수와 출발 여부', '두 번째 넥서스의 완성 여부만', '본진 구석의 캐리어 숫자'],
            '초반 질럿 압박을 확인하세요. 저글링을 조금씩 잃지 말고 한꺼번에 둘러싸는 게 좋아요.'],
        pvt: ['empty,factories', '앞마당 커맨드 없이 팩토리가 두 개입니다. 드라군을 어디에 집중할까요?',
            ['테란의 진출로를 보면서 한곳에 모으기', '맵 구석마다 한 기씩 흩어 놓기', '본진 미네랄 뒤에만 세워 두기'],
            '빠르게 지상 병력이 나올 수 있어요. 탱크가 자리를 잡기 전에 이동 경로와 병력 규모를 확인하세요.'],
        pvz: ['third,few,den,hydra', '세 번째 해처리와 히드라 덴이 보이는데 드론은 적고 히드라가 모입니다. 무엇을 의심할까요?',
            ['973류 히드라 압박', '드론만 늘리는 부자 운영', '히드라 덴을 생략한 빠른 뮤탈'],
            '해처리 숫자만 보고 안심하면 안 돼요. 추가 드론이 나오는지, 히드라가 출발하는지 확인하세요.'],
        pvp: ['gates,zeal,empty', '상대 투게이트에서 질럿이 연달아 나옵니다. 첫 드라군까지 시간을 벌 방법은?',
            ['배터리를 활용해 입구 수비', '수비 병력을 전부 상대 본진으로 이동', '입구를 비우고 넥서스부터 추가'],
            '프로브 수와 질럿 출발을 같이 보세요. 압박이 확인되면 배터리로 수비 병력의 보호막을 채울 수 있어요.']
    };
    const duels = {
        tvt: ['벌처', '벌처'], tvz: ['탱크 (이동)', '저글링'], tvp: ['마린', '드라군'],
        zvt: ['히드라리스크', '마린'], zvz: ['히드라리스크', '저글링'], zvp: ['저글링', '질럿'],
        pvt: ['질럿', '시즈 탱크'], pvz: ['드라군', '저글링'], pvp: ['드라군', '프로브']
    };
    function damageQuestion(matchup, calc) {
        const [attack, target] = duels[matchup];
        const [power, type, hits] = calc.attacks[attack];
        const [hp, armor, size, shield] = calc.targets[target];
        const fields = { attack, target, power, type, hits, hp, armor, size, shield: 0, plasma: 0 };
        const { factor, damage } = calc.combat(fields);
        const total = damage * hits;
        const values = [...new Set([total, power * hits, power - armor, total * 2, total / 2])];
        const kind = { normal: '일반형', explosive: '폭발형', concussive: '진동형' }[type];
        const body = { small: '소형', medium: '중형', large: '대형' }[size];
        return {
            category: '유닛 상성', matchup,
            title: `${attack} → ${target} · 한 번 공격해 모두 맞히면 체력이 얼마나 줄까요?`,
            hint: `양쪽 모두 노업${shield ? ' · 보호막 0' : ''} · 계산기 기준`,
            options: values.slice(0, 3).map(value => value + ' 피해'),
            reason: `${kind} 공격이 ${body} 유닛에 맞아 ${factor * 100}%가 적용돼요. 한 타에 (공격력 ${power} − 방어력 ${armor}) × ${factor * 100}% = ${damage}입니다.`
                + (hits > 1 ? ` 한 번에 ${hits}타라 총 ${total}이에요.` : ''),
            href: '/tools/calculators/damage#' + new URLSearchParams({ v1: 0, ...fields }), link: '같은 조건으로 계산하기'
        };
    }

    function practiceFor(race, calc) {
        if (!isRace(race)) return [];
        return Object.keys(races).flatMap(opponent => {
            const matchup = race + 'v' + opponent;
            const [clues, title, options, reason] = scouting[matchup];
            return [
                { category: '정찰', matchup, title, options, reason,
                    href: '/tools/scout/' + matchup + '#' + clues, link: '이 단서로 빌드 판독하기' },
                damageQuestion(matchup, calc)
            ];
        });
    }

    function questionsFor(race) {
        if (!isRace(race)) return [];
        return bank[race].map(q => ({
            ...q, matchup: q.matchup ?? q.build.slice(0, 3), order: shuffledOrder(q.options)
        }));
    }

    function matchupName(pair) {
        const short = { t: '테', z: '저', p: '프' };
        return short[pair[0]] + short[pair[2]] + '전';
    }

    function scoresFor(questions, answers, drills) {
        const scores = [0, 1, 2].map(area => average(questions.flatMap((q, i) =>
            q.area === area ? [answers[i] === 0 ? 100 : 0] : [])));
        return [...scores, average(drills.map(r => r.score))];
    }

    // Keep the original #vs=... format readable. A tagged challenge only compares like races.
    function parseInvite(hash) {
        const match = /^#vs=(0|33|67|100)-(0|33|67|100)-(0|33|67|100)-(100|[1-9]?\d)(?:&race=([tzp]))?$/.exec(hash);
        return match && { scores: match.slice(1, 5).map(Number), race: match[5] };
    }

    function inviteHash(scores, race) {
        return '#vs=' + scores.join('-') + '&race=' + race;
    }

    function validHistory(entries) {
        if (!Array.isArray(entries)) return [];
        return entries.filter(entry =>
            Number.isSafeInteger(entry?.date) && entry.date > 0 && entry.date < 8640000000000000 &&
            (entry.race === undefined || isRace(entry.race)) &&
            Array.isArray(entry.scores) && entry.scores.length === 4 &&
            entry.scores.every(x => Number.isInteger(x) && x >= 0 && x <= 100)).slice(0, 10);
    }

    function addResult(previous, race, scores) {
        const entries = [{ date: Date.now(), race, scores }, ...previous].slice(0, 10);
        const last = previous.find(entry => entry.race === race);
        const best = Math.max(...entries.filter(entry => entry.race === race).map(entry => average(entry.scores)));
        return { entries, last, best };
    }

    return { races, isRace, questionsFor, practiceFor, shuffledOrder, matchupName, average, scoresFor,
        parseInvite, inviteHash, validHistory, addResult };
})();
if (typeof module !== 'undefined') module.exports = scSkill;
