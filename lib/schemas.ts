import { z } from "zod";

/**
 * Every stored record, one zod schema per collection. Shared by the API (validation) and the
 * client (types). Records never carry their own id in the body: the id is the URL segment.
 */

export const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a YYYY-MM-DD day");
const iso = z.string().datetime({ offset: true });
const text = (max: number) => z.string().trim().max(max);
const name = text(120).min(1, "Required");
const money = z.number().finite().refine((n) => Math.abs(n) < 1e10, "Too large");
const positiveMoney = money.refine((n) => n > 0, "Must be more than zero");

/* ---------------- Settings (one document, id "app") ---------------- */

export const settingsSchema = z.object({
  waterGoalL: z.number().min(0.25).max(10),
  stepsGoal: z.number().int().min(500).max(100_000),
  gymDaysPerWeek: z.number().int().min(1).max(7),
  fastGoalH: z.union([z.literal(0), z.literal(16), z.literal(18), z.literal(24)]),
  moneySetupDone: z.boolean(),
  goalsSeeded: z.boolean(),
});
export type Settings = z.infer<typeof settingsSchema>;
export const DEFAULT_SETTINGS: Settings = {
  waterGoalL: 3,
  stepsGoal: 10_000,
  gymDaysPerWeek: 4,
  fastGoalH: 16,
  moneySetupDone: false,
  goalsSeeded: false,
};

/* ---------------- Body ---------------- */

export const bodyLogSchema = z.object({
  waterMl: z.number().int().min(0).max(20_000),
  steps: z.number().int().min(0).max(200_000),
  gym: z.boolean(),
  meals: z.number().int().min(0).max(20),
  weightKg: z.number().min(20).max(400).nullable(),
});
export type BodyLog = z.infer<typeof bodyLogSchema>;

export const fastSchema = z.object({
  start: iso,
  end: iso.nullable(),
  goalH: z.number().int().min(0).max(72),
});
export type Fast = z.infer<typeof fastSchema>;

/* ---------------- Routine ---------------- */

export const routineDaySchema = z.object({
  ticks: z.record(z.string().max(40), z.boolean()),
});
export type RoutineDay = z.infer<typeof routineDaySchema>;

/* ---------------- Money ---------------- */

export const accountSchema = z.object({
  name,
  kind: z.enum(["spending", "savings", "other"]),
  openingBalance: money,
  openingDate: dayKey,
  order: z.number().int(),
  archived: z.boolean(),
});
export type Account = z.infer<typeof accountSchema>;

export const categorySchema = z.object({
  name,
  hidden: z.boolean(),
  order: z.number().int(),
});
export type Category = z.infer<typeof categorySchema>;

export const ENTRY_TYPES = ["expense", "income", "transfer", "adjustment", "loan", "repayment"] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export const entrySchema = z
  .object({
    type: z.enum(ENTRY_TYPES),
    date: dayKey,
    /** Positive for every type except adjustment, which is the signed difference a balance override made. */
    amount: money,
    accountId: z.string().min(1),
    toAccountId: z.string().min(1).nullable(),
    categoryId: z.string().min(1).nullable(),
    note: text(300),
    loanId: z.string().min(1).nullable(),
    recurringId: z.string().min(1).nullable(),
    deletedAt: iso.nullable(),
  })
  .superRefine((e, ctx) => {
    const issue = (message: string, path: string) => ctx.addIssue({ code: "custom", message, path: [path] });
    if (e.type === "adjustment") {
      if (e.amount === 0) issue("Adjustment cannot be zero", "amount");
    } else if (!(e.amount > 0)) issue("Must be more than zero", "amount");
    if (e.type === "transfer") {
      if (!e.toAccountId) issue("Choose the account to move money into", "toAccountId");
      else if (e.toAccountId === e.accountId) issue("Choose two different accounts", "toAccountId");
    }
    if (e.type === "expense" && !e.categoryId) issue("Choose a category", "categoryId");
    if ((e.type === "loan" || e.type === "repayment") && !e.loanId) issue("Missing loan", "loanId");
  });
export type Entry = z.infer<typeof entrySchema>;

export const recurringSchema = z.object({
  name,
  amount: positiveMoney,
  categoryId: z.string().min(1),
  accountId: z.string().min(1),
  day: z.number().int().min(1).max(31),
  active: z.boolean(),
  /** First day an occurrence may post; set when the item is created so it never back-fills. */
  startDate: dayKey,
});
export type Recurring = z.infer<typeof recurringSchema>;

export const loanSchema = z.object({
  person: name,
  direction: z.enum(["lent", "borrowed"]),
  amount: positiveMoney,
  date: dayKey,
  accountId: z.string().min(1),
  note: text(300),
  deletedAt: iso.nullable(),
});
export type Loan = z.infer<typeof loanSchema>;

/* ---------------- Goals ---------------- */

const stepSchema = z.object({ id: z.string().min(1), text: text(2000).min(1), done: z.boolean() });
const itemSchema = z.object({
  id: z.string().min(1),
  text: text(2000).min(1),
  done: z.boolean(),
  steps: z.array(stepSchema).max(200),
});
const sectionSchema = z.object({
  id: z.string().min(1),
  title: text(300).min(1),
  note: text(4000),
  items: z.array(itemSchema).max(200),
});
export const goalSchema = z.object({
  title: text(300).min(1),
  subtitle: text(300),
  note: text(4000),
  order: z.number().int(),
  sections: z.array(sectionSchema).max(100),
});
export type Goal = z.infer<typeof goalSchema>;
export type GoalSection = z.infer<typeof sectionSchema>;
export type GoalItem = z.infer<typeof itemSchema>;
export type GoalStep = z.infer<typeof stepSchema>;

/* ---------------- Reading ---------------- */

export const readingSchema = z
  .object({
    title: name,
    kind: z.enum(["book", "podcast"]),
    by: text(160),
    start: dayKey,
    end: dayKey.nullable(),
    notes: text(4000),
  })
  .refine((r) => !r.end || r.end >= r.start, { message: "Finished before it started", path: ["end"] });
export type Reading = z.infer<typeof readingSchema>;

/* ---------------- Focus ---------------- */

export const focusSessionSchema = z.object({
  label: text(120),
  durationSec: z.number().int().min(60).max(24 * 3600),
  startedAt: iso,
  status: z.enum(["running", "paused", "done", "stopped"]),
  /** When the current pause began (status "paused"). */
  pausedAt: iso.nullable(),
  /** Total paused time before the current pause. */
  pausedMs: z.number().int().min(0),
  endedAt: iso.nullable(),
  focusedSec: z.number().int().min(0).nullable(),
});
export type FocusSession = z.infer<typeof focusSessionSchema>;

/* ---------------- Registry ---------------- */

export const COLLECTIONS = {
  settings: { schema: settingsSchema, soft: false },
  bodyLogs: { schema: bodyLogSchema, soft: false },
  fasts: { schema: fastSchema, soft: false },
  routineDays: { schema: routineDaySchema, soft: false },
  accounts: { schema: accountSchema, soft: false },
  categories: { schema: categorySchema, soft: false },
  entries: { schema: entrySchema, soft: true },
  recurring: { schema: recurringSchema, soft: false },
  loans: { schema: loanSchema, soft: true },
  goals: { schema: goalSchema, soft: false },
  reading: { schema: readingSchema, soft: false },
  focusSessions: { schema: focusSessionSchema, soft: false },
} as const;

export type CollectionName = keyof typeof COLLECTIONS;
export const isCollection = (s: string): s is CollectionName => Object.hasOwn(COLLECTIONS, s);

export type DocOf<C extends CollectionName> = z.infer<(typeof COLLECTIONS)[C]["schema"]> & {
  _id: string;
  createdAt: string;
  updatedAt: string;
};

export const idSchema = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/, "Invalid id");
