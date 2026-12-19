package com.sc1hub.tools.controller;

import com.sc1hub.seo.SeoMetadataService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SkillTestController {

    private final SeoMetadataService seoMetadataService;

    public SkillTestController(SeoMetadataService seoMetadataService) {
        this.seoMetadataService = seoMetadataService;
    }

    @GetMapping("/skill-test")
    public String showSkillTest(Model model, HttpServletRequest request) {
        seoMetadataService.applyContentPage(model, request,
                "스타 실력 테스트 | 스타크래프트1 빌드·판단·운영·컨트롤",
                "스타1 빌드오더와 미니맵 상황 퀴즈, 조준과 단축키 실습으로 내 플레이 유형을 알아보세요. 영역별 점수와 해설을 보고 친구와 결과를 비교할 수 있습니다.");
        return "skillTest";
    }
}
