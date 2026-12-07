-- Add persisted Phase 3 academic and placement-goal details.
-- Nullable columns preserve compatibility with existing accounts until onboarding.
ALTER TABLE `StudentProfile`
    ADD COLUMN `institution` VARCHAR(255) NULL,
    ADD COLUMN `discipline` VARCHAR(255) NULL,
    ADD COLUMN `graduationYear` INTEGER NULL,
    ADD COLUMN `placementGoal` ENUM('SERVICE_BASED_SDE', 'PRODUCT_BASED_SDE', 'CORE_ANALYST') NULL,
    ADD COLUMN `onboardingCompletedAt` DATETIME(3) NULL;
