const { buildPdfBuffer } = require('../src/services/reportService');

describe('PDF report generation', () => {
  test('creates a non-empty PDF buffer for a report with rows', async () => {
    const buffer = await buildPdfBuffer({
      title: 'Security Incidents',
      subtitle: 'Test export',
      summaryItems: [{ label: 'Total alerts', value: 2 }],
      rows: [{ code: 'CS-1', severity: 'high' }, { code: 'CS-2', severity: 'medium' }],
      columns: [{ label: 'Alert Code', key: 'code' }, { label: 'Severity', key: 'severity' }],
    });
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
    expect(buffer.length).toBeGreaterThan(500);
  });

  test('creates a valid PDF when optional summary and rows are empty', async () => {
    const buffer = await buildPdfBuffer({ title: 'Empty Report', rows: [], columns: [] });
    expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
  });
});
