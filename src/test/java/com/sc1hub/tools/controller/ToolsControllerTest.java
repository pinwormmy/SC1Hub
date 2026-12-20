package com.sc1hub.tools.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sc1hub.buildtimer.service.BuildTimerService;
import com.sc1hub.common.interceptor.CanonicalInterceptor;
import com.sc1hub.member.dto.MemberDTO;
import com.sc1hub.seo.SeoMetadataService;
import com.sc1hub.seo.SeoUrlPolicy;
import com.sc1hub.tools.ToolCatalog;
import com.sc1hub.tools.ToolTopics;
import com.sc1hub.tools.service.GearCatalog;
import com.sc1hub.tools.service.QuizService;
import com.sc1hub.tools.service.WallCatalog;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.servlet.view.InternalResourceViewResolver;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ToolsControllerTest {
    @Test
    void rendersOnlyCatalogRoutes() throws Exception {
        var json = new ObjectMapper();
        var mvc = MockMvcBuilders.standaloneSetup(new ToolsController(new SeoMetadataService(json), new BuildTimerService(json)))
                .setViewResolvers(new InternalResourceViewResolver("/WEB-INF/views/", ".jsp"))
                .addInterceptors(new CanonicalInterceptor(new SeoUrlPolicy())).build();
        mvc.perform(get("/tools")).andExpect(status().isOk()).andExpect(view().name("tools"));
        for (var player : GearCatalog.players()) {
            String path = "/tools/gear/" + player.getSlug();
            mvc.perform(get(path)).andExpect(status().isOk()).andExpect(view().name("tools"))
                    .andExpect(model().attribute("gearPlayer", player))
                    .andExpect(model().attribute("heading", containsString(player.name())))
                    .andExpect(model().attribute("breadcrumbDataJson", containsString(player.name())))
                    .andExpect(model().attribute("structuredDataJson", containsString("https://sc1hub.com" + path)));
        }
        mvc.perform(get("/tools/gear/unknown")).andExpect(status().isNotFound());
        for (var tool : ToolCatalog.TOOLS) {
            mvc.perform(get("/tools/" + tool.slug()))
                    .andExpect(status().isOk()).andExpect(view().name("tools"))
                    .andExpect(model().attribute("tool", tool))
                    .andExpect(model().attribute("breadcrumbDataJson", containsString(tool.title())))
                    .andExpect(model().attribute("localOnlyTool", tool.slug().equals("match-log") || tool.slug().equals("replay")))
                    .andExpect(model().attribute("structuredDataJson", containsString("https://sc1hub.com/tools/" + tool.slug())));
            for (var topic : ToolTopics.forTool(tool.slug())) {
                String path = "/tools/" + tool.slug() + "/" + topic.slug();
                mvc.perform(get(path)).andExpect(status().isOk())
                        .andExpect(model().attribute("topic", topic))
                        .andExpect(model().attribute("breadcrumbDataJson", containsString(topic.title())))
                        .andExpect(model().attribute("pageTitle", containsString(topic.title())))
                        .andExpect(model().attribute("structuredDataJson", containsString("https://sc1hub.com" + path)));
            }
        }
        for (var layout : WallCatalog.maps()) {
            String path = "/tools/wall-in/" + layout.id();
            mvc.perform(get(path)).andExpect(status().isOk())
                    .andExpect(model().attribute("wall", layout))
                    .andExpect(model().attribute("breadcrumbDataJson", containsString(layout.name())))
                    .andExpect(model().attribute("pageTitle", containsString(layout.name())))
                    .andExpect(model().attribute("structuredDataJson", containsString("https://sc1hub.com" + path)));
        }
        var photo = WallCatalog.maps().get(0).photos().get(2);
        mvc.perform(get("/tools/wall-in/fighting-spirit").param("at", photo.at()))
                .andExpect(model().attribute("socialImage", containsString(photo.src().split("&")[0])))
                .andExpect(model().attribute("socialImageAlt", containsString(photo.at())))
                .andExpect(model().attribute("structuredDataJson", containsString("https://sc1hub.com/tools/wall-in/fighting-spirit")));
        for (String invalid : new String[]{"missing", "wall-in/other", "calculators/pvt", "scout/cost", "gear/unknown"}) {
            mvc.perform(get("/tools/" + invalid)).andExpect(status().isNotFound());
        }
    }

    @Test
    void articleLinksUseOnlyRelevantCatalogPaths() {
        for (var match : ToolTopics.MATCHUPS) {
            String board = match.slug().charAt(0) + "vs" + match.slug().charAt(2) + "board";
            assertEquals("/tools/scout/" + match.slug(), ToolCatalog.forPost(board, 1).href());
        }
        assertEquals("/tools/wall-in", ToolCatalog.forPost("pvszboard", 5).href());
        assertEquals("/tools/wall-in#race=t", ToolCatalog.forPost("tvszboard", 6).href());
        assertEquals("/tools/gear", ToolCatalog.forPost("tipboard", 11).href());
        assertEquals("/tools/gear", ToolCatalog.forPost("tipboard", 94).href());
        assertEquals("/tools/wall-in", ToolCatalog.forPost("tipboard", 24).href());
        assertEquals("/tools/wall-in", ToolCatalog.forPost("tipboard", 25).href());
        assertEquals("/tools/replay", ToolCatalog.forPost("tipboard", 85).href());
        for (int postNum : new int[]{86, 89, 90, 91}) {
            assertEquals("/skill-test", ToolCatalog.forPost("tipboard", postNum).href());
        }
        assertEquals("/keyboard-test", ToolCatalog.forPost("tipboard", 92).href());
        assertEquals("/tools/calculators/workers", ToolCatalog.forPost("tipboard", 98).href());
        assertEquals("/tools/asl", ToolCatalog.forPost("tipboard", 99).href());
        assertNull(ToolCatalog.forPost("funboard", 99));
        assertNull(ToolCatalog.forPost("tipboard", 1));
        assertNull(ToolCatalog.forPost(null, 11));
    }

    @Test
    void cannotSubmitToRankingsWithoutMembership() throws Exception {
        var quiz = mock(QuizService.class);
        var mvc = MockMvcBuilders.standaloneSetup(new QuizController(quiz)).build();
        mvc.perform(post("/api/tools/quiz/answer").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ranked\":true,\"choice\":1,\"day\":\"2026-12-20\"}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/tools/quiz/check").contentType(MediaType.APPLICATION_JSON)
                        .content("{}")).andExpect(status().isBadRequest());
        var member = new MemberDTO();
        member.setId("tester");
        member.setGrade(1);
        for (String fields : new String[]{"\"choice\":1.9,\"ranked\":true", "\"choice\":-1,\"ranked\":true",
                "\"choice\":3,\"ranked\":\"true\"", "\"choice\":0", "\"choice\":2,\"ranked\":false"}) {
            mvc.perform(post("/api/tools/quiz/answer").contentType(MediaType.APPLICATION_JSON)
                            .sessionAttr("member", member).content("{\"day\":\"2026-12-20\"," + fields + "}"))
                    .andExpect(status().isBadRequest());
        }
        verifyNoInteractions(quiz);
    }
}
