"use client";

import { useRef } from "react";
import { MoreHorizontal } from "lucide-react";

export type RowAction = {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  danger?: boolean;
};

type ActionMenuProps = {
  primaryLabel: string;
  onPrimary: () => void;
  actions: RowAction[];
  disabled?: boolean;
};

export default function ActionMenu({
  primaryLabel,
  onPrimary,
  actions,
  disabled = false,
}: ActionMenuProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  function select(action: RowAction) {
    detailsRef.current?.removeAttribute("open");
    action.onSelect();
  }

  return (
    <div className="flex min-w-36 items-center gap-1">
      <button
        type="button"
        onClick={onPrimary}
        disabled={disabled}
        className="admin-primary-button min-h-9 bg-gradient-to-r from-[#c9a227] to-[#e6c568] px-3 text-xs font-semibold text-[#171715] transition disabled:cursor-not-allowed disabled:opacity-45 active:scale-[0.97]"
      >
        {primaryLabel}
      </button>
      {actions.length > 0 && (
        <details ref={detailsRef} className="relative">
          <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center border border-[#c9a227]/20 text-[#d6cda9] transition hover:border-[#c9a227]/50 hover:text-[#e6c568] focus-visible:outline-2 focus-visible:outline-[#e6c568]" aria-label="More appointment actions">
            <MoreHorizontal size={18} />
          </summary>
          <div role="menu" className="absolute right-0 top-10 z-30 grid min-w-44 gap-1 border border-[#c9a227]/25 bg-[#141414] p-2 shadow-xl">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                role="menuitem"
                onClick={() => select(action)}
                disabled={action.disabled}
                className={`min-h-9 px-3 text-left text-xs transition hover:bg-white/[0.04] disabled:opacity-40 ${
                  action.danger ? "text-red-300" : "text-[#d3ccba]"
                }`}
              >
                {action.label}
              </button>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
