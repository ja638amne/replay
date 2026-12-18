/**
 * Downloads rows as a CSV file that opens cleanly in Excel (UTF-8 BOM, quoted cells).
 * Cells that start with = + - @ are prefixed with ' so spreadsheet apps never run them as formulas (CSV injection).
 *
 *   downloadCsv('users.csv', [{ label: 'Email', value: u => u.email }], users)
 */
export function downloadCsv(filename, columns, rows) {
  const cell = (v) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const lines = [columns.map(c => cell(c.label)).join(',')]
    .concat(rows.map(r => columns.map(c => cell(c.value(r))).join(',')));
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Today's date for file names, e.g. 2026-11-25. */
export const stamp = () => new Date().toISOString().slice(0, 10);
