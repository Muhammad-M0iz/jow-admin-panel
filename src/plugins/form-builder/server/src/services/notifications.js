import sgMail from '@sendgrid/mail';

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const createNotificationService = ({ strapi, exportService }) => {
  let sendGridConfigured = false;
  let cachedSendGridKey = null;

  const getEmailSettings = () =>
    strapi.config.get('plugin::form-builder.email', {
      sendgridApiKey: null,
      fromEmail: null,
      adminEmails: [],
    });

  const ensureSendGridConfigured = (apiKey) => {
    if (!apiKey) {
      strapi.log.warn('[form-builder] SendGrid API key is not configured. Skipping submission email notification.');
      return false;
    }

    if (!sendGridConfigured || cachedSendGridKey !== apiKey) {
      sgMail.setApiKey(apiKey);
      sendGridConfigured = true;
      cachedSendGridKey = apiKey;
    }

    return true;
  };

  const safeParseRepeater = (value) => {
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

  // --- HTML EMAIL BUILDER ---
  const buildHtmlEmail = (form, submission) => {
    const primaryColor = '#2563eb'; // Strapi Blue
    const backgroundColor = '#f3f4f6';
    const containerColor = '#ffffff';
    const textColor = '#1f2937';
    const labelColor = '#6b7280';
    const borderColor = '#e5e7eb';

    // Recursive function to generate HTML rows
    const renderFieldsHtml = (fields) => {
      let html = '';

      (fields || []).forEach((field) => {
        // 1. SECTION
        if (field.type === 'section') {
          html += `
            <tr>
              <td colspan="2" style="padding-top: 24px; padding-bottom: 12px; border-bottom: 2px solid ${primaryColor};">
                <h3 style="margin: 0; font-size: 16px; color: ${primaryColor}; text-transform: uppercase; letter-spacing: 0.05em;">
                  ${escapeHtml(field.label)}
                </h3>
              </td>
            </tr>
          `;
          html += renderFieldsHtml(field.childFields);
          return;
        }

        // 2. REPEATER
        if (field.type === 'repeater') {
          const rawValue = submission.data?.[field.id];
          const rows = safeParseRepeater(rawValue);

          html += `
            <tr>
              <td colspan="2" style="padding: 16px 0;">
                <p style="margin: 0 0 8px 0; font-weight: bold; color: ${textColor};">${escapeHtml(field.label)}</p>
                <div style="background-color: #f9fafb; border: 1px solid ${borderColor}; border-radius: 8px; overflow: hidden;">
          `;

          if (rows.length > 0) {
            rows.forEach((row, index) => {
              html += `
                <div style="padding: 12px; border-bottom: 1px solid ${borderColor};">
                  <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: bold; color: ${labelColor}; text-transform: uppercase;">
                    Entry #${index + 1}
                  </p>
                  <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 14px;">
              `;
              
              (field.childFields || []).forEach((child) => {
                const childValue = row[child.id];
                const formattedValue = exportService.formatPdfValue(childValue, child.type, child);
                html += `
                  <tr>
                    <td width="40%" style="padding: 4px 0; color: ${labelColor}; vertical-align: top;">${escapeHtml(child.label || child.id)}:</td>
                    <td width="60%" style="padding: 4px 0; color: ${textColor}; font-weight: 500;">${escapeHtml(formattedValue || '-')}</td>
                  </tr>
                `;
              });

              html += `</table></div>`;
            });
          } else {
            html += `<div style="padding: 12px; color: ${labelColor}; font-style: italic;">No entries</div>`;
          }

          html += `</div></td></tr>`;
          return;
        }

        // 3. STANDARD FIELDS
        const formattedValue = exportService.formatPdfValue(
          submission.data?.[field.id], 
          field.type, 
          field
        );

        html += `
          <tr>
            <td width="35%" style="padding: 12px 0; border-bottom: 1px solid ${borderColor}; color: ${labelColor}; vertical-align: top;">
              ${escapeHtml(field.label)}
            </td>
            <td width="65%" style="padding: 12px 0; border-bottom: 1px solid ${borderColor}; color: ${textColor}; font-weight: 500; vertical-align: top;">
              ${escapeHtml(formattedValue || '-')}
            </td>
          </tr>
        `;
      });

      return html;
    };

    // Attachments HTML
    let attachmentsHtml = '';
    if (submission.attachments?.length) {
      attachmentsHtml = `
        <tr>
          <td colspan="2" style="padding-top: 24px;">
            <h4 style="margin: 0 0 12px 0; color: ${textColor};">Attachments</h4>
            <ul style="margin: 0; padding-left: 20px; color: ${textColor};">
              ${submission.attachments.map(att => `<li>${escapeHtml(att.name)} (${att.mime})</li>`).join('')}
            </ul>
          </td>
        </tr>
      `;
    }

    // --- MAIN TEMPLATE ---
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.5; color: ${textColor}; margin: 0; padding: 0; background-color: ${backgroundColor}; }
          .container { max-width: 600px; margin: 0 auto; background-color: ${containerColor}; }
          .header { padding: 30px 40px; text-align: center; border-bottom: 1px solid ${borderColor}; }
          .content { padding: 30px 40px; }
          .footer { padding: 20px; text-align: center; font-size: 12px; color: ${labelColor}; background-color: ${backgroundColor}; }
        </style>
      </head>
      <body>
        <div style="background-color: ${backgroundColor}; padding: 40px 0;">
          <div class="container" style="border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
            
            <!-- HEADER WITH LOGO -->
            <div class="header">
              <!-- PASTE YOUR LOGO URL HERE in src="" -->
              <img src="C:\\Users\\muham\\Downloads\\jamia_logo.jpg" alt="Company Logo" style="max-height: 50px; display: block; margin: 0 auto 16px auto;" />
              
              <h1 style="margin: 0; font-size: 24px; color: ${textColor};">New Submission</h1>
              <p style="margin: 8px 0 0 0; color: ${labelColor}; font-size: 16px;">
                Form: <strong>${escapeHtml(form.name)}</strong>
              </p>
            </div>

            <!-- CONTENT BODY -->
            <div class="content">
              <div style="background-color: #eff6ff; border-radius: 6px; padding: 12px 16px; margin-bottom: 24px; border-left: 4px solid ${primaryColor};">
                <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 14px;">
                  <tr>
                    <td style="color: ${primaryColor}; font-weight: bold;">Submission ID:</td>
                    <td style="text-align: right; color: ${textColor};">#${submission.id}</td>
                  </tr>
                  <tr>
                    <td style="color: ${primaryColor}; font-weight: bold;">Date:</td>
                    <td style="text-align: right; color: ${textColor};">${new Date(submission.createdAt).toLocaleString()}</td>
                  </tr>
                </table>
              </div>

              <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 15px;">
                ${renderFieldsHtml(form.fields)}
                ${attachmentsHtml}
              </table>
            </div>

            <!-- FOOTER -->
            <div class="footer">
              <p style="margin: 0;">Sent via Form Builder Plugin</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  // Keep plain text builder for email clients that don't support HTML
  const buildSubmissionEmailBody = (form, submission) => {
    const lines = [];
    lines.push(`Form: ${form.name}`);
    lines.push(`ID: ${submission.id}`);
    lines.push(`Date: ${new Date(submission.createdAt).toLocaleString()}`);
    lines.push('');

    const processFields = (fields, indent = '') => {
      (fields || []).forEach((field) => {
        if (field.type === 'section') {
          lines.push(`\n[${field.label}]`);
          processFields(field.childFields, indent);
          return;
        }
        if (field.type === 'repeater') {
          const rawValue = submission.data?.[field.id];
          const rows = safeParseRepeater(rawValue);
          lines.push(`${field.label}: ${rows.length} entries`);
          return;
        }
        const formattedValue = exportService.formatPdfValue(submission.data?.[field.id], field.type, field);
        lines.push(`${field.label}: ${formattedValue}`);
      });
    };
    processFields(form.fields);
    return lines.join('\n');
  };

  const sendSubmissionNotification = async (form, submission) => {
    const emailSettings = getEmailSettings();
    const recipients = Array.isArray(emailSettings.adminEmails) ? emailSettings.adminEmails : [];

    if (!recipients.length) {
      strapi.log.warn('[form-builder] No admin notification recipients configured.');
      return;
    }

    if (!ensureSendGridConfigured(emailSettings.sendgridApiKey)) {
      return;
    }

    const pdfBuffer = await exportService.generatePdfBuffer(form, [submission]);
    const pdfBase64 = pdfBuffer.toString('base64');

    const safeFormName = (form.name || 'form').toLowerCase().replace(/[^a-z0-9-_]+/g, '_');
    const fromEmail = emailSettings.fromEmail?.trim() || recipients[0];

    // Use the new HTML builder
    const htmlBody = buildHtmlEmail(form, submission);
    const textBody = buildSubmissionEmailBody(form, submission);

    const message = {
      to: recipients,
      from: fromEmail,
      subject: `New submission for "${form.name}" (#${submission.id})`,
      text: textBody,
      html: htmlBody,
      attachments: [
        {
          content: pdfBase64,
          filename: `${safeFormName}-submission-${submission.id}.pdf`,
          type: 'application/pdf',
          disposition: 'attachment',
        },
      ],
    };

    strapi.log.info('[form-builder] Sending submission notification email');
    try {
      await sgMail.send(message);
      strapi.log.info('[form-builder] Email sent successfully');
    } catch (error) {
      strapi.log.error('[form-builder] Failed to send email', error);
    }
  };

  return {
    sendSubmissionNotification,
  };
};

export default createNotificationService;