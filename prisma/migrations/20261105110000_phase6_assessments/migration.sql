-- Phase 6: aptitude topics, versioned assessments, private attempts and review snapshots.
CREATE TABLE `AptitudeCategory` (
  `id` VARCHAR(191) NOT NULL,
  `slug` VARCHAR(100) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `sortOrder` INTEGER NOT NULL DEFAULT 0,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `AptitudeCategory_slug_key` (`slug`),
  UNIQUE INDEX `AptitudeCategory_name_key` (`name`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `AptitudeTopic` (
  `id` VARCHAR(191) NOT NULL,
  `categoryId` VARCHAR(191) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `sortOrder` INTEGER NOT NULL DEFAULT 0,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `AptitudeTopic_categoryId_slug_key` (`categoryId`, `slug`),
  INDEX `AptitudeTopic_categoryId_isActive_sortOrder_idx` (`categoryId`, `isActive`, `sortOrder`),
  CONSTRAINT `AptitudeTopic_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `AptitudeCategory` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Assessment` (
  `id` VARCHAR(191) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT NULL,
  `instructions` TEXT NULL,
  `kind` ENUM('APTITUDE', 'QUIZ', 'MOCK') NOT NULL,
  `learningTopicId` VARCHAR(191) NULL,
  `durationMinutes` INTEGER NULL,
  `questionLimit` INTEGER NULL,
  `contentVersion` INTEGER NOT NULL DEFAULT 1,
  `isPublished` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `Assessment_kind_isPublished_updatedAt_idx` (`kind`, `isPublished`, `updatedAt`),
  INDEX `Assessment_learningTopicId_isPublished_idx` (`learningTopicId`, `isPublished`),
  CONSTRAINT `Assessment_learningTopicId_fkey` FOREIGN KEY (`learningTopicId`) REFERENCES `LearningTopic` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `AssessmentQuestion` (
  `id` VARCHAR(191) NOT NULL,
  `assessmentId` VARCHAR(191) NOT NULL,
  `aptitudeTopicId` VARCHAR(191) NULL,
  `prompt` TEXT NOT NULL,
  `options` JSON NOT NULL,
  `correctOption` INTEGER NOT NULL,
  `explanation` TEXT NULL,
  `difficulty` VARCHAR(24) NOT NULL DEFAULT 'medium',
  `version` INTEGER NOT NULL DEFAULT 1,
  `sortOrder` INTEGER NOT NULL DEFAULT 0,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `AssessmentQuestion_assessmentId_isActive_sortOrder_idx` (`assessmentId`, `isActive`, `sortOrder`),
  INDEX `AssessmentQuestion_aptitudeTopicId_isActive_idx` (`aptitudeTopicId`, `isActive`),
  CONSTRAINT `AssessmentQuestion_assessmentId_fkey` FOREIGN KEY (`assessmentId`) REFERENCES `Assessment` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `AssessmentQuestion_aptitudeTopicId_fkey` FOREIGN KEY (`aptitudeTopicId`) REFERENCES `AptitudeTopic` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `AssessmentAttempt` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `assessmentId` VARCHAR(191) NOT NULL,
  `assessmentVersion` INTEGER NOT NULL,
  `status` ENUM('IN_PROGRESS', 'SUBMITTED') NOT NULL DEFAULT 'IN_PROGRESS',
  `startedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `expiresAt` DATETIME(3) NULL,
  `submittedAt` DATETIME(3) NULL,
  `score` INTEGER NULL,
  `correctCount` INTEGER NULL,
  `totalCount` INTEGER NOT NULL,
  `elapsedSeconds` INTEGER NULL,
  PRIMARY KEY (`id`),
  INDEX `AssessmentAttempt_userId_status_startedAt_idx` (`userId`, `status`, `startedAt`),
  INDEX `AssessmentAttempt_assessmentId_submittedAt_idx` (`assessmentId`, `submittedAt`),
  CONSTRAINT `AssessmentAttempt_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `AssessmentAttempt_assessmentId_fkey` FOREIGN KEY (`assessmentId`) REFERENCES `Assessment` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `AssessmentAttemptItem` (
  `id` VARCHAR(191) NOT NULL,
  `attemptId` VARCHAR(191) NOT NULL,
  `questionId` VARCHAR(191) NOT NULL,
  `snapshot` JSON NOT NULL,
  `selectedOption` INTEGER NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `AssessmentAttemptItem_attemptId_questionId_key` (`attemptId`, `questionId`),
  INDEX `AssessmentAttemptItem_questionId_idx` (`questionId`),
  CONSTRAINT `AssessmentAttemptItem_attemptId_fkey` FOREIGN KEY (`attemptId`) REFERENCES `AssessmentAttempt` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `AptitudeCategory` (`id`, `slug`, `name`, `sortOrder`, `isActive`, `createdAt`, `updatedAt`) VALUES
  ('apt-category-quantitative', 'quantitative-aptitude', 'Quantitative Aptitude', 1, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-category-logical', 'logical-reasoning', 'Logical Reasoning', 2, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-category-verbal', 'verbal-ability', 'Verbal Ability', 3, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3));

INSERT INTO `AptitudeTopic` (`id`, `categoryId`, `slug`, `name`, `sortOrder`, `isActive`, `createdAt`, `updatedAt`) VALUES
  ('apt-topic-percentages', 'apt-category-quantitative', 'percentages', 'Percentages', 1, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-profit-loss', 'apt-category-quantitative', 'profit-and-loss', 'Profit and Loss', 2, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-ratio-proportion', 'apt-category-quantitative', 'ratio-and-proportion', 'Ratio and Proportion', 3, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-averages', 'apt-category-quantitative', 'averages', 'Averages', 4, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-time-work', 'apt-category-quantitative', 'time-and-work', 'Time and Work', 5, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-speed-distance', 'apt-category-quantitative', 'time-speed-distance', 'Time, Speed and Distance', 6, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-probability', 'apt-category-quantitative', 'probability', 'Probability', 7, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-permutations', 'apt-category-quantitative', 'permutations-combinations', 'Permutations and Combinations', 8, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-number-systems', 'apt-category-quantitative', 'number-systems', 'Number Systems', 9, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-data-interpretation', 'apt-category-quantitative', 'data-interpretation', 'Data Interpretation', 10, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-series', 'apt-category-logical', 'series', 'Series', 1, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-coding-decoding', 'apt-category-logical', 'coding-decoding', 'Coding-Decoding', 2, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-blood-relations', 'apt-category-logical', 'blood-relations', 'Blood Relations', 3, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-direction-sense', 'apt-category-logical', 'direction-sense', 'Direction Sense', 4, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-seating-arrangements', 'apt-category-logical', 'seating-arrangements', 'Seating Arrangements', 5, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-puzzles', 'apt-category-logical', 'puzzles', 'Puzzles', 6, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-syllogisms', 'apt-category-logical', 'syllogisms', 'Syllogisms', 7, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-analytical-reasoning', 'apt-category-logical', 'analytical-reasoning', 'Analytical Reasoning', 8, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-grammar', 'apt-category-verbal', 'grammar', 'Grammar', 1, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-vocabulary', 'apt-category-verbal', 'vocabulary', 'Vocabulary', 2, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-reading-comprehension', 'apt-category-verbal', 'reading-comprehension', 'Reading Comprehension', 3, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-sentence-correction', 'apt-category-verbal', 'sentence-correction', 'Sentence Correction', 4, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-para-jumbles', 'apt-category-verbal', 'para-jumbles', 'Para Jumbles', 5, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('apt-topic-verbal-reasoning', 'apt-category-verbal', 'verbal-reasoning', 'Verbal Reasoning', 6, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3));
