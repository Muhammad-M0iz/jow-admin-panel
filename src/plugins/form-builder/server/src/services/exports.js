import { errors } from '@strapi/utils';
import * as xlsx from 'xlsx';
import PDFDocument from 'pdfkit';

const { ApplicationError, ValidationError } = errors;

const createExportService = ({ strapi, formService }) => {
  const parseRepeaterData = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  };

  const formatSimpleValue = (value, fieldType) => {
    if (value === null || value === undefined || value === '') return '';

    switch (fieldType) {
      case 'boolean':
        return value ? 'Yes' : 'No';
      case 'date':
        return new Date(value).toLocaleDateString();
      case 'datetime':
        return new Date(value).toLocaleString();
      case 'time':
        return String(value);
      case 'upload':
        if (Array.isArray(value)) {
          return value.map((file) => file.name).join(', ');
        }
        return value.name || value.url || '';
      case 'select':
      case 'radio':
      case 'multiselect':
        if (Array.isArray(value)) {
           return value.map(v => (typeof v === 'object' ? (v.label || v.value) : v)).join(', ');
        }
        if (typeof value === 'object') {
          return value.label || value.value || '';
        }
        return String(value);
      default:
        // Prevent printing "[object Object]"
        if (typeof value === 'object') return ''; 
        return String(value);
    }
  };

  // 2. Format specifically for Excel (Flattening repeaters)
  const formatExcelValue = (rawValue, field) => {
    // Handle Repeater Fields
    if (field.type === 'repeater') {
      // 1. Parse the string data into an array
      const value = parseRepeaterData(rawValue);
      
      if (value.length > 0) {
        const childFields = field.childFields || [];
        
        return value.map((row, index) => {

          const rowDetails = childFields.map((child) => {
            const childValue = row[child.id]; 
            const formattedChild = formatSimpleValue(childValue, child.type);
            
            return `${child.label || child.id}: ${formattedChild}`;
          }).join(' | '); 

          return `${index + 1}. ${rowDetails}`;
        }).join('\n');
      }
      return ''; 
    }

    return formatSimpleValue(rawValue, field.type);
  };

  const getFlattenedFields = (fields) => {
    let flat = [];
    (fields || []).forEach((field) => {
      if (field.type === 'section') {
        flat = [...flat, ...getFlattenedFields(field.childFields)];
      } else {
        flat.push(field);
      }
    });
    return flat;
  };

  const generatePdfBuffer = (form, submissions) =>
    new Promise((resolve, reject) => {
      const document = new PDFDocument({ margin: 40, size: 'A4' });
      const chunks = [];

      document.on('data', (chunk) => chunks.push(chunk));
      document.on('end', () => resolve(Buffer.concat(chunks)));
      document.on('error', reject);

      const renderFieldToPdf = (field, submissionData, indentLevel = 0) => {
        const indent = 16 + (indentLevel * 10);
        if (field.type === 'section') {
          document.moveDown(0.5);
          document
            .font('Helvetica-Bold')
            .fontSize(12)
            .fillColor('#2c3e50')
            .text(field.label || 'Section', { indent: indent - 5 });
          
          document.moveDown(0.2);

          (field.childFields || []).forEach(child => {
            renderFieldToPdf(child, submissionData, indentLevel + 1);
          });
          return;
        }

        const rawValue = submissionData?.[field.id];

        document
          .font('Helvetica-Bold')
          .fontSize(11)
          .fillColor('#111111')
          .text(field.label || 'Untitled Field', { indent });

        if (field.type === 'repeater') {
          const value = parseRepeaterData(rawValue);

          if (value.length > 0) {
            const childFields = field.childFields || [];

            value.forEach((row, rowIndex) => {
              document.moveDown(0.2);
              document
                .font('Helvetica-Oblique')
                .fontSize(9)
                .fillColor('#555555')
                .text(`Entry #${rowIndex + 1}`, { indent: indent + 10 });

              childFields.forEach((child) => {
                const childValue = row[child.id];
                const formattedChild = formatSimpleValue(childValue, child.type);
                
                document
                  .font('Helvetica-Bold')
                  .fontSize(10)
                  .fillColor('#333333')
                  .text(`${child.label || child.id}: `, { indent: indent + 20, continued: true })
                  .font('Helvetica')
                  .text(formattedChild || '-', { continued: false });
              });
            });
            document.moveDown(0.3);
          } else {
            document
              .font('Helvetica-Oblique')
              .fontSize(10)
              .fillColor('#888888')
              .text('(No entries)', { indent: indent + 10 });
            document.moveDown(0.3);
          }
        } 
        else {
          const formattedValue = formatSimpleValue(rawValue, field.type);
          document
            .font('Helvetica')
            .fontSize(10)
            .fillColor('#333333')
            .text(formattedValue || '-', { indent: indent })
            .moveDown(0.3);
        }
      };

      document.font('Helvetica-Bold').fontSize(18).text(form.name || 'Form Export', { align: 'center' });
      document.moveDown(0.5);

      document
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#666666')
        .text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      
      document.moveDown(1);

      if (!submissions.length) {
        document.text('No submissions found.');
        document.end();
        return;
      }

      submissions.forEach((submission, index) => {
        document
          .rect(40, document.y, 515, 20)
          .fill('#f0f0f0');
        
        document.fillColor('#000000');

        document
          .font('Helvetica-Bold')
          .fontSize(12)
          .text(`Submission #${submission.id}`, 45, document.y - 15, { continued: true });
        
        document
          .font('Helvetica')
          .fontSize(10)
          .text(`  |  ${new Date(submission.createdAt).toLocaleString()}`, { align: 'right' });

        document.moveDown(1);

        // --- Render Fields ---
        (form.fields || []).forEach((field) => {
          if (document.y > 700) document.addPage();
          renderFieldToPdf(field, submission.data);
        });

        // --- Separator ---
        if (index < submissions.length - 1) {
          document.moveDown(1);
          document
            .moveTo(40, document.y)
            .lineTo(555, document.y)
            .lineWidth(1)
            .strokeColor('#cccccc')
            .stroke();
          document.moveDown(1);
        }
      });

      document.end();
    });

  const exportSubmissions = async ({ formId, format }) => {
    const requestedFormat = (format || 'xlsx').toLowerCase();
    
    // 1. Fetch Data
    const submissions = await strapi.documents('plugin::form-builder.submission').findMany({
      filters: { form: { documentId: formId } },
      populate: ['attachments'],
      sort: { createdAt: 'desc' },
    });

    const form = await formService.findFormById(formId);
    if (!form) throw new ApplicationError('Form not found');

    // 2. PDF Export
    if (requestedFormat === 'pdf') {
      const pdfBuffer = await generatePdfBuffer(form, submissions);
      return {
        buffer: pdfBuffer,
        contentType: 'application/pdf',
        filename: `${form.name.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().split('T')[0]}.pdf`,
      };
    }

    // 3. Excel Export
    const flattenedFields = getFlattenedFields(form.fields);
    const headers = ['ID', 'Date', ...flattenedFields.map((field) => field.label || field.id)];

    const data = submissions.map((submission) => {
      const row = {
        'ID': submission.id,
        'Date': new Date(submission.createdAt).toLocaleString(),
      };

      flattenedFields.forEach((field) => {
        const value = submission.data?.[field.id];
        // Use label as key for Excel column
        row[field.label || field.id] = formatExcelValue(value, field);
      });

      return row;
    });

    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.json_to_sheet(data, { header: headers });

    // Formatting widths
    worksheet['!cols'] = headers.map(() => ({ wch: 30 }));

    xlsx.utils.book_append_sheet(workbook, worksheet, 'Submissions');
    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    return {
      buffer,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `${form.name}_export.xlsx`,
    };
  };

  return {
    exportSubmissions,
  };
};

export default createExportService;