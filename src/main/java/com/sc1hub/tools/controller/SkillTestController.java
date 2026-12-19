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
                "테란·저그·프로토스 중 주종족을 선택하고 스타1 종족전별 퀴즈 9문제와 조준·단축키 실습에 도전하세요. 해설을 보고 같은 종족 친구와 점수를 비교할 수 있습니다.");
        return "skillTest";
    }
}
