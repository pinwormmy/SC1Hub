package com.sc1hub.file.service;

import com.sc1hub.file.dto.PostImageResponse;
import com.sc1hub.file.util.UploadedImageFileNameUtil;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.util.Iterator;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

@Service
@Slf4j
public class PostImageService {

    static final long MAX_INPUT_BYTES = 10L * 1024L * 1024L;
    static final int MAX_WIDTH = 700;
    static final int MAX_HEIGHT = 2000;
    static final long TARGET_OUTPUT_BYTES = 400L * 1024L;
    // 헤더 단계에서 비정상적으로 큰 소스를 거부하는 상한(압축 폭탄 방어). 실제 디코딩 메모리는
    // 아래 서브샘플링으로 별도 제한한다.
    private static final long MAX_PIXELS = 24_000_000L;
    // 디코딩된 이미지가 최종 크기(700x2000)의 약 2배를 넘지 않도록 서브샘플링한다. 128MB 힙에서
    // 전체 해상도 디코딩이 힙을 소진하지 않게 막는다.
    private static final int DECODE_MAX_WIDTH = MAX_WIDTH * 2;
    private static final int DECODE_MAX_HEIGHT = MAX_HEIGHT * 2;
    // 작은 힙을 보호하기 위해 동시 디코딩 수를 제한한다.
    private static final Semaphore DECODE_PERMITS = new Semaphore(2);

    private final String uploadPath;
    private final String imageUploadPath;

    @Autowired
    public PostImageService(
            @Value("${path.upload.ck:}") String uploadPath,
            @Value("${path.upload.img:}") String imageUploadPath) {
        this.uploadPath = uploadPath;
        this.imageUploadPath = imageUploadPath;
    }

    public PostImageResponse store(MultipartFile upload, String contextPath) throws IOException {
        if (upload == null || upload.isEmpty()) {
            throw new IllegalArgumentException("업로드할 이미지가 없습니다.");
        }
        if (upload.getSize() > MAX_INPUT_BYTES) {
            throw new IllegalArgumentException("이미지는 10MB 이하만 업로드할 수 있습니다.");
        }

        EncodedImage encoded;
        boolean acquired;
        try {
            acquired = DECODE_PERMITS.tryAcquire(10, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("이미지 처리가 중단되었습니다.", e);
        }
        if (!acquired) {
            throw new IOException("이미지 처리 요청이 몰려 잠시 후 다시 시도해주세요.");
        }
        try {
            byte[] uploadBytes = upload.getBytes();
            DecodedImage decoded = decode(uploadBytes);
            BufferedImage resized = resizeToBounds(decoded.image);
            encoded = encodeWithinTarget(resized, decoded.format);
        } finally {
            DECODE_PERMITS.release();
        }
        Path basePath = resolvePrimaryUploadPath();
        if (basePath == null) {
            throw new IllegalStateException("업로드 경로가 설정되어 있지 않습니다.");
        }

        Files.createDirectories(basePath);
        String uid = UUID.randomUUID().toString();
        String fileName = buildStoredFileName(upload.getOriginalFilename(), encoded.extension);
        Path targetPath = basePath.resolve(uid + "_" + fileName).normalize();
        if (!targetPath.startsWith(basePath)) {
            throw new IllegalArgumentException("올바르지 않은 파일 이름입니다.");
        }
        Files.write(targetPath, encoded.bytes, StandardOpenOption.CREATE_NEW);

        String prefix = contextPath == null ? "" : contextPath;
        String url = prefix + "/uploadedImg/" + uid + "_" + fileName;
        return new PostImageResponse(fileName, url, encoded.mimeType,
                encoded.image.getWidth(), encoded.image.getHeight(), encoded.bytes.length);
    }

    /**
     * 게시글 저장 실패 시 방금 생성된 고아 업로드 이미지를 조용히 정리한다.
     */
    public void deleteStoredImageQuietly(String imageUrl) {
        if (!StringUtils.hasText(imageUrl)) {
            return;
        }
        int markerIndex = imageUrl.indexOf("/uploadedImg/");
        if (markerIndex < 0) {
            return;
        }
        String fileName = imageUrl.substring(markerIndex + "/uploadedImg/".length());
        int queryIndex = fileName.indexOf('?');
        if (queryIndex >= 0) {
            fileName = fileName.substring(0, queryIndex);
        }
        int fragmentIndex = fileName.indexOf('#');
        if (fragmentIndex >= 0) {
            fileName = fileName.substring(0, fragmentIndex);
        }
        if (!StringUtils.hasText(fileName)
                || fileName.contains("/")
                || fileName.contains("\\")
                || fileName.contains("..")) {
            return;
        }
        Path basePath = resolvePrimaryUploadPath();
        if (basePath == null) {
            return;
        }
        Path targetPath = basePath.resolve(fileName).normalize();
        if (!targetPath.startsWith(basePath) || !Files.isRegularFile(targetPath)) {
            return;
        }
        try {
            Files.deleteIfExists(targetPath);
        } catch (IOException e) {
            log.warn("임시 업로드 이미지 정리 실패: {}", fileName, e);
        }
    }

    private DecodedImage decode(byte[] bytes) throws IOException {
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            if (input == null) {
                throw new IllegalArgumentException("이미지 파일을 읽을 수 없습니다.");
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw new IllegalArgumentException("JPEG 또는 PNG 이미지 파일만 업로드할 수 있습니다.");
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!"jpeg".equals(format) && !"jpg".equals(format) && !"png".equals(format)) {
                    throw new IllegalArgumentException("JPEG 또는 PNG 이미지 파일만 업로드할 수 있습니다.");
                }
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width < 1 || height < 1 || (long) width * height > MAX_PIXELS) {
                    throw new IllegalArgumentException("이미지 크기가 너무 큽니다.");
                }
                ImageReadParam param = reader.getDefaultReadParam();
                int subsampling = computeSubsampling(width, height);
                if (subsampling > 1) {
                    // 전체 해상도를 메모리에 올리지 않고 축소된 픽셀만 읽는다.
                    param.setSourceSubsampling(subsampling, subsampling, 0, 0);
                }
                BufferedImage image = reader.read(0, param);
                if (image == null) {
                    throw new IllegalArgumentException("이미지 파일을 읽을 수 없습니다.");
                }
                return new DecodedImage(image, format);
            } finally {
                reader.dispose();
            }
        }
    }

    private int computeSubsampling(int width, int height) {
        int horizontal = (int) Math.ceil(width / (double) DECODE_MAX_WIDTH);
        int vertical = (int) Math.ceil(height / (double) DECODE_MAX_HEIGHT);
        return Math.max(1, Math.max(horizontal, vertical));
    }

    private BufferedImage resizeToBounds(BufferedImage source) {
        double scale = Math.min(1.0d, Math.min(
                MAX_WIDTH / (double) source.getWidth(),
                MAX_HEIGHT / (double) source.getHeight()));
        if (scale >= 1.0d) {
            return source;
        }
        return resize(source,
                Math.max(1, (int) Math.round(source.getWidth() * scale)),
                Math.max(1, (int) Math.round(source.getHeight() * scale)));
    }

    private BufferedImage resize(BufferedImage source, int width, int height) {
        int type = source.getColorModel().hasAlpha() ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB;
        BufferedImage target = new BufferedImage(width, height, type);
        Graphics2D graphics = target.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            graphics.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            graphics.drawImage(source, 0, 0, width, height, null);
        } finally {
            graphics.dispose();
        }
        return target;
    }

    private EncodedImage encodeWithinTarget(BufferedImage source, String originalFormat) throws IOException {
        boolean transparent = source.getColorModel().hasAlpha();
        BufferedImage candidate = source;

        for (int resizeAttempt = 0; resizeAttempt < 7; resizeAttempt++) {
            if (transparent) {
                byte[] png = encodePng(candidate);
                if (png.length <= TARGET_OUTPUT_BYTES) {
                    return new EncodedImage(candidate, png, "png", "image/png");
                }
            } else {
                float[] qualities = { 0.88f, 0.82f, 0.76f, 0.70f, 0.64f };
                for (float quality : qualities) {
                    byte[] jpeg = encodeJpeg(candidate, quality);
                    if (jpeg.length <= TARGET_OUTPUT_BYTES) {
                        return new EncodedImage(candidate, jpeg, "jpg", "image/jpeg");
                    }
                }
            }
            if (candidate.getWidth() <= 240 && candidate.getHeight() <= 240) {
                break;
            }
            int nextWidth = Math.max(1, (int) Math.round(candidate.getWidth() * 0.88d));
            int nextHeight = Math.max(1, (int) Math.round(candidate.getHeight() * 0.88d));
            if (nextWidth == candidate.getWidth() && nextHeight == candidate.getHeight()) {
                break;
            }
            candidate = resize(candidate, nextWidth, nextHeight);
        }

        if (!transparent && "png".equals(originalFormat)) {
            byte[] jpeg = encodeJpeg(toOpaque(candidate), 0.60f);
            if (jpeg.length <= TARGET_OUTPUT_BYTES) {
                return new EncodedImage(candidate, jpeg, "jpg", "image/jpeg");
            }
        }
        throw new IllegalArgumentException("이미지를 400KB 이하로 최적화할 수 없습니다.");
    }

    private byte[] encodePng(BufferedImage image) throws IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        if (!ImageIO.write(image, "png", output)) {
            throw new IOException("PNG 인코더를 찾을 수 없습니다.");
        }
        return output.toByteArray();
    }

    private byte[] encodeJpeg(BufferedImage image, float quality) throws IOException {
        BufferedImage opaque = toOpaque(image);
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpeg");
        if (!writers.hasNext()) {
            throw new IOException("JPEG 인코더를 찾을 수 없습니다.");
        }
        ImageWriter writer = writers.next();
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        try (ImageOutputStream imageOutput = ImageIO.createImageOutputStream(output)) {
            writer.setOutput(imageOutput);
            ImageWriteParam params = writer.getDefaultWriteParam();
            params.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            params.setCompressionQuality(quality);
            writer.write(null, new IIOImage(opaque, null, null), params);
        } finally {
            writer.dispose();
        }
        return output.toByteArray();
    }

    private BufferedImage toOpaque(BufferedImage source) {
        if (!source.getColorModel().hasAlpha() && source.getType() == BufferedImage.TYPE_INT_RGB) {
            return source;
        }
        BufferedImage target = new BufferedImage(source.getWidth(), source.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = target.createGraphics();
        try {
            graphics.setColor(Color.WHITE);
            graphics.fillRect(0, 0, target.getWidth(), target.getHeight());
            graphics.drawImage(source, 0, 0, null);
        } finally {
            graphics.dispose();
        }
        return target;
    }

    private String buildStoredFileName(String originalFileName, String extension) {
        String safeName = UploadedImageFileNameUtil.sanitizeLegacyFileName(originalFileName);
        String baseName = StringUtils.stripFilenameExtension(safeName);
        if (!StringUtils.hasText(baseName)) {
            baseName = "post-image";
        }
        return UploadedImageFileNameUtil.toStoredFileName(baseName + "." + extension);
    }

    private Path resolvePrimaryUploadPath() {
        Path ckPath = resolvePath(uploadPath);
        return ckPath != null ? ckPath : resolvePath(imageUploadPath);
    }

    private Path resolvePath(String rawPath) {
        if (!StringUtils.hasText(rawPath)) {
            return null;
        }
        String normalized = rawPath.trim();
        if (normalized.startsWith("file:")) {
            try {
                normalized = Paths.get(URI.create(normalized)).toString();
            } catch (Exception ignored) {
                normalized = normalized.replaceFirst("^file:(//)?", "");
            }
        }
        Path path = Paths.get(normalized);
        if (!path.isAbsolute()) {
            path = path.toAbsolutePath();
        }
        return path.normalize();
    }

    private static final class DecodedImage {
        private final BufferedImage image;
        private final String format;

        private DecodedImage(BufferedImage image, String format) {
            this.image = image;
            this.format = format;
        }
    }

    private static final class EncodedImage {
        private final BufferedImage image;
        private final byte[] bytes;
        private final String extension;
        private final String mimeType;

        private EncodedImage(BufferedImage image, byte[] bytes, String extension, String mimeType) {
            this.image = image;
            this.bytes = bytes;
            this.extension = extension;
            this.mimeType = mimeType;
        }
    }
}
