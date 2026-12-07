-- Add the first editable learning-content entity and generic audit targets.
CREATE TABLE `Subject` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(100) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `description` TEXT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE INDEX `Subject_slug_key` (`slug`),
    UNIQUE INDEX `Subject_name_key` (`name`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `Subject` (`id`, `slug`, `name`, `description`, `isActive`, `sortOrder`, `createdAt`, `updatedAt`) VALUES
    ('subject-dsa', 'dsa', 'Data Structures and Algorithms', NULL, true, 10, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('subject-dbms', 'dbms', 'Database Management Systems', NULL, true, 20, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('subject-os', 'operating-systems', 'Operating Systems', NULL, true, 30, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('subject-cn', 'computer-networks', 'Computer Networks', NULL, true, 40, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('subject-aptitude', 'aptitude', 'Aptitude', NULL, true, 50, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
    ('subject-interview', 'interview-preparation', 'Interview Preparation', NULL, true, 60, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3));

ALTER TABLE `AuditLog`
    MODIFY `targetUserId` VARCHAR(191) NULL,
    ADD COLUMN `targetType` VARCHAR(32) NOT NULL DEFAULT 'user',
    ADD COLUMN `targetId` VARCHAR(191) NULL,
    ADD INDEX `AuditLog_targetType_targetId_createdAt_idx` (`targetType`, `targetId`, `createdAt`);
