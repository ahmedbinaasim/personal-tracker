"use client";

import { useState } from "react";
import { AddFab } from "@/components/money/bits";
import { Field, Icon, Loaded, Section, Segmented, Sheet } from "@/components/ui";
import { newId } from "@/lib/client/api";
import { remove, save, useCollection } from "@/lib/client/data";
import { toast } from "@/lib/client/toast";
import { countLabel, groupReading } from "@/lib/reading";
import type { DocOf } from "@/lib/schemas";
import { diffDays, fullDate, todayKey } from "@/lib/time";

type ReadingDoc = DocOf<"reading">;

export default function ReadingView() {
  const reading = useCollection("reading");
  return (
    <Loaded from={[reading]} skeleton={[110, 110, 200]}>
      {() => <Reading items={reading.docs} />}
    </Loaded>
  );
}

function Reading({ items }: { items: ReadingDoc[] }) {
  const [editing, setEditing] = useState<ReadingDoc | "new" | null>(null);
  const { current, finished } = groupReading(items);

  return (
    <>
      <Section title="Currently" className="!mt-0">
        {current.length === 0 ? (
          <div className="panel px-5 py-7 text-center">
            <p className="display text-[19px]">Nothing in progress</p>
            <p className="mt-1 text-[14px] text-dim">Add the book or podcast you&apos;re on now.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {current.map((r) => (
              <li key={r._id} className="glass flex items-center gap-4 p-4">
                <KindBadge kind={r.kind} />
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setEditing(r)}>
                  <span className="block truncate text-[16px] font-semibold">{r.title}</span>
                  <span className="block truncate text-[13px] text-dim">
                    {r.by ? `${r.by} · ` : ""}
                    started {fullDate(r.start)} · {Math.max(0, diffDays(todayKey(), r.start))} days
                  </span>
                </button>
                <button
                  type="button"
                  className="btn flex-none !min-h-[40px] px-3 text-[13px]"
                  onClick={async () => {
                    const ok = await save("reading", r._id, { title: r.title, kind: r.kind, by: r.by, start: r.start, end: todayKey(), notes: r.notes });
                    if (ok) toast(`Finished "${r.title}"`, { tone: "success" });
                  }}
                >
                  Finished
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {finished.map((y) => (
        <Section key={y.year} title={y.year} right={<span className="text-[13px] text-dim">{countLabel(y.books, y.podcasts)}</span>}>
          <ul className="panel divide-y divide-ridge overflow-hidden">
            {y.items.map((r) => (
              <li key={r._id}>
                <button type="button" onClick={() => setEditing(r)} className="flex min-h-[60px] w-full items-center gap-3.5 px-4 py-2.5 text-left hover:bg-phthalo/40">
                  <KindBadge kind={r.kind} small />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{r.title}</span>
                    <span className="block truncate text-[12.5px] text-dim">
                      {r.by ? `${r.by} · ` : ""}
                      {fullDate(r.start)} – {fullDate(r.end!)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Section>
      ))}
      {finished.length === 0 && items.length > 0 && <p className="mt-8 px-1 text-[14px] text-dim">Finished books and podcasts collect here, grouped by year.</p>}

      <div className="h-20" aria-hidden />
      <AddFab onClick={() => setEditing("new")} />
      {editing && <ReadingSheet key={editing === "new" ? "new" : editing._id} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function KindBadge({ kind, small = false }: { kind: "book" | "podcast"; small?: boolean }) {
  return (
    <span className={`grid flex-none place-items-center rounded-[12px] bg-phthalo text-glow ${small ? "h-9 w-9" : "h-11 w-11"}`} aria-label={kind}>
      {kind === "book" ? (
        <Icon.reading size={small ? 18 : 21} />
      ) : (
        <svg width={small ? 18 : 21} height={small ? 18 : 21} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" aria-hidden>
          <rect x="9" y="3.5" width="6" height="11" rx="3" />
          <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
        </svg>
      )}
    </span>
  );
}

function ReadingSheet({ item, onClose }: { item: ReadingDoc | null; onClose: () => void }) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [kind, setKind] = useState<"book" | "podcast">(item?.kind ?? "book");
  const [by, setBy] = useState(item?.by ?? "");
  const [start, setStart] = useState(item?.start ?? todayKey());
  const [end, setEnd] = useState(item?.end ?? "");
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = "Add the title.";
    if (!start) errs.start = "When did you start?";
    if (end && end < start) errs.end = "It can't finish before it started.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const ok = await save("reading", item?._id ?? newId(), { title: title.trim(), kind, by: by.trim(), start, end: end || null, notes: notes.trim() });
    if (ok) onClose();
  }

  return (
    <Sheet open onClose={onClose} title={item ? "Edit" : "Add to reading"}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Segmented
          label="Type"
          value={kind}
          onChange={setKind}
          options={[
            { value: "book", label: "Book" },
            { value: "podcast", label: "Podcast" },
          ]}
        />
        <Field label="Title" error={errors.title}>
          {(id) => <input id={id} className="field" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />}
        </Field>
        <Field label={kind === "book" ? "Author" : "Host"}>
          {(id) => <input id={id} className="field" maxLength={160} value={by} onChange={(e) => setBy(e.target.value)} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Started" error={errors.start}>
            {(id) => <input id={id} type="date" className="field" value={start} onChange={(e) => setStart(e.target.value)} />}
          </Field>
          <Field label="Finished" error={errors.end} hint="Empty while in progress">
            {(id) => <input id={id} type="date" className="field" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />}
          </Field>
        </div>
        <Field label="Notes">
          {(id) => <textarea id={id} className="field" rows={3} maxLength={4000} value={notes} onChange={(e) => setNotes(e.target.value)} />}
        </Field>
        <div className="flex gap-2">
          {item && (
            <button
              type="button"
              className="btn btn-danger"
              aria-label="Delete"
              onClick={() => {
                void remove("reading", item._id, { label: `"${item.title}" removed` });
                onClose();
              }}
            >
              <Icon.trash size={18} />
            </button>
          )}
          <button type="submit" className="btn btn-primary flex-1">
            {item ? "Save" : "Add"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
