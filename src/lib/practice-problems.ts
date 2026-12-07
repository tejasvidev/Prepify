export type ExternalPracticeProblem = {
  title: string;
  topic: string;
  difficulty: "Easy" | "Medium" | "Hard";
  url: string;
};

export const externalPracticeProblems: Record<string, ExternalPracticeProblem[]> = {
  LeetCode: [
    { title: "Two Sum", topic: "Arrays · Hash map", difficulty: "Easy", url: "https://leetcode.com/problems/two-sum/" },
    { title: "Valid Parentheses", topic: "Stack · Strings", difficulty: "Easy", url: "https://leetcode.com/problems/valid-parentheses/" },
    { title: "Binary Search", topic: "Binary search", difficulty: "Easy", url: "https://leetcode.com/problems/binary-search/" },
    { title: "Merge Two Sorted Lists", topic: "Linked lists", difficulty: "Easy", url: "https://leetcode.com/problems/merge-two-sorted-lists/" },
    { title: "Best Time to Buy and Sell Stock", topic: "Arrays · Greedy", difficulty: "Easy", url: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/" },
  ],
  CodeChef: [
    { title: "Life, the Universe, and Everything", topic: "Input/output · Loops", difficulty: "Easy", url: "https://www.codechef.com/problems/TEST" },
    { title: "Sum of Digits", topic: "Math · Number processing", difficulty: "Easy", url: "https://www.codechef.com/problems/FLOW006" },
    { title: "Reverse The Number", topic: "Math · Number processing", difficulty: "Easy", url: "https://www.codechef.com/problems/FLOW007" },
    { title: "Id and Ship", topic: "Conditionals", difficulty: "Easy", url: "https://www.codechef.com/problems/FLOW010" },
    { title: "Enormous Input Test", topic: "Arrays · Fast input", difficulty: "Medium", url: "https://www.codechef.com/problems/INTEST" },
  ],
  HackerEarth: [
    { title: "Make an array", topic: "Math · Linear search", difficulty: "Easy", url: "https://www.hackerearth.com/community/problem/algorithm/make-an-array-85abd7ad/" },
    { title: "Palindrome Split", topic: "Strings · Palindromes", difficulty: "Easy", url: "https://www.hackerearth.com/community/problem/algorithm/palindrome-split-efe4c78a/" },
    { title: "Minimum operations", topic: "Arrays · Basic programming", difficulty: "Medium", url: "https://www.hackerearth.com/community/problem/algorithm/plus-two-minus-one-51ea94de/" },
    { title: "Text Wrap", topic: "Binary search", difficulty: "Medium", url: "https://www.hackerearth.com/community/problem/algorithm/minimum-width-3ae6ed73/" },
    { title: "Odd Bit Array", topic: "Dynamic programming · Bitwise", difficulty: "Hard", url: "https://www.hackerearth.com/community/problem/algorithm/odd-bit-subsequence-d51cf1ba/" },
  ],
};
