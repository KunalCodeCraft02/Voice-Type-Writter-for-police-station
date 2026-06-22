import jsPDF from 'jspdf';
import { getFormattedDateTime, getFormattedDate } from './smartFormatting';

interface PdfOptions {
  title?: string;
  includePageNumbers?: boolean;
  includeDateTime?: boolean;
}

export function exportToPdf(
  content: string,
  options: PdfOptions = {}
): void {
  const {
    title = 'Document',
    includePageNumbers = true,
    includeDateTime = true,
  } = options;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const lineHeight = 7;
  const fontSize = 11;

  // Set font
  doc.setFont('times', 'normal');
  doc.setFontSize(fontSize);

  // Split text into lines that fit the page
  const maxLineWidth = pageWidth - margin * 2;
  const lines = doc.splitTextToSize(content, maxLineWidth);

  let yPosition = margin;
  let pageNumber = 1;
  const totalLines = lines.length;
  let lineIndex = 0;

  while (lineIndex < totalLines) {
    // Add new page if needed (except for first page)
    if (yPosition > pageHeight - margin - 20) {
      doc.addPage();
      yPosition = margin;
      pageNumber++;
    }

    // Calculate how many lines fit on this page
    const linesOnPage = Math.floor((pageHeight - margin * 2 - 20) / lineHeight);
    const linesToEnd = totalLines - lineIndex;
    const linesToAdd = Math.min(linesOnPage, linesToEnd);

    // Add lines to page
    const pageLines = lines.slice(lineIndex, lineIndex + linesToAdd);
    doc.text(pageLines, margin, yPosition);

    yPosition += linesToAdd * lineHeight;
    lineIndex += linesToAdd;

    // Add footer with page number and date/time
    if (includePageNumbers || includeDateTime) {
      const footerY = pageHeight - 10;
      doc.setFontSize(9);

      if (includePageNumbers && includeDateTime) {
        doc.text(
          `Page ${pageNumber} | ${getFormattedDateTime()}`,
          pageWidth / 2,
          footerY,
          { align: 'center' }
        );
      } else if (includePageNumbers) {
        doc.text(`Page ${pageNumber}`, pageWidth / 2, footerY, {
          align: 'center',
        });
      } else if (includeDateTime) {
        doc.text(getFormattedDateTime(), pageWidth / 2, footerY, {
          align: 'center',
        });
      }
    }
  }

  // Save the PDF
  const fileName = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${getFormattedDate().replace(/ /g, '_')}.pdf`;
  doc.save(fileName);
}

export function exportToTxt(content: string, title: string = 'Document'): void {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${getFormattedDate().replace(/ /g, '_')}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportToDocx(content: string, title: string = 'Document'): void {
  // Simple DOCX export using HTML-based approach
  const docxContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: 'Times New Roman', Times, serif;
      font-size: 12pt;
      line-height: 1.5;
      margin: 40px;
    }
    p {
      margin: 0;
      margin-bottom: 10pt;
    }
  </style>
</head>
<body>
  ${content.split('\n').map(p => `<p>${p}</p>`).join('')}
</body>
</html>
  `.trim();

  const blob = new Blob([docxContent], {
    type: 'application/msword',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${getFormattedDate().replace(/ /g, '_')}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function printDocument(content: string, title: string = 'Document'): void {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to print the document');
    return;
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${title}</title>
      <style>
        @page {
          size: A4 portrait;
          margin: 20mm;
        }
        body {
          font-family: 'Times New Roman', Times, serif;
          font-size: 12pt;
          line-height: 1.5;
          margin: 0;
          padding: 0;
        }
        .content {
          white-space: pre-wrap;
        }
        .footer {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          text-align: center;
          font-size: 9pt;
          color: #666;
          padding: 10mm;
        }
        @media print {
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      </style>
    </head>
    <body>
      <div class="content">${content}</div>
      <div class="footer">
        <p>Printed on ${getFormattedDateTime()}</p>
      </div>
      <script>
        window.onload = function() {
          window.print();
        }
      </script>
    </body>
    </html>
  `);

  printWindow.document.close();
}
