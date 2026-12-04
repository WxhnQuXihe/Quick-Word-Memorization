package com.shorthand.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("study_group_pass")
public class StudyGroupPass {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long userId;
    private Long wordbookId;
    private Integer roundNo;
    private Long groupId;
    private Long wordId;
    private LocalDateTime createTime;
}
