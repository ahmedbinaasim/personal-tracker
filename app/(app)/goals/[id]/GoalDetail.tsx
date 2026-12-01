"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bar, Icon, Loaded, Tick } from "@/components/ui";
import { newId } from "@/lib/client/api";
import { remove, useCollection } from "@/lib/client/data";
import { editGoal, type GoalDoc } from "@/lib/client/goals";
import { toast } from "@/lib/client/toast";
import { useArm } from "@/lib/client/useArm";
import { addItem, addSection, addStep, editText, itemDone, move, progress, removeNode, toggleItem, toggleStep } from "@/lib/goals";
import type { GoalItem, GoalSection } from "@/lib/schemas";

export default function GoalDetail({ id }: { id: string }) {
  const goals = useCollection("goals");
  return (
    <Loaded from={[goals]} skeleton={[120, 400]}>
      {() =>
        goals.byId[id] ? (
          <Detail goal={goals.byId[id]} />
        ) : (
          <div className="panel mt-10 px-5 py-8 text-center">
            <p className="display text-[19px]">This goal doesn&apos;t exist</p>
            <Link href="/goals" className="btn mt-4">
              Back to goals
            </Link>
          </div>
        )
      }
    </Loaded>
  );
}

/** Text that becomes an input in edit mode; saves on blur or Enter, refuses to go empty. */
function EditableText({ value, editing, onSave, className = "", multiline = false, label }: { value: string; editing: boolean; onSave: (v: string) => void; className?: string; multiline?: boolean; label: string }) {
  if (!editing) return <span className={className}>{value}</span>;
  const commit = (v: string) => {
    const t = v.trim();
    if (t && t !== value) onSave(t);
  };
  return multiline ? (
    <textarea aria-label={label} defaultValue={value} rows={Math.min(8, Math.ceil(value.length / 38) + 1)} className="field !min-h-0 !py-2 !text-[15px]" onBlur={(e) => commit(e.target.value)} />
  ) : (
    <input aria-label={label} defaultValue={value} className="field !min-h-[42px] !py-2 !text-[15px]" onBlur={(e) => commit(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
  );
}

function AddLine({ placeholder, onAdd, small = false }: { placeholder: string; onAdd: (text: string) => void; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  if (!open)
    return (
      <button type="button" className={`flex items-center gap-1.5 font-medium text-glow ${small ? "min-h-[36px] text-[13px]" : "min-h-[44px] text-[14px]"}`} onClick={() => setOpen(true)}>
        <Icon.plus size={small ? 14 : 16} /> {placeholder}
      </button>
    );
  return (
    <form
      className="flex gap-2 py-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onAdd(text.trim());
        setText("");
      }}
    >
      <input autoFocus className="field !min-h-[42px] !py-2 !text-[15px]" placeholder={placeholder} value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} onBlur={() => !text.trim() && setOpen(false)} />
      <button type="submit" className="btn !min-h-[42px] flex-none" disabled={!text.trim()}>
        Add
      </button>
    </form>
  );
}

function Mover({ id, goalId, label }: { id: string; goalId: string; label: string }) {
  const del = useArm();
  return (
    <span className="flex flex-none items-center">
      <button type="button" className="grid h-9 w-9 place-items-center text-faint hover:text-ink" aria-label={`Move ${label} up`} onClick={() => void editGoal(goalId, (s) => move(s, id, -1))}>
        <Icon.up size={16} />
      </button>
      <button type="button" className="grid h-9 w-9 place-items-center text-faint hover:text-ink" aria-label={`Move ${label} down`} onClick={() => void editGoal(goalId, (s) => move(s, id, 1))}>
        <Icon.down size={16} />
      </button>
      <button
        type="button"
        className={`grid h-9 place-items-center hover:text-clay ${del.armed ? "rounded-full bg-clay/15 px-2.5 text-[12px] font-semibold text-clay" : "w-9 text-faint"}`}
        aria-label={del.armed ? `Tap again to delete this ${label}` : `Delete ${label}`}
        onClick={() => del.tap(() => void editGoal(goalId, (s) => removeNode(s, id)))}
      >
        {del.armed ? "Delete?" : <Icon.trash size={16} />}
      </button>
    </span>
  );
}

function Detail({ goal }: { goal: GoalDoc }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const del = useArm();
  const p = progress(goal.sections);
  const complete = p.total > 0 && p.done === p.total;

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <Link href="/goals" className="flex min-h-[44px] items-center gap-1 text-[14px] text-dim hover:text-ink">
          <Icon.left size={18} /> Goals
        </Link>
        <button type="button" className={`pill min-h-[40px] px-4 text-[14px]`} data-on={editing} aria-pressed={editing} onClick={() => setEditing(!editing)}>
          {editing ? (
            <>
              <Icon.check size={16} /> Done editing
            </>
          ) : (
            <>
              <Icon.edit size={16} /> Edit
            </>
          )}
        </button>
      </div>

      <header className="glass p-5">
        <h1 className="display text-[28px] leading-[1.08]">
          <EditableText label="Goal title" value={goal.title} editing={editing} onSave={(t) => void editGoal(goal._id, (s) => s, { title: t })} />
        </h1>
        {(goal.subtitle || editing) && (
          <p className="mt-1.5 text-[13px] text-dim">
            {editing ? (
              <input aria-label="Subtitle" defaultValue={goal.subtitle} placeholder="Subtitle" className="field !min-h-[40px] !py-2 !text-[14px]" onBlur={(e) => e.target.value.trim() !== goal.subtitle && void editGoal(goal._id, (s) => s, { subtitle: e.target.value.trim() })} />
            ) : (
              goal.subtitle
            )}
          </p>
        )}
        <div className="mt-4 flex items-center gap-3">
          <div className="flex-1">
            <Bar value={p.total ? p.done / p.total : 0} tone={complete ? "gold" : undefined} />
          </div>
          <span className={`text-[14px] font-semibold ${complete ? "text-gold" : ""}`}>
            {p.done}/{p.total}
          </span>
        </div>
        {(goal.note || editing) && (
          <div className="mt-4">
            {editing ? (
              <textarea aria-label="Goal note" defaultValue={goal.note} placeholder="Note" rows={3} className="field !min-h-0 !py-2 !text-[14px]" onBlur={(e) => e.target.value.trim() !== goal.note && void editGoal(goal._id, (s) => s, { note: e.target.value.trim() })} />
            ) : (
              <button type="button" className="text-left text-[13.5px] text-dim" onClick={() => setNoteOpen(!noteOpen)} aria-expanded={noteOpen}>
                <span className={noteOpen ? "" : "line-clamp-2"}>{goal.note}</span>
              </button>
            )}
          </div>
        )}
      </header>

      {!editing && p.total === 0 && (
        <button type="button" className="panel mt-6 flex w-full items-center justify-center gap-2 px-5 py-6 text-[15px] font-semibold text-glow" onClick={() => setEditing(true)}>
          <Icon.plus size={18} /> Add your first item
        </button>
      )}

      <div className="mt-6 space-y-4">
        {goal.sections.map((sec) => (
          <SectionBlock key={sec.id} sec={sec} goalId={goal._id} editing={editing} />
        ))}
      </div>

      {editing && (
        <div className="mt-5 space-y-3">
          <AddLine placeholder="Add section" onAdd={(t) => void editGoal(goal._id, (s) => addSection(s, t, newId()))} />
          <button
            type="button"
            className="btn btn-danger w-full"
            onClick={() =>
              del.tap(() => {
                void remove("goals", goal._id, { label: "Goal deleted" });
                router.push("/goals");
              })
            }
          >
            <Icon.trash size={18} /> {del.armed ? "Tap again to delete this goal" : "Delete goal"}
          </button>
        </div>
      )}
    </>
  );
}

function SectionBlock({ sec, goalId, editing }: { sec: GoalSection; goalId: string; editing: boolean }) {
  const p = progress([sec]);
  const complete = p.total > 0 && p.done === p.total;
  const [open, setOpen] = useState(!complete);
  const show = open || editing;
  return (
    <section className="panel overflow-hidden">
      <div className="flex items-start gap-2 px-4 pt-4">
        <button type="button" className="min-w-0 flex-1 text-left" onClick={() => !editing && setOpen(!open)} aria-expanded={show}>
          <span className="display block text-[18px] leading-snug">
            <EditableText label="Section title" value={sec.title} editing={editing} onSave={(t) => void editGoal(goalId, (s) => editText(s, sec.id, t))} />
          </span>
          {!editing && (
            <span className={`mt-1 block text-[13px] ${complete ? "text-gold" : "text-dim"}`}>
              {p.done}/{p.total} done
            </span>
          )}
        </button>
        {editing ? <Mover id={sec.id} goalId={goalId} label="section" /> : <Icon.down size={18} className={`mt-1.5 flex-none text-faint transition-transform ${show ? "rotate-180" : ""}`} />}
      </div>
      {show && (
        <div className="px-4 pb-4">
          {(sec.note || editing) && (
            <div className="mt-2 text-[13.5px] italic text-dim">
              {editing ? (
                <textarea aria-label="Section note" defaultValue={sec.note} placeholder="Section note" rows={2} className="field !min-h-0 !py-2 !text-[14px] not-italic" onBlur={(e) => e.target.value.trim() !== sec.note && void editGoal(goalId, (s) => editText(s, sec.id, e.target.value.trim(), "note"))} />
              ) : (
                sec.note
              )}
            </div>
          )}
          <ul className="mt-3 space-y-3">
            {sec.items.map((it) => (
              <ItemBlock key={it.id} item={it} goalId={goalId} editing={editing} />
            ))}
          </ul>
          {editing && <AddLine placeholder="Add item" onAdd={(t) => void editGoal(goalId, (s) => addItem(s, sec.id, t, newId()))} />}
        </div>
      )}
    </section>
  );
}

function ItemBlock({ item, goalId, editing }: { item: GoalItem; goalId: string; editing: boolean }) {
  const done = itemDone(item);
  return (
    <li className="rounded-[14px] border border-ridge/70 bg-night/40 p-3">
      <div className="flex items-start gap-3">
        {!editing && (
          <button type="button" role="checkbox" aria-checked={done} aria-label={item.text} className="mt-0.5 flex-none" onClick={() => void editGoal(goalId, (s) => toggleItem(s, item.id)).then((ok) => ok && !done && item.steps.length && toast("Every step ticked"))}>
            <Tick on={done} />
          </button>
        )}
        <span className={`min-w-0 flex-1 text-[15px] font-semibold leading-snug ${done && !editing ? "text-dim" : ""}`}>
          <EditableText label="Item" value={item.text} editing={editing} multiline onSave={(t) => void editGoal(goalId, (s) => editText(s, item.id, t))} />
        </span>
        {editing && <Mover id={item.id} goalId={goalId} label="item" />}
      </div>
      {item.steps.length > 0 && (
        <ul className="mt-2.5 space-y-1.5 pl-1">
          {item.steps.map((st) => (
            <li key={st.id} className="flex items-start gap-3">
              {!editing && (
                <button type="button" role="checkbox" aria-checked={st.done} aria-label={st.text} className="mt-0.5 flex-none scale-[.85]" onClick={() => void editGoal(goalId, (s) => toggleStep(s, item.id, st.id))}>
                  <Tick on={st.done} />
                </button>
              )}
              <span className={`min-w-0 flex-1 text-[14px] leading-snug ${st.done && !editing ? "text-faint line-through decoration-ridge" : "text-dim"}`}>
                <EditableText label="Step" value={st.text} editing={editing} multiline onSave={(t) => void editGoal(goalId, (s) => editText(s, st.id, t))} />
              </span>
              {editing && <Mover id={st.id} goalId={goalId} label="step" />}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-1 pl-1">
        <AddLine small placeholder="Add step" onAdd={(t) => void editGoal(goalId, (s) => addStep(s, item.id, t, newId()))} />
      </div>
    </li>
  );
}
