"use client";

/**
 * Action items — editable table: title, owner, priority, due date.
 * Inline edit + delete + add new row. Citations open the source panel.
 */

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import type { ActionItem, Priority } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { citedIds } from "@/lib/citations";

interface Props {
  items: ActionItem[];
  onChange: (items: ActionItem[]) => void;
  onCitation: (id: string) => void;
  onNotify: (title: string, description?: string) => void;
}

const PRIORITY_VARIANT: Record<Priority, "red" | "amber" | "cyan" | "default"> = {
  P0: "red",
  P1: "amber",
  P2: "cyan",
  P3: "default",
};

export function ActionsSection({ items, onChange, onCitation, onNotify }: Props) {
  const reduce = useReducedMotion();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ActionItem | null>(null);

  const startEdit = (item: ActionItem) => {
    setEditingId(item.id);
    setDraft({ ...item });
  };

  const saveEdit = () => {
    if (!draft) return;
    onChange(items.map((i) => (i.id === draft.id ? draft : i)));
    setEditingId(null);
    setDraft(null);
    onNotify("Action item updated");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
  };

  const remove = (id: string) => {
    onChange(items.filter((i) => i.id !== id));
    onNotify("Action item deleted");
  };

  const addNew = () => {
    const id = `a${Date.now()}`;
    const fresh: ActionItem = {
      id,
      title: "",
      owner: "Unassigned",
      priority: "P2",
      dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      messageIds: [],
    };
    onChange([fresh, ...items]);
    setEditingId(id);
    setDraft(fresh);
  };

  const updateDraft = (patch: Partial<ActionItem>) =>
    setDraft((d) => (d ? { ...d, ...patch } : d));

  return (
    <section aria-labelledby="actions-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-3">
            Actions
          </p>
          <h1
            id="actions-heading"
            className="mt-2 text-2xl md:text-3xl font-semibold tracking-[-0.025em]"
          >
            Action items
          </h1>
          <p className="mt-2 text-[14px] text-text-secondary">
            {items.length} items extracted from the channel. Click the pencil to
            edit inline.
          </p>
        </div>
        <Button onClick={addNew} size="sm" aria-label="Add action item">
          <Plus className="h-3.5 w-3.5" /> Add item
        </Button>
      </div>

      {items.length === 0 ? (
        <Card className="mt-6">
          <div className="p-10 text-center">
            <p className="text-[14px] text-text-secondary">No action items yet.</p>
            <Button onClick={addNew} variant="secondary" size="sm" className="mt-3">
              <Plus className="h-3.5 w-3.5" /> Add the first one
            </Button>
          </div>
        </Card>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-text-tertiary">
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium w-40">Owner</th>
                <th className="px-4 py-3 font-medium w-24">Priority</th>
                <th className="px-4 py-3 font-medium w-36">Due date</th>
                <th className="px-4 py-3 font-medium w-24 text-right">Edit</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {items.map((item) => {
                  const editing = editingId === item.id;
                  const d = editing ? draft : item;
                  if (!d) return null;
                  const cites = citedIds(item.title);

                  return (
                    <motion.tr
                      key={item.id}
                      layout={!reduce}
                      initial={reduce ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={reduce ? undefined : { opacity: 0, height: 0 }}
                      className="group border-b border-border/60 last:border-0 transition-colors hover:bg-surface-2/50"
                    >
                      {/* title */}
                      <td className="px-4 py-3 align-top">
                        {editing ? (
                          <Input
                            value={d.title}
                            autoFocus
                            onChange={(e) => updateDraft({ title: e.target.value })}
                            placeholder="What needs to happen?"
                            aria-label="Action title"
                          />
                        ) : (
                          <div className="text-[13px] leading-snug">
                            {item.title}
                            {cites.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {cites.map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => onCitation(c)}
                                    className="cite"
                                    aria-label={`Open source message ${c}`}
                                  >
                                    {c}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* owner */}
                      <td className="px-4 py-3 align-top">
                        {editing ? (
                          <Input
                            value={d.owner}
                            onChange={(e) => updateDraft({ owner: e.target.value })}
                            placeholder="Unassigned"
                            aria-label="Owner"
                          />
                        ) : (
                          <span className="text-[13px] text-text-secondary">{item.owner}</span>
                        )}
                      </td>

                      {/* priority */}
                      <td className="px-4 py-3 align-top">
                        {editing ? (
                          <select
                            value={d.priority}
                            onChange={(e) =>
                              updateDraft({ priority: e.target.value as Priority })
                            }
                            aria-label="Priority"
                            className="h-9 w-full rounded-lg border border-border bg-surface-2 px-2 text-sm text-text focus:border-accent-2/60 focus:outline-none"
                          >
                            {(["P0", "P1", "P2", "P3"] as Priority[]).map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge variant={PRIORITY_VARIANT[item.priority]} className="font-mono">
                            {item.priority}
                          </Badge>
                        )}
                      </td>

                      {/* due */}
                      <td className="px-4 py-3 align-top">
                        {editing ? (
                          <Input
                            type="date"
                            value={d.dueDate}
                            onChange={(e) => updateDraft({ dueDate: e.target.value })}
                            aria-label="Due date"
                          />
                        ) : (
                          <span className="font-mono text-[12px] text-text-secondary">
                            {item.dueDate}
                          </span>
                        )}
                      </td>

                      {/* actions */}
                      <td className="px-4 py-3 align-top">
                        <div className="flex justify-end gap-1">
                          {editing ? (
                            <>
                              <button
                                onClick={saveEdit}
                                aria-label="Save"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={cancelEdit}
                                aria-label="Cancel"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-2 text-text-secondary hover:text-text transition-colors"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => startEdit(item)}
                                aria-label={`Edit ${item.title}`}
                                className={cn(
                                  "flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-2 text-text-secondary hover:text-text transition-colors",
                                  "opacity-0 group-hover:opacity-100 focus:opacity-100",
                                )}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => remove(item.id)}
                                aria-label={`Delete ${item.title}`}
                                className={cn(
                                  "flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-2 text-text-secondary hover:text-rose-400 hover:border-rose-500/30 transition-colors",
                                  "opacity-0 group-hover:opacity-100 focus:opacity-100",
                                )}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
