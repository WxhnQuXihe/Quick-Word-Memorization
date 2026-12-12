package com.shorthand.service;

import com.shorthand.common.PageResult;
import com.shorthand.domain.vo.HomeVo;
import com.shorthand.domain.vo.WordVo;
import com.shorthand.domain.vo.WordbookVo;

import java.util.List;

public interface IWordbookService {
    List<WordbookVo> listPublished(Long userId);

    List<WordbookVo> mine(Long userId);

    WordbookVo select(Long userId, Long wordbookId);

    HomeVo home(Long userId);

    PageResult listWords(Long wordbookId, long pageNo, long pageSize, String keyword);

    WordVo wordDetail(Long wordbookId, Long wordId);
}
