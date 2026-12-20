<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<%@ taglib uri="jakarta.tags.core" prefix="c" %>
<!DOCTYPE html>
<html lang="ko">
<head>
    <title><c:out value="${pageTitle}"/></title>
    <%@include file="./include/head.jspf" %>
    <link rel="stylesheet" href="/css/skill-test.css?v=${applicationScope.assetVersion}">
</head>
<body>
<%@include file="./include/header.jspf" %>
<div class="section-inner">
    <div class="container">
        <main class="skill" id="skillTest">
            <section class="st-hero" id="stIntro">
                <div class="st-copy">
                    <div class="st-label">SC1HUB &nbsp; / &nbsp; SKILL TEST</div>
                    <h1>스타 실력 테스트</h1>
                    <p>내 종족으로 세 종족을 모두 상대해 보세요.</p>
                    <p class="st-invite" id="stInvite" role="status" hidden></p>
                    <fieldset class="st-races" id="stRaces">
                        <legend>주종족을 선택하세요</legend>
                        <div>
                            <label><input type="radio" name="race" value="t" required><span>테란</span></label>
                            <label><input type="radio" name="race" value="z" required><span>저그</span></label>
                            <label><input type="radio" name="race" value="p" required><span>프로토스</span></label>
                        </div>
                    </fieldset>
                    <button type="button" class="st-primary" id="stStart" disabled><span id="stStartLabel">테스트 시작</span> <span aria-hidden="true">→</span></button>
                    <noscript>테스트를 시작하려면 자바스크립트를 켜 주세요.</noscript>
                    <div class="st-meta">약 3분 &nbsp; · &nbsp; 퀴즈 9문제 &nbsp; · &nbsp; 실습 2개</div>
                    <button type="button" id="stWarmup" disabled>정찰·상성 연습 6문제</button>
                </div>
                <svg class="st-radar" viewBox="-210 -210 420 420" fill="none" aria-hidden="true">
                    <defs>
                        <radialGradient id="scope">
                            <stop stop-color="#1288ad" stop-opacity=".5"/>
                            <stop offset=".83" stop-color="#11446d" stop-opacity=".3"/>
                            <stop offset="1" stop-color="#12abec" stop-opacity=".18"/>
                        </radialGradient>
                        <linearGradient id="beam" x2="0" y2="1">
                            <stop stop-color="#4af4ff" stop-opacity="0"/>
                            <stop offset="1" stop-color="#4af4ff" stop-opacity=".44"/>
                        </linearGradient>
                        <linearGradient id="gold" x2=".3" y2="1">
                            <stop stop-color="#fff8c4"/><stop offset=".6" stop-color="#ffca59"/><stop offset="1" stop-color="#e47625"/>
                        </linearGradient>
                        <g id="stWing">
                            <path d="M-115 -40H-50L-34 -15H-87Z M-84 -6H-30L-17 15H-61Z M-58 24H-16L-5 48H-33Z" fill="url(#gold)"/>
                            <path d="M-115 -40L-67 -23H-39L-34 -15H-87Z M-84 -6L-43 8H-22L-17 15H-61Z M-58 24L-28 39H-9L-5 48H-33Z" fill="#bd6028"/>
                        </g>
                    </defs>
                    <g stroke="#56cdef">
                        <circle r="186" stroke-dasharray="1 9" stroke-width="7" opacity=".6"/>
                        <circle r="174" stroke-dasharray="90 12 8 12 40 60" stroke-width="3"/>
                        <circle r="164" fill="url(#scope)" stroke-opacity=".6"/>
                        <circle r="133" opacity=".45"/>
                        <circle r="101" stroke-dasharray="3 5" opacity=".8"/>
                        <path d="M-199 0H199M0 -199V199M-116 -116L116 116M-116 116L116 -116" opacity=".35"/>
                        <path d="M-180 -136V-180H-136M180 -136V-180H136M-180 136V180H-136M180 136V180H136" opacity=".6"/>
                    </g>
                    <g class="st-sweep">
                        <path d="M0 0L82 -142A164 164 0 0 1 164 0Z" fill="url(#beam)"/>
                        <path d="M0 0H164" stroke="#96fff4" stroke-width="2"/>
                    </g>
                    <g fill="#77fbff" stroke="#4dd6ff" stroke-opacity=".22" stroke-width="10">
                        <circle cx="-89" cy="-99" r="4"/><circle cx="123" cy="50" r="4"/>
                        <circle cx="80" cy="-74" r="3"/><circle cx="-48" cy="118" r="3"/>
                    </g>
                    <g class="st-wings">
                        <use href="#stWing"/><use href="#stWing" transform="scale(-1 1)"/>
                        <path d="M0 -83L55 -11L0 80L-55 -11Z" fill="#09213a" stroke="url(#gold)" stroke-width="6"/>
                        <path d="M0 -64L41 -10L0 59L-41 -10Z" fill="url(#gold)"/>
                        <path d="M0 -64V-10H-41Z" fill="#fff4bf"/>
                        <path d="M0 59L41 -10H0Z" fill="#c36526"/>
                        <path d="M0 -34L19 -9L0 25L-19 -9Z" fill="#102b43"/>
                    </g>
                </svg>
            </section>
            <section id="stStage" hidden></section>
            <section id="stPractice" aria-label="자율 연습" hidden></section>
            <p id="stNote">PC와 모바일에서 로그인 없이 참여할 수 있습니다. 결과는 SC1Hub 자체 기준이며 실제 래더 등급과 다릅니다.</p>
            <%@include file="./include/coupangDynamicAd.jspf" %>
        </main>
    </div>
</div>
<script src="/js/tools/calculation.js?v=${applicationScope.assetVersion}" defer></script>
<script src="/js/skill-test-core.js?v=${applicationScope.assetVersion}" defer></script>
<script type="module" src="/js/skill-test.js?v=${applicationScope.assetVersion}"></script>
<%@include file="./include/footer.jspf" %>
</body>
</html>
