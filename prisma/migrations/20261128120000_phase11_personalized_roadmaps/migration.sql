ALTER TABLE `LearningTopic` ADD COLUMN `competencyDimension` ENUM('DSA', 'CONSISTENCY', 'PRACTICE_DEPTH', 'TOPIC_BREADTH') NULL;

CREATE TABLE `RoadmapVersion` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `competencySnapshotId` VARCHAR(191) NOT NULL,
    `skillGapSnapshotId` VARCHAR(191) NOT NULL,
    `placementGoal` ENUM('SERVICE_BASED_SDE', 'PRODUCT_BASED_SDE', 'CORE_ANALYST') NOT NULL,
    `version` INTEGER NOT NULL,
    `inputFingerprint` CHAR(64) NOT NULL,
    `changeSummary` VARCHAR(2000) NOT NULL,
    `isCurrent` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `RoadmapVersion_userId_version_key` (`userId`, `version`),
    INDEX `RoadmapVersion_userId_isCurrent_createdAt_idx` (`userId`, `isCurrent`, `createdAt`),
    INDEX `RoadmapVersion_skillGapSnapshotId_idx` (`skillGapSnapshotId`),
    INDEX `RoadmapVersion_competencySnapshotId_idx` (`competencySnapshotId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `RoadmapItem` (
    `id` VARCHAR(191) NOT NULL,
    `roadmapVersionId` VARCHAR(191) NOT NULL,
    `topicId` VARCHAR(191) NOT NULL,
    `priority` INTEGER NOT NULL,
    `reason` VARCHAR(1000) NOT NULL,
    `prerequisites` JSON NOT NULL,
    `resources` JSON NOT NULL,
    `status` ENUM('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED') NOT NULL DEFAULT 'NOT_STARTED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    UNIQUE INDEX `RoadmapItem_roadmapVersionId_topicId_key` (`roadmapVersionId`, `topicId`),
    INDEX `RoadmapItem_roadmapVersionId_priority_idx` (`roadmapVersionId`, `priority`),
    INDEX `RoadmapItem_topicId_idx` (`topicId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `RoadmapVersion` ADD CONSTRAINT `RoadmapVersion_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `RoadmapVersion` ADD CONSTRAINT `RoadmapVersion_competencySnapshotId_fkey` FOREIGN KEY (`competencySnapshotId`) REFERENCES `CompetencySnapshot`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `RoadmapVersion` ADD CONSTRAINT `RoadmapVersion_skillGapSnapshotId_fkey` FOREIGN KEY (`skillGapSnapshotId`) REFERENCES `SkillGapSnapshot`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `RoadmapItem` ADD CONSTRAINT `RoadmapItem_roadmapVersionId_fkey` FOREIGN KEY (`roadmapVersionId`) REFERENCES `RoadmapVersion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `RoadmapItem` ADD CONSTRAINT `RoadmapItem_topicId_fkey` FOREIGN KEY (`topicId`) REFERENCES `LearningTopic`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
