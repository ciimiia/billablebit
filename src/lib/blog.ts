export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  author: string;
  content: string[];
};

export const posts: BlogPost[] = [
  {
    slug: "why-teams-stop-using-spreadsheets",
    title: "Why teams stop using spreadsheets for time tracking",
    excerpt:
      "Spreadsheets work until they don't — missed entries, broken formulas, and no single source of truth. Here's what usually breaks first.",
    date: "2026-09-02",
    author: "BillableBit Team",
    content: [
      "Spreadsheets are the default starting point for almost every team tracking hours. They're free, flexible, and everyone already knows how to use them. For a team of two or three people, that's usually enough.",
      "The cracks start showing once a team grows past a handful of people. Someone forgets to fill in Friday. Someone else copies last week's tab and forgets to clear the formulas. A manager asks 'how many hours did we bill client X last month' and the honest answer is 'give me twenty minutes.'",
      "The underlying problem isn't the spreadsheet software — it's that a spreadsheet has no idea what a 'day' or a 'running timer' actually is. It can't stop you from double-booking an entry, it can't tell you a timer has been running for 14 hours because someone forgot to clock out, and it can't give an employee a view of only their own hours without a separate tab per person.",
      "A dedicated timesheet removes all of that by construction: one clock running per person, one place entries live, and totals that are always correct because they're computed, not typed in.",
    ],
  },
  {
    slug: "clock-in-clock-out-best-practices",
    title: "Clock in / clock out: a few habits that save you later",
    excerpt:
      "Clocking in and out sounds simple, but a few small habits make the difference between a timesheet you trust and one you have to double-check.",
    date: "2026-09-18",
    author: "BillableBit Team",
    content: [
      "Clock in when you actually start, not fifteen minutes before. It's tempting to start the timer at the top of the hour out of habit, but that's exactly how totals drift away from reality over a month.",
      "Attach a note and a project every time, even for small tasks. A one-line note — 'bug triage', 'client call' — is what makes a weekly report useful instead of just a number.",
      "Clock out before you close your laptop, not after you remember the next morning. Every timesheet tool, including this one, only prevents one running timer per person — it can't stop a timer that's still going because you forgot.",
      "Review your week before it ends. A five-minute look at Friday afternoon catches missing entries while you still remember what you were doing, instead of guessing weeks later.",
    ],
  },
  {
    slug: "reading-a-timesheet-report",
    title: "What to actually look for in a timesheet report",
    excerpt:
      "A report full of numbers isn't the same as a report that tells you something. Here's what's worth filtering for.",
    date: "2026-10-05",
    author: "BillableBit Team",
    content: [
      "The most common mistake when reading a timesheet report is treating total hours as the only number that matters. Total hours tells you how busy someone was, not whether that time went where it should have.",
      "Filtering by project before filtering by employee usually surfaces the more useful question: is this project taking more hours than it's worth, regardless of who logged them.",
      "Short date ranges — a single week — are good for catching problems early, like a timer left running overnight. Longer ranges, a full month or quarter, are better for spotting trends, like a project that's quietly grown from two hours a week to twenty.",
      "And when a number looks surprising, export the CSV and look at the individual entries before assuming the total is wrong. More often than not, the entries explain exactly why the total looks the way it does.",
    ],
  },
];

export function getPost(slug: string): BlogPost | undefined {
  return posts.find((p) => p.slug === slug);
}
