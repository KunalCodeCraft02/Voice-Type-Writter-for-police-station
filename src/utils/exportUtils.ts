import jsPDF from 'jspdf';
import { getFormattedDateTime, getFormattedDate } from './smartFormatting';

interface PdfOptions {
  title?: string;
  includePageNumbers?: boolean;
  includeDateTime?: boolean;
}

function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

export async function exportToPdf(
  content: string,
  options: PdfOptions = {}
): Promise<void> {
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

  const useDevanagari = hasDevanagari(content);
  const fontFamily = useDevanagari ? 'Mukta, Times New Roman, serif' : 'Times New Roman, Times, serif';

  const paragraphs = content.split('\n');
  const htmlContent = paragraphs
    .map((p) => {
      const escaped = p
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return `<p style="margin:0 0 6pt 0; font-family:${fontFamily}; font-size:12pt; line-height:1.5;">${escaped || '&nbsp;'}</p>`;
    })
    .join('');

  const footerText = [
    includePageNumbers ? 'Page 1' : '',
    includeDateTime ? getFormattedDateTime() : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const wrapperHtml = `
    <div style="font-family:${fontFamily}; font-size:12pt; line-height:1.5; color:#111d35; padding:0; margin:0;">
      ${htmlContent}
      ${footerText ? `<div style="margin-top:20pt; text-align:center; font-size:9pt; color:#666; border-top:1px solid #ccc; padding-top:8pt;">${footerText}</div>` : ''}
    </div>
  `;

  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = `${pageWidth - margin * 2}mm`;
  container.innerHTML = wrapperHtml;
  document.body.appendChild(container);

  try {
    const html2canvas = (await import('html2canvas')).default;
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
    });

    const imgData = canvas.toDataURL('image/png');
    const imgWidth = pageWidth - margin * 2;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = margin;

    doc.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight);
    heightLeft -= pageHeight - margin * 2;

    while (heightLeft > 0) {
      position = -(pageHeight - margin * 2) + margin;
      doc.addPage();
      doc.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight);
      heightLeft -= pageHeight - margin * 2;
    }
  } finally {
    document.body.removeChild(container);
  }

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
  const useDevanagari = hasDevanagari(content);
  const fontFamily = useDevanagari
    ? "'Mukta', 'Mangal', 'Noto Sans Devanagari', serif"
    : "'Times New Roman', Times, serif";

  const docxContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: ${fontFamily};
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
  const useDevanagari = hasDevanagari(content);
  const fontFamily = useDevanagari
    ? "'Mukta', 'Mangal', 'Noto Sans Devanagari', 'Times New Roman', serif"
    : "'Times New Roman', Times, serif";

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
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
      <link href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;700&display=swap" rel="stylesheet" />
      <style>
        @page {
          size: A4 portrait;
          margin: 20mm;
        }
        body {
          font-family: ${fontFamily};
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
