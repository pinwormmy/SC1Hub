package com.sc1hub.common.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.ServletContextInitializer;
import org.springframework.stereotype.Component;

import jakarta.servlet.ServletContext;

/**
 * 정적 리소스(css/js) 캐시 무효화용 버전 값 및 선택형 애드센스 슬롯 설정.
 * 배포(재시작)마다 assetVersion 값이 바뀌어 JSP에서 ?v=${applicationScope.assetVersion}로 사용한다.
 */
@Component
public class AssetVersionInitializer implements ServletContextInitializer {

    private final String adsensePostSlotId;

    public AssetVersionInitializer(@Value("${sc1hub.adsense.postSlotId:}") String adsensePostSlotId) {
        this.adsensePostSlotId = normalizeNumericSlotId(adsensePostSlotId);
    }

    @Override
    public void onStartup(ServletContext servletContext) {
        servletContext.setAttribute("assetVersion", String.valueOf(System.currentTimeMillis() / 1000));
        servletContext.setAttribute("adsensePostSlotId", adsensePostSlotId);
    }

    private static String normalizeNumericSlotId(String rawSlotId) {
        if (rawSlotId == null) {
            return "";
        }
        String trimmed = rawSlotId.trim();
        return trimmed.matches("^[0-9]+$") ? trimmed : "";
    }
}
