-- Phase 6 follow-up: let mock tests mix configured subject and aptitude topics,
-- and let aptitude/topic quizzes optionally filter by question difficulty.
ALTER TABLE `Assessment`
  ADD COLUMN `difficultyFilter` VARCHAR(24) NULL;

ALTER TABLE `AssessmentQuestion`
  ADD COLUMN `learningTopicId` VARCHAR(191) NULL,
  ADD INDEX `AssessmentQuestion_learningTopicId_isActive_idx` (`learningTopicId`, `isActive`),
  ADD CONSTRAINT `AssessmentQuestion_learningTopicId_fkey` FOREIGN KEY (`learningTopicId`) REFERENCES `LearningTopic` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;
