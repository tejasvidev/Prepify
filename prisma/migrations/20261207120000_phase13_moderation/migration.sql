-- AlterTable
ALTER TABLE `LearningResource` ADD COLUMN `submissionId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `UserNotification` MODIFY `type` ENUM('EVALUATION_CHANGED', 'RESOURCE_SUBMISSION_REVIEWED') NOT NULL;

-- CreateTable
CREATE TABLE `ResourceSubmission` (
    `id` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(191) NOT NULL,
    `topicId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `description` TEXT NULL,
    `url` VARCHAR(2048) NOT NULL,
    `kind` VARCHAR(32) NOT NULL DEFAULT 'article',
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CHANGES_REQUESTED', 'WITHDRAWN') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ResourceSubmission_studentId_status_createdAt_idx`(`studentId`, `status`, `createdAt`),
    INDEX `ResourceSubmission_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ResourceSubmissionReview` (
    `id` VARCHAR(191) NOT NULL,
    `submissionId` VARCHAR(191) NOT NULL,
    `reviewerId` VARCHAR(191) NULL,
    `decision` ENUM('APPROVED', 'REJECTED', 'CHANGES_REQUESTED') NOT NULL,
    `reason` VARCHAR(1000) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ResourceSubmissionReview_submissionId_createdAt_idx`(`submissionId`, `createdAt`),
    INDEX `ResourceSubmissionReview_reviewerId_createdAt_idx`(`reviewerId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `LearningResource_submissionId_key` ON `LearningResource`(`submissionId`);

-- AddForeignKey
ALTER TABLE `LearningResource` ADD CONSTRAINT `LearningResource_submissionId_fkey` FOREIGN KEY (`submissionId`) REFERENCES `ResourceSubmission`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ResourceSubmission` ADD CONSTRAINT `ResourceSubmission_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ResourceSubmission` ADD CONSTRAINT `ResourceSubmission_topicId_fkey` FOREIGN KEY (`topicId`) REFERENCES `LearningTopic`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ResourceSubmissionReview` ADD CONSTRAINT `ResourceSubmissionReview_submissionId_fkey` FOREIGN KEY (`submissionId`) REFERENCES `ResourceSubmission`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ResourceSubmissionReview` ADD CONSTRAINT `ResourceSubmissionReview_reviewerId_fkey` FOREIGN KEY (`reviewerId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
