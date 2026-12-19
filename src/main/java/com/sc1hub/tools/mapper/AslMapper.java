package com.sc1hub.tools.mapper;

import com.sc1hub.tools.dto.AslCountDTO;
import com.sc1hub.tools.dto.AslFixtureDTO;
import com.sc1hub.tools.dto.AslRankDTO;
import com.sc1hub.tools.service.AslService.Fixture;
import com.sc1hub.tools.service.AslService.Poll;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface AslMapper {
    List<AslFixtureDTO> fixtures(@Param("season") int season, @Param("member") String member);
    AslFixtureDTO lock(@Param("season") int season, @Param("id") long id);
    int schedule(@Param("season") int season, @Param("fixture") Fixture fixture);
    int cancel(@Param("id") long id);
    int result(@Param("id") long id, @Param("a") int a, @Param("b") int b);
    int predict(@Param("id") long id, @Param("member") String member, @Param("a") int a, @Param("b") int b);
    int vote(@Param("season") int season, @Param("member") String member, @Param("poll") Poll poll);
    Poll mine(@Param("season") int season, @Param("member") String member);
    List<AslCountDTO> predictions(@Param("season") int season);
    List<AslCountDTO> pollCounts(@Param("season") int season, @Param("byRace") boolean byRace);
    List<AslRankDTO> leaders(@Param("season") int season);
}
