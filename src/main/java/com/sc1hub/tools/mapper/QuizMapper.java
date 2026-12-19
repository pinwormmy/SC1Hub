package com.sc1hub.tools.mapper;

import com.sc1hub.tools.dto.QuizRankDTO;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.time.LocalDate;
import java.util.List;

@Mapper
public interface QuizMapper {
    int record(@Param("id") String id, @Param("day") LocalDate day, @Param("choice") int choice,
               @Param("points") int points);

    Integer choice(@Param("id") String id, @Param("day") LocalDate day);

    List<QuizRankDTO> leaders(@Param("start") LocalDate start, @Param("end") LocalDate end);
}
