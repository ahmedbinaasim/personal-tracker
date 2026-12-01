import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { addStep, itemDone, move, nextUp, parseGoal, progress, removeNode, toggleItem, toggleStep } from "./goals";
import { ZERO_TO_HERO } from "./seed/zeroToHero";

const goal = parseGoal(ZERO_TO_HERO);

describe("Zero to Hero seed", () => {
  it("is the docs/seed file, verbatim", () => {
    expect(ZERO_TO_HERO).toBe(readFileSync(path.join(__dirname, "..", "docs", "seed", "zero-to-hero.md"), "utf8").replace(/\r\n/g, "\n"));
  });

  it("keeps the title, subtitle and resource note", () => {
    expect(goal.title).toBe("Zero to Hero: AI Agent Security, Consume and Build in order");
    expect(goal.subtitle).toBe("Nov 21, 2026");
    expect(goal.note.startsWith("Resource note: these names come from the earlier plan")).toBe(true);
  });

  it("has five stages plus the two running sections, with their notes", () => {
    expect(goal.sections.map((s) => s.title)).toEqual([
      "Stage 1: Web and backend foundations (items 1 to 3)",
      "Stage 2: LLM and MCP internals (items 4 to 6)",
      "Stage 3: Agent security core and your first tool (items 7 to 9)",
      "Stage 4: Depth, data and version 1.0 (items 10 to 13)",
      "Stage 5: Defences and real-world proof (items 14 to 18)",
      "Running through all of it",
      "Rules that apply to every build",
    ]);
    expect(goal.sections[0].note).toBe("This stage gives you the vocabulary of attacks and the backend skills you will later audit. Finish each item before starting the next.");
    expect(goal.sections[5].note).toBe("These four threads continue alongside every stage and are what hiring managers can verify.");
    expect(goal.sections[6].note).toBe("");
  });

  it("has items 1 to 18 in order, word for word, with their bullets as steps", () => {
    const numbered = goal.sections.slice(0, 5).flatMap((s) => s.items);
    expect(numbered.map((i) => Number(i.text.split(".")[0]))).toEqual(Array.from({ length: 18 }, (_, k) => k + 1));
    expect(numbered[0].text).toBe("1. Consume: PortSwigger Web Security Academy, then the OWASP Top 10");
    expect(numbered[0].steps.map((s) => s.text.split(":")[0])).toEqual(["Labs to cover", "OWASP Top 10 (2025 edition) categories", "Output"]);
    expect(numbered[17].steps).toHaveLength(3);
    expect(goal.sections[5].items.map((i) => i.text.split(":")[0])).toEqual(["Interview algorithms", "Open-source pull requests", "Private disclosures", "One post per build"]);
    expect(goal.sections[6].items).toHaveLength(3);
  });

  it("loses no line of the source", () => {
    const words = (s: string) => s.replace(/^\s*[*]\s+/gm, "").replace(/\s+/g, " ").trim();
    const rebuilt = [goal.title, goal.subtitle, ...goal.sections.flatMap((s) => [s.title, s.note, ...s.items.flatMap((i) => [i.text, ...i.steps.map((x) => x.text)])]), goal.note].filter(Boolean).join("\n");
    expect(words(rebuilt)).toBe(words(ZERO_TO_HERO));
  });
});

describe("goal progress and edits", () => {
  it("counts steps, and items without steps as one", () => {
    // Every "*" line in the plan is either a step or a step-less item, so each counts once.
    const bullets = ZERO_TO_HERO.split(/\r?\n/).filter((l) => /^\s*\*\s/.test(l)).length;
    expect(progress(goal.sections)).toEqual({ done: 0, total: bullets });
  });

  it("ticking every step ticks the item; ticking the item ticks every step", () => {
    const first = goal.sections[0].items[0];
    let secs = goal.sections;
    for (const st of first.steps) secs = toggleStep(secs, first.id, st.id);
    expect(itemDone(secs[0].items[0])).toBe(true);
    secs = toggleItem(secs, first.id);
    expect(secs[0].items[0].steps.every((s) => !s.done)).toBe(true);
    secs = toggleItem(secs, first.id);
    expect(progress(secs).done).toBe(3);
  });

  it("next up is the first unticked step", () => {
    let secs = toggleStep(goal.sections, "i1", goal.sections[0].items[0].steps[0].id);
    expect(nextUp(secs)?.step?.startsWith("OWASP Top 10 (2025 edition)")).toBe(true);
    secs = addStep(secs, "i1", "Extra step", "x1");
    expect(secs[0].items[0].steps.at(-1)?.text).toBe("Extra step");
  });

  it("moves and removes at every level", () => {
    const moved = move(goal.sections, "s2", -1);
    expect(moved[0].id).toBe("s2");
    const movedItem = move(goal.sections, "i2", -1);
    expect(movedItem[0].items[0].id).toBe("i2");
    const removed = removeNode(goal.sections, "i1");
    expect(removed[0].items.map((i) => i.id)).toEqual(["i2", "i3"]);
    expect(move(goal.sections, "s1", -1)).toEqual(goal.sections); // already first
  });
});
