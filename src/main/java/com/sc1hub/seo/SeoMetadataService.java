package com.sc1hub.seo;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sc1hub.board.dto.BoardDTO;
import com.sc1hub.common.dto.PageDTO;
import lombok.extern.slf4j.Slf4j;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Element;

import org.springframework.stereotype.Service;
import org.springframework.ui.Model;
import org.springframework.util.StringUtils;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@Slf4j
@Service
public class SeoMetadataService {

    public static final String DEFAULT_SOCIAL_IMAGE =
            SeoUrlPolicy.CANONICAL_ORIGIN + "/images/home-wallpaper-dark.jpg";
    private static final String SITE_NAME = "SC1Hub";
    private static final String SITE_DESCRIPTION =
            "스타크래프트1 빌드오더, 종족별 운영법과 실전 전략을 공유하는 공략 커뮤니티";
    private static final int META_DESCRIPTION_MAX_LENGTH = 160;
    private static final int TITLE_MAX_LENGTH = 70;
    private static final Pattern WHITESPACE = Pattern.compile("\\s+");
    private static final DateTimeFormatter ARTICLE_DATE_FORMAT = DateTimeFormatter.ISO_OFFSET_DATE_TIME;

    private final ObjectMapper objectMapper;

    public SeoMetadataService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public void applyHome(Model model, HttpServletRequest request) {
        String title = "SC1Hub - 스타크래프트1 빌드·전략 커뮤니티";
        String canonical = canonicalFrom(request);
        applyCommon(model, title, SITE_DESCRIPTION, buildWebsiteStructuredData(title, canonical));
    }

    public void applyContentPage(Model model, HttpServletRequest request, String title, String description) {
        String canonical = canonicalFrom(request);
        applyCommon(model, title, truncateMeta(description),
                buildWebPageStructuredData(title, truncateMeta(description), canonical));
    }

    public void applyToolBreadcrumb(Model model, String slug, String name, String detailName, HttpServletRequest request) {
        String base = SeoUrlPolicy.CANONICAL_ORIGIN + "/tools";
        List<Map<String, Object>> items = new ArrayList<>();
        items.add(breadcrumbItem(1, "홈", SeoUrlPolicy.CANONICAL_ORIGIN + "/"));
        items.add(breadcrumbItem(2, "스타1 도구 모음", base));
        items.add(breadcrumbItem(3, name, base + "/" + slug));
        if (detailName != null) {
            items.add(breadcrumbItem(4, detailName, canonicalFrom(request)));
        }
        setBreadcrumb(model, items);
    }

    public void applyBoardList(Model model, HttpServletRequest request, String koreanTitle, PageDTO page) {
        String normalizedTitle = defaultIfBlank(koreanTitle, "스타크래프트1 공략 게시판");
        String pageSuffix = paginationSuffix(page);
        String title = truncateTitle(normalizedTitle + pageSuffix + " | 스타크래프트1 빌드·전략 - SC1Hub");
        String description = buildBoardDescription(normalizedTitle) + pageSuffix;
        String canonical = canonicalFrom(request);
        applyCommon(model, title, description,
                buildCollectionStructuredData(title, description, canonical));
        applyBreadcrumb(model, boardUrlFrom(canonical), normalizedTitle, null, null);
    }

    public void applyPost(Model model, HttpServletRequest request, String koreanTitle, BoardDTO post) {
        String boardName = defaultIfBlank(koreanTitle, "스타크래프트1 공략");
        String postTitle = post == null ? boardName : defaultIfBlank(post.getTitle(), boardName);
        String title = truncateTitle(postTitle + " | " + boardName + " - SC1Hub");
        String description = buildPostDescription(boardName, post);
        String canonical = canonicalFrom(request);
        String image = resolvePostImage(post, canonical);
        applyCommon(model, title, description,
                buildArticleStructuredData(post, postTitle, description, canonical, image));
        model.addAttribute("socialImage", image);
        model.addAttribute("socialImageAlt", postTitle);
        applyBreadcrumb(model, boardUrlFrom(canonical), boardName, canonical, postTitle);
    }

    /** 홈 › 게시판 › 글 경로를 검색결과의 URL 자리에 보여 줄 수 있게 BreadcrumbList 로 따로 싣는다. */
    private void applyBreadcrumb(Model model, String boardUrl, String boardName, String postUrl, String postTitle) {
        if (boardUrl == null) {
            return;
        }
        List<Map<String, Object>> items = new ArrayList<>();
        items.add(breadcrumbItem(1, "홈", SeoUrlPolicy.CANONICAL_ORIGIN + "/"));
        items.add(breadcrumbItem(2, boardName, boardUrl));
        if (postUrl != null) {
            items.add(breadcrumbItem(3, postTitle, postUrl));
        }
        setBreadcrumb(model, items);
    }

    private void setBreadcrumb(Model model, List<Map<String, Object>> items) {
        Map<String, Object> root = contextRoot();
        root.put("@type", "BreadcrumbList");
        root.put("itemListElement", items);
        String json = serializeSafely(root);
        if (json != null) {
            model.addAttribute("breadcrumbDataJson", json);
        }
    }

    private Map<String, Object> breadcrumbItem(int position, String name, String url) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("@type", "ListItem");
        item.put("position", position);
        item.put("name", name);
        item.put("item", url);
        return item;
    }

    /** 정규 URL에서 게시판 목록 URL만 남긴다. 게시판 경로가 아니면 null. */
    private String boardUrlFrom(String canonical) {
        String prefix = SeoUrlPolicy.CANONICAL_ORIGIN + "/boards/";
        if (canonical == null || !canonical.startsWith(prefix)) {
            return null;
        }
        int end = canonical.length();
        for (char delimiter : new char[] {'/', '?', '#'}) {
            int index = canonical.indexOf(delimiter, prefix.length());
            if (index >= 0 && index < end) {
                end = index;
            }
        }
        return end > prefix.length() ? canonical.substring(0, end) : null;
    }

    String buildBoardDescription(String koreanTitle) {
        return truncateMeta(koreanTitle
                + "의 스타크래프트1 빌드오더, 운영법, 공격 타이밍과 실전 공략을 확인하세요.");
    }

    String buildPostDescription(String koreanTitle, BoardDTO post) {
        if (post == null) {
            return buildBoardDescription(koreanTitle);
        }
        String text = stripHtmlToText(post.getContent());
        if (!StringUtils.hasText(text)) {
            text = defaultIfBlank(post.getTitle(), koreanTitle);
        }
        return truncateMeta(koreanTitle + " - " + text);
    }

    private void applyCommon(Model model, String title, String description, Map<String, Object> structuredData) {
        model.addAttribute("pageTitle", title);
        model.addAttribute("metaDescription", description);
        model.addAttribute("socialImage", DEFAULT_SOCIAL_IMAGE);
        String json = serializeSafely(structuredData);
        if (json != null) {
            model.addAttribute("structuredDataJson", json);
        }
    }

    private Map<String, Object> buildWebsiteStructuredData(String title, String canonical) {
        Map<String, Object> website = new LinkedHashMap<>();
        website.put("@type", "WebSite");
        website.put("@id", SeoUrlPolicy.CANONICAL_ORIGIN + "/#website");
        website.put("url", SeoUrlPolicy.CANONICAL_ORIGIN + "/");
        website.put("name", SITE_NAME);
        website.put("alternateName", "스타크래프트1 허브");
        website.put("description", SITE_DESCRIPTION);
        website.put("inLanguage", "ko-KR");

        Map<String, Object> webPage = new LinkedHashMap<>();
        webPage.put("@type", "WebPage");
        webPage.put("@id", canonical + "#webpage");
        webPage.put("url", canonical);
        webPage.put("name", title);
        webPage.put("isPartOf", reference(SeoUrlPolicy.CANONICAL_ORIGIN + "/#website"));
        webPage.put("inLanguage", "ko-KR");

        List<Map<String, Object>> graph = new ArrayList<>();
        graph.add(website);
        graph.add(webPage);

        Map<String, Object> root = contextRoot();
        root.put("@graph", graph);
        return root;
    }

    private Map<String, Object> buildCollectionStructuredData(String title, String description, String canonical) {
        Map<String, Object> root = contextRoot();
        root.put("@type", "CollectionPage");
        root.put("@id", canonical + "#collection");
        root.put("url", canonical);
        root.put("name", title);
        root.put("description", description);
        root.put("isPartOf", reference(SeoUrlPolicy.CANONICAL_ORIGIN + "/#website"));
        root.put("inLanguage", "ko-KR");
        return root;
    }

    private Map<String, Object> buildWebPageStructuredData(String title, String description, String canonical) {
        Map<String, Object> root = contextRoot();
        root.put("@type", "WebPage");
        root.put("@id", canonical + "#webpage");
        root.put("url", canonical);
        root.put("name", title);
        root.put("description", description);
        root.put("isPartOf", reference(SeoUrlPolicy.CANONICAL_ORIGIN + "/#website"));
        root.put("inLanguage", "ko-KR");
        return root;
    }

    private Map<String, Object> buildArticleStructuredData(BoardDTO post, String title,
                                                            String description, String canonical, String image) {
        Map<String, Object> root = contextRoot();
        root.put("@type", "Article");
        root.put("@id", canonical + "#article");
        root.put("url", canonical);
        root.put("mainEntityOfPage", reference(canonical));
        root.put("headline", title);
        root.put("description", description);
        root.put("image", image);
        root.put("inLanguage", "ko-KR");
        root.put("isPartOf", reference(SeoUrlPolicy.CANONICAL_ORIGIN + "/#website"));

        if (post != null) {
            String authorName = defaultIfBlank(post.getWriter(), "SC1Hub 사용자");
            Map<String, Object> author = new LinkedHashMap<>();
            author.put("@type", "Person");
            author.put("name", authorName);
            root.put("author", author);
            String published = formatArticleDate(post.getRegDate());
            if (published != null) {
                root.put("datePublished", published);
            }
            // 수정일은 실제로 고친 글에만 싣는다(작성일을 수정일로 재사용하지 않는다).
            if (post.getModDate() != null && post.getRegDate() != null
                    && post.getModDate().after(post.getRegDate())) {
                root.put("dateModified", formatArticleDate(post.getModDate()));
            }
        }

        Map<String, Object> publisher = new LinkedHashMap<>();
        publisher.put("@type", "Organization");
        publisher.put("name", SITE_NAME);
        publisher.put("url", SeoUrlPolicy.CANONICAL_ORIGIN);
        root.put("publisher", publisher);
        return root;
    }

    private Map<String, Object> contextRoot() {
        Map<String, Object> root = new LinkedHashMap<>();
        root.put("@context", "https://schema.org");
        return root;
    }

    private Map<String, Object> reference(String id) {
        Map<String, Object> reference = new LinkedHashMap<>();
        reference.put("@id", id);
        return reference;
    }

    private String canonicalFrom(HttpServletRequest request) {
        Object canonical = request == null ? null : request.getAttribute("canonical");
        return canonical == null ? SeoUrlPolicy.CANONICAL_ORIGIN + "/" : canonical.toString();
    }

    private String serializeSafely(Map<String, Object> structuredData) {
        try {
            return objectMapper.writeValueAsString(structuredData)
                    .replace("<", "\\u003c")
                    .replace(">", "\\u003e")
                    .replace("&", "\\u0026");
        } catch (JsonProcessingException e) {
            log.warn("SEO 구조화 데이터 생성에 실패했습니다.", e);
            return null;
        }
    }

    private String stripHtmlToText(String html) {
        if (html == null) {
            return "";
        }
        return Jsoup.parseBodyFragment(html).text();
    }

    private String resolvePostImage(BoardDTO post, String canonical) {
        if (post == null || !StringUtils.hasText(post.getContent())) {
            return DEFAULT_SOCIAL_IMAGE;
        }
        for (Element image : Jsoup.parseBodyFragment(post.getContent(), canonical).select("img[src]")) {
            try {
                URI source = URI.create(image.attr("src").trim());
                if (source.getUserInfo() != null) {
                    continue;
                }
                URI uri = URI.create(image.absUrl("src"));
                if (("https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme()))
                        && StringUtils.hasText(uri.getHost()) && uri.getUserInfo() == null) {
                    return uri.toASCIIString();
                }
            } catch (IllegalArgumentException ignored) {
                // Malformed or inline images cannot serve as crawlable social previews.
            }
        }
        return DEFAULT_SOCIAL_IMAGE;
    }

    private String truncateMeta(String text) {
        String normalized = normalizeText(text);
        if (normalized.length() <= META_DESCRIPTION_MAX_LENGTH) {
            return normalized;
        }
        return normalized.substring(0, META_DESCRIPTION_MAX_LENGTH - 1).trim() + "…";
    }

    private String truncateTitle(String title) {
        String normalized = normalizeText(title);
        if (normalized.length() <= TITLE_MAX_LENGTH) {
            return normalized;
        }
        return normalized.substring(0, TITLE_MAX_LENGTH - 1).trim() + "…";
    }

    private String normalizeText(String text) {
        return text == null ? "" : WHITESPACE.matcher(text.trim()).replaceAll(" ");
    }

    private String defaultIfBlank(String value, String fallback) {
        return StringUtils.hasText(value) ? value.trim() : fallback;
    }

    private String paginationSuffix(PageDTO page) {
        return page != null && page.getRecentPage() > 1 ? " - " + page.getRecentPage() + "페이지" : "";
    }

    private String formatArticleDate(Date date) {
        if (date == null) {
            return null;
        }
        return ARTICLE_DATE_FORMAT.format(date.toInstant().atZone(ZoneId.of("Asia/Seoul")));
    }
}
