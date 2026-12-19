package com.sc1hub.file.controller;

import com.sc1hub.file.util.UploadedImageFileNameUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import javax.imageio.ImageIO;
import java.net.URLEncoder;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UploadControllerTest {

    @TempDir
    Path tempDir;

    @Test
    void directAndLegacyImageLookupsIgnoreSymbolicLinks() throws Exception {
        Path uploads = Files.createDirectory(tempDir.resolve("uploads"));
        Path external = Files.writeString(tempDir.resolve("external.txt"), "private");
        Files.createSymbolicLink(uploads.resolve("uid_photo.jpg"), external);
        UploadController controller = new UploadController(uploads.toString(), "", null);

        for (String name : new String[]{"uid_photo.jpg", "uid_previous.jpg"}) {
            MockHttpServletRequest request = new MockHttpServletRequest("GET", "/uploadedImg/" + name);
            MockHttpServletResponse response = new MockHttpServletResponse();
            controller.imgSubmit(name, request, response);

            assertEquals(404, response.getStatus());
            assertEquals(0, response.getContentAsByteArray().length);
        }
    }

    @Test
    void ckSubmit_recoversUtf8FileNameFromRawQueryString() throws Exception {
        String uid = "81469f62-87c3-4b41-8832-eb089fa50414";
        String fileName = "ssb 사건.webp";
        String storedFileName = UploadedImageFileNameUtil.toStoredFileName(fileName);
        byte[] imageBytes = new byte[] { 1, 2, 3, 4 };
        Files.write(tempDir.resolve(uid + "_" + storedFileName), imageBytes);

        UploadController controller = new UploadController();
        ReflectionTestUtils.setField(controller, "uploadPath", tempDir.toString());
        ReflectionTestUtils.setField(controller, "imageUploadPath", "");

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/ckImgSubmit");
        request.setQueryString("uid=" + uid + "&fileName=" + encode(fileName));
        MockHttpServletResponse response = new MockHttpServletResponse();

        controller.ckSubmit(uid, "ssb ???.webp", request, response);

        assertEquals(200, response.getStatus());
        assertArrayEquals(imageBytes, response.getContentAsByteArray());
        assertEquals(Integer.toString(imageBytes.length), response.getHeader("Content-Length"));
        assertEquals("public, max-age=31536000, immutable", response.getHeader("Cache-Control"));
        assertEquals("nosniff", response.getHeader("X-Content-Type-Options"));
    }

    @Test
    void imgSubmit_returnsNotModifiedWithoutReadingBody() throws Exception {
        String uid = "81469f62-87c3-4b41-8832-eb089fa50414";
        String fileName = "cached.jpg";
        Path image = tempDir.resolve(uid + "_" + fileName);
        Files.write(image, new byte[] { 1, 2, 3, 4 });
        long lastModified = 1_788_000_000_000L;
        Files.setLastModifiedTime(image, FileTime.fromMillis(lastModified));

        UploadController controller = new UploadController();
        ReflectionTestUtils.setField(controller, "uploadPath", tempDir.toString());
        ReflectionTestUtils.setField(controller, "imageUploadPath", "");

        MockHttpServletRequest request = new MockHttpServletRequest(
                "GET", "/uploadedImg/" + uid + "_" + fileName);
        request.addHeader("If-Modified-Since", DateTimeFormatter.RFC_1123_DATE_TIME.format(
                Instant.ofEpochMilli(lastModified).atZone(ZoneOffset.UTC)));
        MockHttpServletResponse response = new MockHttpServletResponse();

        controller.imgSubmit(uid + "_" + fileName, request, response);

        assertEquals(304, response.getStatus());
        assertEquals(0, response.getContentAsByteArray().length);
        assertEquals("public, max-age=31536000, immutable", response.getHeader("Cache-Control"));
        assertTrue(response.getHeader("Last-Modified") != null);
    }

    @Test
    void ckSubmit_recoversGarbledFileNameFromUidWhenOnlyOneUploadMatches() throws Exception {
        String uid = "81469f62-87c3-4b41-8832-eb089fa50414";
        byte[] imageBytes = new byte[] { 5, 6, 7, 8 };
        Files.write(tempDir.resolve(uid + "_간호사도 궁금해하는 럴커.jpg"), imageBytes);

        UploadController controller = new UploadController();
        ReflectionTestUtils.setField(controller, "uploadPath", tempDir.toString());
        ReflectionTestUtils.setField(controller, "imageUploadPath", "");

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/ckImgSubmit");
        request.setQueryString("uid=" + uid + "&fileName=broken.jpg");
        MockHttpServletResponse response = new MockHttpServletResponse();

        controller.ckSubmit(uid, "broken.jpg", request, response);

        assertEquals(200, response.getStatus());
        assertArrayEquals(imageBytes, response.getContentAsByteArray());
    }

    @Test
    void imgSubmit_usesSameRecoveryAsCkSubmitForLegacyImgLinks() throws Exception {
        String uid = "81469f62-87c3-4b41-8832-eb089fa50414";
        byte[] imageBytes = new byte[] { 9, 10, 11, 12 };
        Files.write(tempDir.resolve(uid + "_드라군 심시티.jpg"), imageBytes);

        UploadController controller = new UploadController();
        ReflectionTestUtils.setField(controller, "uploadPath", tempDir.toString());
        ReflectionTestUtils.setField(controller, "imageUploadPath", "");

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/img/" + uid + "_broken.jpg");
        MockHttpServletResponse response = new MockHttpServletResponse();

        controller.imgSubmit(uid + "_broken.jpg", request, response);

        assertEquals(200, response.getStatus());
        assertArrayEquals(imageBytes, response.getContentAsByteArray());
    }

    @Test
    void decodeRequestParameter_decodesRawQueryBeforeFallback() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/ckImgSubmit");
        request.setQueryString("uid=u1&fileName=" + encode("간호사도 궁금해하는 럴커.jpg"));

        String result = UploadController.decodeRequestParameter(request, "fileName", "broken");

        assertEquals("간호사도 궁금해하는 럴커.jpg", result);
    }

    @Test
    void imageUpload_storesAsciiSafeFileName() throws Exception {
        UploadController controller = new UploadController();
        ReflectionTestUtils.setField(controller, "uploadPath", tempDir.toString());
        ReflectionTestUtils.setField(controller, "imageUploadPath", "");

        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/imageUpload");
        MockMultipartFile upload = new MockMultipartFile(
                "upload",
                "뮤탈과 바이오닉 심슨버전.jpg",
                "image/jpeg",
                jpegBytes()
        );

        Map<String, Object> body = controller.imageUpload(request, upload).getBody();

        assertNotNull(body);
        assertTrue(body.get("fileName").toString().matches("[A-Za-z0-9_-]+\\.jpg"));
        assertTrue(body.get("url").toString().contains("/uploadedImg/"));
        assertEquals(24, body.get("width"));
        assertEquals(16, body.get("height"));
        try (Stream<Path> stream = Files.list(tempDir)) {
            assertEquals(1L, stream.count());
        }
        try (Stream<Path> stream = Files.list(tempDir)) {
            String savedName = stream.findFirst().get().getFileName().toString();
            assertTrue(savedName.matches("[0-9a-f-]{36}_[A-Za-z0-9_-]+\\.jpg"));
        }
    }

    @Test
    void ckSubmit_redirectsWithoutDoubleEncodingStoredFileName() throws Exception {
        String uid = "81469f62-87c3-4b41-8832-eb089fa50414";
        String storedFileName = UploadedImageFileNameUtil.toStoredFileName("뮤탈과 바이오닉 심슨버전.jpg");

        UploadController controller = new UploadController();
        ReflectionTestUtils.setField(controller, "uploadPath", tempDir.toString());
        ReflectionTestUtils.setField(controller, "imageUploadPath", "");

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/ckImgSubmit");
        request.setQueryString("uid=" + uid + "&fileName=" + encode(storedFileName));
        MockHttpServletResponse response = new MockHttpServletResponse();

        controller.ckSubmit(uid, storedFileName, request, response);

        assertEquals(302, response.getStatus());
        assertEquals("/uploadedImg/" + uid + "_" + storedFileName, response.getRedirectedUrl());
    }

    @Test
    void ckSubmit_rejectsUnsafeUidInsteadOfRedirecting() throws Exception {
        UploadController controller = new UploadController();
        ReflectionTestUtils.setField(controller, "uploadPath", tempDir.toString());
        ReflectionTestUtils.setField(controller, "imageUploadPath", "");

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/ckImgSubmit");
        MockHttpServletResponse response = new MockHttpServletResponse();

        controller.ckSubmit("../logout", "test.jpg", request, response);

        assertEquals(404, response.getStatus());
    }

    private static String encode(String value) throws Exception {
        return URLEncoder.encode(value, StandardCharsets.UTF_8.name()).replace("+", "%20");
    }

    private static byte[] jpegBytes() throws Exception {
        BufferedImage image = new BufferedImage(24, 16, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, "jpg", output);
        return output.toByteArray();
    }
}
