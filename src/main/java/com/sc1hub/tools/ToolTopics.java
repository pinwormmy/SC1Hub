package com.sc1hub.tools;

import java.util.List;

public final class ToolTopics {
    private ToolTopics() {}

    public record Topic(String slug, String title, String example, String guide, String selection) {
        public String getSlug() { return slug; }
        public String getTitle() { return title; }
        public String getExample() { return example; }
        public String getGuide() { return guide; }
        public String getSelection() { return selection; }
    }

    private static Topic scout(String matchup, String title, String example, int post, String clues) {
        return new Topic(matchup, title, example, "/boards/" + matchup.charAt(0) + "vs" + matchup.charAt(2)
                + "board/readPost?postNum=" + post, clues);
    }

    private static Topic calculator(String slug, String title, String example, int post) {
        return new Topic(slug, title, example, "/boards/tipboard/readPost?postNum=" + post, "");
    }

    public static final List<Topic> MATCHUPS = List.of(
            scout("pvt", "프테전 상대 테란 빌드 판독", "첫 드라군으로 앞마당을 확인했는데 커맨드 없이 팩토리가 두 개라면? 탱크가 자리를 잡기 전에 진출로를 확인하고 드라군을 모으세요.", 6, "empty,factories"),
            scout("pvz", "프저전 상대 저그 빌드 판독", "세 번째 해처리가 있는데 드론이 적고 히드라가 모이면 973류를 의심하세요. 정찰이 끊기기 전 히드라 덴과 추가 드론부터 봅니다.", 3, "third,few,den,hydra"),
            scout("pvp", "프프전 상대 프로토스 빌드 판독", "투게이트를 봤다면 상대 프로브 수와 질럿 출발 여부를 함께 보세요. 빠른 질럿 압박이라면 배터리로 첫 드라군까지 시간을 벌 수 있습니다.", 5, "gates,zeal,empty"),
            scout("tvt", "테테전 상대 테란 빌드 판독", "팩토리와 스타포트를 봤다면 레이스와 드랍쉽을 모두 열어 두세요. 추가 스타포트와 앞마당 커맨드를 확인하면 필요한 대공 규모를 정하기 쉽습니다.", 11, "fact,star"),
            scout("tvz", "테저전 상대 저그 빌드 판독", "상대 레어가 빠르면 스파이어와 히드라 덴 중 무엇을 올리는지 확인하세요. 뮤탈과 럴커는 터렛을 지킬 위치부터 달라집니다.", 14, "gas,lair,den"),
            scout("tvp", "테프전 상대 프로토스 빌드 판독", "첫 스캔에 로보틱스가 잡혔나요? 서포트 베이와 셔틀이 같이 보이면 일꾼 쪽 리버 견제에 대비하세요. 옵저버토리라면 지상군도 봐야 합니다.", 20, "robo,bay"),
            scout("zvt", "저테전 상대 테란 빌드 판독", "배럭·팩토리·스타포트가 하나씩 보이면 벌처와 공중 견제가 겹칠 수 있어요. 앞마당 성큰과 뮤탈의 첫 수비 동선을 점검하세요.", 9, "rax,fact,star"),
            scout("zvp", "저프전 상대 프로토스 빌드 판독", "앞마당이 비고 본진에 게이트가 두 개라면 오버로드로 첫 질럿 수를 보세요. 저글링을 따로 잃지 말고 한 번에 둘러싸는 게 핵심입니다.", 7, "gates,zeal,empty"),
            scout("zvz", "저저전 상대 저그 빌드 판독", "풀이 빨라도 드론과 가스, 알의 수에 따라 후속이 갈립니다. 드론이 멈추고 저글링이 늘어난다면 첫 교전 숫자부터 맞추세요.", 9, "pool,few,ling")
    );

    public static final List<Topic> CALCULATORS = List.of(
            calculator("damage", "스타1 공격력·방어력 계산기", "드라군의 기본 공격력은 20입니다. 방어력 0인 소형 저글링에게는 폭발형 배율 50%가 적용돼 체력 피해가 10입니다.", 16),
            calculator("hits", "스타1 유닛 처치에 필요한 공격 횟수", "질럿은 한 번에 8씩 두 번 타격합니다. 회복을 빼고 체력 35, 방어력 0인 저글링을 상대로 계산하면 세 번 공격해야 합니다.", 19),
            calculator("cost", "스타1 유닛 생산 비용 계산기", "마린 8기와 메딕 2기를 뽑으려면 미네랄 500, 가스 50, 인구수 10이 필요합니다. 여러 병력을 한 줄씩 추가해 조합 비용을 비교하세요.", 17),
            calculator("time", "스타1 빌드 타임 계산기", "배럭 건설 약 51초에 마린 생산 약 15초를 더하면 약 1분 6초입니다. 같은 유닛도 여러 생산 건물을 같이 돌리면 시간이 줄어듭니다.", 4),
            calculator("workers", "스타1 적정 일꾼 수 계산기", "미네랄 9덩이와 가스통 1개라면 미네랄에 14~18기, 가스에 3기를 붙이는 방식으로 출발하세요. 멀티마다 실제 남은 자원으로 계산하세요.", 98),
            calculator("dpi", "스타 마우스 DPI 감도 환산기", "800 DPI에서 1600 DPI로 바꾸면 같은 거리에서 센서가 세는 수가 두 배입니다. 선형 감도 환경에서 같은 이동량을 원하면 감도를 절반으로 낮춥니다.", 87)
    );

    public static List<Topic> forTool(String tool) {
        return switch (tool) {
            case "scout" -> MATCHUPS;
            case "calculators" -> CALCULATORS;
            default -> List.of();
        };
    }
}
