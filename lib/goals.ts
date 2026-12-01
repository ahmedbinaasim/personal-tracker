import type { Goal, GoalItem, GoalSection } from "./schemas";

/* ---------------- Parsing the seed text ---------------- */

/**
 * Turns the owner's plan text into a goal, keeping every line verbatim:
 * line 1 is the title, line 2 the subtitle; a plain line starts a section, and a plain line
 * right after a section heading is that section's note; "N. …" lines are items (number kept);
 * "* …" lines are steps of the item above, or items when a section has no numbered items;
 * a "Resource note: …" line becomes the goal's note.
 */
export function parseGoal(text: string): Omit<Goal, "order"> {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  const [title, subtitle, ...rest] = lines;
  const sections: GoalSection[] = [];
  let note = "";
  let sec: GoalSection | null = null;
  let item: GoalItem | null = null;
  let justOpened = false;
  let s = 0;
  let i = 0;
  let st = 0;
  for (const raw of rest) {
    const line = raw.trim();
    const bullet = /^[*•-]\s+/.exec(line);
    if (/^Resource note:/i.test(line)) {
      note = line;
      justOpened = false;
    } else if (/^\d+\.\s/.test(line) && sec) {
      item = { id: `i${++i}`, text: line, done: false, steps: [] };
      sec.items.push(item);
      justOpened = false;
    } else if (bullet && sec) {
      const t = line.slice(bullet[0].length);
      if (item) item.steps.push({ id: `st${++st}`, text: t, done: false });
      else sec.items.push({ id: `i${++i}`, text: t, done: false, steps: [] });
      justOpened = false;
    } else if (justOpened && sec) {
      sec.note = line;
      justOpened = false;
    } else {
      sec = { id: `s${++s}`, title: line, note: "", items: [] };
      sections.push(sec);
      item = null;
      justOpened = true;
    }
  }
  return { title: title.trim(), subtitle: (subtitle ?? "").trim(), note, sections };
}

/* ---------------- Progress ---------------- */

/** Ticked steps over all steps; an item with no steps counts as one. */
export function progress(sections: GoalSection[]): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const sec of sections)
    for (const it of sec.items) {
      if (it.steps.length) {
        total += it.steps.length;
        done += it.steps.filter((x) => x.done).length;
      } else {
        total += 1;
        done += it.done ? 1 : 0;
      }
    }
  return { done, total };
}

export const itemDone = (it: GoalItem) => (it.steps.length ? it.steps.every((s) => s.done) : it.done);

/** The first unticked step (or step-less item), for Home's "next up". */
export function nextUp(sections: GoalSection[]): { section: string; item: string; step: string | null } | null {
  for (const sec of sections)
    for (const it of sec.items) {
      if (it.steps.length) {
        const st = it.steps.find((x) => !x.done);
        if (st) return { section: sec.title, item: it.text, step: st.text };
      } else if (!it.done) return { section: sec.title, item: it.text, step: null };
    }
  return null;
}

/* ---------------- Edits (pure: each returns new sections) ---------------- */

type Sections = GoalSection[];
const mapItem = (secs: Sections, itemId: string, f: (it: GoalItem) => GoalItem): Sections =>
  secs.map((s) => ({ ...s, items: s.items.map((it) => (it.id === itemId ? f(it) : it)) }));

/** Ticking an item with steps ticks (or unticks) all of them. */
export function toggleItem(secs: Sections, itemId: string): Sections {
  return mapItem(secs, itemId, (it) => {
    const next = !itemDone(it);
    return { ...it, done: next, steps: it.steps.map((s) => ({ ...s, done: next })) };
  });
}

export function toggleStep(secs: Sections, itemId: string, stepId: string): Sections {
  return mapItem(secs, itemId, (it) => {
    const steps = it.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s));
    return { ...it, steps, done: steps.every((s) => s.done) };
  });
}

export function addStep(secs: Sections, itemId: string, text: string, id: string): Sections {
  return mapItem(secs, itemId, (it) => ({ ...it, done: false, steps: [...it.steps, { id, text, done: false }] }));
}

export function addItem(secs: Sections, sectionId: string, text: string, id: string): Sections {
  return secs.map((s) => (s.id === sectionId ? { ...s, items: [...s.items, { id, text, done: false, steps: [] }] } : s));
}

export function addSection(secs: Sections, title: string, id: string): Sections {
  return [...secs, { id, title, note: "", items: [] }];
}

export function editText(secs: Sections, id: string, text: string, field: "title" | "note" = "title"): Sections {
  return secs.map((s) => {
    if (s.id === id) return field === "note" ? { ...s, note: text } : { ...s, title: text };
    return {
      ...s,
      items: s.items.map((it) => (it.id === id ? { ...it, text } : { ...it, steps: it.steps.map((st) => (st.id === id ? { ...st, text } : st)) })),
    };
  });
}

export function removeNode(secs: Sections, id: string): Sections {
  return secs
    .filter((s) => s.id !== id)
    .map((s) => ({ ...s, items: s.items.filter((it) => it.id !== id).map((it) => ({ ...it, steps: it.steps.filter((st) => st.id !== id) })) }));
}

const swap = <T>(arr: T[], i: number, j: number) => {
  if (j < 0 || j >= arr.length) return arr;
  const a = [...arr];
  [a[i], a[j]] = [a[j], a[i]];
  return a;
};

/** Move a section, item or step one place up (-1) or down (+1) among its siblings. */
export function move(secs: Sections, id: string, dir: -1 | 1): Sections {
  const si = secs.findIndex((s) => s.id === id);
  if (si >= 0) return swap(secs, si, si + dir);
  return secs.map((s) => {
    const ii = s.items.findIndex((it) => it.id === id);
    if (ii >= 0) return { ...s, items: swap(s.items, ii, ii + dir) };
    return {
      ...s,
      items: s.items.map((it) => {
        const ti = it.steps.findIndex((st) => st.id === id);
        return ti >= 0 ? { ...it, steps: swap(it.steps, ti, ti + dir) } : it;
      }),
    };
  });
}
