package com.sc1hub.tools.dto;

import lombok.Data;

@Data
public class AslRankDTO {
    private String nickname;
    private int attempts;
    private int correct;
    private int exact;
}
