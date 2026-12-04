-- 本轮先过记录：只用于排除当前轮，进入下一轮时清理
-- 生产库执行一次；表已存在时先检查，不要重复建表。

CREATE TABLE IF NOT EXISTS study_group_pass (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     BIGINT UNSIGNED NOT NULL,
  wordbook_id BIGINT UNSIGNED NOT NULL,
  round_no    INT             NOT NULL,
  group_id    BIGINT UNSIGNED NOT NULL,
  word_id     BIGINT UNSIGNED NOT NULL,
  create_time DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_book_round_word (user_id, wordbook_id, round_no, word_id),
  KEY idx_user_book_round (user_id, wordbook_id, round_no),
  KEY idx_group (group_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '本轮先过记录（临时）';
