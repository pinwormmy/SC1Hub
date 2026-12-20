package com.sc1hub.tools.controller;

import com.sc1hub.buildtimer.service.BuildTimerService;
import com.sc1hub.seo.SeoMetadataService;
import com.sc1hub.seo.SeoUrlPolicy;
import com.sc1hub.tools.ToolCatalog;
import com.sc1hub.tools.ToolTopics;
import com.sc1hub.tools.service.GearCatalog;
import com.sc1hub.tools.service.WallCatalog;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.util.Set;

@Controller
public class ToolsController {
    private final SeoMetadataService seo;
    private final BuildTimerService builds;

    public ToolsController(SeoMetadataService seo, BuildTimerService builds) {
        this.seo = seo;
        this.builds = builds;
    }

    @GetMapping({"/tools", "/tools/{slug}"})
    public String tools(@PathVariable(required = false) String slug, Model model,
                        HttpServletRequest request, HttpServletResponse response) throws IOException {
        model.addAttribute("tools", ToolCatalog.TOOLS);
        if (slug == null) {
            seo.applyContentPage(model, request, "스타1 도구 모음 | 퀴즈·심시티·전적·리플레이",
                    "스타크래프트1 경기 전후에 쓰는 빌드 타이머, 정찰 판독기, 계산기와 연습 도구를 모았습니다.");
        } else {
            var tool = ToolCatalog.TOOLS.stream().filter(t -> t.slug().equals(slug)).findFirst().orElse(null);
            if (tool == null) {
                response.sendError(404);
                return null;
            }
            model.addAttribute("tool", tool);
            model.addAttribute("localOnlyTool", slug.equals("replay") || slug.equals("match-log"));
            model.addAttribute("topics", ToolTopics.forTool(slug));
            if (Set.of("challenge", "scout", "match-log", "replay").contains(slug)) {
                model.addAttribute("buildsJson", builds.getBuildsJson());
            }
            if (slug.equals("wall-in")) {
                model.addAttribute("layouts", WallCatalog.maps());
                if (!model.containsAttribute("wall")) model.addAttribute("wall", WallCatalog.maps().get(0));
            }
            if (slug.equals("gear")) {
                model.addAttribute("gearPlayers", GearCatalog.players());
                model.addAttribute("gearSources", GearCatalog.sources());
                model.addAttribute("gearChecked", GearCatalog.checked());
            }
            var detailName = (String) model.getAttribute("heading");
            seo.applyToolBreadcrumb(model, slug, tool.title(), detailName, request);
            if (detailName == null) {
                seo.applyContentPage(model, request, tool.title() + " | 스타크래프트1", tool.description());
            }
        }
        return "tools";
    }

    @GetMapping("/tools/{slug:scout|calculators}/{topicId}")
    public String topic(@PathVariable String slug, @PathVariable String topicId, Model model,
                        HttpServletRequest request, HttpServletResponse response) throws IOException {
        var topic = ToolTopics.forTool(slug).stream().filter(t -> t.slug().equals(topicId)).findFirst().orElse(null);
        if (topic == null) {
            response.sendError(404);
            return null;
        }
        model.addAttribute("topic", topic);
        model.addAttribute("heading", topic.title());
        seo.applyContentPage(model, request, topic.title() + " | SC1Hub", topic.example());
        return tools(slug, model, request, response);
    }

    @GetMapping("/tools/gear/{playerId}")
    public String gear(@PathVariable String playerId, Model model, HttpServletRequest request,
                       HttpServletResponse response) throws IOException {
        var player = GearCatalog.players().stream().filter(p -> p.getSlug().equals(playerId)).findFirst().orElse(null);
        if (player == null) {
            response.sendError(404);
            return null;
        }
        model.addAttribute("gearPlayer", player);
        String title = player.name() + " 마우스·키보드 사용 기록";
        model.addAttribute("heading", title);
        seo.applyContentPage(model, request, title + " | 스타1 프로게이머 장비", player.note());
        return tools("gear", model, request, response);
    }

    @GetMapping("/tools/wall-in/{mapId}")
    public String map(@PathVariable String mapId, Model model, HttpServletRequest request,
                      HttpServletResponse response) throws IOException {
        var layout = WallCatalog.maps().stream().filter(item -> item.id().equals(mapId)).findFirst().orElse(null);
        if (layout == null) {
            response.sendError(404);
            return null;
        }
        model.addAttribute("wall", layout);
        String title = layout.name() + " 프로토스 심시티";
        model.addAttribute("heading", title);
        seo.applyContentPage(model, request, title + " | 저그전 위치별 입구막기",
                layout.name() + " 앞마당에서 포지·게이트·파일런과 질럿을 배치하는 방법을 시작 위치별 사진으로 비교하세요.");
        var photo = layout.photos().stream().filter(p -> p.at().equals(request.getParameter("at")))
                .findFirst().orElse(layout.photos().get(0));
        model.addAttribute("socialImage", UriComponentsBuilder.fromUriString(SeoUrlPolicy.CANONICAL_ORIGIN + photo.src())
                .build().encode().toUriString());
        model.addAttribute("socialImageAlt", title + " " + photo.at());
        return tools("wall-in", model, request, response);
    }
}
