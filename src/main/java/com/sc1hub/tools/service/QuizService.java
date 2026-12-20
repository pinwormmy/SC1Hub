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
import java.util.regex.Pattern;

@Service
public class QuizService {
    private static final int REVIEW_DAYS = 7;
    // Persisted answers store the date and choice index, so dates served by the 32-question
    // rotation must retain their question and option order. Append only at a cycle boundary.
    private static final int ORIGINAL_SIZE = 32;
    private static final LocalDate FIRST_NEW_QUESTION = LocalDate.of(2027, 1, 14);
    private static final Pattern EXAMPLE = Pattern.compile(
            "/build-timer[?]build=[a-z0-9-]+|/tools/calculators/(cost|time|workers|damage|hits)#v1=[a-zA-Z0-9가-힣&=+]+");
    public record Question(String category, String prompt, List<String> choices, String explanation,
                           String guide, String example) {}
    public record Prompt(LocalDate day, String category, String prompt, List<String> choices, Result played) {}
    public record Result(LocalDate day, int choice, int correct, int points, String explanation,
                         String guide, boolean ranked, String example) {}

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
        if (bank.size() <= ORIGINAL_SIZE || bank.stream().map(Question::prompt).distinct().count() != bank.size()
                || bank.stream().anyMatch(q -> q.choices().size() != 4
                || q.choices().stream().distinct().count() != 4 || !q.guide().matches("/boards/[a-z]+/readPost[?]postNum=[0-9]+")
                || (q.example() != null && !EXAMPLE.matcher(q.example()).matches()))) {
            throw new IllegalStateException("Invalid quiz catalog");
        }
    }

    private Question question(LocalDate day) {
        if (day.isBefore(FIRST_NEW_QUESTION)) {
            return bank.get(Math.floorMod(day.toEpochDay(), ORIGINAL_SIZE));
        }
        long index = ORIGINAL_SIZE + day.toEpochDay() - FIRST_NEW_QUESTION.toEpochDay();
        return bank.get(Math.floorMod(index, bank.size()));
    }

    // Same order across browsers for a given Seoul date. The first catalog choice is correct.
    private List<String> choices(LocalDate day) {
        List<String> options = new ArrayList<>(question(day).choices());
        Collections.shuffle(options, new Random(day.toEpochDay() * 10007));
        return options;
    }

    public Prompt today(String memberId) {
        LocalDate day = LocalDate.now(clock);
        Integer played = memberId == null ? null : mapper.choice(memberId, day);
        return prompt(day, played);
    }

    private Prompt prompt(LocalDate day, Integer played) {
        Question q = question(day);
        return new Prompt(day, q.category(), q.prompt(), choices(day),
                played == null ? null : result(day, played, true));
    }

    public List<Prompt> practice() {
        LocalDate today = LocalDate.now(clock);
        List<Prompt> prompts = new ArrayList<>(REVIEW_DAYS);
        for (int offset = 1; offset <= REVIEW_DAYS; offset++) {
            prompts.add(prompt(today.minusDays(offset), null));
        }
        return prompts;
    }

    public Result checkPractice(LocalDate day, int choice) {
        LocalDate today = LocalDate.now(clock);
        if (day == null || !day.isBefore(today) || day.isBefore(today.minusDays(REVIEW_DAYS))
                || choice < 0 || choice > 3) {
            throw new IllegalArgumentException("지난 7일의 문제만 복습할 수 있어요.");
        }
        return result(day, choice, false, false);
    }

    private Result result(LocalDate day, int choice, boolean ranked) {
        return result(day, choice, ranked, true);
    }

    private Result result(LocalDate day, int choice, boolean ranked, boolean score) {
        Question q = question(day);
        int correct = choices(day).indexOf(q.choices().get(0));
        return new Result(day, choice, correct, score && correct == choice ? 10 : 0,
                q.explanation(), q.guide(), ranked, q.example());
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
