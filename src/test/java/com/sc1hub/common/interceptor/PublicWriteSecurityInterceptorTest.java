package com.sc1hub.common.interceptor;

import com.sc1hub.chat.service.ChatModerationService;
import com.sc1hub.common.security.OffenderTracker;
import com.sc1hub.common.security.SecuritySwitches;
import com.sc1hub.common.security.WriteRateLimiter;
import com.sc1hub.member.dto.MemberDTO;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.pattern.PathPatternParser;

import java.net.URI;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup;

class PublicWriteSecurityInterceptorTest {
    private final ContentApiTokenAuthenticator auth = new ContentApiTokenAuthenticator("test-token");
    private final ChatModerationService moderation = mock(ChatModerationService.class);
    private final OffenderTracker tracker = mock(OffenderTracker.class);

    private PublicWriteSecurityInterceptor guard(boolean publicWrites, boolean guestWrites) {
        return new PublicWriteSecurityInterceptor(auth, new SecuritySwitches(publicWrites, guestWrites),
                new WriteRateLimiter(), moderation, tracker);
    }

    private MemberDTO member(String id, int grade) {
        MemberDTO member = new MemberDTO();
        member.setId(id);
        member.setGrade(grade);
        return member;
    }

    private MockHttpServletRequest memberRequest(String path, MemberDTO member) {
        MockHttpServletRequest request = sitePost(path);
        request.getSession().setAttribute("member", member);
        return request;
    }

    private MockHttpServletRequest sitePost(String path) {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", path);
        request.addHeader("Origin", "http://localhost");
        return request;
    }

    @Test
    void authenticationRequiresSiteOriginEvenBeforeLoginAndDoesNotSanctionTheBrowser() throws Exception {
        var guard = guard(true, true);
        for (String path : new String[]{"/submitLogin", "/submitSignUp", "/logout"}) {
            for (String origin : new String[]{null, "null", "https://outside.example",
                    "http://localhost:8082", "http://localhost/path", "http://user@localhost"}) {
                var request = new MockHttpServletRequest("POST", path);
                if (origin != null) {
                    request.addHeader("Origin", origin);
                    request.addHeader("Referer", "http://localhost/login");
                }
                var response = new MockHttpServletResponse();
                assertFalse(guard.preHandle(request, response, null), path);
                assertEquals(403, response.getStatus());
            }
        }
        var crossSite = memberRequest("/logout", member("user", 1));
        crossSite.addHeader("Sec-Fetch-Site", "cross-site");
        assertFalse(guard.preHandle(crossSite, new MockHttpServletResponse(), null));
        verifyNoInteractions(tracker, moderation);
    }

    @Test
    void guestSessionWritesAlsoRequireOrigin() throws Exception {
        var request = new MockHttpServletRequest("POST", "/boards/funboard/submitModifyPost");
        request.getSession();
        var response = new MockHttpServletResponse();
        assertFalse(guard(true, true).preHandle(request, response, null));
        assertEquals(403, response.getStatus());
        verifyNoInteractions(tracker, moderation);
    }

    @Test
    void authenticationAcceptsMatchingProxyOriginOrRefererAndLogoutIgnoresRestrictions() throws Exception {
        var guard = guard(false, false);
        var logout = memberRequest("/logout", member("restricted", 1));
        assertTrue(guard.preHandle(logout, new MockHttpServletResponse(), null));
        verifyNoInteractions(moderation);

        var proxied = new MockHttpServletRequest("POST", "/submitLogin");
        proxied.setServerName("sc1hub.com");
        proxied.setServerPort(8645);
        proxied.addHeader("X-Forwarded-Proto", "https");
        proxied.addHeader("Origin", "https://sc1hub.com");
        assertTrue(guard.preHandle(proxied, new MockHttpServletResponse(), null));
        var legacy = new MockHttpServletRequest("POST", "/submitLogin");
        legacy.addHeader("Referer", "http://localhost/login?next=home");
        assertTrue(guard.preHandle(legacy, new MockHttpServletResponse(), null));
    }

    @Test
    void containmentBlocksGuestAndMemberWritesButKeepsReadsAndLogin() throws Exception {
        var guard = guard(false, false);
        for (String path : new String[]{"/api/chat/messages", "/api/build-timer/feedback",
                "/api/tools/quiz/answer", "/api/tools/asl/predict/1", "/api/tools/asl/poll",
                "/boards/funboard/submitPost", "/boards/tipboard/addComment", "/imageUpload",
                "/submitSignUp", "/submitModifyMyInfo"}) {
            var request = sitePost(path);
            var response = new MockHttpServletResponse();
            assertFalse(guard.preHandle(request, response, null), path);
            assertEquals(503, response.getStatus());
            request.getSession().setAttribute("member", member("m", 1));
            assertFalse(guard.preHandle(request, new MockHttpServletResponse(), null));
        }
        for (String path : new String[]{"/", "/api/chat/messages", "/boards/funboard/readPost"}) {
            assertTrue(guard.preHandle(new MockHttpServletRequest("GET", path), new MockHttpServletResponse(), null));
        }
        assertTrue(guard.preHandle(sitePost("/submitLogin"), new MockHttpServletResponse(), null));
        assertTrue(guard.preHandle(sitePost("/api/tools/quiz/check"), new MockHttpServletResponse(), null));
        assertTrue(guard.preHandle(new MockHttpServletRequest("POST", "/boards/funboard/showCommentList"), new MockHttpServletResponse(), null));
    }

    @Test
    void rejectsCrossOriginAdminRequestsAndMissingOriginSessionRequests() throws Exception {
        var guard = guard(false, false);
        var request = new MockHttpServletRequest("POST", "/submitModifyMemberByAdmin");
        request.getSession().setAttribute("member", member("admin", 3));
        assertFalse(guard.preHandle(request, new MockHttpServletResponse(), null));
        request.addHeader("Origin", "https://evil.example");
        assertFalse(guard.preHandle(request, new MockHttpServletResponse(), null));
        request.removeHeader("Origin");
        request.addHeader("Origin", "http://localhost");
        assertTrue(guard.preHandle(request, new MockHttpServletResponse(), null));
    }

    @Test
    void permitsAuthenticatedIncidentMaintenanceApi() throws Exception {
        var guard = guard(false, false);
        var request = new MockHttpServletRequest("DELETE", "/api/admin/chat/messages/1");
        request.addHeader("Authorization", "Bearer test-token");
        assertTrue(guard.preHandle(request, new MockHttpServletResponse(), null));
    }

    @Test
    void limitsMembersAcrossChangingSessionsAndSpoofedIpHeaders() throws Exception {
        var guard = guard(true, false);
        for (int i = 0; i < 11; i++) {
            var request = memberRequest("/api/chat/messages", member("same-member", 1));
            request.setRemoteAddr("192.0.2.1");
            request.addHeader("X-Forwarded-For", "192.0.2." + i);
            var response = new MockHttpServletResponse();
            assertEquals(i < 10, guard.preHandle(request, response, null));
            if (i == 10) assertEquals(429, response.getStatus());
        }
    }

    @Test
    void containmentUsesActualMappedRouteForMatrixParametersAndEncodedPaths() throws Exception {
        var guard = guard(false, false);
        var mvc = standaloneSetup(new ContainmentProbeController())
                .setPatternParser(new PathPatternParser())
                .addInterceptors(guard)
                .build();
        for (String path : new String[]{"/api/chat;probe=1/messages", "/%61pi/chat/messages",
                "/submitSignUp;probe=1", "/submitSign%55p", "/imageUpload;probe=1",
                "/boards;probe=1/funboard/submitPost", "/%62oards/funboard/submitPost"}) {
            mvc.perform(post(URI.create(path)).header("Origin", "http://localhost")).andExpect(status().isServiceUnavailable());
        }
    }

    @Test
    void guestsMustLogInUnlessGuestWritesAreSwitchedOn() throws Exception {
        var response = new MockHttpServletResponse();
        assertFalse(guard(true, false).preHandle(new MockHttpServletRequest("POST", "/api/chat/messages"), response, null));
        assertEquals(401, response.getStatus());

        assertTrue(guard(true, true).preHandle(new MockHttpServletRequest("POST", "/api/chat/messages"),
                new MockHttpServletResponse(), null));
        // 가입은 비회원 쓰기 스위치와 무관하게 허용된다.
        assertTrue(guard(true, false).preHandle(sitePost("/submitSignUp"),
                new MockHttpServletResponse(), null));
    }

    @Test
    void plainHttpWritesAndLoginsAreRefused() throws Exception {
        var guard = guard(true, false);
        var write = memberRequest("/boards/funboard/submitPost", member("m", 1));
        write.addHeader("X-Real-IP", "203.0.113.9");
        var response = new MockHttpServletResponse();
        assertFalse(guard.preHandle(write, response, null));
        assertEquals(403, response.getStatus());

        var login = sitePost("/submitLogin");
        login.addHeader("X-Real-IP", "203.0.113.9");
        assertFalse(guard.preHandle(login, new MockHttpServletResponse(), null));
    }

    @Test
    void sanctionedMembersAndAddressesAreRefusedEverywhere() throws Exception {
        when(moderation.checkRestricted(eq("banned"), isNull())).thenReturn("이용이 제한되었습니다.");
        when(moderation.checkRestricted(isNull(), eq("203.0.113.9"))).thenReturn("이용이 제한되었습니다.");
        var guard = guard(true, false);

        var mutedWrite = memberRequest("/boards/funboard/addComment", member("banned", 1));
        var response = new MockHttpServletResponse();
        assertFalse(guard.preHandle(mutedWrite, response, null));
        assertEquals(403, response.getStatus());

        var blockedSignup = sitePost("/submitSignUp");
        blockedSignup.addHeader("X-Forwarded-For", "203.0.113.9");
        assertFalse(guard.preHandle(blockedSignup, new MockHttpServletResponse(), null));

        var blockedLogin = sitePost("/submitLogin");
        blockedLogin.addHeader("X-Forwarded-For", "203.0.113.9");
        assertFalse(guard.preHandle(blockedLogin, new MockHttpServletResponse(), null));
    }

    @Test
    void newAccountsGetTighterPostLimits() throws Exception {
        var guard = guard(true, false);
        MemberDTO fresh = member("fresh", 1);
        fresh.setRegDate(new Date());
        for (int i = 0; i < PublicWriteSecurityInterceptor.NEW_MEMBER_POSTS_PER_10_MINUTES; i++) {
            assertTrue(guard.preHandle(memberRequest("/boards/funboard/submitPost", fresh), new MockHttpServletResponse(), null));
        }
        var response = new MockHttpServletResponse();
        assertFalse(guard.preHandle(memberRequest("/boards/funboard/submitPost", fresh), response, null));
        assertEquals(429, response.getStatus());
    }

    @Test
    void guestsGetTighterPerAddressPostCommentAndUploadTiers() throws Exception {
        var guard = guard(true, true);
        String[][] tiers = {
                {"/boards/funboard/submitPost", String.valueOf(PublicWriteSecurityInterceptor.GUEST_POSTS_PER_IP_PER_10_MINUTES)},
                {"/boards/funboard/addComment", String.valueOf(PublicWriteSecurityInterceptor.GUEST_COMMENTS_PER_IP_PER_10_MINUTES)},
                {"/imageUpload", String.valueOf(PublicWriteSecurityInterceptor.GUEST_UPLOADS_PER_IP_PER_10_MINUTES)}};
        int address = 20;
        for (String[] tier : tiers) {
            String ip = "203.0.113." + (address++);
            for (int i = 0; i < Integer.parseInt(tier[1]); i++) {
                var request = new MockHttpServletRequest("POST", tier[0]);
                request.addHeader("X-Forwarded-For", ip);
                assertTrue(guard.preHandle(request, new MockHttpServletResponse(), null), tier[0] + " #" + i);
            }
            var request = new MockHttpServletRequest("POST", tier[0]);
            request.addHeader("X-Forwarded-For", ip);
            var response = new MockHttpServletResponse();
            assertFalse(guard.preHandle(request, response, null), tier[0]);
            assertEquals(429, response.getStatus());
        }
        // 채팅은 게시글 한도의 영향을 받지 않는다(분당 한도만).
        var chat = new MockHttpServletRequest("POST", "/api/chat/messages");
        chat.addHeader("X-Forwarded-For", "203.0.113.20");
        assertTrue(guard.preHandle(chat, new MockHttpServletResponse(), null));
    }

    @Test
    void signupIsRateLimitedPerClientAddress() throws Exception {
        var guard = guard(true, false);
        for (int i = 0; i < PublicWriteSecurityInterceptor.SIGNUPS_PER_IP_PER_HOUR; i++) {
            var request = sitePost("/submitSignUp");
            request.addHeader("X-Forwarded-For", "203.0.113.7");
            assertTrue(guard.preHandle(request, new MockHttpServletResponse(), null));
        }
        var request = sitePost("/submitSignUp");
        request.addHeader("X-Forwarded-For", "203.0.113.7");
        var response = new MockHttpServletResponse();
        assertFalse(guard.preHandle(request, response, null));
        assertEquals(429, response.getStatus());
    }

    @Test
    void buildTimerFeedbackRequiresGuestWriteSwitchAndRespectsRateLimit() throws Exception {
        MockHttpServletResponse disabledGuest = new MockHttpServletResponse();
        assertFalse(guard(true, false).preHandle(
                new MockHttpServletRequest("POST", "/api/build-timer/feedback"), disabledGuest, null));
        assertEquals(401, disabledGuest.getStatus());

        var guard = guard(true, true);
        for (int i = 0; i < PublicWriteSecurityInterceptor.GUEST_FEEDBACK_PER_IP_PER_10_MINUTES; i++) {
            var request = new MockHttpServletRequest("POST", "/api/build-timer/feedback");
            request.addHeader("X-Forwarded-For", "203.0.113.45");
            assertTrue(guard.preHandle(request, new MockHttpServletResponse(), null));
        }
        var overLimit = new MockHttpServletRequest("POST", "/api/build-timer/feedback");
        overLimit.addHeader("X-Forwarded-For", "203.0.113.45");
        var limitResponse = new MockHttpServletResponse();
        assertFalse(guard.preHandle(overLimit, limitResponse, null));
        assertEquals(429, limitResponse.getStatus());
    }

    @RestController
    static class ContainmentProbeController {
        @PostMapping({"/api/chat/messages", "/api/build-timer/feedback", "/submitSignUp", "/imageUpload", "/boards/{boardTitle}/submitPost"})
        String write() {
            throw new AssertionError("A contained write must not reach its controller");
        }
    }
}
