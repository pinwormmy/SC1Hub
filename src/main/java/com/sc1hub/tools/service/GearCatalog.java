package com.sc1hub.tools.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;

import java.io.IOException;
import java.net.URI;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

public final class GearCatalog {
    private GearCatalog() {}

    private record Data(String checked, Map<String, Source> sources, List<Player> players) {}
    public record Source(String name, String date, String url) {
        public String getName() { return name; }
        public String getDate() { return date; }
        public String forPlayer(String slug) { return url.replace("{id}", slug); }
    }
    public record Setup(List<String> sources, String mouse, String keyboard, String pad, Integer dpi) {
        public Setup {
            sources = List.copyOf(sources);
        }
        public List<String> getSources() { return sources; }
        public String getMouse() { return mouse; }
        public String getKeyboard() { return keyboard; }
        public String getPad() { return pad; }
        public Integer getDpi() { return dpi; }
    }
    public record Player(String name, String tag, String race, String alias, String note, List<Setup> records) {
        public Player {
            records = List.copyOf(records);
        }
        public String getSlug() { return tag.toLowerCase(Locale.ROOT).replace(".", ""); }
        public String getName() { return name; }
        public String getTag() { return tag; }
        public String getRace() { return race; }
        public String getAlias() { return alias; }
        public String getNote() { return note; }
        public List<Setup> getRecords() { return records; }
    }

    private static final Set<String> HOSTS = Set.of("ygosu.com", "temppal.kr", "settingsinfo.com", "gearplay.tech");
    private static final Data DATA = load();

    public static String checked() { return DATA.checked(); }
    public static Map<String, Source> sources() { return DATA.sources(); }
    public static List<Player> players() { return DATA.players(); }

    private static Data load() {
        try (var stream = new ClassPathResource("tools/gear.json").getInputStream()) {
            Data data = new ObjectMapper().readValue(stream, Data.class);
            if (data.players().isEmpty() || data.players().stream().map(Player::getSlug).distinct().count() != data.players().size()) {
                throw new IllegalStateException("Invalid gear player list");
            }
            for (Player player : data.players()) {
                if (!player.getSlug().matches("[a-z0-9-]+") || player.records().isEmpty()
                        || player.name().isBlank() || player.note().isBlank() || !Set.of("테란", "저그", "프로토스").contains(player.race())) {
                    throw new IllegalStateException("Invalid gear player: " + player.tag());
                }
                for (Setup setup : player.records()) {
                    if (setup.sources().isEmpty() || !data.sources().keySet().containsAll(setup.sources())
                            || (setup.mouse() == null && setup.keyboard() == null && setup.pad() == null)
                            || (setup.dpi() != null && setup.dpi() <= 0)) {
                        throw new IllegalStateException("Invalid gear setup: " + player.tag());
                    }
                    for (String key : setup.sources()) {
                        Source source = data.sources().get(key);
                        URI uri = URI.create(source.forPlayer(player.getSlug()));
                        if (!"https".equals(uri.getScheme()) || !HOSTS.contains(uri.getHost())
                                || source.name().isBlank() || source.date().isBlank()) {
                            throw new IllegalStateException("Invalid gear source: " + key);
                        }
                    }
                }
            }
            return new Data(data.checked(), Map.copyOf(data.sources()), List.copyOf(data.players()));
        } catch (IOException e) {
            throw new IllegalStateException("Cannot load gear catalog", e);
        }
    }
}
