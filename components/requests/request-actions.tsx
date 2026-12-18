"use client";

import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { deleteRequest } from "@/app/actions";

export default function RequestActions({
  requestId,
  title,
  returnTo,
}: {
  requestId: string;
  title: string;
  returnTo: string;
}) {
  function confirmDelete(event: React.FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Remove “${title}” from this view? It stays in Master data and can be restored there.`)) event.preventDefault();
  }

  return (
    <div className="flex gap-1">
      <Link
        href={`/requests/${requestId}/edit?returnTo=${encodeURIComponent(returnTo)}`}
        aria-label={`Edit ${title}`}
        className="flex size-8 items-center justify-center rounded-full bg-[#f59e0b]/15 text-[#b45309] transition-colors hover:bg-[#f59e0b]/25 dark:text-[#fcd34d]"
      >
        <Pencil className="size-4" />
      </Link>
      <form action={deleteRequest} onSubmit={confirmDelete}>
        <input type="hidden" name="id" value={requestId} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <button
          type="submit"
          aria-label={`Delete ${title}`}
          className="flex size-8 items-center justify-center rounded-full text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="size-4" />
        </button>
      </form>
    </div>
  );
}
