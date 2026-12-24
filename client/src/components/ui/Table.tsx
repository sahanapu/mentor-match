import type { ReactNode } from 'react';

type TableProps = {
  /** Read out by screen readers before the table. */
  caption: string;
  columns: string[];
  rows: { key: string; cells: ReactNode[] }[];
};

/** A plain table that scrolls sideways on its own on small screens. */
export function Table({ caption, columns, rows }: TableProps) {
  return (
    <div tabIndex={0} role="region" aria-label={caption} className="overflow-x-auto">
      <table className="w-full min-w-2xl text-left">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line-strong text-sm text-muted">
            {columns.map((column) => (
              <th key={column} scope="col" className="py-2 pr-6 font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, cells }) => (
            <tr key={key} className="border-b border-line">
              {cells.map((cell, i) => (
                <td key={columns[i]} className="py-3 pr-6">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
