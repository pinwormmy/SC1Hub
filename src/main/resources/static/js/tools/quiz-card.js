// Portrait cards use catalog text only, without the visitor's pick, account, or score.
const scQuizCard = (() => {
    function draw(q, result) {
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1920;
        const ctx = canvas.getContext('2d');
        const family = getComputedStyle(document.getElementById('scTools')).fontFamily;
        const white = '#f6faff', accent = '#78edff', yellow = '#ffda86';
        const fill = (x, y, width, height, color, radius = 0) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.roundRect(x, y, width, height, radius);
            ctx.fill();
        };
        const text = (value, x, y, size, color = white, weight = 700, width = 862) => {
            ctx.font = `${weight} ${size}px ${family}`;
            ctx.fillStyle = color;
            ctx.fillText(value, x, y, width);
        };
        function lines(value, width, maxLines, size) {
            for (; size >= 30; size -= 2) {
                ctx.font = `700 ${size}px ${family}`;
                const rows = [''];
                for (const word of value.trim().split(/\s+/)) {
                    const next = (rows.at(-1) + ' ' + word).trim();
                    if (rows.at(-1) && ctx.measureText(next).width > width) rows.push(word);
                    else rows[rows.length - 1] = next;
                }
                if (rows.length <= maxLines) return { rows, size };
            }
            throw Error('Card text exceeds safe area');
        }
        const background = ctx.createLinearGradient(0, 0, 1080, 1920);
        background.addColorStop(0, '#103c5a');
        background.addColorStop(.54, '#081b31');
        background.addColorStop(1, '#06111f');
        fill(0, 0, 1080, 1920, background);
        for (let x = 0; x <= 1080; x += 72) fill(x, 0, 1, 1920, '#7bdfff13');
        for (let y = 0; y <= 1920; y += 72) fill(0, y, 1080, 1, '#7bdfff13');
        for (const radius of [125, 193, 260, 320]) {
            ctx.beginPath();
            ctx.arc(975, 90, radius, 0, 2 * Math.PI);
            ctx.strokeStyle = '#7bdfff30';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        fill(90, 174, 64, 9, result ? yellow : accent);
        text('SC1Hub   /   오늘의 스타 퀴즈', 90, 256, 44, accent);
        text(q.day.replaceAll('-', '.') + '     ·     ' + q.category, 90, 322, 36, '#c3dcf0', 600);
        const question = lines(q.prompt, 856, 4, 72);
        const height = question.size * 1.3;
        question.rows.forEach((line, i) => text(line, 90, 510 + (i - (question.rows.length - 1) / 2) * height, question.size));
        q.choices.forEach((choice, i) => {
            const top = 735 + 142 * i;
            const selected = i === result?.correct;
            fill(90, top, 860, 120, selected ? yellow : '#274c6b', 20);
            if (!selected) fill(93, top + 3, 854, 114, '#102a43', 17);
            text(String(i + 1), 128, top + 78, 44, selected ? '#21334a' : accent);
            text(choice, 205, top + 78, 48, selected ? '#081b31' : white, 700, 705);
        });
        if (result) {
            text('정답   ' + (result.correct + 1) + '번', 90, 1384, 48, yellow);
            const answer = lines(result.explanation, 856, 4, 41);
            answer.rows.forEach((line, i) => text(line, 90, 1460 + i * 54, answer.size, white, 700));
        } else {
            text('몇 번을 고르셨나요?', 90, 1446, 54, yellow);
            text('SC1Hub에서 정답과 풀이를 확인하세요.', 90, 1526, 41, white, 600);
        }
        fill(90, 1682, 860, 2, '#36627e');
        text('sc1hub.com/tools/daily-quiz', 90, 1752, 38, accent);
        return canvas;
    }
    return { draw };
})();
