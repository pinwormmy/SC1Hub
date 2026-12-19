package com.sc1hub.tools.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sc1hub.tools.mapper.QuizMapper;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class QuizServiceTest {
    private final ObjectMapper json = new ObjectMapper();
    private final QuizMapper mapper = mock(QuizMapper.class);

    private QuizService at(Instant instant) throws Exception {
        return new QuizService(json, mapper, Clock.fixed(instant, ZoneId.of("Asia/Seoul")));
    }

    @Test
    void rotatesAtKoreanMidnightAndRejectsStaleQuestions() throws Exception {
        Instant midnight = Instant.parse("2026-12-31T15:00:00Z");
        var service = at(midnight);
        var prompt = service.today(null);
        var yesterday = at(midnight.minusMillis(1)).today(null);
        assertEquals(LocalDate.of(2027, 1, 1), prompt.day());
        assertNotEquals(yesterday.prompt(), prompt.prompt());
        assertThrows(IllegalArgumentException.class, () -> service.check(yesterday.day(), 1));
        assertThrows(IllegalArgumentException.class, () -> service.check(prompt.day(), -1));
        assertThrows(IllegalArgumentException.class, () -> service.check(prompt.day(), 4));
        verifyNoInteractions(mapper);
        service.leaders();
        verify(mapper).leaders(prompt.day(), prompt.day().plusMonths(1));
    }

    @Test
    void oneCorrectChoiceAndNoGuestDatabaseWritesThroughoutMonth() throws Exception {
        Set<String> prompts = new HashSet<>();
        for (int i = 0; i < 31; i++) {
            var service = at(Instant.parse("2026-12-01T00:00:00Z").plusSeconds(i * 86400L));
            var question = service.today(null);
            assertNull(question.played());
            assertTrue(prompts.add(question.prompt()));
            assertEquals(4, question.choices().size());
            int sum = 0;
            for (int choice = 0; choice < 4; choice++) {
                var result = service.check(question.day(), choice);
                assertFalse(result.ranked());
                sum += result.points();
                assertEquals(choice == result.correct(), result.points() == 10);
            }
            assertEquals(10, sum);
        }
        verifyNoInteractions(mapper);
    }
}
