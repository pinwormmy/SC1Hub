package com.sc1hub.tools;

import java.util.List;

public final class ToolCatalog {
    private ToolCatalog() {}

    public record Link(String href, String label) {
        public String getHref() { return href; }
        public String getLabel() { return label; }
    }

    public static Link forPost(String board, int post) {
        if ("tipboard".equals(board)) {
            return switch (post) {
                case 4 -> new Link("/tools/calculators/time", "건물과 유닛 완성 시간 계산");
                case 16, 17, 18, 19, 20, 21, 22 -> new Link("/tools/calculators/hits", "유닛별 공격 횟수 계산");
                case 11, 87, 94 -> new Link("/tools/gear", "선수별 마우스와 키보드 비교");
                case 24, 25 -> new Link("/tools/wall-in", "맵별·위치별 심시티 사진 보기");
                case 85 -> new Link("/tools/replay", "내 리플레이(.rep) 바로 분석해 보기");
                case 86, 89, 90, 91 -> new Link("/skill-test", "스타 실력 테스트로 내 실력 확인하기");
                case 92 -> new Link("/keyboard-test", "내 키보드 동시 입력·키 씹힘 점검하기");
                case 98 -> new Link("/tools/calculators/workers", "내 기지에 필요한 일꾼 계산");
                case 99 -> new Link("/tools/asl", "ASL 응원 투표와 승부 예측");
                default -> null;
            };
        }
        if ("pvszboard".equals(board) && List.of(5, 6, 15, 20, 22).contains(post)) {
            return new Link("/tools/wall-in", "맵별·위치별 심시티 사진 보기");
        }
        if (("tvszboard".equals(board) || "zvspboard".equals(board)) && post == 6) {
            return new Link("/tools/wall-in#race=" + board.charAt(0), "맵별 심시티 강의 보기");
        }
        if (board != null && board.matches("[tzp]vs[tzp]board")) {
            return new Link("/tools/scout/" + board.charAt(0) + "v" + board.charAt(3),
                    "정찰로 상대 빌드 판독하기");
        }
        return null;
    }

    public record Tool(String slug, String title, String description, String category) {
        public String getSlug() { return slug; }
        public String getTitle() { return title; }
        public String getDescription() { return description; }
        public String getCategory() { return category; }
    }

    public static final List<Tool> TOOLS = List.of(
            new Tool("daily-quiz", "오늘의 스타 퀴즈", "한국 시간 자정마다 한 문제. 지난 7일 퀴즈를 복습하고 연속 정답 기록과 월간 순위를 확인하세요.", "매일 도전"),
            new Tool("wall-in", "맵별 심시티 도감", "투혼·폴리포이드 등 시작 위치별 사진을 확대하고 자주 쓰는 배치를 저장하세요.", "경기 전"),
            new Tool("gear", "프로게이머 장비 DB", "프로게이머의 마우스·키보드·패드·DPI를 출처별로 찾아 세 명까지 비교하세요.", "경기 전"),
            new Tool("replay", "리플레이 분석", "스타1 .rep 파일에서 선수별 APM과 첫 명령 시각을 확인하고 빌드 공략과 비교하세요.", "경기 후"),
            new Tool("scout", "상대 빌드 판독기", "정찰로 본 건물과 병력을 조합해 예상 빌드와 대응법을 확인하세요.", "경기 전"),
            new Tool("match-log", "전적·승률 수첩", "내 전적과 패인을 기록하고 종족전·맵·빌드별 승률을 비교하세요.", "경기 후"),
            new Tool("asl", "ASL 승부 예측", "경기 스코어를 예상하고 응원 투표와 적중률 순위를 확인하세요.", "대회"),
            new Tool("calculators", "스타 계산기", "공격 횟수, 생산 비용과 시간, 일꾼 수, 마우스 감도를 계산하세요.", "경기 전"),
            new Tool("challenge", "7일 빌드 챌린지", "오늘의 추천 빌드를 연습하고 7일 연속 완주에 도전하세요.", "매일 도전")
    );
}
