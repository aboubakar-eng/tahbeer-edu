/**
 * @module packages/ui/primitives/Table
 * مكون الجدول المعياري (Table) عالي الكثافة والمتوافق مع RTL وخط IBM Plex Mono للأرقام.
 */

import React from 'react';

export const Table: React.FC<React.TableHTMLAttributes<HTMLTableElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
    <table
      className={['tb-font-body w-full border-collapse text-start text-sm', className].join(' ')}
      {...props}
    >
      {children}
    </table>
  </div>
);

export const TableHeader: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <thead
    className={[
      'bg-slate-50/90 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400',
      className,
    ].join(' ')}
    {...props}
  >
    {children}
  </thead>
);

export const TableBody: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <tbody className={['divide-y divide-slate-100 dark:divide-slate-800/80', className].join(' ')} {...props}>
    {children}
  </tbody>
);

export const TableRow: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <tr
    className={[
      'tb-motion transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40',
      className,
    ].join(' ')}
    {...props}
  >
    {children}
  </tr>
);

export interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  numeric?: boolean;
}

export const TableHead: React.FC<TableHeadProps> = ({
  className = '',
  numeric = false,
  children,
  ...props
}) => (
  <th
    className={[
      'h-10 px-4 font-semibold whitespace-nowrap',
      numeric ? 'text-end' : 'text-start',
      className,
    ].join(' ')}
    {...props}
  >
    {children}
  </th>
);

export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  numeric?: boolean;
}

export const TableCell: React.FC<TableCellProps> = ({
  className = '',
  numeric = false,
  children,
  ...props
}) => (
  <td
    className={[
      'h-11 px-4 align-middle text-slate-800 dark:text-slate-200',
      numeric ? 'tb-font-mono text-end tabular-nums' : 'text-start',
      className,
    ].join(' ')}
    {...props}
  >
    {children}
  </td>
);
