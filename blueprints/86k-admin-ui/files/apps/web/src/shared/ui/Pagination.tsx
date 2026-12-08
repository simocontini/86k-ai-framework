import "./admin-ui.css";
import { useId } from "react";
import { IconButton } from "./IconButton.tsx";
import { getMessages } from "./messages.ts";
import type { PageSize, PaginationProps } from "./types.ts";

export type { PaginationProps };

const PAGE_SIZES: readonly PageSize[] = [25, 50, 100];

/**
 * Describes the visible range, such as "24 di 128 utenti". Cursor pagination without a total shows nothing.
 * @param props pagination state
 * @returns the summary text, or null without a total
 */
export function describeRange({ page, pageSize, total, noun }: Pick<PaginationProps, "page" | "pageSize" | "total" | "noun">): string | null {
  if (total === undefined) return null;
  const shown = Math.max(0, Math.min(pageSize, total - (page - 1) * pageSize));
  return getMessages().rangeOf(shown, total, total === 1 ? noun.one : noun.many);
}

/** Table footer: range, rows per page, position and previous/next. No clickable page numbers. */
export function Pagination(props: PaginationProps) {
  const { page, pageSize, total, hasNext, onPageChange, onPageSizeChange } = props;
  const messages = getMessages();
  const sizeId = useId();
  const pages = total === undefined ? undefined : Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="k-table-foot">
      <span>{describeRange(props)}</span>
      <div className="k-pager">
        {onPageSizeChange && (
          <>
            <label htmlFor={sizeId}>{messages.rowsPerPage}</label>
            <select id={sizeId} className="k-select k-pager__size" value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value) as PageSize)}>
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </>
        )}
        {pages !== undefined && <span className="k-pager__pos">{`${page} / ${pages}`}</span>}
        <IconButton icon="chevron-left" label={messages.previousPage} size="sm" variant="outline" disabled={page <= 1} onClick={() => onPageChange(page - 1)} />
        <IconButton icon="chevron-right" label={messages.nextPage} size="sm" variant="outline" disabled={!hasNext} onClick={() => onPageChange(page + 1)} />
      </div>
    </div>
  );
}
