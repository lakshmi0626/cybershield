const { toCsv } = require('../src/services/reportService');

describe('Security report CSV generation', () => {
  test('writes a header and serializes normal values', () => {
    expect(toCsv([{ username: 'analyst', score: 72 }], [
      { key: 'username', label: 'Username' }, { key: 'score', label: 'Risk Score' },
    ])).toBe('Username,Risk Score\nanalyst,72');
  });

  test.each(['=1+1', '+SUM(A1:A2)', '-2+3', '@HYPERLINK("x")', '\tformula'])(
    'neutralizes spreadsheet formula payload %s',
    (payload) => {
      const csv = toCsv([{ value: payload }], [{ key: 'value', label: 'Value' }]);
      expect(csv.split('\n')[1].startsWith("'")).toBe(true);
    }
  );

  test('escapes quotes and wraps comma/newline-containing fields', () => {
    const csv = toCsv([{ value: 'analyst, "primary"\nSOC' }], [{ key: 'value', label: 'Notes' }]);
    expect(csv).toContain('"analyst, ""primary""');
  });

  test('handles null and object values predictably', () => {
    expect(toCsv([{ missing: null, metadata: { source: 'rule' } }], [
      { key: 'missing', label: 'Missing' }, { key: 'metadata', label: 'Metadata' },
    ])).toBe('Missing,Metadata\n,"{""source"":""rule""}"');
  });
});
