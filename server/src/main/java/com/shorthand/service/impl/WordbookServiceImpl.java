package com.shorthand.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.shorthand.common.BizException;
import com.shorthand.common.PageResult;
import com.shorthand.domain.Sense;
import com.shorthand.domain.StudyGroup;
import com.shorthand.domain.UserWord;
import com.shorthand.domain.UserWordbook;
import com.shorthand.domain.Word;
import com.shorthand.domain.WordAudio;
import com.shorthand.domain.WordEntry;
import com.shorthand.domain.WordEntrySense;
import com.shorthand.domain.Wordbook;
import com.shorthand.domain.WordbookWord;
import com.shorthand.domain.vo.BookWordVo;
import com.shorthand.domain.vo.HomeVo;
import com.shorthand.domain.vo.SenseVo;
import com.shorthand.domain.vo.WordVo;
import com.shorthand.domain.vo.WordbookVo;
import com.shorthand.mapper.SenseMapper;
import com.shorthand.mapper.StudyGroupMapper;
import com.shorthand.mapper.UserWordMapper;
import com.shorthand.mapper.UserWordbookMapper;
import com.shorthand.mapper.WordAudioMapper;
import com.shorthand.mapper.WordEntryMapper;
import com.shorthand.mapper.WordEntrySenseMapper;
import com.shorthand.mapper.WordMapper;
import com.shorthand.mapper.WordbookMapper;
import com.shorthand.mapper.WordbookWordMapper;
import com.shorthand.service.IWordbookService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WordbookServiceImpl implements IWordbookService {
    private final WordbookMapper wordbookMapper;
    private final UserWordbookMapper userWordbookMapper;
    private final UserWordMapper userWordMapper;
    private final StudyGroupMapper studyGroupMapper;
    private final WordbookWordMapper wordbookWordMapper;
    private final WordMapper wordMapper;
    private final WordEntryMapper wordEntryMapper;
    private final SenseMapper senseMapper;
    private final WordEntrySenseMapper wordEntrySenseMapper;
    private final WordAudioMapper wordAudioMapper;

    @Override
    public List<WordbookVo> listPublished(Long userId) {
        List<Wordbook> books = wordbookMapper.selectList(Wrappers.<Wordbook>lambdaQuery()
                .eq(Wordbook::getStatus, 1)
                .orderByAsc(Wordbook::getSort)
                .orderByAsc(Wordbook::getId));
        return books.stream().map(book -> {
            WordbookVo vo = toVo(book, userId == null ? null : findUserBook(userId, book.getId()));
            vo.setLearnedCount(userId == null ? 0 : (int) learnedCount(userId, book.getId()));
            return vo;
        }).toList();
    }

    @Override
    public List<WordbookVo> mine(Long userId) {
        List<UserWordbook> rows = userWordbookMapper.selectList(Wrappers.<UserWordbook>lambdaQuery()
                .eq(UserWordbook::getUserId, userId)
                .orderByDesc(UserWordbook::getLastStudyTime));
        List<WordbookVo> result = new ArrayList<>();
        for (UserWordbook row : rows) {
            Wordbook book = wordbookMapper.selectById(row.getWordbookId());
            if (book != null) {
                result.add(toVo(book, row));
            }
        }
        return result;
    }

    @Override
    public WordbookVo select(Long userId, Long wordbookId) {
        Wordbook book = wordbookMapper.selectById(wordbookId);
        if (book == null || book.getStatus() == null || book.getStatus() != 1) {
            throw new BizException("词书不存在或未上架");
        }
        UserWordbook row = findUserBook(userId, wordbookId);
        if (row == null) {
            row = new UserWordbook();
            row.setUserId(userId);
            row.setWordbookId(wordbookId);
            row.setCurrentRoundNo(1);
            row.setLastStudyTime(LocalDateTime.now());
            userWordbookMapper.insert(row);
        } else {
            row.setLastStudyTime(LocalDateTime.now());
            userWordbookMapper.updateById(row);
        }
        return toVo(book, row);
    }

    @Override
    public HomeVo home(Long userId) {
        HomeVo vo = new HomeVo();
        UserWordbook latest = userWordbookMapper.selectOne(Wrappers.<UserWordbook>lambdaQuery()
                .eq(UserWordbook::getUserId, userId)
                .orderByDesc(UserWordbook::getLastStudyTime)
                .last("LIMIT 1"));
        if (latest != null) {
            Wordbook book = wordbookMapper.selectById(latest.getWordbookId());
            if (book != null) {
                vo.setCurrentBook(toVo(book, latest));
                vo.setLearnedCount(learnedCount(userId, book.getId()));
            }
        }
        vo.setFavoriteCount(userWordMapper.selectCount(Wrappers.<UserWord>lambdaQuery()
                .eq(UserWord::getUserId, userId)
                .eq(UserWord::getIsFavorite, 1)));
        vo.setKnownCount(userWordMapper.selectCount(Wrappers.<UserWord>lambdaQuery()
                .eq(UserWord::getUserId, userId)
                .eq(UserWord::getIsKnown, 1)));
        vo.setStreakDays(streakDays(userId));
        return vo;
    }

    @Override
    public PageResult listWords(Long wordbookId, long pageNo, long pageSize, String keyword) {
        Wordbook book = wordbookMapper.selectById(wordbookId);
        if (book == null || book.getStatus() == null || book.getStatus() != 1) {
            throw new BizException("词书不存在或未上架");
        }
        long safePage = Math.max(1, pageNo);
        long safeSize = Math.min(100, Math.max(1, pageSize));
        List<WordbookWord> relations = wordbookWordMapper.selectList(Wrappers.<WordbookWord>lambdaQuery()
                .eq(WordbookWord::getWordbookId, wordbookId)
                .orderByAsc(WordbookWord::getSeq));
        List<Long> ids = relations.stream()
                .map(WordbookWord::getWordId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (ids.isEmpty()) {
            return PageResult.of(List.of(), 0, safePage, safeSize);
        }
        Map<Long, Word> words = wordMapper.selectBatchIds(ids).stream()
                .collect(Collectors.toMap(Word::getId, Function.identity()));
        String needle = keyword == null ? "" : keyword.trim().toLowerCase();
        List<BookWordVo> all = new ArrayList<>();
        for (Long id : ids) {
            Word word = words.get(id);
            if (word == null) continue;
            if (!needle.isEmpty()
                    && !word.getWord().toLowerCase().contains(needle)
                    && (word.getMeaning() == null || !word.getMeaning().toLowerCase().contains(needle))) {
                continue;
            }
            BookWordVo item = new BookWordVo();
            item.setId(word.getId());
            item.setWord(word.getWord());
            item.setPhoneticUk(word.getPhoneticUk());
            item.setPhoneticUs(word.getPhoneticUs());
            all.add(item);
        }
        long offset = Math.min((safePage - 1) * safeSize, all.size());
        int from = (int) offset;
        int to = Math.min(from + (int) safeSize, all.size());
        return PageResult.of(new ArrayList<>(all.subList(from, to)), all.size(), safePage, safeSize);
    }

    @Override
    public WordVo wordDetail(Long wordbookId, Long wordId) {
        Wordbook book = wordbookMapper.selectById(wordbookId);
        if (book == null || book.getStatus() == null || book.getStatus() != 1) {
            throw new BizException("词书不存在或未上架");
        }
        WordbookWord relation = wordbookWordMapper.selectOne(Wrappers.<WordbookWord>lambdaQuery()
                .eq(WordbookWord::getWordbookId, wordbookId)
                .eq(WordbookWord::getWordId, wordId)
                .last("LIMIT 1"));
        Word word = wordMapper.selectById(wordId);
        if (relation == null || word == null) {
            throw new BizException("这个词不在该词书中");
        }
        List<SenseVo> senses = relation.getEntryId() == null
                ? sensesForLexeme(wordId) : sensesForEntry(relation.getEntryId());
        if (senses.isEmpty()) senses = legacySenses(word);
        List<SenseVo> allSenses = sensesForLexeme(wordId);
        if (allSenses.isEmpty()) allSenses = senses;

        WordVo vo = new WordVo();
        vo.setId(word.getId());
        vo.setWord(word.getWord());
        vo.setPhoneticUk(word.getPhoneticUk());
        vo.setPhoneticUs(word.getPhoneticUs());
        vo.setSenses(senses);
        vo.setAllSenses(allSenses);
        vo.setAudioUrl(audioUrl(wordId));
        return vo;
    }

    private List<SenseVo> sensesForEntry(Long entryId) {
        if (entryId == null) return List.of();
        List<WordEntrySense> links = wordEntrySenseMapper.selectList(Wrappers.<WordEntrySense>lambdaQuery()
                .eq(WordEntrySense::getEntryId, entryId)
                .orderByAsc(WordEntrySense::getSort));
        if (links.isEmpty()) return List.of();
        List<Long> senseIds = links.stream().map(WordEntrySense::getSenseId).toList();
        Map<Long, Sense> senses = senseMapper.selectBatchIds(senseIds).stream()
                .collect(Collectors.toMap(Sense::getId, Function.identity()));
        List<SenseVo> result = new ArrayList<>();
        for (WordEntrySense link : links) {
            Sense sense = senses.get(link.getSenseId());
            if (sense != null) result.add(toSenseVo(sense, link.getDisplayMeaning()));
        }
        return result;
    }

    private List<SenseVo> sensesForLexeme(Long wordId) {
        return senseMapper.selectList(Wrappers.<Sense>lambdaQuery()
                        .eq(Sense::getWordId, wordId)
                        .orderByAsc(Sense::getId))
                .stream().map(s -> toSenseVo(s, null)).toList();
    }

    private SenseVo toSenseVo(Sense sense, String displayMeaning) {
        SenseVo vo = new SenseVo();
        vo.setPos(sense.getPos());
        String meaning = displayMeaning == null || displayMeaning.trim().isEmpty()
                ? sense.getMeaning() : displayMeaning;
        vo.setMeaning(meaning);
        return vo;
    }

    private List<SenseVo> legacySenses(Word word) {
        List<SenseVo> result = new ArrayList<>();
        String meaning = word.getMeaning() == null ? "" : word.getMeaning();
        for (String line : meaning.split("\\R")) {
            if (line.trim().isEmpty()) continue;
            SenseVo vo = new SenseVo();
            vo.setPos(word.getPos());
            vo.setMeaning(line.trim());
            result.add(vo);
        }
        return result;
    }

    private String audioUrl(Long wordId) {
        return wordAudioMapper.selectList(Wrappers.<WordAudio>lambdaQuery()
                        .eq(WordAudio::getWordId, wordId)
                        .eq(WordAudio::getStatus, 2)
                        .eq(WordAudio::getAccent, "us")
                        .eq(WordAudio::getVoice, "af_heart")
                        .last("LIMIT 1"))
                .stream().findFirst().map(a -> "/audio/" + a.getObjectKey()).orElse(null);
    }

    private UserWordbook findUserBook(Long userId, Long wordbookId) {
        return userWordbookMapper.selectOne(Wrappers.<UserWordbook>lambdaQuery()
                .eq(UserWordbook::getUserId, userId)
                .eq(UserWordbook::getWordbookId, wordbookId)
                .last("LIMIT 1"));
    }

    private int streakDays(Long userId) {
        List<StudyGroup> groups = studyGroupMapper.selectList(Wrappers.<StudyGroup>lambdaQuery()
                .eq(StudyGroup::getUserId, userId)
                .eq(StudyGroup::getStatus, 1)
                .isNotNull(StudyGroup::getFinishTime));
        if (groups.isEmpty()) return 0;
        var dates = groups.stream()
                .map(g -> g.getFinishTime().toLocalDate())
                .collect(java.util.stream.Collectors.toSet());
        LocalDate day = LocalDate.now();
        if (!dates.contains(day)) {
            day = day.minusDays(1);
        }
        int streak = 0;
        while (dates.contains(day)) {
            streak++;
            day = day.minusDays(1);
        }
        return streak;
    }

    private long learnedCount(Long userId, Long wordbookId) {
        return userWordMapper.selectCount(Wrappers.<UserWord>lambdaQuery()
                .eq(UserWord::getUserId, userId)
                .eq(UserWord::getFirstWordbookId, wordbookId)
                .gt(UserWord::getSeenCount, 0));
    }

    private WordbookVo toVo(Wordbook book, UserWordbook row) {
        WordbookVo vo = new WordbookVo();
        vo.setId(book.getId());
        vo.setCode(book.getCode());
        vo.setName(book.getName());
        vo.setDescription(book.getDescription());
        vo.setCover(book.getCover());
        vo.setDifficulty(book.getDifficulty());
        vo.setWordCount(book.getWordCount());
        vo.setStatus(book.getStatus());
        vo.setSort(book.getSort());
        vo.setUpdateTime(book.getUpdateTime());
        if (row != null) {
            vo.setCurrentRoundNo(row.getCurrentRoundNo());
            vo.setLastStudyTime(row.getLastStudyTime());
        }
        return vo;
    }
}
