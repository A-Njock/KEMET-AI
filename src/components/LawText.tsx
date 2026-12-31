// The words of a law with its tables drawn as tables. A wide one slides sideways inside its own frame, so the page never
// does. Author: A.Njock

import type { ReactNode } from 'react';
import { isFigure, isGroup, textAndTables, type TextTable } from '../lib/tables';

/** `cell` draws the words of a cell: in an answer they hold numbers of sources that open. */
export function LawTable({ table, cell: draw = (text) => text }: { table: TextTable; cell?: (text: string) => ReactNode }) {
  return (
    <div className="law-table my-3 overflow-x-auto rounded-lg border border-[#EAD9C6]" tabIndex={0}>
      <table className="w-full border-collapse text-[13px] leading-snug text-[#3A1A08]">
        <thead className="bg-[#F7E6CD]">
          {table.head.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <th key={j} colSpan={cell.cols} rowSpan={cell.rows} scope={cell.cols > 1 ? 'colgroup' : 'col'}
                  className="border border-[#EAD9C6] px-2.5 py-1.5 text-left align-bottom font-semibold">{draw(cell.text)}</th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i} className={isGroup(row) ? 'bg-[#FCF3E6] font-semibold' : undefined}>
              {row.map((cell, j) => (
                <td key={j} className={`border border-[#EAD9C6] px-2.5 py-1.5 align-top ${isFigure(cell) ? `whitespace-nowrap tabular-nums ${j ? 'text-right' : ''}` : cell.length > 14 ? 'min-w-[8rem]' : ''}`}>{draw(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function LawText({ text }: { text: string }) {
  return (
    <div lang="fr" className="break-words text-[15px] leading-relaxed text-[#3A1A08]">
      {textAndTables(text).map((part, i) => (typeof part === 'string'
        ? <p key={i} className="whitespace-pre-line">{part}</p>
        : <LawTable key={i} table={part} />))}
    </div>
  );
}
