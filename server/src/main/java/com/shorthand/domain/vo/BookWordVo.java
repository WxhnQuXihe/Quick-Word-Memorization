package com.shorthand.domain.vo;

import lombok.Data;

@Data
public class BookWordVo {
    private Long id;
    private String word;
    private String phoneticUk;
    private String phoneticUs;
}
