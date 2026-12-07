-- CreateTable
CREATE TABLE `AdaptiveEvaluationRun` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `trigger` ENUM('MANUAL', 'WEEKLY') NOT NULL,
    `status` ENUM('QUEUED', 'RUNNING', 'SUCCEEDED', 'PARTIAL', 'FAILED') NOT NULL DEFAULT 'QUEUED',
    `idempotencyKey` VARCHAR(191) NOT NULL,
    `attempt` INTEGER NOT NULL DEFAULT 0,
    `startedAt` DATETIME(3) NULL,
    `finishedAt` DATETIME(3) NULL,
    `competencySnapshotId` VARCHAR(191) NULL,
    `skillGapSnapshotId` VARCHAR(191) NULL,
    `roadmapVersionId` VARCHAR(191) NULL,
    `summary` VARCHAR(1000) NULL,
    `errorCode` VARCHAR(80) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AdaptiveEvaluationRun_status_createdAt_idx`(`status`, `createdAt`),
    INDEX `AdaptiveEvaluationRun_userId_createdAt_idx`(`userId`, `createdAt`),
    UNIQUE INDEX `AdaptiveEvaluationRun_userId_idempotencyKey_key`(`userId`, `idempotencyKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `UserNotification` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `type` ENUM('EVALUATION_CHANGED') NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `body` VARCHAR(1000) NOT NULL,
    `href` VARCHAR(500) NOT NULL,
    `dedupeKey` VARCHAR(191) NOT NULL,
    `readAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `UserNotification_userId_readAt_createdAt_idx`(`userId`, `readAt`, `createdAt`),
    UNIQUE INDEX `UserNotification_userId_dedupeKey_key`(`userId`, `dedupeKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AdaptiveEvaluationRun` ADD CONSTRAINT `AdaptiveEvaluationRun_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdaptiveEvaluationRun` ADD CONSTRAINT `AdaptiveEvaluationRun_competencySnapshotId_fkey` FOREIGN KEY (`competencySnapshotId`) REFERENCES `CompetencySnapshot`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdaptiveEvaluationRun` ADD CONSTRAINT `AdaptiveEvaluationRun_skillGapSnapshotId_fkey` FOREIGN KEY (`skillGapSnapshotId`) REFERENCES `SkillGapSnapshot`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdaptiveEvaluationRun` ADD CONSTRAINT `AdaptiveEvaluationRun_roadmapVersionId_fkey` FOREIGN KEY (`roadmapVersionId`) REFERENCES `RoadmapVersion`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserNotification` ADD CONSTRAINT `UserNotification_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
