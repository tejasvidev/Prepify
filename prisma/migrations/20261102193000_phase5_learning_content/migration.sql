-- Phase 5: add a configurable subject/unit/topic catalog, curated resources,
-- per-student topic progress, bookmarks, and prerequisite edges.
CREATE TABLE `LearningUnit` (
    `id` VARCHAR(191) NOT NULL,
    `subjectId` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `description` TEXT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    PRIMARY KEY (`id`),
    INDEX `LearningUnit_subjectId_isActive_sortOrder_idx` (`subjectId`, `isActive`, `sortOrder`),
    UNIQUE INDEX `LearningUnit_subjectId_slug_key` (`subjectId`, `slug`),
    CONSTRAINT `LearningUnit_subjectId_fkey` FOREIGN KEY (`subjectId`) REFERENCES `Subject` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `LearningTopic` (
    `id` VARCHAR(191) NOT NULL,
    `unitId` VARCHAR(191) NOT NULL,
    `parentId` VARCHAR(191) NULL,
    `slug` VARCHAR(120) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `description` TEXT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    PRIMARY KEY (`id`),
    INDEX `LearningTopic_unitId_parentId_isActive_sortOrder_idx` (`unitId`, `parentId`, `isActive`, `sortOrder`),
    UNIQUE INDEX `LearningTopic_unitId_parentId_slug_key` (`unitId`, `parentId`, `slug`),
    CONSTRAINT `LearningTopic_unitId_fkey` FOREIGN KEY (`unitId`) REFERENCES `LearningUnit` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `LearningTopic_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `LearningTopic` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `TopicPrerequisite` (
    `topicId` VARCHAR(191) NOT NULL,
    `prerequisiteId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`topicId`, `prerequisiteId`),
    INDEX `TopicPrerequisite_prerequisiteId_idx` (`prerequisiteId`),
    CONSTRAINT `TopicPrerequisite_topicId_fkey` FOREIGN KEY (`topicId`) REFERENCES `LearningTopic` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `TopicPrerequisite_prerequisiteId_fkey` FOREIGN KEY (`prerequisiteId`) REFERENCES `LearningTopic` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `LearningResource` (
    `id` VARCHAR(191) NOT NULL,
    `topicId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `description` TEXT NULL,
    `url` VARCHAR(2048) NOT NULL,
    `kind` VARCHAR(32) NOT NULL DEFAULT 'article',
    `difficulty` VARCHAR(24) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    PRIMARY KEY (`id`),
    INDEX `LearningResource_topicId_isActive_kind_idx` (`topicId`, `isActive`, `kind`),
    CONSTRAINT `LearningResource_topicId_fkey` FOREIGN KEY (`topicId`) REFERENCES `LearningTopic` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `LearnerTopicProgress` (
    `userId` VARCHAR(191) NOT NULL,
    `topicId` VARCHAR(191) NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'not_started',
    `startedAt` DATETIME(3) NULL,
    `completedAt` DATETIME(3) NULL,
    `updatedAt` DATETIME(3) NOT NULL,
    PRIMARY KEY (`userId`, `topicId`),
    INDEX `LearnerTopicProgress_userId_status_updatedAt_idx` (`userId`, `status`, `updatedAt`),
    CONSTRAINT `LearnerTopicProgress_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `LearnerTopicProgress_topicId_fkey` FOREIGN KEY (`topicId`) REFERENCES `LearningTopic` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ResourceBookmark` (
    `userId` VARCHAR(191) NOT NULL,
    `resourceId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`userId`, `resourceId`),
    INDEX `ResourceBookmark_resourceId_idx` (`resourceId`),
    CONSTRAINT `ResourceBookmark_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `ResourceBookmark_resourceId_fkey` FOREIGN KEY (`resourceId`) REFERENCES `LearningResource` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `LearningUnit` (`id`, `subjectId`, `slug`, `title`, `sortOrder`, `updatedAt`) VALUES
    ('unit-dsa-core', 'subject-dsa', 'core', 'Core DSA', 10, CURRENT_TIMESTAMP(3)),
    ('unit-dbms-core', 'subject-dbms', 'core', 'Core DBMS', 10, CURRENT_TIMESTAMP(3)),
    ('unit-os-core', 'subject-os', 'core', 'Core Operating Systems', 10, CURRENT_TIMESTAMP(3)),
    ('unit-cn-core', 'subject-cn', 'core', 'Core Computer Networks', 10, CURRENT_TIMESTAMP(3));

INSERT INTO `LearningTopic` (`id`, `unitId`, `parentId`, `slug`, `title`, `sortOrder`, `updatedAt`) VALUES
    ('topic-dsa-arrays-strings', 'unit-dsa-core', NULL, 'arrays-and-strings', 'Arrays and strings', 10, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-search-sort', 'unit-dsa-core', NULL, 'searching-and-sorting', 'Searching and sorting', 20, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-hashing', 'unit-dsa-core', NULL, 'hashing', 'Hashing', 30, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-two-pointers', 'unit-dsa-core', NULL, 'two-pointers', 'Two pointers', 40, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-sliding-window', 'unit-dsa-core', NULL, 'sliding-window', 'Sliding window', 50, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-linked-lists', 'unit-dsa-core', NULL, 'linked-lists', 'Linked lists', 60, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-stacks-queues', 'unit-dsa-core', NULL, 'stacks-and-queues', 'Stacks and queues', 70, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-trees', 'unit-dsa-core', NULL, 'trees-and-bsts', 'Trees and binary search trees', 80, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-heaps', 'unit-dsa-core', NULL, 'heaps-priority-queues', 'Heaps and priority queues', 90, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-graphs', 'unit-dsa-core', NULL, 'graphs', 'Graphs', 100, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-greedy', 'unit-dsa-core', NULL, 'greedy', 'Greedy algorithms', 110, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-backtracking', 'unit-dsa-core', NULL, 'backtracking', 'Backtracking', 120, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-dp', 'unit-dsa-core', NULL, 'dynamic-programming', 'Dynamic programming', 130, CURRENT_TIMESTAMP(3)),
    ('topic-dsa-patterns', 'unit-dsa-core', NULL, 'advanced-patterns', 'Advanced problem-solving patterns', 140, CURRENT_TIMESTAMP(3)),
    ('topic-dbms-er', 'unit-dbms-core', NULL, 'er-model', 'ER model', 10, CURRENT_TIMESTAMP(3)),
    ('topic-dbms-relational', 'unit-dbms-core', NULL, 'relational-model', 'Relational model', 20, CURRENT_TIMESTAMP(3)),
    ('topic-dbms-keys', 'unit-dbms-core', NULL, 'keys-constraints', 'Keys and constraints', 30, CURRENT_TIMESTAMP(3)),
    ('topic-dbms-algebra', 'unit-dbms-core', NULL, 'relational-algebra', 'Relational algebra', 40, CURRENT_TIMESTAMP(3)),
    ('topic-dbms-sql', 'unit-dbms-core', NULL, 'sql', 'SQL', 50, CURRENT_TIMESTAMP(3)),
    ('topic-dbms-joins', 'unit-dbms-core', NULL, 'joins-subqueries', 'Joins and subqueries', 60, CURRENT_TIMESTAMP(3)),
    ('topic-dbms-fd', 'unit-dbms-core', NULL, 'functional-dependencies', 'Functional dependencies', 70, CURRENT_TIMESTAMP(3)),
    ('topic-dbms-normalization', 'unit-dbms-core', NULL, 'normalization', 'Normalization', 80, CURRENT_TIMESTAMP(3)),
    ('topic-dbms-transactions', 'unit-dbms-core', NULL, 'transactions', 'Transactions', 90, CURRENT_TIMESTAMP(3)),
    ('topic-dbms-concurrency', 'unit-dbms-core', NULL, 'concurrency-control', 'Concurrency control', 100, CURRENT_TIMESTAMP(3)),
    ('topic-dbms-indexing', 'unit-dbms-core', NULL, 'indexing', 'Indexing', 110, CURRENT_TIMESTAMP(3)),
    ('topic-dbms-query-processing', 'unit-dbms-core', NULL, 'query-processing', 'Query processing', 120, CURRENT_TIMESTAMP(3)),
    ('topic-os-processes', 'unit-os-core', NULL, 'processes-threads', 'Processes and threads', 10, CURRENT_TIMESTAMP(3)),
    ('topic-os-scheduling', 'unit-os-core', NULL, 'cpu-scheduling', 'CPU scheduling', 20, CURRENT_TIMESTAMP(3)),
    ('topic-os-sync', 'unit-os-core', NULL, 'process-synchronization', 'Process synchronization', 30, CURRENT_TIMESTAMP(3)),
    ('topic-os-semaphores', 'unit-os-core', NULL, 'semaphores-mutexes', 'Semaphores and mutexes', 40, CURRENT_TIMESTAMP(3)),
    ('topic-os-deadlocks', 'unit-os-core', NULL, 'deadlocks', 'Deadlocks', 50, CURRENT_TIMESTAMP(3)),
    ('topic-os-memory', 'unit-os-core', NULL, 'memory-management', 'Memory management', 60, CURRENT_TIMESTAMP(3)),
    ('topic-os-virtual-memory', 'unit-os-core', NULL, 'virtual-memory', 'Virtual memory', 70, CURRENT_TIMESTAMP(3)),
    ('topic-os-paging', 'unit-os-core', NULL, 'paging-segmentation', 'Paging and segmentation', 80, CURRENT_TIMESTAMP(3)),
    ('topic-os-files', 'unit-os-core', NULL, 'file-systems', 'File systems', 90, CURRENT_TIMESTAMP(3)),
    ('topic-os-io', 'unit-os-core', NULL, 'io-management', 'I/O management', 100, CURRENT_TIMESTAMP(3)),
    ('topic-cn-models', 'unit-cn-core', NULL, 'network-models-layers', 'Network models and layers', 10, CURRENT_TIMESTAMP(3)),
    ('topic-cn-physical', 'unit-cn-core', NULL, 'physical-layer', 'Physical layer fundamentals', 20, CURRENT_TIMESTAMP(3)),
    ('topic-cn-datalink', 'unit-cn-core', NULL, 'data-link', 'Data-link layer', 30, CURRENT_TIMESTAMP(3)),
    ('topic-cn-ip', 'unit-cn-core', NULL, 'ip-subnetting', 'IP addressing and subnetting', 40, CURRENT_TIMESTAMP(3)),
    ('topic-cn-routing', 'unit-cn-core', NULL, 'routing', 'Routing', 50, CURRENT_TIMESTAMP(3)),
    ('topic-cn-tcp-udp', 'unit-cn-core', NULL, 'tcp-udp', 'TCP and UDP', 60, CURRENT_TIMESTAMP(3)),
    ('topic-cn-congestion', 'unit-cn-core', NULL, 'congestion-flow-control', 'Congestion and flow control', 70, CURRENT_TIMESTAMP(3)),
    ('topic-cn-application', 'unit-cn-core', NULL, 'application-protocols', 'Application-layer protocols', 80, CURRENT_TIMESTAMP(3)),
    ('topic-cn-security', 'unit-cn-core', NULL, 'network-security', 'Network security fundamentals', 90, CURRENT_TIMESTAMP(3));
