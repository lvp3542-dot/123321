-- 数据库索引创建脚本
-- 执行方式：在Supabase SQL Editor中运行

-- 用户表索引
CREATE INDEX IF NOT EXISTS idx_profiles_id ON profiles(id);
CREATE INDEX IF NOT EXISTS idx_profiles_is_admin ON profiles(is_admin);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON profiles(created_at DESC);

-- 隐患表索引（高频查询）
CREATE INDEX IF NOT EXISTS idx_hazards_user_id ON hazards(user_id);
CREATE INDEX IF NOT EXISTS idx_hazards_status ON hazards(status);
CREATE INDEX IF NOT EXISTS idx_hazards_type ON hazards(type);
CREATE INDEX IF NOT EXISTS idx_hazards_level ON hazards(level);
CREATE INDEX IF NOT EXISTS idx_hazards_inspection_date ON hazards(inspection_date DESC);
CREATE INDEX IF NOT EXISTS idx_hazards_user_status ON hazards(user_id, status);  -- 组合索引：用户+状态
CREATE INDEX IF NOT EXISTS idx_hazards_user_date ON hazards(user_id, inspection_date DESC);  -- 组合索引：用户+日期

-- 培训表索引
CREATE INDEX IF NOT EXISTS idx_trainings_user_id ON trainings(user_id);
CREATE INDEX IF NOT EXISTS idx_trainings_training_date ON trainings(training_date DESC);
CREATE INDEX IF NOT EXISTS idx_trainings_user_date ON trainings(user_id, training_date DESC);

-- 用户积分表索引
CREATE INDEX IF NOT EXISTS idx_user_credits_user_id ON user_credits(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_credits_user_unique ON user_credits(user_id);  -- 确保一个用户只有一条积分记录

-- 积分流水表索引
CREATE INDEX IF NOT EXISTS idx_credit_logs_user_id ON credit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_logs_created_at ON credit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credit_logs_user_type ON credit_logs(user_id, type);

-- 知识库文件表索引
CREATE INDEX IF NOT EXISTS idx_knowledge_files_category ON knowledge_files(category);
CREATE INDEX IF NOT EXISTS idx_knowledge_files_created_at ON knowledge_files(created_at DESC);

-- 整改记录表索引
CREATE INDEX IF NOT EXISTS idx_rectifications_hazard_id ON rectifications(hazard_id);
CREATE INDEX IF NOT EXISTS idx_rectifications_user_id ON rectifications(user_id);
CREATE INDEX IF NOT EXISTS idx_rectifications_status ON rectifications(status);

-- 免责申请表索引
CREATE INDEX IF NOT EXISTS idx_exemptions_user_id ON exemptions(user_id);
CREATE INDEX IF NOT EXISTS idx_exemptions_status ON exemptions(status);
CREATE INDEX IF NOT EXISTS idx_exemptions_created_at ON exemptions(created_at DESC);

-- 投诉建议表索引
CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_type ON feedback(type);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at DESC);

-- 聊天记录表索引
CREATE INDEX IF NOT EXISTS idx_chat_history_user_id ON chat_history(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_history_created_at ON chat_history(created_at DESC);

-- 说明：
-- 1. 单字段索引用于单一条件查询（如WHERE user_id = xxx）
-- 2. 组合索引用于多条件查询（如WHERE user_id = xxx AND status = xxx）
-- 3. DESC降序索引用于时间排序查询（如ORDER BY created_at DESC）
-- 4. UNIQUE索引确保数据唯一性