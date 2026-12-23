package com.sc1hub.common.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockServletContext;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AssetVersionInitializerTest {

    @Test
    void setsAssetVersionAndLeavesBlankPostSlotIdEmpty() {
        MockServletContext servletContext = new MockServletContext();
        new AssetVersionInitializer("").onStartup(servletContext);

        Object assetVersion = servletContext.getAttribute("assetVersion");
        assertNotNull(assetVersion);
        assertTrue(String.valueOf(assetVersion).matches("^[0-9]+$"));
        assertEquals("", servletContext.getAttribute("adsensePostSlotId"));
    }

    @Test
    void rejectsNonNumericPostSlotIds() {
        MockServletContext alphaContext = new MockServletContext();
        new AssetVersionInitializer("abc123").onStartup(alphaContext);
        assertEquals("", alphaContext.getAttribute("adsensePostSlotId"));

        MockServletContext scriptContext = new MockServletContext();
        new AssetVersionInitializer("123<script>").onStartup(scriptContext);
        assertEquals("", scriptContext.getAttribute("adsensePostSlotId"));
    }

    @Test
    void trimsAndStoresNumericPostSlotId() {
        MockServletContext servletContext = new MockServletContext();
        new AssetVersionInitializer(" 1234567890 ").onStartup(servletContext);

        assertEquals("1234567890", servletContext.getAttribute("adsensePostSlotId"));
    }
}
