package com.sc1hub.tools.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.sc1hub.member.dto.MemberDTO;
import com.sc1hub.tools.dto.QuizRankDTO;
import com.sc1hub.tools.service.QuizService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tools/quiz")
public class QuizController {
    private final QuizService quiz;

    public QuizController(QuizService quiz) {
        this.quiz = quiz;
    }

    public record Answer(LocalDate day, JsonNode choice, JsonNode ranked) {
        boolean valid(boolean ranking) {
            return day != null && choice != null && choice.isInt() && choice.intValue() >= 0 && choice.intValue() < 4
                    && (ranked == null ? !ranking : ranked.isBoolean() && ranked.booleanValue() == ranking);
        }
    }

    @GetMapping
    public ResponseEntity<QuizService.Prompt> today(@SessionAttribute(name = "member", required = false) MemberDTO member) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(quiz.today(member == null ? null : member.getId()));
    }

    @GetMapping("/leaders")
    public ResponseEntity<List<QuizRankDTO>> leaders() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(quiz.leaders());
    }

    @GetMapping("/practice")
    public ResponseEntity<List<QuizService.Prompt>> practice() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(quiz.practice());
    }

    @PostMapping("/practice/check")
    public ResponseEntity<?> checkPractice(@RequestBody Answer answer) {
        if (!answer.valid(false)) return invalid();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(
                quiz.checkPractice(answer.day(), answer.choice().intValue()));
    }

    @PostMapping("/answer")
    public ResponseEntity<?> answer(@RequestBody Answer answer,
                                    @SessionAttribute(name = "member", required = false) MemberDTO member) {
        if (member == null || member.getGrade() < 1 || member.getId() == null) {
            return ResponseEntity.status(401).body(Map.of("error", "순위 참여는 로그인 후 가능합니다."));
        }
        if (!answer.valid(true)) return invalid();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(
                quiz.answer(member.getId(), answer.day(), answer.choice().intValue()));
    }

    @PostMapping("/check")
    public ResponseEntity<?> check(@RequestBody Answer answer) {
        if (!answer.valid(false)) return invalid();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(quiz.check(answer.day(), answer.choice().intValue()));
    }

    @ExceptionHandler({IllegalArgumentException.class, HttpMessageNotReadableException.class})
    public ResponseEntity<?> invalid() {
        return ResponseEntity.badRequest().body(Map.of("error", "날짜가 바뀌었거나 잘못된 선택입니다. 새로고침해 주세요."));
    }
}
