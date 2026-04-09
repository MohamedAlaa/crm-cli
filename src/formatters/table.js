function truncate(str, maxLen) {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 1) + '…';
}

function padRight(str, len) {
  if (str.length >= len) return str;
  return str + ' '.repeat(len - str.length);
}

function formatTable(rows, columns) {
  if (!rows || rows.length === 0) {
    return 'No records found.';
  }

  // Build header
  const header = columns.map((c) => padRight(c.label, c.width)).join('  ');
  const separator = columns.map((c) => '-'.repeat(c.width)).join('  ');

  // Build rows
  const lines = rows.map((row) => {
    return columns
      .map((c) => {
        let value = row[c.key];
        if (value === null || value === undefined) value = '';
        if (typeof value === 'object') {
          if (Array.isArray(value)) {
            value = value.length > 0 ? `${value.length} items` : '';
          } else {
            value = JSON.stringify(value);
          }
        } else {
          value = String(value);
        }
        return padRight(truncate(value, c.width), c.width);
      })
      .join('  ');
  });

  return [header, separator, ...lines].join('\n');
}

function formatSingle(record, fields) {
  const maxLabelLen = Math.max(...fields.map((f) => f.label.length));
  return fields
    .map((f) => {
      let value = record[f.key];
      if (value === null || value === undefined) value = '—';
      else if (Array.isArray(value)) {
        if (value.length === 0) {
          value = '—';
        } else if (typeof value[0] === 'object') {
          value = value.map((v) => f.format ? f.format(v) : JSON.stringify(v)).join(', ');
        } else {
          value = value.join(', ');
        }
      } else {
        value = String(value);
      }
      const label = padRight(f.label, maxLabelLen);
      return `  ${label}  ${value}`;
    })
    .join('\n');
}

module.exports = { formatTable, formatSingle };
