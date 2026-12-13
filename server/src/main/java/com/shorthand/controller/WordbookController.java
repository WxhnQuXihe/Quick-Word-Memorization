package com.shorthand.controller;

import com.shorthand.common.Result;
import com.shorthand.service.IWordbookService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "用户-词书")
@RestController
@RequestMapping("/api/wordbooks")
@RequiredArgsConstructor
public class WordbookController {
    private final IWordbookService wordbookService;

    @GetMapping
    public Result list(@RequestAttribute(value = "userId", required = false) Long userId) {
        return Result.ok(wordbookService.listPublished(userId));
    }

    @GetMapping("/mine")
    public Result mine(@RequestAttribute("userId") Long userId) {
        return Result.ok(wordbookService.mine(userId));
    }

    @PostMapping("/{id}/select")
    public Result select(@RequestAttribute("userId") Long userId, @PathVariable("id") Long id) {
        return Result.ok(wordbookService.select(userId, id));
    }

    @GetMapping("/{id}/words")
    public Result words(@PathVariable("id") Long id,
                        @RequestParam(defaultValue = "1") long pageNo,
                        @RequestParam(defaultValue = "50") long pageSize,
                        @RequestParam(required = false) String keyword) {
        return Result.ok(wordbookService.listWords(id, pageNo, pageSize, keyword));
    }

    @GetMapping("/{id}/words/{wordId}")
    public Result wordDetail(@PathVariable("id") Long id, @PathVariable("wordId") Long wordId) {
        return Result.ok(wordbookService.wordDetail(id, wordId));
    }
}
