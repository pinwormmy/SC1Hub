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
    void catalogExtensionPreservesOldQuestionsAndTransitionsAtMidnightWithoutRepeats() throws Exception {
        Instant start = Instant.parse("2026-12-12T15:00:00Z");
        var bank = json.readTree(getClass().getResourceAsStream("/tools/quiz.json"));
        Set<String> prompts = new HashSet<>();
        for (int i = -32; i <= 64; i++) {
            var service = at(start.plusSeconds(86400L * i));
            var today = service.today(null);
            int index = i < 32 ? Math.floorMod(today.day().toEpochDay(), 32) : i % 64;
            assertEquals(bank.get(index).get("prompt").asText(), today.prompt());
            if (i >= 0 && i < 64) assertTrue(prompts.add(today.prompt()));
            int correct = service.check(today.day(), 0).correct();
            assertEquals(bank.get(index).get("choices").get(0).asText(), today.choices().get(correct));
            if (i == 32) {
                var previous = at(start.plusSeconds(86400L * i - 1));
                assertEquals(previous.today(null), service.practice().get(0));
                assertEquals(LocalDate.of(2027, 1, 14), today.day());
            }
        }
        assertEquals(64, prompts.size());
        verifyNoInteractions(mapper);
    }

    @Test
    void practiceUsesTheSameKoreanDatesAndOriginalOrderWithoutAwardingPointsOrReadingAccounts() throws Exception {
        Instant midnight = Instant.parse("2026-12-31T15:00:00Z");
        var service = at(midnight);
        var history = service.practice();
        assertEquals(7, history.size());
        LocalDate today = service.today(null).day();
        for (int i = 0; i < history.size(); i++) {
            var original = at(midnight.minusSeconds(86400L * (i + 1)));
            var prompt = history.get(i);
            assertEquals(original.today(null), prompt);
            assertEquals(today.minusDays(i + 1), prompt.day());
            int correct = original.check(prompt.day(), 0).correct();
            var reviewed = service.checkPractice(prompt.day(), correct);
            assertEquals(correct, reviewed.correct());
            assertEquals(0, reviewed.points());
            assertFalse(reviewed.ranked());
            assertEquals(original.check(prompt.day(), 0).guide(), reviewed.guide());
        }
        for (int offset : new int[]{-8, 0, 1}) {
            assertThrows(IllegalArgumentException.class, () -> service.checkPractice(today.plusDays(offset), 0));
        }
        assertThrows(IllegalArgumentException.class, () -> service.checkPractice(today.minusDays(1), -1));
        assertThrows(IllegalArgumentException.class, () -> service.checkPractice(today.minusDays(1), 4));
        verifyNoInteractions(mapper);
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
