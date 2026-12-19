package com.sc1hub;

import com.sc1hub.buildtimer.controller.BuildTimerFeedbackAdminController;
import com.sc1hub.buildtimer.controller.BuildTimerFeedbackController;
import com.sc1hub.member.dto.MemberDTO;
import com.sc1hub.member.mapper.MemberMapper;
import com.sc1hub.member.service.MemberSessionRegistry;
import org.apache.ibatis.session.SqlSessionFactory;
import org.junit.jupiter.api.Test;
import org.mybatis.spring.boot.autoconfigure.MybatisProperties;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.core.env.Environment;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:sc1hub;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.task.scheduling.enabled=false",
        "path.upload.ck=/tmp/sc1hub-platform-test/upload",
        "path.upload.img=/tmp/sc1hub-platform-test/upload",
        "mail.smtp.port=2525",
        "mail.smtp.socketFactory.port=2525",
        "mail.smtp.auth=false",
        "mail.smtp.starttls.enable=false",
        "mail.smtp.starttls.required=false",
        "mail.smtp.socketFactory.fallback=true",
        "AdminMail.id=test@example.com",
        "AdminMail.password=unused",
        "sc1hub.assistant.enabled=false",
        "sc1hub.assistant.bot.enabled=false",
        "sc1hub.assistant.bot.autoPublishEnabled=false",
        "sc1hub.assistant.rag.enabled=false",
        "sc1hub.chat.enabled=false",
        "sc1hub.security.legacy-password-migration-enabled=false"
})
@ActiveProfiles("test")
@AutoConfigureMockMvc
class PlatformContextIntegrationTest {

    private static final String MEMBER_TABLE = "create table if not exists member (id varchar(20) primary key, "
            + "pw varchar(100), nickname varchar(50), realname varchar(30), email varchar(100), phone varchar(50), "
            + "grade int, reg_date timestamp)";

    @Autowired
    private ApplicationContext applicationContext;

    @Autowired
    private SqlSessionFactory sqlSessionFactory;

    @Autowired
    private MybatisProperties mybatisProperties;

    @Autowired
    private Environment environment;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private MemberMapper memberMapper;

    @Autowired
    private MemberSessionRegistry sessionRegistry;

    @Test
    @Transactional
    @Sql(statements = {MEMBER_TABLE,
            "insert into member (id, pw, nickname, grade) values ('profiletest', 'original', 'tester', 1)"
    })
    void onlyAuthenticationReadsCredentialsAndAStaleUpgradeCannotOverwriteThem() {
        MemberDTO profile = memberMapper.getMemberInfo("profiletest");
        assertEquals("tester", profile.getNickName());
        assertNull(profile.getPw());
        assertEquals("original", memberMapper.getMemberForAuthentication("profiletest").getPw());
        assertEquals(1, memberMapper.updatePasswordIfUnchanged("profiletest", "original", "changed"));
        assertEquals(0, memberMapper.updatePasswordIfUnchanged("profiletest", "original", "stale"));
        assertEquals("changed", memberMapper.getMemberForAuthentication("profiletest").getPw());
    }

    @Test
    @Transactional
    @Sql(statements = {MEMBER_TABLE,
            "insert into member (id, pw, nickname, grade) values ('sessiontest', 'old-password', 'tester', 1)"
    })
    void loginAndPasswordChangeIssueFreshSessionsAndRevokeOtherDevices() throws Exception {
        MockHttpSession guest = new MockHttpSession();
        guest.setAttribute("pageBeforeLogin", "/boards/tipboard");
        MockHttpSession otherDevice = new MockHttpSession();
        sessionRegistry.register("sessiontest", otherDevice);

        MvcResult login = mockMvc.perform(post("/submitLogin").session(guest)
                        .header("Origin", "http://localhost")
                        .param("id", "sessiontest").param("pw", "old-password"))
                .andExpect(redirectedUrl("/boards/tipboard")).andReturn();
        MockHttpSession first = (MockHttpSession) login.getRequest().getSession(false);
        assertTrue(guest.isInvalid());
        assertFalse(otherDevice.isInvalid());
        assertNotNull(first);
        assertNull(((MemberDTO) first.getAttribute("member")).getPw());

        MvcResult change = mockMvc.perform(post("/submitModifyMyInfo").session(first)
                        .header("Origin", "http://localhost").param("nickName", "tester")
                        .param("currentPw", "old-password").param("pw", "new-password"))
                .andExpect(redirectedUrl("/myPage")).andReturn();
        assertTrue(first.isInvalid());
        assertTrue(otherDevice.isInvalid());
        MockHttpSession refreshed = (MockHttpSession) change.getRequest().getSession(false);
        assertNotNull(refreshed);
        assertEquals("sessiontest", ((MemberDTO) refreshed.getAttribute("member")).getId());
        sessionRegistry.invalidateMember("sessiontest");
        assertTrue(refreshed.isInvalid());
    }

    @Test
    void logoutRequiresASameOriginPostAndNeverCachesTheResponse() throws Exception {
        MockHttpSession session = new MockHttpSession();
        MemberDTO member = new MemberDTO();
        member.setId("tester");
        session.setAttribute("member", member);
        mockMvc.perform(get("/logout").session(session)).andExpect(status().isMethodNotAllowed());
        mockMvc.perform(post("/logout").session(session)).andExpect(status().isForbidden());
        mockMvc.perform(post("/logout").session(session).header("Origin", "https://outside.example"))
                .andExpect(status().isForbidden());
        assertFalse(session.isInvalid());

        mockMvc.perform(post("/logout").session(session).header("Origin", "http://localhost"))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string("Cache-Control", "no-store"));
        assertTrue(session.isInvalid());
    }

    @Test
    void applicationContextStartsOnTheUpgradedPlatform() {
        assertNotNull(applicationContext.getBean(SC1HubApplication.class));
        assertEquals("classpath*:/mapper/*.xml", environment.getProperty("mybatis.mapper-locations"));
        assertNotNull(mybatisProperties.getMapperLocations(),
                "MyBatis mapper-locations must be bound from application.properties");
        assertEquals("classpath*:/mapper/*.xml", mybatisProperties.getMapperLocations()[0]);
        assertTrue(mybatisProperties.resolveMapperLocations().length > 0,
                "MyBatis mapper resources must resolve from the configured classpath pattern");
        assertTrue(sqlSessionFactory.getConfiguration().hasStatement(
                "com.sc1hub.chat.mapper.ChatMapper.selectMaxId", false));
        assertTrue(sqlSessionFactory.getConfiguration().hasStatement(
                "com.sc1hub.buildtimer.mapper.BuildTimerFeedbackMapper.insertFeedback", false));
        assertNotNull(applicationContext.getBean(BuildTimerFeedbackController.class));
        assertNotNull(applicationContext.getBean(BuildTimerFeedbackAdminController.class));
    }

    @Test
    void faviconIsServedWithCacheControlAndMissingStaticReturns404() throws Exception {
        MvcResult favicon = mockMvc.perform(get("/favicon.ico"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("max-age=2592000")))
                .andReturn();
        assertTrue(favicon.getResponse().getContentAsByteArray().length > 0);

        mockMvc.perform(get("/definitely-missing-static-path-test"))
                .andExpect(status().isNotFound())
                .andExpect(header().string("X-Robots-Tag", "noindex,nofollow,noarchive"));
    }
}
