/**
 * The search box that opens /entities. A plain form, so it works with no script:
 * /entities does the searching, in the browser, and sends nothing (CLAUDE.md §13).
 */
export function CompanySearch({ id }: { id: string }) {
  return (
    <form action="/entities" role="search" className="flex max-w-[44rem] flex-col gap-2 sm:flex-row sm:gap-0">
      <label htmlFor={id} className="sr-only">
        Search companies, tickers, industries and disruptions
      </label>
      <input
        id={id}
        name="q"
        type="search"
        autoComplete="off"
        placeholder="Company, ticker or disruption"
        className="h-14 w-full min-w-0 border border-rule bg-surface px-5 text-[1.0625rem] text-fg placeholder:text-muted sm:w-auto sm:flex-1"
      />
      <button
        type="submit"
        className="h-14 shrink-0 cursor-pointer bg-mark px-8 text-[1rem] font-semibold text-surface transition-colors hover:bg-mark-strong"
      >
        Search
      </button>
    </form>
  );
}
