package com.sc1hub.tools.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sc1hub.common.interceptor.CanonicalInterceptor;
import com.sc1hub.seo.SeoMetadataService;
import com.sc1hub.seo.SeoUrlPolicy;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.model;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.view;

class SkillTestControllerTest {

    @Test
    void servesSkillTestWithCanonicalMetadata() throws Exception {
        SkillTestController controller = new SkillTestController(new SeoMetadataService(new ObjectMapper()));
        MockMvcBuilders.standaloneSetup(controller)
                .addInterceptors(new CanonicalInterceptor(new SeoUrlPolicy()))
                .build()
                .perform(get("/skill-test"))
                .andExpect(status().isOk())
                .andExpect(view().name("skillTest"))
                .andExpect(model().attribute("pageTitle", containsString("스타 실력 테스트")))
                .andExpect(model().attribute("metaDescription", containsString("테란·저그·프로토스 중 주종족")))
                .andExpect(model().attributeExists("socialImage"))
                .andExpect(model().attribute("structuredDataJson", containsString("https://sc1hub.com/skill-test")));
    }
}
