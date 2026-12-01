import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface AcknowledgementPdfData {
  acknowledgementNumber: string;
  submittedAt: string;
  serviceLabel: string;
  categoryTypeLabel: string;
}

export function downloadAcknowledgementPdf(data: AcknowledgementPdfData): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  doc.setFillColor(23, 44, 98); // Navy #172C62
  doc.rect(0, 0, 595, 86, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('PUBLIC SETU', 40, 38);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Identify. Register. Connect. Resolve. — Submission Acknowledgement Receipt', 40, 58);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('OFFICIAL SUBMISSION ACKNOWLEDGEMENT', 40, 128);

  doc.setDrawColor(203, 213, 225);
  doc.line(40, 140, 555, 140);

  autoTable(doc, {
    startY: 160,
    theme: 'grid',
    headStyles: { fillColor: [113, 0, 68], textColor: 255 },
    body: [
      ['Unique Acknowledgement Number', data.acknowledgementNumber],
      ['Service Category', data.serviceLabel],
      ['Submitted Classification', data.categoryTypeLabel],
      ['Submission Timestamp (UTC/Local)', new Date(data.submittedAt).toLocaleString()],
      ['Access Scope', 'Strictly Private — Team Review Only'],
    ],
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 210 },
      1: { cellWidth: 305 },
    },
    margin: { left: 40, right: 40 },
  });

  const finalY = (doc as any).lastAutoTable?.finalY || 340;
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Privacy & Portal Notice: This acknowledgement serves solely as confirmation of receipt by PUBLIC SETU. To protect citizen privacy, submitted descriptions, uploaded photographs/PDFs, and optional contact information are omitted from this receipt and are never exposed publicly. PUBLIC SETU is an independent coordination platform and is not an official government portal unless formally authorised.',
    40,
    finalY + 28,
    { maxWidth: 515, lineHeightFactor: 1.5 },
  );

  doc.save(`PUBLIC-SETU-Ack-${data.acknowledgementNumber}.pdf`);
}

export function exportRowsToPdf(title: string, rows: Array<Record<string, unknown>>, filename: string): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  doc.setFillColor(23, 44, 98);
  doc.rect(0, 0, 842, 62, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(`PUBLIC SETU — ${title}`, 32, 30);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toLocaleString()}`, 32, 48);

  if (rows.length === 0) {
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.text('No records matched the selected export filters.', 32, 100);
  } else {
    const columns = Object.keys(rows[0]);
    const body = rows.map((r) => columns.map((c) => String(r[c] ?? '')));
    autoTable(doc, {
      startY: 80,
      head: [columns],
      body,
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [113, 0, 68], textColor: 255 },
      margin: { left: 24, right: 24 },
    });
  }

  doc.save(filename);
}
