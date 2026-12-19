// Data from SC1Hub tipboard 4, 16–19 and 98. Times are rounded per production cycle.
// [mineral, gas, supply per batch, seconds, units per batch, supply provided]
const scCalculation = (() => {
    const units = {
        'SCV': [50, 0, 1, 13], '마린': [50, 0, 1, 15], '파이어뱃': [50, 25, 1, 15],
        '메딕': [50, 25, 1, 19], '고스트': [25, 75, 1, 32], '벌처': [75, 0, 2, 19],
        '시즈 탱크': [150, 100, 2, 32], '골리앗': [100, 50, 2, 25], '레이스': [150, 100, 2, 38],
        '드랍쉽': [100, 100, 2, 32], '사이언스 베슬': [100, 225, 2, 51],
        '발키리': [250, 125, 3, 32], '배틀크루저': [400, 300, 6, 84],
        '드론': [50, 0, 1, 13], '저글링': [50, 0, 1, 18, 2], '오버로드': [100, 0, 0, 25, 1, 8],
        '히드라리스크': [75, 25, 1, 18], '뮤탈리스크': [100, 100, 2, 25], '스커지': [25, 75, 1, 19, 2],
        '퀸': [100, 100, 2, 32], '디파일러': [50, 150, 2, 32], '울트라리스크': [200, 200, 4, 38],
        '프로브': [50, 0, 1, 13], '질럿': [100, 0, 2, 25], '드라군': [125, 50, 2, 32],
        '하이 템플러': [50, 150, 2, 32], '다크 템플러': [125, 100, 2, 32], '리버': [200, 100, 4, 44],
        '스캐럽': [15, 0, 0, 4], '셔틀': [200, 0, 2, 38], '옵저버': [25, 75, 1, 25],
        '스카웃': [275, 125, 3, 51], '커세어': [150, 100, 2, 25], '캐리어': [350, 250, 6, 88],
        '인터셉터': [25, 0, 0, 13], '아비터': [100, 350, 4, 101]
    };
    const durations = {
        '서플라이 디포': 25, '배럭': 51, '팩토리': 51, '스타포트': 44, '커맨드 센터': 76, '벙커': 19,
        '미사일 터렛': 19, '아카데미': 51, '스팀팩 연구': 51, '시즈 모드 연구': 51,
        '스포닝 풀': 51, '해처리': 76, '스파이어': 76, '히드라 덴': 25, '성큰 (크립 포함)': 25,
        '레어 변태': 63, '하이브 변태': 76, '럴커 연구': 76, '럴커 변태': 25, '저글링 발업': 63,
        '파일런': 19, '포지': 25, '포톤 캐논': 32, '게이트웨이': 38, '코어': 38, '아둔': 38,
        '스타게이트': 44, '로보틱스': 51, '넥서스': 76, '질럿 발업': 84, '드라군 사업': 105,
        '사이오닉 스톰 연구': 76,
        ...Object.fromEntries(Object.entries(units).map(([name, row]) => [name, row[3]]))
    };
    const attacks = {
        '마린': [6, 'normal', 1], '벌처': [20, 'concussive', 1], '탱크 (이동)': [30, 'explosive', 1],
        '탱크 (시즈 직격)': [70, 'explosive', 1], '골리앗 (지상)': [12, 'normal', 1],
        '저글링': [5, 'normal', 1], '히드라리스크': [10, 'explosive', 1], '뮤탈 (첫 타)': [9, 'normal', 1],
        '질럿': [8, 'normal', 2], '드라군': [20, 'explosive', 1]
    };
    const targets = {
        '마린': [40, 0, 'small', 0], 'SCV': [60, 0, 'small', 0], '벌처': [80, 0, 'medium', 0],
        '시즈 탱크': [150, 1, 'large', 0], '골리앗': [125, 1, 'large', 0], '저글링': [35, 0, 'small', 0],
        '히드라리스크': [80, 0, 'medium', 0], '울트라리스크': [400, 1, 'large', 0],
        '프로브': [20, 0, 'small', 20], '질럿': [100, 1, 'small', 60], '드라군': [100, 1, 'large', 80]
    };
    function positive(...numbers) {
        if (!numbers.every(n => Number.isFinite(n) && n > 0)) throw RangeError('양수를 입력하세요.');
    }
    function combat({ power, type, size, armor, hits, hp, shield, plasma }) {
        positive(power, hits, hp);
        const factor = {
            normal: { small: 1, medium: 1, large: 1 },
            explosive: { small: .5, medium: .75, large: 1 },
            concussive: { small: 1, medium: .5, large: .25 }
        }[type][size];
        const damage = Math.max(.5, (power - armor) * factor);
        const shieldDamage = Math.max(.5, power - plasma);
        const shieldHits = Math.ceil(shield / shieldDamage);
        // On the shot that breaks shields only the excess reaches hull armor.
        const excess = shieldHits * shieldDamage - shield;
        const spill = Math.max(0, (excess - armor) * factor);
        const remaining = Math.max(0, hp - spill);
        const strikes = shieldHits + Math.ceil(remaining / damage);
        return { factor, damage, shieldDamage, strikes, volleys: Math.ceil(strikes / hits) };
    }
    function production(name, count) {
        positive(count);
        const [mineral, gas, supply, seconds, quantity = 1, provided = 0] = units[name];
        const batches = Math.ceil(count / quantity);
        return { amount: batches * quantity, batches, mineral: mineral * batches, gas: gas * batches,
            supply: supply * batches, provided: provided * batches, seconds };
    }
    function time(name, count, parallel) {
        positive(count, parallel);
        const batches = Object.hasOwn(units, name) ? production(name, count).batches : count;
        return durations[name] * Math.ceil(batches / parallel);
    }
    function workers(patches, gas) {
        return { min: Math.ceil(1.5 * patches) + gas * 3, max: 2 * patches + gas * 3 };
    }
    function sensitivity(oldDpi, value, newDpi) {
        positive(oldDpi, value, newDpi);
        return oldDpi * value / newDpi;
    }
    return { units, durations, attacks, targets, combat, production, time, workers, sensitivity };
})();
if (typeof module !== 'undefined') module.exports = scCalculation;
