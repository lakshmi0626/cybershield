const { escapeCsvValue, toCsv } = require('../src/services/reportService');
describe('CSV export security boundaries', () => {
  test.each(['=1+1', '+SUM(A1:A2)', '-2+3', '@cmd', '\tformula', '\rformula'])('neutralizes spreadsheet formula prefix %s', (value) => {
    expect(escapeCsvValue(value)).toBe(`'${value}`);
  });
  test('quotes commas, quotes, and line breaks using CSV escaping', () => {
    expect(escapeCsvValue('a,"b"\nc')).toBe('"a,""b""\nc"');
  });
  test('serializes object values and maps nullish values to empty cells', () => {
    expect(escapeCsvValue({ risk: 'high' })).toBe('"{""risk"":""high""}"');
    expect(escapeCsvValue(null)).toBe('');
    expect(escapeCsvValue(undefined)).toBe('');
  });
  test('exports headers and row values through the same escaping path', () => {
    const csv = toCsv([{ name: '=SUM(A1:A2)', note: 'ok, yes' }], [
      { label: 'Name', key: 'name' }, { label: 'Note', key: 'note' },
    ]);
    expect(csv).toBe("Name,Note\n'=SUM(A1:A2),\"ok, yes\"");
  });
});
