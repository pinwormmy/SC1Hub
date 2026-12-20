package com.sc1hub;

import com.sc1hub.buildtimer.controller.BuildTimerFeedbackAdminController;
import com.sc1hub.buildtimer.controller.BuildTimerFeedbackController;
import com.sc1hub.member.dto.MemberDTO;
import com.sc1hub.member.mapper.MemberMapper;
import com.sc1hub.member.service.MemberSessionRegistry;
import com.sc1hub.tools.service.QuizService;
import com.sc1hub.tools.service.AslService;
import org.springframework.jdbc.core.JdbcTemplate;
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
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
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

    @Autowired
    private QuizService quizService;

    @Autowired
    private AslService asl;

    @Autowired
    private javax.sql.DataSource dataSource;

    @Test
    void aslScheduleAndResultsRequireAnAdministrator() throws Exception {
        var member = new MemberDTO();
        member.setId("regular");
        member.setGrade(1);
        for (String suffix : new String[]{"", "/1/result", "/1/cancel"}) {
            String path = "/api/admin/tools/asl/fixtures" + suffix;
            mockMvc.perform(post(path).header("Origin", "http://localhost")).andExpect(status().isForbidden());
            mockMvc.perform(post(path).header("Origin", "http://localhost").sessionAttr("member", member))
                    .andExpect(status().isForbidden());
        }
    }

    @Test
    @Transactional
    @Sql(statements = {MEMBER_TABLE})
    @Sql("/sql/20261219_create_tool_results.sql")
    void aslScoresOnlyFinishedGamesAndNeverExposesAnotherMembersVote() {
        var jdbc = new JdbcTemplate(dataSource);
        jdbc.update("insert into member (id,nickname,grade) values ('picker','one',1),('picker2','two',1)");
        var poll = new AslService.Poll("t", "유영진");
        asl.vote("picker", new AslService.Poll("p", "도재욱"));
        asl.vote("picker", poll);
        var mine = asl.overview("picker");
        assertEquals(poll, mine.myPoll());
        assertEquals(1, mine.races().size());
        assertEquals("t", mine.races().get(0).getLabel());
        assertEquals(1, mine.popularity().get(0).getVotes());
        assertNull(asl.overview(null).myPoll());
        var closing = mine.now().plusDays(1).withSecond(0).withNano(0);
        asl.schedule(new AslService.Fixture("연습", "가", "나", 5, closing, "https://ch.sooplive.co.kr/afstar1"));
        long id = asl.overview(null).fixtures().get(0).getId();
        asl.predict("picker", id, "0-3");
        asl.predict("picker", id, "3-1");
        asl.predict("picker2", id, "3-0");
        var before = asl.overview("picker");
        assertEquals(2, before.scores().size());
        assertEquals(1, before.fixtures().get(0).getScoreB());
        assertNull(asl.overview(null).fixtures().get(0).getScoreA());
        assertTrue(before.leaders().isEmpty());
        jdbc.update("update asl_fixture set close_at = ? where id = ?", closing.minusDays(2), id);
        asl.recordResult(id, "3-1");
        var ranked = asl.overview(null).leaders();
        assertEquals(2, ranked.size());
        assertEquals("one", ranked.get(0).getNickname());
        assertEquals(1, ranked.get(0).getExact());
        assertEquals(0, ranked.get(1).getExact());
        assertEquals(1, ranked.get(1).getCorrect());
        asl.recordResult(id, "2-3");
        assertEquals(0, asl.overview(null).leaders().get(0).getCorrect());
        asl.cancel(id);
        assertTrue(asl.overview(null).leaders().isEmpty());
        memberMapper.deleteMember("picker");
        assertTrue(asl.overview(null).races().isEmpty());
        assertThrows(IllegalArgumentException.class, () -> asl.predict("picker2", id, "3-0"));
    }

    @Test
    void pastQuizPracticeDoesNotExposeSolutionsOrAcceptRankedOrOutOfWindowChecks() throws Exception {
        var today = quizService.today(null).day();
        var yesterday = today.minusDays(1);
        mockMvc.perform(get("/api/tools/quiz/practice")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(7))
                .andExpect(jsonPath("$[0].day").value(yesterday.toString()))
                .andExpect(jsonPath("$[6].day").value(today.minusDays(7).toString()))
                .andExpect(jsonPath("$[0].played").doesNotExist())
                .andExpect(jsonPath("$[0].correct").doesNotExist())
                .andExpect(jsonPath("$[0].example").doesNotExist())
                .andExpect(jsonPath("$[0].explanation").doesNotExist());
        String path = "/api/tools/quiz/practice/check";
        String body = "{\"day\":\"%s\",\"choice\":%s,\"ranked\":%s}";
        mockMvc.perform(post(path).header("Origin", "http://localhost").contentType("application/json")
                        .content(body.formatted(yesterday, 1, false)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.points").value(0))
                .andExpect(jsonPath("$.ranked").value(false)).andExpect(jsonPath("$.guide").isString());
        for (var invalid : java.util.List.of(body.formatted(yesterday, 1, true), body.formatted(today, 0, false),
                body.formatted(today.minusDays(8), 1, false), body.formatted(yesterday, "0.5", false))) {
            mockMvc.perform(post(path).header("Origin", "http://localhost").contentType("application/json").content(invalid))
                    .andExpect(status().isBadRequest());
        }
    }

    @Test
    @Transactional
    @Sql(statements = {MEMBER_TABLE, "insert into member (id, nickname, grade) values ('quizapi','apiplayer',1)"})
    @Sql("/sql/20261219_create_tool_results.sql")
    void quizShowsGuideOnlyAfterAnswerAndReturnsItForTheSameAccount() throws Exception {
        var today = quizService.today(null);
        var result = quizService.check(today.day(), 1);
        var member = new MemberDTO();
        member.setId("quizapi");
        member.setGrade(1);
        mockMvc.perform(get("/api/tools/quiz")).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(jsonPath("$.correct").doesNotExist()).andExpect(jsonPath("$.guide").doesNotExist());
        String body = "{\"day\":\"" + today.day() + "\",\"choice\":1,\"ranked\":%s}";
        mockMvc.perform(post("/api/tools/quiz/check").header("Origin", "http://localhost")
                        .contentType("application/json").content(body.formatted(false)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.guide").value(result.guide()))
                .andExpect(jsonPath("$.ranked").value(false));
        mockMvc.perform(post("/api/tools/quiz/answer").header("Origin", "http://localhost")
                        .sessionAttr("member", member).contentType("application/json").content(body.formatted(true)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.guide").value(result.guide()))
                .andExpect(jsonPath("$.ranked").value(true));
        mockMvc.perform(get("/api/tools/quiz").sessionAttr("member", member))
                .andExpect(status().isOk()).andExpect(jsonPath("$.played.guide").value(result.guide()));
        mockMvc.perform(get("/api/tools/quiz")).andExpect(status().isOk()).andExpect(jsonPath("$.played").doesNotExist());
    }

    @Test
    @Transactional
    @Sql(statements = {MEMBER_TABLE, "insert into member (id, pw, nickname, grade) values ('quiztest', 'unused', 'quizrank', 1)"})
    @Sql("/sql/20261219_create_tool_results.sql")
    void rankedQuizKeepsFirstAnswerAndRemovesItOnAccountDeletion() {
        var today = quizService.today("quiztest");
        int correct = quizService.check(today.day(), 0).correct();
        var first = quizService.answer("quiztest", today.day(), correct);
        assertEquals(10, first.points());
        assertEquals(first, quizService.answer("quiztest", today.day(), (correct + 1) % 4));
        assertEquals(first, quizService.today("quiztest").played());
        var rank = quizService.leaders().stream().filter(r -> "quizrank".equals(r.getNickname())).findFirst().orElseThrow();
        assertEquals(1, rank.getAttempts());
        assertEquals(10, rank.getPoints());
        memberMapper.deleteMember("quiztest");
        assertNull(quizService.today("quiztest").played());
    }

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
