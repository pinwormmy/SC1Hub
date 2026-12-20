<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<%@ taglib uri="jakarta.tags.core" prefix="c" %>
<!DOCTYPE html>
<html lang="ko">
<head>
    <title><c:out value="${pageTitle}"/></title>
    <%@include file="./include/head.jspf" %>
    <link rel="stylesheet" href="/css/tools.css?v=${applicationScope.assetVersion}">
</head>
<body>
<%@include file="./include/header.jspf" %>
<div class="section-inner">
    <div class="container">
        <main class="lab" id="scTools" data-version="${applicationScope.assetVersion}" data-member="${not empty member and member.grade ge 1}"
              data-admin="${not empty member and member.grade eq 3}" data-tool-id="${tool.slug}" data-topic="${topic.slug}" data-example="${topic.selection}">
            <c:choose>
                <c:when test="${empty tool}">
                    <div class="lab-banner">
                        <span>SC1HUB &nbsp; / &nbsp; TRAINING</span>
                        <h1>스타1 도구 모음</h1>
                        <p>시작 전엔 빌드를 고르고, 한 판 끝나면 패인을 짚어보세요.</p>
                        <a class="lab-primary" href="/tools/daily-quiz">오늘의 퀴즈 풀기 →</a>
                    </div>
                    <nav class="lab-directory" aria-label="스타 도구 전체">
                        <c:forEach var="item" items="${tools}">
                            <a href="/tools/${item.slug}"><small>${item.category}</small><strong>${item.title}</strong><span>${item.description}</span></a>
                        </c:forEach>
                        <a href="/skill-test"><small>실력 진단</small><strong>스타 실력 테스트</strong><span>주종족을 고르고 종족전별 퀴즈와 컨트롤 실습에 도전하세요.</span></a>
                        <a href="/build-timer"><small>연습</small><strong>빌드 타이머</strong><span>인구수에 맞춰 다음 단계를 확인하고 실전처럼 연습하세요.</span></a>
                        <a href="/keyboard-test"><small>장비 점검</small><strong>키보드 테스트</strong><span>부대 지정과 생산 키의 동시 입력을 확인하세요.</span></a>
                    </nav>
                </c:when>
                <c:otherwise>
                    <div class="lab-intro">
                        <a href="/tools">← 도구 모음</a>
                        <h1><c:out value="${empty heading ? tool.title : heading}"/></h1>
                        <c:if test="${empty gearPlayer}">
                            <p><c:out value="${not empty topic ? topic.example : tool.description}"/></p>
                        </c:if>
                        <c:if test="${not empty topic}">
                            <div class="lab-row"><a href="${topic.guide}">예시 공략 보기 ↗</a>
                                <c:if test="${tool.slug eq 'scout'}"><button id="loadExample" type="button">이 단서로 판독해 보기</button></c:if>
                            </div>
                        </c:if>
                    </div>
                    <div id="labApp" class="lab-panel">
                        <c:choose>
                            <c:when test="${tool.slug eq 'wall-in'}"><%@include file="./include/toolWalls.jspf" %></c:when>
                            <c:when test="${tool.slug eq 'gear'}"><%@include file="./include/toolGear.jspf" %></c:when>
                            <c:otherwise>
                                <noscript>도구를 사용하려면 자바스크립트를 켜 주세요.</noscript>
                                <p id="labLoading" role="status">도구를 불러오는 중입니다.</p>
                            </c:otherwise>
                        </c:choose>
                    </div>
                    <c:if test="${not empty topics}">
                        <nav class="lab-links" aria-label="${tool.title} 세부 항목">
                            <h2>${tool.slug eq 'scout' ? '종족전별 정찰 예시' : '계산기별 사용 예시'}</h2>
                            <div class="lab-grid">
                                <c:forEach var="route" items="${topics}">
                                    <a href="/tools/${tool.slug}/${route.slug}">${route.title}</a>
                                </c:forEach>
                            </div>
                        </nav>
                    </c:if>
                    <details class="lab-links">
                        <summary>다른 도구 둘러보기</summary>
                        <nav aria-label="관련 도구">
                            <c:forEach var="item" items="${tools}">
                                <c:if test="${item.slug ne tool.slug}"><a href="/tools/${item.slug}">${item.title}</a></c:if>
                            </c:forEach>
                            <a href="/skill-test">스타 실력 테스트</a><a href="/build-timer">빌드 타이머</a>
                        </nav>
                    </details>
                    <script type="application/json" id="labBuilds"><c:out value="${empty buildsJson ? '[]' : buildsJson}" escapeXml="false"/></script>
                    <script src="/js/tools/common.js?v=${applicationScope.assetVersion}" defer></script>
                    <c:if test="${tool.slug eq 'daily-quiz'}">
                        <script src="/js/tools/quiz-card.js?v=${applicationScope.assetVersion}" defer></script>
                    </c:if>
                    <c:if test="${tool.slug eq 'replay'}">
                        <script src="/js/tools/replay-analysis.js?v=${applicationScope.assetVersion}" defer></script>
                    </c:if>
                    <c:if test="${tool.slug eq 'gear'}">
                        <script src="/js/tools/gear-model.js?v=${applicationScope.assetVersion}" defer></script>
                    </c:if>
                    <c:if test="${tool.slug eq 'calculators'}">
                        <script src="/js/tools/calculation.js?v=${applicationScope.assetVersion}" defer></script>
                    </c:if>
                    <c:if test="${tool.slug eq 'challenge'}">
                        <script src="/js/tools/practice.js?v=${applicationScope.assetVersion}" defer></script>
                    </c:if>
                    <script src="/js/tools/${tool.slug}.js?v=${applicationScope.assetVersion}" defer></script>
                </c:otherwise>
            </c:choose>
            <c:if test="${localOnlyTool ne true}">
                <%@include file="./include/coupangDynamicAd.jspf" %>
            </c:if>
        </main>
    </div>
</div>
<%@include file="./include/footer.jspf" %>
</body>
</html>
