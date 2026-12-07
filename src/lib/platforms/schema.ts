import { z } from "zod";

export const platformValues = ["LEETCODE", "CODECHEF", "HACKERRANK", "GEEKSFORGEEKS"] as const;
export const platformLabels: Record<(typeof platformValues)[number], string> = { LEETCODE: "LeetCode", CODECHEF: "CodeChef", HACKERRANK: "HackerRank", GEEKSFORGEEKS: "GeeksforGeeks" };
const platformHosts: Record<(typeof platformValues)[number], string[]> = {
  LEETCODE: ["leetcode.com", "www.leetcode.com"],
  CODECHEF: ["codechef.com", "www.codechef.com"],
  HACKERRANK: ["hackerrank.com", "www.hackerrank.com"],
  GEEKSFORGEEKS: ["geeksforgeeks.org", "www.geeksforgeeks.org"],
};

export const connectionSchema = z.object({
  platform: z.enum(platformValues),
  externalHandle: z.string().trim().min(1).max(255).regex(/^[a-zA-Z0-9_.-]+$/),
  profileUrl: z.url().max(2048),
  consent: z.literal("on"),
}).refine((value) => {
  try {
    const url = new URL(value.profileUrl);
    return url.protocol === "https:" && !url.username && !url.password && platformHosts[value.platform].includes(url.hostname.toLowerCase());
  }
  catch { return false; }
}, { path: ["profileUrl"], message: "Profile URL must use the selected platform's domain." });
