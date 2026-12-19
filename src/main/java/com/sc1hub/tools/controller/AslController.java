package com.sc1hub.tools.controller;

import com.sc1hub.member.dto.MemberDTO;
import com.sc1hub.tools.service.AslService;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
public class AslController {
    private final AslService service;
    public record Score(String score) {}

    public AslController(AslService service) {
        this.service = service;
    }

    private boolean active(MemberDTO member) {
        return member != null && member.getGrade() >= 1 && member.getId() != null;
    }

    @GetMapping("/api/tools/asl")
    public ResponseEntity<AslService.Overview> overview(@SessionAttribute(name = "member", required = false) MemberDTO member) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.overview(active(member) ? member.getId() : null));
    }

    @PostMapping("/api/tools/asl/poll")
    public ResponseEntity<?> vote(@SessionAttribute(name = "member", required = false) MemberDTO member,
                                  @RequestBody AslService.Poll poll) {
        if (!active(member)) return login();
        service.vote(member.getId(), poll);
        return success();
    }

    @PostMapping("/api/tools/asl/predict/{id}")
    public ResponseEntity<?> predict(@SessionAttribute(name = "member", required = false) MemberDTO member,
                                     @PathVariable long id, @RequestBody Score request) {
        if (!active(member)) return login();
        service.predict(member.getId(), id, request.score());
        return success();
    }

    // The site's AdminInterceptor gates every /api/admin/** request.
    @PostMapping("/api/admin/tools/asl/fixtures")
    public ResponseEntity<?> schedule(@RequestBody AslService.Fixture fixture) {
        service.schedule(fixture);
        return success();
    }

    @PostMapping("/api/admin/tools/asl/fixtures/{id}/result")
    public ResponseEntity<?> result(@PathVariable long id, @RequestBody Score request) {
        service.recordResult(id, request.score());
        return success();
    }

    @PostMapping("/api/admin/tools/asl/fixtures/{id}/cancel")
    public ResponseEntity<?> cancel(@PathVariable long id) {
        service.cancel(id);
        return success();
    }

    private ResponseEntity<?> success() {
        return ResponseEntity.ok(Map.of("ok", true));
    }

    private ResponseEntity<?> login() {
        return ResponseEntity.status(401).body(Map.of("error", "로그인 후 참여하세요."));
    }

    @ExceptionHandler({IllegalArgumentException.class, HttpMessageNotReadableException.class})
    public ResponseEntity<?> invalid(Exception e) {
        String message = e instanceof IllegalArgumentException && e.getCause() == null ? e.getMessage() : null;
        return ResponseEntity.badRequest().body(Map.of("error", message == null ? "입력 항목을 확인하세요." : message));
    }

    @ExceptionHandler(DuplicateKeyException.class)
    public ResponseEntity<?> duplicate() {
        return ResponseEntity.status(409).body(Map.of("error", "이미 등록된 대진입니다."));
    }
}
