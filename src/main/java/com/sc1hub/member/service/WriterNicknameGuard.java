package com.sc1hub.member.service;

import com.sc1hub.board.dto.BoardListDTO;
import com.sc1hub.board.mapper.BoardMapper;
import com.sc1hub.board.support.BoardTitleNormalizer;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.List;

/**
 * 게시글 관리 권한이 작성자 닉네임 문자열로 판정되는 동안, 과거에 회원 게시글 작성에 쓰인 닉네임을
 * 다른 계정이 새로 취득하지 못하게 막는다(닉네임 변경·탈퇴로 해제된 닉네임을 통한 과거 글 관리 권한
 * 취득 차단). 게시판 수와 글 수가 작아 게시판별 COUNT 로 충분하다.
 */
@Component
@Slf4j
public class WriterNicknameGuard {

    public static class LookupUnavailableException extends RuntimeException {
        public LookupUnavailableException() {
            super("기존 게시글 작성자를 확인할 수 없습니다. 잠시 후 다시 시도해주세요.");
        }
    }

    private final BoardMapper boardMapper;

    public WriterNicknameGuard(BoardMapper boardMapper) {
        this.boardMapper = boardMapper;
    }

    /** 해당 닉네임으로 작성된 회원 게시글(비회원 글 제외)이 하나라도 있으면 true. */
    public boolean hasAuthoredPosts(String nickname) {
        if (!StringUtils.hasText(nickname)) {
            return false;
        }
        String writer = nickname.trim();
        List<BoardListDTO> boards;
        try {
            boards = boardMapper.getBoardList();
        } catch (RuntimeException e) {
            log.error("작성자 확인을 위한 게시판 목록 조회 실패", e);
            throw new LookupUnavailableException();
        }
        if (boards == null || boards.isEmpty()) {
            throw new LookupUnavailableException();
        }
        boolean incomplete = false;
        for (BoardListDTO board : boards) {
            String boardTitle = board == null ? null : board.getBoardTitle();
            try {
                boardTitle = BoardTitleNormalizer.requireValid(boardTitle);
                if (boardMapper.countMemberPostsByWriter(boardTitle, writer) > 0) {
                    return true;
                }
            } catch (RuntimeException e) {
                // 다른 게시판에 일치하는 글이 있는지 계속 찾되, 일부 결과만으로 사용을 허용하지 않는다.
                incomplete = true;
                log.error("작성자 닉네임 확인 실패. boardTitle={}", boardTitle, e);
            }
        }
        if (incomplete) {
            throw new LookupUnavailableException();
        }
        return false;
    }
}
