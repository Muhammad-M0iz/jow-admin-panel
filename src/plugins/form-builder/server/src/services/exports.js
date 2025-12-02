import { errors } from '@strapi/utils';
import * as xlsx from 'xlsx';
import PDFDocument from 'pdfkit';

const { ApplicationError, ValidationError } = errors;

const createExportService = ({ strapi, formService }) => {

  // --- Helper Functions ---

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

  const formatStatementValue = (value, template) => {
    if (!value || typeof value !== 'object' || !template) return '';
    return template.replace(/\[(.*?)\]/g, (match, key) => {
      return value[key] || '______'; 
    });
  };

  // Renamed to formatPdfValue to be consistent with external calls
  const formatPdfValue = (value, fieldType, fieldDefinition = null) => {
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
          return value.map((file) => {
            const name = file.name || 'File';
            const url = file.url || '';
            return url ? `${name} (${url})` : name;
          }).join(', ');
        }
        if (value && typeof value === 'object') {
          const name = value.name || 'File';
          const url = value.url || '';
          return url ? `${name} (${url})` : name;
        }
        return String(value || '');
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
      case 'statement':
        if (fieldDefinition && fieldDefinition.placeholder) {
          return formatStatementValue(value, fieldDefinition.placeholder);
        }
        return JSON.stringify(value);
      default:
        if (typeof value === 'object') return ''; 
        return String(value);
    }
  };

  const formatExcelValue = (rawValue, field) => {
    if (field.type === 'repeater') {
      const value = parseRepeaterData(rawValue);
      
      if (value.length > 0) {
        const childFields = field.childFields || [];
        
        return value.map((row, index) => {
          const rowDetails = childFields.map((child) => {
            const childValue = row[child.id]; 
            const formattedChild = formatPdfValue(childValue, child.type, child);
            return `${child.label || child.id}: ${formattedChild}`;
          }).join(' | '); 

          return `${index + 1}. ${rowDetails}`;
        }).join('\n');
      }
      return ''; 
    }
    return formatPdfValue(rawValue, field.type, field);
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

  // --- PDF Generator ---
  const generatePdfBuffer = (form, submissions) =>
    new Promise((resolve, reject) => {
      const document = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      document.on('data', (chunk) => chunks.push(chunk));
      document.on('end', () => resolve(Buffer.concat(chunks)));
      document.on('error', reject);

      // Color palette
      const colors = {
        primary: '#1a56db',
        primaryLight: '#e1effe',
        dark: '#111827',
        gray: '#6b7280',
        lightGray: '#f3f4f6',
        border: '#e5e7eb',
        white: '#ffffff',
        sectionBg: '#f8fafc',
        accent: '#059669',
      };

      // Draw a rounded rectangle
      const drawRoundedRect = (x, y, width, height, radius, fillColor, strokeColor = null) => {
        document
          .roundedRect(x, y, width, height, radius)
          .fill(fillColor);
        if (strokeColor) {
          document
            .roundedRect(x, y, width, height, radius)
            .strokeColor(strokeColor)
            .lineWidth(1)
            .stroke();
        }
      };

      const renderFieldToPdf = (field, submissionData, indentLevel = 0) => {
        const leftMargin = 60 + (indentLevel * 15);
        const contentWidth = 495 - (indentLevel * 15);
        
        if (field.type === 'section') {
          // Section header with accent bar
          document.moveDown(0.8);
          
          // Accent bar
          document
            .rect(50, document.y, 4, 18)
            .fill(colors.primary);
          
          document
            .font('Helvetica-Bold')
            .fontSize(13)
            .fillColor(colors.dark)
            .text(field.label || 'Section', leftMargin - 5, document.y + 2);
          
          document.moveDown(0.6);

          (field.childFields || []).forEach(child => {
            renderFieldToPdf(child, submissionData, indentLevel + 1);
          });
          return;
        }

        const rawValue = submissionData?.[field.id];

        // Field label
        document
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor(colors.gray)
          .text((field.label || 'Untitled Field').toUpperCase(), leftMargin);
        
        document.moveDown(0.15);

        if (field.type === 'repeater') {
          const value = parseRepeaterData(rawValue);

          if (value.length > 0) {
            const childFields = field.childFields || [];

            value.forEach((row, rowIndex) => {
              // Entry box
              const boxY = document.y;
              drawRoundedRect(leftMargin, boxY, contentWidth, 0, 6, colors.lightGray);
              
              document.moveDown(0.3);
              document
                .font('Helvetica-Bold')
                .fontSize(9)
                .fillColor(colors.primary)
                .text(`ENTRY #${rowIndex + 1}`, leftMargin + 10);
              
              document.moveDown(0.2);

              childFields.forEach((child) => {
                const childValue = row[child.id];
                const formattedChild = formatPdfValue(childValue, child.type, child);
                
                document
                  .font('Helvetica')
                  .fontSize(9)
                  .fillColor(colors.gray)
                  .text(`${child.label || child.id}: `, leftMargin + 10, document.y, { continued: true })
                  .font('Helvetica-Bold')
                  .fillColor(colors.dark)
                  .text(formattedChild || '—');
              });
              
              document.moveDown(0.4);
            });
          } else {
            document
              .font('Helvetica-Oblique')
              .fontSize(10)
              .fillColor(colors.gray)
              .text('No entries', leftMargin);
          }
          document.moveDown(0.5);
        } 
        else if (field.type === 'statement') {
          const formattedSentence = formatStatementValue(rawValue, field.placeholder);
          document
            .font('Helvetica-Oblique') 
            .fontSize(10)
            .fillColor(colors.dark)
            .text(formattedSentence || '—', leftMargin, document.y, { width: contentWidth });
          document.moveDown(0.5);
        }
        else if (field.type === 'upload') {
          const formattedValue = formatPdfValue(rawValue, field.type, field);
          if (formattedValue) {
            document
              .font('Helvetica')
              .fontSize(10)
              .fillColor(colors.accent)
              .text(formattedValue, leftMargin, document.y, { width: contentWidth, link: null });
          } else {
            document
              .font('Helvetica-Oblique')
              .fontSize(10)
              .fillColor(colors.gray)
              .text('No file attached', leftMargin);
          }
          document.moveDown(0.5);
        }
        else {
          const formattedValue = formatPdfValue(rawValue, field.type, field);
          document
            .font('Helvetica')
            .fontSize(11)
            .fillColor(colors.dark)
            .text(formattedValue || '—', leftMargin, document.y, { width: contentWidth });
          document.moveDown(0.5);
        }
      };

      // === HEADER ===
      // Header background
      drawRoundedRect(40, 40, 515, 70, 8, colors.primary);
      
      // Form title
      document
        .font('Helvetica-Bold')
        .fontSize(22)
        .fillColor(colors.white)
        .text(form.name || 'Form Submissions', 60, 55);
      
      // Subtitle
      document
        .font('Helvetica')
        .fontSize(10)
        .fillColor(colors.primaryLight)
        .text(`Generated: ${new Date().toLocaleString()}  •  ${submissions.length} submission${submissions.length !== 1 ? 's' : ''}`, 60, 82);

      document.y = 130;

      if (!submissions.length) {
        document
          .font('Helvetica')
          .fontSize(12)
          .fillColor(colors.gray)
          .text('No submissions found.', { align: 'center' });
        document.end();
        return;
      }

      submissions.forEach((submission, index) => {
        // Check if we need a new page
        if (document.y > 680) {
          document.addPage();
          document.y = 50;
        }

        const cardY = document.y;
        
        // Submission card header
        drawRoundedRect(40, cardY, 515, 35, 6, colors.lightGray, colors.border);
        
        document
          .font('Helvetica-Bold')
          .fontSize(12)
          .fillColor(colors.dark)
          .text(`Submission #${submissions.length - index}`, 55, cardY + 10);
        
        document
          .font('Helvetica')
          .fontSize(10)
          .fillColor(colors.gray)
          .text(new Date(submission.createdAt).toLocaleString(), 400, cardY + 12, { width: 145, align: 'right' });

        document.y = cardY + 45;

        // Render all fields
        (form.fields || []).forEach((field) => {
          if (document.y > 700) {
            document.addPage();
            document.y = 50;
          }
          renderFieldToPdf(field, submission.data);
        });

        // Divider between submissions
        if (index < submissions.length - 1) {
          document.moveDown(1);
          document
            .moveTo(50, document.y)
            .lineTo(545, document.y)
            .lineWidth(1)
            .strokeColor(colors.border)
            .stroke();
          document.moveDown(1.5);
        }
      });

      // Footer on last page
      const pageCount = document.bufferedPageRange().count;
      document
        .font('Helvetica')
        .fontSize(8)
        .fillColor(colors.gray)
        .text(`Page ${pageCount} of ${pageCount}  •  ${form.name}`, 50, 780, { align: 'center', width: 495 });

      document.end();
    });

  const exportSubmissions = async ({ formId, format }) => {
    const requestedFormat = (format || 'xlsx').toLowerCase();
    
    const submissions = await strapi.documents('plugin::form-builder.submission').findMany({
      filters: { form: { documentId: formId } },
      populate: ['attachments'],
      sort: { createdAt: 'desc' },
    });

    const form = await formService.findFormById(formId);
    if (!form) throw new ApplicationError('Form not found');

    if (requestedFormat === 'pdf') {
      const pdfBuffer = await generatePdfBuffer(form, submissions);
      return {
        buffer: pdfBuffer,
        contentType: 'application/pdf',
        filename: `${form.name.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().split('T')[0]}.pdf`,
      };
    }

    const flattenedFields = getFlattenedFields(form.fields);
    const headers = ['ID', 'Date', ...flattenedFields.map((field) => field.label || field.id)];

    const data = submissions.map((submission) => {
      const row = {
        'ID': submission.id,
        'Date': new Date(submission.createdAt).toLocaleString(),
      };

      flattenedFields.forEach((field) => {
        const value = submission.data?.[field.id];
        row[field.label || field.id] = formatExcelValue(value, field);
      });

      return row;
    });

    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.json_to_sheet(data, { header: headers });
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
    generatePdfBuffer,
    formatPdfValue, 
  };
};

export default createExportService;