package com.sc1hub.tools.service;

import com.sc1hub.tools.dto.AslFixtureDTO;
import com.sc1hub.tools.mapper.AslMapper;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class AslServiceTest {
    private final AslMapper mapper = mock(AslMapper.class);
    private final Clock now = Clock.fixed(Instant.parse("2026-12-19T15:00:00Z"), ZoneId.of("Asia/Seoul"));
    private final AslService service = new AslService(mapper, now);

    @Test
    void acceptsPredictionsOnlyBeforeClosingAndResultsOnlyAfter() {
        var item = new AslFixtureDTO();
        item.setBestOf(3);
        item.setCloseAt(LocalDateTime.now(now).plusSeconds(1));
        when(mapper.lock(23, 12)).thenReturn(item);
        service.predict("member", 12, "2-0");
        verify(mapper).predict(12, "member", 2, 0);
        for (String invalid : new String[]{null, "2-2", "0-0", "3-2", "1-0", "-1-2", "none"}) {
            assertThrows(IllegalArgumentException.class, () -> service.predict("member", 12, invalid));
        }
        assertThrows(IllegalArgumentException.class, () -> service.recordResult(12, "0-2"));
        item.setCloseAt(LocalDateTime.now(now));
        assertThrows(IllegalArgumentException.class, () -> service.predict("member", 12, "2-1"));
        service.recordResult(12, "1-2");
        verify(mapper).result(12, 1, 2);
        item.setCancelled(true);
        assertThrows(IllegalArgumentException.class, () -> service.recordResult(12, "0-2"));
    }

    @Test
    void rejectsUnknownCandidatesAndInvalidSources() {
        assertThrows(IllegalArgumentException.class, () -> service.vote("member", new AslService.Poll("z", "없는 후보")));
        assertThrows(IllegalArgumentException.class, () -> service.vote(null, new AslService.Poll("p", "김민철")));
        for (String href : new String[]{"https://ch.sooplive.co.kr.example.com", "javascript:alert(1)", "http://sooplive.co.kr"}) {
            assertThrows(IllegalArgumentException.class, () -> service.schedule(
                    new AslService.Fixture("연습", "가", "나", 3, LocalDateTime.now(now).plusDays(1), href)));
        }
        verifyNoInteractions(mapper);
    }
}
