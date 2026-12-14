'use client';

import { useState } from 'react';

/** Only copy the public text the page supplies. Never read the clipboard. */
export function CopyText({ value, label }: { value: string; label: string }) {
  const [status, setStatus] = useState<'ready' | 'copied' | 'manual'>('ready');

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  return (
    <span className="inline-flex min-w-0 flex-col">
      <button
        type="button"
        onClick={copy}
        onBlur={() => { if (status === 'copied') setStatus('ready'); }}
        className="min-h-11 cursor-pointer text-left text-link underline underline-offset-4"
      >
        <span aria-live="polite">{status === 'copied' ? 'Copied' : label}</span>
      </button>
      {status === 'manual' ? (
        <label className="grid gap-1 text-meta text-muted">
          Select and copy
          <textarea
            className="w-full max-w-full border border-rule bg-surface p-2 text-fg"
            readOnly
            rows={value.includes('\n') ? 6 : 2}
            value={value}
            onFocus={(event) => event.currentTarget.select()}
          />
        </label>
      ) : null}
    </span>
  );
}
