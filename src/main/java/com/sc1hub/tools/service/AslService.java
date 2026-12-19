package com.sc1hub.tools.service;

import com.sc1hub.tools.dto.AslCountDTO;
import com.sc1hub.tools.dto.AslFixtureDTO;
import com.sc1hub.tools.dto.AslRankDTO;
import com.sc1hub.tools.mapper.AslMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;

@Service
public class AslService {
    private static final int SEASON = 23;
    // Season 22 round of 16 (https://zdnet.co.kr/view/?no=20260904102314). Fan poll only.
    private static final List<String> CANDIDATES = List.of("김경모", "김명운", "김민철", "김윤중",
            "김재현", "김정우", "도재욱", "박상현", "신상문", "유영진", "이영한", "이재호",
            "이제동", "장윤철", "정영재", "조일장", "다른 선수");
    private static final Set<String> RACES = Set.of("t", "z", "p");
    private final AslMapper mapper;
    private final Clock clock;

    @Autowired
    public AslService(AslMapper mapper) {
        this(mapper, Clock.system(ZoneId.of("Asia/Seoul")));
    }

    AslService(AslMapper mapper, Clock clock) {
        this.mapper = mapper;
        this.clock = clock;
    }

    public record Fixture(String stage, String playerA, String playerB, Integer bestOf, LocalDateTime closeAt, String sourceUrl) {}
    public record Poll(String race, String candidate) {}
    public record Overview(int season, LocalDateTime now, List<AslFixtureDTO> fixtures, List<AslCountDTO> scores,
                           List<String> candidates, Poll myPoll, List<AslCountDTO> races,
                           List<AslCountDTO> popularity, List<AslRankDTO> leaders) {}

    @Transactional(readOnly = true)
    public Overview overview(String member) {
        return new Overview(SEASON, LocalDateTime.now(clock), mapper.fixtures(SEASON, member), mapper.predictions(SEASON),
                CANDIDATES, member == null ? null : mapper.mine(SEASON, member), mapper.pollCounts(SEASON, true),
                mapper.pollCounts(SEASON, false), mapper.leaders(SEASON));
    }

    public void vote(String member, Poll poll) {
        if (member == null || poll.race() == null || poll.candidate() == null
                || !RACES.contains(poll.race()) || !CANDIDATES.contains(poll.candidate())) {
            throw new IllegalArgumentException("응원 종족과 우승 후보를 선택하세요.");
        }
        mapper.vote(SEASON, member, poll);
    }

    private AslFixtureDTO lock(long id) {
        AslFixtureDTO item = mapper.lock(SEASON, id);
        if (item == null || item.isCancelled()) {
            throw new IllegalArgumentException("존재하지 않거나 취소된 경기입니다.");
        }
        return item;
    }

    private int[] score(String value, int bestOf) {
        int target = bestOf / 2 + 1;
        if (value != null && value.matches("[0-4]-[0-4]")) {
            int a = value.charAt(0) - '0';
            int b = value.charAt(2) - '0';
            if (Math.max(a, b) == target && a != b) return new int[]{a, b};
        }
        throw new IllegalArgumentException("이 경기 방식에 맞는 최종 스코어를 선택하세요.");
    }

    @Transactional
    public void predict(String member, long id, String value) {
        if (member == null) throw new IllegalArgumentException("로그인이 필요합니다.");
        var item = lock(id);
        if (item.getResultA() != null || !LocalDateTime.now(clock).isBefore(item.getCloseAt())) {
            throw new IllegalArgumentException("이미 예측이 마감됐습니다.");
        }
        int[] scores = score(value, item.getBestOf());
        mapper.predict(id, member, scores[0], scores[1]);
    }

    @Transactional
    public void recordResult(long id, String value) {
        var item = lock(id);
        if (LocalDateTime.now(clock).isBefore(item.getCloseAt())) {
            throw new IllegalArgumentException("예측 마감 후에 결과를 입력하세요.");
        }
        int[] scores = score(value, item.getBestOf());
        mapper.result(id, scores[0], scores[1]);
    }

    @Transactional
    public void cancel(long id) {
        lock(id);
        mapper.cancel(id);
    }

    public void schedule(Fixture f) {
        if (!validText(f.playerA(), 24) || !validText(f.playerB(), 24)
                || f.playerA().equalsIgnoreCase(f.playerB()) || !validText(f.stage(), 40)
                || f.bestOf() == null || !Set.of(1, 3, 5, 7).contains(f.bestOf())
                || f.closeAt() == null || !f.closeAt().isAfter(LocalDateTime.now(clock))
                || f.closeAt().getSecond() != 0 || f.closeAt().getNano() != 0 || f.closeAt().getYear() > 9999
                || !validText(f.sourceUrl(), 500)) {
            throw new IllegalArgumentException("대진, 경기 방식, 미래의 마감 시각과 공지 주소를 확인하세요.");
        }
        var uri = URI.create(f.sourceUrl());
        String host = uri.getHost();
        if (!"https".equals(uri.getScheme()) || uri.getUserInfo() != null || host == null
                || !(host.equals("sooplive.co.kr") || host.endsWith(".sooplive.co.kr"))) {
            throw new IllegalArgumentException("SOOP 공식 공지 HTTPS 주소를 입력하세요.");
        }
        mapper.schedule(SEASON, f);
    }

    private boolean validText(String text, int max) {
        return text != null && !text.isBlank() && text.equals(text.strip()) && text.length() <= max
                && text.chars().noneMatch(Character::isISOControl);
    }
}
