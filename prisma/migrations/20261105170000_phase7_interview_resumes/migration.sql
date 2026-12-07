-- Phase 7: interview preparation content/progress and private resume versions.
CREATE TABLE `InterviewCategory` (
  `id` VARCHAR(191) NOT NULL,
  `slug` VARCHAR(100) NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `sortOrder` INTEGER NOT NULL DEFAULT 0,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `InterviewCategory_slug_key` (`slug`),
  UNIQUE INDEX `InterviewCategory_name_key` (`name`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `InterviewQuestion` (
  `id` VARCHAR(191) NOT NULL,
  `categoryId` VARCHAR(191) NOT NULL,
  `prompt` TEXT NOT NULL,
  `referenceAnswer` TEXT NULL,
  `referenceUrl` VARCHAR(2048) NULL,
  `difficulty` VARCHAR(24) NOT NULL DEFAULT 'medium',
  `sortOrder` INTEGER NOT NULL DEFAULT 0,
  `isPublished` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `InterviewQuestion_categoryId_isPublished_difficulty_sortOrde_idx` (`categoryId`, `isPublished`, `difficulty`, `sortOrder`),
  CONSTRAINT `InterviewQuestion_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `InterviewCategory` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `InterviewQuestionProgress` (
  `userId` VARCHAR(191) NOT NULL,
  `questionId` VARCHAR(191) NOT NULL,
  `status` ENUM('NOT_STARTED', 'IN_PROGRESS', 'PREPARED', 'TO_REVISE') NOT NULL DEFAULT 'NOT_STARTED',
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`userId`, `questionId`),
  INDEX `InterviewQuestionProgress_userId_status_updatedAt_idx` (`userId`, `status`, `updatedAt`),
  CONSTRAINT `InterviewQuestionProgress_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `InterviewQuestionProgress_questionId_fkey` FOREIGN KEY (`questionId`) REFERENCES `InterviewQuestion` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `InterviewQuestionBookmark` (
  `userId` VARCHAR(191) NOT NULL,
  `questionId` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`userId`, `questionId`),
  INDEX `InterviewQuestionBookmark_questionId_idx` (`questionId`),
  CONSTRAINT `InterviewQuestionBookmark_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `InterviewQuestionBookmark_questionId_fkey` FOREIGN KEY (`questionId`) REFERENCES `InterviewQuestion` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Resume` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `label` VARCHAR(120) NOT NULL,
  `targetRole` VARCHAR(160) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `Resume_userId_updatedAt_idx` (`userId`, `updatedAt`),
  CONSTRAINT `Resume_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ResumeVersion` (
  `id` VARCHAR(191) NOT NULL,
  `resumeId` VARCHAR(191) NOT NULL,
  `versionNumber` INTEGER NOT NULL,
  `originalFilename` VARCHAR(255) NOT NULL,
  `storageKey` VARCHAR(36) NOT NULL,
  `mimeType` VARCHAR(120) NOT NULL,
  `sizeBytes` INTEGER NOT NULL,
  `sha256` CHAR(64) NOT NULL,
  `notes` VARCHAR(500) NULL,
  `uploadedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `ResumeVersion_storageKey_key` (`storageKey`),
  UNIQUE INDEX `ResumeVersion_resumeId_versionNumber_key` (`resumeId`, `versionNumber`),
  INDEX `ResumeVersion_resumeId_uploadedAt_idx` (`resumeId`, `uploadedAt`),
  CONSTRAINT `ResumeVersion_resumeId_fkey` FOREIGN KEY (`resumeId`) REFERENCES `Resume` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `InterviewCategory` (`id`, `slug`, `name`, `sortOrder`, `isActive`, `createdAt`, `updatedAt`) VALUES
  ('interview-cat-dsa', 'dsa', 'DSA Interview Questions', 1, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('interview-cat-dbms', 'dbms', 'DBMS Interview Questions', 2, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('interview-cat-os', 'operating-systems', 'Operating Systems Interview Questions', 3, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('interview-cat-cn', 'computer-networks', 'Computer Networks Interview Questions', 4, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('interview-cat-programming', 'programming-fundamentals', 'Programming-Language Fundamentals', 5, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('interview-cat-oop', 'oop', 'Object-Oriented Programming', 6, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('interview-cat-projects', 'project-based', 'Project-Based Questions', 7, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('interview-cat-introduction', 'self-introduction-hr', 'Self-Introduction and HR', 8, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('interview-cat-behavioral', 'behavioral-situational', 'Behavioral and Situational Questions', 9, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
  ('interview-cat-role-research', 'company-role-research', 'Company and Role Research', 10, true, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3));
