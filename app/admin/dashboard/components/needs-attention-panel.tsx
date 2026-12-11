"use client";

import { AlertCircle, ArrowRight } from "lucide-react";

export type AttentionItem = {
  id: string;
  title: string;
  detail: string;
  actionLabel: string;
  onAction: () => void;
};

type NeedsAttentionPanelProps = {
  items: AttentionItem[];
};

export default function NeedsAttentionPanel({ items }: NeedsAttentionPanelProps) {
  return (
    <section aria-labelledby="needs-attention-title" className="mb-7 border border-[#c9a227]/25 bg-[#141414] p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <AlertCircle size={18} className="text-[#e6c568]" aria-hidden="true" />
        <div>
          <h2 id="needs-attention-title" className="font-serif text-xl text-[#f2eee4]">Needs Attention</h2>
          <p className="mt-1 text-xs text-[#8f8b80]">The next action for bookings, payments, and today&apos;s schedule.</p>
        </div>
        <span className="ml-auto border border-[#c9a227]/20 px-2.5 py-1 text-xs text-[#e6c568]">{items.length}</span>
      </div>
      {items.length ? (
        <ul className="divide-y divide-[#c9a227]/10">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#f2eee4]">{item.title}</p>
                <p className="mt-1 text-xs text-[#8f8b80]">{item.detail}</p>
              </div>
              <button type="button" onClick={item.onAction} className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-[#e6c568] transition hover:text-[#f3df9e]">
                {item.actionLabel}<ArrowRight size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border border-[#c9a227]/10 px-4 py-5 text-center text-sm text-[#aaa391]">
          Everything is up to date. No action needed.
        </p>
      )}
    </section>
  );
}
