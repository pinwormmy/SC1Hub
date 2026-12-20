package com.sc1hub.tools.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;

import java.io.IOException;
import java.util.List;

public final class WallCatalog {
    private WallCatalog() {}
    public record Photo(String at, String hint, String src, int post) {
        public String getAt() { return at; }
        public String getHint() { return hint; }
        public String getSrc() { return src; }
        public int getPost() { return post; }
    }
    public record MapLayout(String id, String name, List<Photo> photos) {
        public String getId() { return id; }
        public String getName() { return name; }
        public List<Photo> getPhotos() { return photos; }
        public String getPositions() { return String.join(",", photos.stream().map(Photo::at).toList()); }
    }

    private static final List<MapLayout> MAPS = load();

    public static List<MapLayout> maps() {
        return MAPS;
    }

    private static List<MapLayout> load() {
        try (var stream = new ClassPathResource("tools/walls.json").getInputStream()) {
            List<MapLayout> maps = new ObjectMapper().readValue(stream, new TypeReference<>() {});
            if (maps.isEmpty() || maps.stream().map(MapLayout::id).distinct().count() != maps.size()) {
                throw new IllegalStateException("Invalid map list");
            }
            for (var map : maps) {
                if (!map.id().matches("[a-z-]+") || map.photos().isEmpty() ||
                        map.photos().stream().map(Photo::at).distinct().count() != map.photos().size() ||
                        map.photos().stream().anyMatch(p -> !p.src().startsWith("/ckImgSubmit?uid=") || p.hint().isBlank())) {
                    throw new IllegalStateException("Invalid map layout: " + map.id());
                }
            }
            return List.copyOf(maps);
        } catch (IOException e) {
            throw new IllegalStateException("Cannot load map layouts", e);
        }
    }
}
