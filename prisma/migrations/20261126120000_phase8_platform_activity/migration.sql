-- Phase 8: consented platform profiles, sync history, and source-preserving activity.
CREATE TABLE `ConnectedPlatform` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `platform` ENUM('LEETCODE','CODECHEF','HACKERRANK','GEEKSFORGEEKS') NOT NULL,
  `externalHandle` VARCHAR(255) NOT NULL,
  `profileUrl` VARCHAR(2048) NULL,
  `consentedAt` DATETIME(3) NOT NULL,
  `disconnectedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `ConnectedPlatform_userId_platform_key` (`userId`,`platform`),
  INDEX `ConnectedPlatform_userId_disconnectedAt_idx` (`userId`,`disconnectedAt`),
  CONSTRAINT `ConnectedPlatform_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `PlatformSync` (
  `id` VARCHAR(191) NOT NULL,
  `connectionId` VARCHAR(191) NOT NULL,
  `status` ENUM('STARTED','SUCCEEDED','PARTIAL','FAILED','UNAVAILABLE') NOT NULL,
  `startedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `finishedAt` DATETIME(3) NULL,
  `activityCount` INTEGER NOT NULL DEFAULT 0,
  `availableFields` JSON NULL,
  `errorCode` VARCHAR(80) NULL,
  `safeMessage` VARCHAR(500) NULL,
  PRIMARY KEY (`id`),
  INDEX `PlatformSync_connectionId_startedAt_idx` (`connectionId`,`startedAt`),
  CONSTRAINT `PlatformSync_connectionId_fkey` FOREIGN KEY (`connectionId`) REFERENCES `ConnectedPlatform` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `CodingActivity` (
  `id` VARCHAR(191) NOT NULL,
  `connectionId` VARCHAR(191) NOT NULL,
  `externalActivityId` VARCHAR(255) NOT NULL,
  `externalProblemId` VARCHAR(255) NULL,
  `title` VARCHAR(500) NULL,
  `topic` VARCHAR(255) NULL,
  `difficulty` VARCHAR(32) NULL,
  `completionStatus` VARCHAR(32) NULL,
  `activityAt` DATETIME(3) NULL,
  `retrievedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `sourceMetadata` JSON NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `CodingActivity_connectionId_externalActivityId_key` (`connectionId`,`externalActivityId`),
  INDEX `CodingActivity_connectionId_activityAt_idx` (`connectionId`,`activityAt`),
  INDEX `CodingActivity_topic_difficulty_completionStatus_idx` (`topic`,`difficulty`,`completionStatus`),
  CONSTRAINT `CodingActivity_connectionId_fkey` FOREIGN KEY (`connectionId`) REFERENCES `ConnectedPlatform` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
