package com.sc1hub.tools.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class AslFixtureDTO {
    private long id;
    private String stage;
    private String playerA;
    private String playerB;
    private int bestOf;
    private LocalDateTime closeAt;
    private String sourceUrl;
    private Integer resultA;
    private Integer resultB;
    private boolean cancelled;
    private Integer scoreA;
    private Integer scoreB;
}
