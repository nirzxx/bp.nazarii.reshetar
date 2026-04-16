import fs from 'fs';
import PDFDocument from 'pdfkit';

const outputPath = './uploads/sample-multipage.pdf';
const doc = new PDFDocument({ size: 'A4', margin: 50 });
const stream = fs.createWriteStream(outputPath);
doc.pipe(stream);

for (let page = 1; page <= 4; page += 1) {
  if (page > 1) doc.addPage();
  doc.fontSize(24).text('Tech&Learn Sample PDF', { align: 'center' });
  doc.moveDown();
  doc.fontSize(14).text('Page ' + page + ' of 4', { align: 'center' });
  doc.moveDown(2);
  doc.fontSize(12).text('This is a generated multi-page PDF for testing the native viewer in the student app.');
  doc.moveDown();
  for (let i = 1; i <= 18; i += 1) {
    doc.text('Page ' + page + ', line ' + i + ': PDF rendering test content with stable layout and plain ASCII text.');
  }
}

doc.end();
await new Promise((resolve, reject) => {
  stream.on('finish', resolve);
  stream.on('error', reject);
});
console.log(outputPath);
