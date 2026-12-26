"use client";

import { Fragment, useDeferredValue, useState, type ReactNode } from "react";
import { normalize } from "@/lib/text";
import { EmptyState } from "./empty-state";
import { RowList } from "./row-list";
import { SearchField } from "./search-field";

type SearchableRowsProps = {
  label: string;
  searchLabel: string;
  /** `text` is what the search looks at; `row` is a `LinkRow`. */
  items: { id: string; text: string; row: ReactNode }[];
};

const SEARCH_FROM = 6;

export function SearchableRows({ label, searchLabel, items }: SearchableRowsProps) {
  const [query, setQuery] = useState("");
  const words = normalize(useDeferredValue(query)).split(/\s+/);
  const visible = items.filter(({ text }) => {
    const target = normalize(text);
    return words.every((word) => target.includes(word));
  });

  return (
    <div className="flex flex-col gap-4">
      {items.length >= SEARCH_FROM && <SearchField label={searchLabel} value={query} onChange={setQuery} className="max-w-md" />}
      <p role="status" className="sr-only">
        {query.trim() && `${visible.length} de ${items.length}`}
      </p>
      {visible.length === 0 ? (
        <EmptyState title={`Nada encontrado para “${query.trim()}”`}>Tente outra palavra.</EmptyState>
      ) : (
        <RowList label={label}>
          {visible.map(({ id, row }) => (
            <Fragment key={id}>{row}</Fragment>
          ))}
        </RowList>
      )}
    </div>
  );
}
