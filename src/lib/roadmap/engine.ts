import { z } from "zod";

export const roadmapDimensions = ["DSA", "CONSISTENCY", "PRACTICE_DEPTH", "TOPIC_BREADTH"] as const;
export type RoadmapDimension = (typeof roadmapDimensions)[number];

const prerequisiteSchema = z.object({ id: z.string().min(1), title: z.string().min(1), completeAtGeneration: z.boolean() }).strict();
const resourceSchema = z.object({ id: z.string().min(1), title: z.string().min(1), description: z.string().nullable(), url: z.string().url(), kind: z.string(), difficulty: z.string().nullable() }).strict();
export const roadmapPrerequisitesSchema = z.array(prerequisiteSchema);
export const roadmapResourcesSchema = z.array(resourceSchema);

export type RoadmapResource = z.infer<typeof resourceSchema>;
export type RoadmapPrerequisite = z.infer<typeof prerequisiteSchema>;
export type RoadmapItemDraft = {
  topicId: string;
  priority: number;
  reason: string;
  prerequisites: RoadmapPrerequisite[];
  resources: RoadmapResource[];
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
};

export type RoadmapTopicInput = {
  id: string;
  title: string;
  competencyDimension: RoadmapDimension | null;
  sortOrder: number;
  isActive: boolean;
  prerequisites: Array<{ id: string; title: string }>;
  resources: RoadmapResource[];
  progressStatus: string | null;
};

export type RoadmapGapInput = { dimension: RoadmapDimension; status: string; priorityRank: number | null };

function roadmapStatus(status: string | null): RoadmapItemDraft["status"] {
  if (status === "completed") return "COMPLETED";
  if (status === "in_progress") return "IN_PROGRESS";
  return "NOT_STARTED";
}

export function buildRoadmapItems(topics: RoadmapTopicInput[], gaps: RoadmapGapInput[]) {
  const topicById = new Map(topics.map((topic) => [topic.id, topic]));
  const dimensionPriority = new Map<RoadmapDimension, number>();
  for (const gap of gaps) {
    if (gap.status === "GAP" && gap.priorityRank !== null) dimensionPriority.set(gap.dimension, gap.priorityRank);
  }
  const candidates = topics.filter((topic) => topic.isActive && topic.competencyDimension !== null && dimensionPriority.has(topic.competencyDimension))
    .sort((left, right) => (dimensionPriority.get(left.competencyDimension ?? "DSA") ?? 999) - (dimensionPriority.get(right.competencyDimension ?? "DSA") ?? 999) || left.sortOrder - right.sortOrder || left.title.localeCompare(right.title));
  const drafts = new Map<string, RoadmapItemDraft>();
  const visiting = new Set<string>();
  const visited = new Set<string>();
  let failure: "missing-prerequisite" | "prerequisite-cycle" | null = null;

  function includeTopic(topic: RoadmapTopicInput, target: RoadmapTopicInput): void {
    if (failure || topic.progressStatus === "completed" || visited.has(topic.id)) return;
    if (visiting.has(topic.id)) { failure = "prerequisite-cycle"; return; }
    visiting.add(topic.id);
    const prerequisites: RoadmapPrerequisite[] = [];
    for (const edge of topic.prerequisites) {
      const prerequisite = topicById.get(edge.id);
      if (!prerequisite || !prerequisite.isActive) { failure = "missing-prerequisite"; return; }
      prerequisites.push({ id: prerequisite.id, title: prerequisite.title, completeAtGeneration: prerequisite.progressStatus === "completed" });
      includeTopic(prerequisite, target);
      if (failure) return;
    }
    visiting.delete(topic.id);
    visited.add(topic.id);
    const isTarget = topic.id === target.id;
    const targetDimension = target.competencyDimension ?? "DSA";
    const targetRank = dimensionPriority.get(targetDimension) ?? 999;
    const gap = gaps.find((item) => item.dimension === targetDimension && item.status === "GAP");
    const reason = isTarget
      ? `Priority ${targetRank}: this topic supports ${targetDimension}, which is below the selected placement reference${gap?.priorityRank ? ` (gap rank ${gap.priorityRank})` : ""}.`
      : `Prerequisite for “${target.title}”; complete it before the recommended topic.`;
    drafts.set(topic.id, { topicId: topic.id, priority: drafts.size + 1, reason, prerequisites, resources: topic.resources, status: roadmapStatus(topic.progressStatus) });
  }

  for (const target of candidates) {
    includeTopic(target, target);
    if (failure) break;
  }
  if (failure) return { items: [], error: failure };
  return { items: [...drafts.values()], error: null };
}
