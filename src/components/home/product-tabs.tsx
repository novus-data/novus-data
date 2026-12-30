'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface ProductTab {
  id: string;
  name: string;
  short: string;
  tag?: string;
  panel: ReactNode;
}

/**
 * The products, each with a working piece of itself beside it. An ordinary tab
 * list: arrow keys move along it, and only the open tab is in the tab order.
 *
 * Without JavaScript the tabs cannot switch anything, so a <noscript> rule shows
 * every panel, one under the other, and hides the list.
 */
export function ProductTabs({ tabs }: { tabs: ProductTab[] }) {
  const [active, setActive] = useState(0);
  const base = useId();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(event: KeyboardEvent) {
    const last = tabs.length - 1;
    const next =
      event.key === 'ArrowDown' || event.key === 'ArrowRight'
        ? active === last ? 0 : active + 1
        : event.key === 'ArrowUp' || event.key === 'ArrowLeft'
          ? active === 0 ? last : active - 1
          : event.key === 'Home' ? 0 : event.key === 'End' ? last : null;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    buttons.current[next]?.focus();
  }

  return (
    <div className="product-tabs">
      <noscript>
        <style>{`.product-tab-panel[hidden]{display:block!important;margin-bottom:2rem}.product-tab-list{display:none!important}`}</style>
      </noscript>
      <div role="tablist" aria-label="Products" onKeyDown={onKeyDown} className="product-tab-list">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${tab.id}`}
            aria-selected={index === active}
            aria-controls={`${base}-panel-${tab.id}`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            className="product-tab"
          >
            <span className="font-display flex flex-wrap items-center gap-x-3 text-[1.125rem] leading-snug lg:text-[1.25rem]">
              {tab.name}
              {tab.tag ? (
                <span className="border border-mark px-1.5 font-sans text-[0.8125rem] font-medium leading-[1.375rem] text-mark">
                  {tab.tag}
                </span>
              ) : null}
            </span>
            <span className="mt-1 hidden text-[0.9375rem] text-muted lg:block">{tab.short}</span>
          </button>
        ))}
      </div>
      <div className="min-w-0">
        {tabs.map((tab, index) => (
          <div
            key={tab.id}
            role="tabpanel"
            id={`${base}-panel-${tab.id}`}
            aria-labelledby={`${base}-tab-${tab.id}`}
            hidden={index !== active}
            className="product-tab-panel"
          >
            {tab.panel}
          </div>
        ))}
      </div>
    </div>
  );
}
