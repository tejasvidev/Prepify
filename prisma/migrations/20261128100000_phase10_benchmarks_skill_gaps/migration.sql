CREATE TABLE `BenchmarkVersion` (
    `id` VARCHAR(191) NOT NULL,
    `placementGoal` ENUM('SERVICE_BASED_SDE', 'PRODUCT_BASED_SDE', 'CORE_ANALYST') NOT NULL,
    `version` INTEGER NOT NULL,
    `label` VARCHAR(120) NOT NULL,
    `rationale` VARCHAR(1000) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `effectiveAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdByUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `BenchmarkVersion_placementGoal_version_key` (`placementGoal`, `version`),
    INDEX `BenchmarkVersion_placementGoal_isActive_version_idx` (`placementGoal`, `isActive`, `version`),
    INDEX `BenchmarkVersion_createdByUserId_idx` (`createdByUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `CompetencyBenchmark` (
    `id` VARCHAR(191) NOT NULL,
    `benchmarkVersionId` VARCHAR(191) NOT NULL,
    `dimension` ENUM('DSA', 'CONSISTENCY', 'PRACTICE_DEPTH', 'TOPIC_BREADTH') NOT NULL,
    `targetValue` DECIMAL(5,2) NOT NULL,
    UNIQUE INDEX `CompetencyBenchmark_benchmarkVersionId_dimension_key` (`benchmarkVersionId`, `dimension`),
    INDEX `CompetencyBenchmark_dimension_idx` (`dimension`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `SkillGapSnapshot` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `competencySnapshotId` VARCHAR(191) NOT NULL,
    `benchmarkVersionId` VARCHAR(191) NOT NULL,
    `placementGoal` ENUM('SERVICE_BASED_SDE', 'PRODUCT_BASED_SDE', 'CORE_ANALYST') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `sg_user_comp_bench_key` (`userId`, `competencySnapshotId`, `benchmarkVersionId`),
    INDEX `SkillGapSnapshot_userId_createdAt_idx` (`userId`, `createdAt`),
    INDEX `SkillGapSnapshot_competencySnapshotId_idx` (`competencySnapshotId`),
    INDEX `SkillGapSnapshot_benchmarkVersionId_idx` (`benchmarkVersionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `SkillGap` (
    `id` VARCHAR(191) NOT NULL,
    `snapshotId` VARCHAR(191) NOT NULL,
    `dimension` ENUM('DSA', 'CONSISTENCY', 'PRACTICE_DEPTH', 'TOPIC_BREADTH') NOT NULL,
    `status` ENUM('GAP', 'ON_TARGET', 'STRENGTH', 'UNAVAILABLE') NOT NULL,
    `learnerValue` DECIMAL(5,2) NULL,
    `targetValue` DECIMAL(5,2) NOT NULL,
    `delta` DECIMAL(6,2) NULL,
    `priorityRank` INTEGER NULL,
    `explanation` VARCHAR(1000) NOT NULL,
    UNIQUE INDEX `SkillGap_snapshotId_dimension_key` (`snapshotId`, `dimension`),
    INDEX `SkillGap_snapshotId_status_priorityRank_idx` (`snapshotId`, `status`, `priorityRank`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `BenchmarkVersion` ADD CONSTRAINT `BenchmarkVersion_createdByUserId_fkey` FOREIGN KEY (`createdByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `CompetencyBenchmark` ADD CONSTRAINT `CompetencyBenchmark_benchmarkVersionId_fkey` FOREIGN KEY (`benchmarkVersionId`) REFERENCES `BenchmarkVersion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `SkillGapSnapshot` ADD CONSTRAINT `SkillGapSnapshot_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `SkillGapSnapshot` ADD CONSTRAINT `SkillGapSnapshot_competencySnapshotId_fkey` FOREIGN KEY (`competencySnapshotId`) REFERENCES `CompetencySnapshot`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `SkillGapSnapshot` ADD CONSTRAINT `SkillGapSnapshot_benchmarkVersionId_fkey` FOREIGN KEY (`benchmarkVersionId`) REFERENCES `BenchmarkVersion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `SkillGap` ADD CONSTRAINT `SkillGap_snapshotId_fkey` FOREIGN KEY (`snapshotId`) REFERENCES `SkillGapSnapshot`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
