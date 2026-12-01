"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bar, Field, Icon, Loaded, Sheet } from "@/components/ui";
import { newId } from "@/lib/client/api";
import { save, useCollection } from "@/lib/client/data";
import { ensureSeedGoal, type GoalDoc } from "@/lib/client/goals";
import { useSettings } from "@/lib/client/settings";
import { nextUp, progress } from "@/lib/goals";

export default function GoalsView() {
  const goals = useCollection("goals");
  const s = useSettings();
  const ready = goals.status === "ready" && s.status === "ready";
  useEffect(() => {
    if (ready) void ensureSeedGoal(s.settings, goals.byId);
  }, [ready, s.settings, goals.byId]);
  return (
    <Loaded from={[goals, s]} skeleton={[150, 150]}>
      {() => <List goals={goals.docs} seeding={!s.settings.goalsSeeded} />}
    </Loaded>
  );
}

function List({ goals, seeding }: { goals: GoalDoc[]; seeding: boolean }) {
  const [adding, setAdding] = useState(false);
  const sorted = [...goals].sort((a, b) => a.order - b.order || (a.createdAt < b.createdAt ? -1 : 1));
  return (
    <>
      {sorted.length === 0 ? (
        seeding ? (
          <div className="skeleton h-[150px]" aria-busy="true" />
        ) : (
          <div className="panel px-5 py-8 text-center">
            <p className="display text-[19px]">No goals yet</p>
            <p className="mt-1 text-[14px] text-dim">Add a goal, then break it into sections, items and steps.</p>
          </div>
        )
      ) : (
        <ul className="space-y-3">
          {sorted.map((g) => {
            const p = progress(g.sections);
            const next = nextUp(g.sections);
            const done = p.total > 0 && p.done === p.total;
            return (
              <li key={g._id}>
                <Link href={`/goals/${g._id}`} className="glass block p-5 transition-colors hover:border-glow/40">
                  <p className="display text-[22px] leading-tight">{g.title}</p>
                  {g.subtitle && <p className="mt-1 text-[13px] text-dim">{g.subtitle}</p>}
                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex-1">
                      <Bar value={p.total ? p.done / p.total : 0} tone={done ? "gold" : undefined} />
                    </div>
                    <span className={`text-[14px] font-semibold ${done ? "text-gold" : ""}`}>{p.total ? Math.round((p.done / p.total) * 100) : 0}%</span>
                  </div>
                  <p className="mt-3 line-clamp-2 text-[13.5px] text-dim">
                    {done ? "Every step is done." : next ? `Next: ${next.step ?? next.item}` : "Add items and steps to track progress."}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" className="btn mt-4 w-full" onClick={() => setAdding(true)}>
        <Icon.plus size={18} /> New goal
      </button>
      {adding && <NewGoal order={sorted.length} onClose={() => setAdding(false)} />}
    </>
  );
}

function NewGoal({ order, onClose }: { order: number; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError("Give the goal a name.");
    const ok = await save("goals", newId(), { title: title.trim(), subtitle: "", note: "", order, sections: [{ id: newId(), title: "Steps", note: "", items: [] }] });
    if (ok) onClose();
  }
  return (
    <Sheet open onClose={onClose} title="New goal">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Goal" error={error ?? undefined}>
          {(id) => <input id={id} className="field" maxLength={300} placeholder="e.g. Run a half marathon" value={title} onChange={(e) => setTitle(e.target.value)} />}
        </Field>
        <button type="submit" className="btn btn-primary w-full">
          Create goal
        </button>
      </form>
    </Sheet>
  );
}
