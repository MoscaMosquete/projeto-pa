import PDFDocument from 'pdfkit';
import type { AttendedActivity, Student } from './db';
import { formatDate, formatLocalDate, formatWorkload } from './format';

export interface CertificateData {
  student: Student;
  activities: AttendedActivity[];
  totalMinutes: number;
  issuedAt: Date;
}

export function totalWorkload(activities: AttendedActivity[]): number {
  return activities.reduce(
    (total, activity) => total + activity.workload_minutes,
    0,
  );
}

const eventName = 'Semana Acadêmica do Curso';
const signatureName = 'Coordenação da Semana Acadêmica';
const textColor = '#1f2933';
const mutedColor = '#5f6b7a';

export function createCertificatePdf(data: CertificateData): PDFKit.PDFDocument {
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 60, bottom: 60, left: 60, right: 60 },
    info: {
      Title: `Certificado - ${data.student.name}`,
      Author: eventName,
      Subject: 'Certificado de participação',
    },
  });

  const left = doc.page.margins.left;
  const contentWidth =
    doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const bottomLimit = doc.page.height - doc.page.margins.bottom - 110;

  drawHeading(doc, 'CERTIFICADO', contentWidth);

  doc
    .font('Helvetica')
    .fontSize(12)
    .fillColor(textColor)
    .text(
      `Certificamos que ${data.student.name}, matrícula ${data.student.enrollment}, participou das seguintes atividades da ${eventName}:`,
      { align: 'justify', lineGap: 3 },
    );

  doc.moveDown(1);

  for (const activity of data.activities) {
    if (doc.y > bottomLimit) {
      doc.addPage();
      drawHeading(doc, 'CERTIFICADO (continuação)', contentWidth, 14);
    }

    const line = `• ${activity.title} — ${formatDate(activity.starts_at)} — ${formatWorkload(activity.workload_minutes)}`;

    doc
      .font('Helvetica')
      .fontSize(11)
      .fillColor(textColor)
      .text(line, { indent: 12, lineGap: 2 });
  }

  if (doc.y > bottomLimit - 80) {
    doc.addPage();
  }

  doc.moveDown(1.5);
  doc
    .font('Helvetica-Bold')
    .fontSize(12)
    .fillColor(textColor)
    .text(`Carga horária total: ${formatWorkload(data.totalMinutes)}`);

  doc.moveDown(0.4);
  doc
    .font('Helvetica')
    .fontSize(11)
    .fillColor(mutedColor)
    .text(`Emitido em ${formatLocalDate(data.issuedAt)}.`);

  doc.moveDown(2.5);
  doc
    .moveTo(left + 120, doc.y)
    .lineTo(left + contentWidth - 120, doc.y)
    .lineWidth(0.8)
    .strokeColor(mutedColor)
    .stroke();

  doc
    .moveDown(0.5)
    .font('Helvetica')
    .fontSize(10)
    .fillColor(textColor)
    .text(signatureName, { width: contentWidth, align: 'center' });

  return doc;
}

export function buildCertificatePdf(data: CertificateData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = createCertificatePdf(data);
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.end();
  });
}

function drawHeading(
  doc: PDFKit.PDFDocument,
  text: string,
  contentWidth: number,
  fontSize = 26,
): void {
  doc
    .font('Helvetica-Bold')
    .fontSize(fontSize)
    .fillColor(textColor)
    .text(text, { align: 'center' });

  doc.moveDown(0.4);

  const left = doc.page.margins.left;
  doc
    .moveTo(left + 100, doc.y)
    .lineTo(left + contentWidth - 100, doc.y)
    .lineWidth(1)
    .strokeColor('#2457c5')
    .stroke();

  doc.moveDown(1.2);
}
