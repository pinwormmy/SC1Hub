package com.sc1hub.tools.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sc1hub.tools.dto.QuizRankDTO;
import com.sc1hub.tools.mapper.QuizMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

@Service
public class QuizService {
    public record Question(String category, String prompt, List<String> choices, String explanation, String guide) {}
    public record Prompt(LocalDate day, String category, String prompt, List<String> choices, Result played) {}
    public record Result(LocalDate day, int choice, int correct, int points, String explanation, String guide, boolean ranked) {}

    private final List<Question> bank;
    private final QuizMapper mapper;
    private final Clock clock;

    @Autowired
    public QuizService(ObjectMapper json, QuizMapper mapper) throws IOException {
        this(json, mapper, Clock.system(ZoneId.of("Asia/Seoul")));
    }

    QuizService(ObjectMapper json, QuizMapper mapper, Clock clock) throws IOException {
        this.mapper = mapper;
        this.clock = clock;
        try (var input = new ClassPathResource("tools/quiz.json").getInputStream()) {
            bank = json.readValue(input, new TypeReference<>() {});
        }
        if (bank.isEmpty() || bank.stream().anyMatch(q -> q.choices().size() != 4
                || q.choices().stream().distinct().count() != 4 || !q.guide().matches("/boards/[a-z]+/readPost[?]postNum=[0-9]+"))) {
            throw new IllegalStateException("Invalid quiz catalog");
        }
    }

    private Question question(LocalDate day) {
        return bank.get(Math.floorMod(day.toEpochDay(), bank.size()));
    }

    // Same order across browsers for a given Seoul date. The first catalog choice is correct.
    private List<String> choices(LocalDate day) {
        List<String> options = new ArrayList<>(question(day).choices());
        Collections.shuffle(options, new Random(day.toEpochDay() * 10007));
        return options;
    }

    public Prompt today(String memberId) {
        LocalDate day = LocalDate.now(clock);
        Question q = question(day);
        Integer played = memberId == null ? null : mapper.choice(memberId, day);
        return new Prompt(day, q.category(), q.prompt(), choices(day),
                played == null ? null : result(day, played, true));
    }

    private Result result(LocalDate day, int choice, boolean ranked) {
        Question q = question(day);
        int correct = choices(day).indexOf(q.choices().get(0));
        return new Result(day, choice, correct, correct == choice ? 10 : 0, q.explanation(), q.guide(), ranked);
    }

    public Result check(LocalDate day, int choice) {
        if (!LocalDate.now(clock).equals(day) || choice < 0 || choice > 3) {
            throw new IllegalArgumentException("문제 날짜와 선택지를 확인해 주세요.");
        }
        return result(day, choice, false);
    }

    @Transactional
    public Result answer(String memberId, LocalDate day, int choice) {
        if (memberId == null) throw new IllegalArgumentException("로그인이 필요합니다.");
        mapper.record(memberId, day, choice, check(day, choice).points());
        return result(day, mapper.choice(memberId, day), true);
    }

    public List<QuizRankDTO> leaders() {
        LocalDate start = LocalDate.now(clock).withDayOfMonth(1);
        return mapper.leaders(start, start.plusMonths(1));
    }
}
