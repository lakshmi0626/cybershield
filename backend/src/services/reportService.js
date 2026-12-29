const PDFDocument = require('pdfkit');

const escapeCsvValue = (val) => {
  if (val === null || val === undefined) return '';
  const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
  // Neutralize spreadsheet formula injection and escape quotes
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
};

const toCsv = (rows, columns) => {
  const header = columns.map((c) => escapeCsvValue(c.label)).join(',');
  const lines = rows.map((row) =>
    columns.map((c) => escapeCsvValue(typeof c.value === 'function' ? c.value(row) : row[c.key])).join(',')
  );
  return [header, ...lines].join('\n');
};

const buildPdfBuffer = ({ title, subtitle, summaryItems = [], rows = [], columns = [] }) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header banner
    doc.rect(0, 0, doc.page.width, 64).fill('#0b0f14');
    doc.fillColor('#10b981').fontSize(18).text('CyberShield', 40, 18, { continued: true });
    doc.fillColor('#ffffff').fontSize(16).text(`  |  ${title}`);
    doc.fillColor('#94a3b8').fontSize(9).text(subtitle || `Generated ${new Date().toISOString()}`, 40, 42);

    doc.moveDown(3);

    if (summaryItems.length > 0) {
      doc.fillColor('#0f172a').fontSize(11).text('Executive Summary', 40, 82);
      let x = 40;
      const boxW = Math.min(180, (doc.page.width - 80) / summaryItems.length - 8);
      summaryItems.forEach((item) => {
        doc.roundedRect(x, 100, boxW, 44, 4).fillAndStroke('#f1f5f9', '#cbd5e1');
        doc.fillColor('#475569').fontSize(8).text(item.label, x + 8, 108, { width: boxW - 16 });
        doc.fillColor('#0f172a').fontSize(14).text(String(item.value), x + 8, 122, { width: boxW - 16 });
        x += boxW + 8;
      });
    }

    let y = summaryItems.length > 0 ? 164 : 88;
    const usableW = doc.page.width - 80;
    const colW = usableW / Math.max(1, columns.length);

    // Table header
    doc.rect(40, y, usableW, 20).fill('#0f172a');
    columns.forEach((col, i) => {
      doc.fillColor('#10b981').fontSize(8).text(col.label, 44 + i * colW, y + 6, {
        width: colW - 8,
        ellipsis: true,
      });
    });
    y += 22;

    rows.slice(0, 45).forEach((row, idx) => {
      if (y > doc.page.height - 50) {
        doc.addPage();
        y = 40;
      }
      if (idx % 2 === 0) {
        doc.rect(40, y - 2, usableW, 18).fill('#f8fafc');
      }
      columns.forEach((col, i) => {
        const raw = typeof col.value === 'function' ? col.value(row) : row[col.key];
        const text = raw === null || raw === undefined ? '-' : String(raw).slice(0, 48);
        doc.fillColor('#1e293b').fontSize(7.5).text(text, 44 + i * colW, y + 3, {
          width: colW - 8,
          ellipsis: true,
        });
      });
      y += 18;
    });

    doc.end();
  });

module.exports = { toCsv, buildPdfBuffer };
