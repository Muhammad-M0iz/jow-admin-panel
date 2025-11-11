import { errors } from '@strapi/utils';
import * as xlsx from 'xlsx';
import PDFDocument from 'pdfkit';

const { ApplicationError, ValidationError } = errors;

const createExportService = ({ strapi, formService }) => {
  const formatExcelValue = (value, fieldType) => {
    if (value === null || value === undefined) return '';

    switch (fieldType) {
      case 'boolean':
        return value ? 'Yes' : 'No';
      case 'date':
        return new Date(value).toLocaleDateString();
      case 'datetime':
        return new Date(value).toLocaleString();
      case 'upload':
        if (Array.isArray(value)) {
          return value.map((file) => file.name).join(', ');
        }
        return value.name || '';
      case 'json':
        return JSON.stringify(value);
      default:
        return String(value);
    }
  };

  const formatPdfValue = (value, fieldType) => {
    if (value === null || value === undefined) {
      return '-';
    }

    switch (fieldType) {
      case 'boolean':
        return value ? 'Yes' : 'No';
      case 'date':
        return new Date(value).toLocaleDateString();
      case 'datetime':
        return new Date(value).toLocaleString();
      case 'upload':
        if (Array.isArray(value)) {
          return value
            .map((file) => `${file.name}${file.mime ? ` (${file.mime})` : ''}`)
            .join('\n');
        }
        return value?.name || '-';
      case 'json':
        try {
          return JSON.stringify(value, null, 2);
        } catch (err) {
          return String(value);
        }
      default:
        if (Array.isArray(value)) {
          return value.join(', ');
        }
        if (typeof value === 'object') {
          try {
            return JSON.stringify(value, null, 2);
          } catch (err) {
            return String(value);
          }
        }
        return String(value);
    }
  };

  const generatePdfBuffer = (form, submissions) =>
    new Promise((resolve, reject) => {
      const document = new PDFDocument({ margin: 40, size: 'A4' });
      const chunks = [];

      document.on('data', (chunk) => chunks.push(chunk));
      document.on('end', () => resolve(Buffer.concat(chunks)));
      document.on('error', reject);

      document.font('Helvetica-Bold').fontSize(18).text(form.name || 'Form submissions', {
        align: 'center',
      });
      document.moveDown(0.5);

      document
        .font('Helvetica')
        .fontSize(11)
        .fillColor('#444444')
        .text(`Exported: ${new Date().toLocaleString()}`);
      document.text(`Total submissions: ${submissions.length}`).moveDown(1);

      if (!submissions.length) {
        document
          .moveDown(1)
          .font('Helvetica')
          .fontSize(12)
          .fillColor('#333333')
          .text('No submissions available for export.');

        document.end();
        return;
      }

      submissions.forEach((submission, index) => {
        document
          .font('Helvetica-Bold')
          .fontSize(13)
          .fillColor('#111111')
          .text(`Submission #${submission.id}`, { continued: false });
        document
          .font('Helvetica')
          .fontSize(10)
          .fillColor('#666666')
          .text(new Date(submission.createdAt).toLocaleString());
        document.moveDown(0.4);

        (form.fields || []).forEach((field) => {
          document
            .font('Helvetica-Bold')
            .fontSize(11)
            .fillColor('#111111')
            .text(field.label);

          const formattedValue = formatPdfValue(submission.data?.[field.id], field.type);
          document
            .font('Helvetica')
            .fontSize(10)
            .fillColor('#333333')
            .text(formattedValue, {
              indent: 16,
            })
            .moveDown(0.3);
        });

        if (submission.attachments?.length) {
          document
            .font('Helvetica-Bold')
            .fontSize(11)
            .fillColor('#111111')
            .text('Attachments');

          submission.attachments.forEach((attachment) => {
            const line = `${attachment.name}${attachment.mime ? ` (${attachment.mime})` : ''}`;
            document
              .font('Helvetica')
              .fontSize(10)
              .fillColor('#333333')
              .text(line, { indent: 16 })
              .moveDown(0.1);
          });
        }

        if (index < submissions.length - 1) {
          document.moveDown(0.6);
          const lineY = document.y;
          const { left, right } = document.page.margins;
          document
            .moveTo(left, lineY)
            .lineTo(document.page.width - right, lineY)
            .lineWidth(0.5)
            .strokeColor('#DDDDDD')
            .stroke();
          document.moveDown(0.8);
        }
      });

      document.end();
    });

  const exportSubmissions = async ({ formId, format }) => {
    const requestedFormat = (format || 'xlsx').toLowerCase();
    if (!['xlsx', 'pdf'].includes(requestedFormat)) {
      throw new ValidationError('Unsupported export format');
    }

    const submissions = await strapi.documents('plugin::form-builder.submission').findMany({
      filters: { form: { documentId: formId } },
      populate: ['attachments'],
      sort: { createdAt: 'desc' },
    });

    const form = await formService.findFormById(formId);

    if (!form) {
      throw new ApplicationError('Form not found');
    }

    if (requestedFormat === 'pdf') {
      const pdfBuffer = await generatePdfBuffer(form, submissions);

      return {
        buffer: pdfBuffer,
        contentType: 'application/pdf',
        filename: `${form.name}-submissions-${new Date().toISOString().split('T')[0]}.pdf`,
      };
    }

    const headers = ['Submission ID', 'Submission Date', ...form.fields.map((field) => field.label)];

    const data = submissions.map((submission) => {
      const row = {
        'Submission ID': submission.id,
        'Submission Date': new Date(submission.createdAt).toLocaleString(),
      };

      form.fields.forEach((field) => {
        const value = submission.data[field.id];
        row[field.label] = formatExcelValue(value, field.type);
      });

      return row;
    });

    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.json_to_sheet(data, {
      header: headers,
    });

    worksheet['!cols'] = headers.map((header) => ({
      wch: Math.max(header.length, 20),
    }));

    const headerRange = xlsx.utils.decode_range(worksheet['!ref']);
    for (let col = headerRange.s.c; col <= headerRange.e.c; col++) {
      const cellRef = xlsx.utils.encode_cell({ r: 0, c: col });
      worksheet[cellRef].s = {
        font: { bold: true },
        fill: { fgColor: { rgb: 'EFEFEF' } },
        alignment: { horizontal: 'center' },
      };
    }

    xlsx.utils.book_append_sheet(workbook, worksheet, 'Submissions');

    const summaryData = [
      ['Form Name', form.name],
      ['Total Submissions', submissions.length],
      ['Export Date', new Date().toLocaleString()],
      ['Fields', form.fields.length],
    ];

    const summarySheet = xlsx.utils.aoa_to_sheet(summaryData);
    xlsx.utils.book_append_sheet(workbook, summarySheet, 'Summary');

    const buffer = xlsx.write(workbook, {
      type: 'buffer',
      bookType: 'xlsx',
      bookSST: false,
      compression: true,
    });

    return {
      buffer,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `${form.name}-submissions-${new Date().toISOString().split('T')[0]}.xlsx`,
    };
  };

  return {
    exportSubmissions,
    generatePdfBuffer,
    formatPdfValue,
  };
};

export default createExportService;
