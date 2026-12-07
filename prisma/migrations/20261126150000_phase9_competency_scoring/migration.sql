-- Phase 9: versioned provisional scoring configuration and immutable score snapshots.
CREATE TABLE `CompetencyWeightVersion` (
  `id` VARCHAR(191) NOT NULL,
  `version` INTEGER NOT NULL,
  `label` VARCHAR(120) NOT NULL,
  `rulesetVersion` VARCHAR(40) NOT NULL,
  `configuration` JSON NOT NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT false,
  `createdByUserId` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `CompetencyWeightVersion_version_key` (`version`),
  INDEX `CompetencyWeightVersion_isActive_version_idx` (`isActive`,`version`),
  CONSTRAINT `CompetencyWeightVersion_createdByUserId_fkey` FOREIGN KEY (`createdByUserId`) REFERENCES `User` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `CompetencySnapshot` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `weightVersionId` VARCHAR(191) NOT NULL,
  `asOfAt` DATETIME(3) NOT NULL,
  `inputFingerprint` CHAR(64) NOT NULL,
  `sourceActivityCount` INTEGER NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `CompetencySnapshot_userId_weightVersionId_inputFingerprint_key` (`userId`,`weightVersionId`,`inputFingerprint`),
  INDEX `CompetencySnapshot_userId_createdAt_idx` (`userId`,`createdAt`),
  CONSTRAINT `CompetencySnapshot_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `CompetencySnapshot_weightVersionId_fkey` FOREIGN KEY (`weightVersionId`) REFERENCES `CompetencyWeightVersion` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `CompetencyScore` (
  `id` VARCHAR(191) NOT NULL,
  `snapshotId` VARCHAR(191) NOT NULL,
  `dimension` ENUM('DSA','CONSISTENCY','PRACTICE_DEPTH','TOPIC_BREADTH') NOT NULL,
  `status` ENUM('AVAILABLE','INSUFFICIENT_EVIDENCE','UNAVAILABLE') NOT NULL,
  `score` DECIMAL(5,2) NULL,
  `availableFeatureWeights` JSON NOT NULL,
  `evidence` JSON NOT NULL,
  `explanation` VARCHAR(1000) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `CompetencyScore_snapshotId_dimension_key` (`snapshotId`,`dimension`),
  INDEX `CompetencyScore_dimension_status_idx` (`dimension`,`status`),
  CONSTRAINT `CompetencyScore_snapshotId_fkey` FOREIGN KEY (`snapshotId`) REFERENCES `CompetencySnapshot` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `CompetencyWeightVersion` (`id`, `version`, `label`, `rulesetVersion`, `configuration`, `isActive`, `createdByUserId`, `createdAt`)
VALUES (
  'competency-weight-v1-provisional',
  1,
  'Provisional rule-based weights',
  'rule-v1',
  '{"weights":{"DSA":{"solved":250,"difficulty":250,"recency":100,"coverage":400},"CONSISTENCY":{"solved":200,"difficulty":0,"recency":800,"coverage":0},"PRACTICE_DEPTH":{"solved":150,"difficulty":700,"recency":100,"coverage":50},"TOPIC_BREADTH":{"solved":100,"difficulty":0,"recency":100,"coverage":800}},"normalization":{"solvedCountForFullScore":50,"topicCountForFullScore":8,"practiceDaysForFullScore":14,"recencyHalfLifeDays":30,"minimumStatusKnownProblemsForDsa":5,"minimumPracticeDays":2,"minimumSolvedWithDifficulty":3,"minimumDistinctTopics":2}}',
  true,
  NULL,
  CURRENT_TIMESTAMP(3)
);
