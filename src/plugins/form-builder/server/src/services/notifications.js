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

  const buildSubmissionEmailBody = (form, submission) => {
    const lines = [];

    lines.push(`A new submission was received for "${form.name}".`);
    lines.push(`Submission ID: ${submission.id}`);
    lines.push(`Submitted at: ${new Date(submission.createdAt).toLocaleString()}`);
    lines.push('');

    (form.fields || []).forEach((field) => {
      const formattedValue = exportService.formatPdfValue(submission.data?.[field.id], field.type);
      lines.push(`${field.label}: ${formattedValue}`);
    });

    if (submission.attachments?.length) {
      lines.push('');
      lines.push('Attachments:');
      submission.attachments.forEach((attachment) => {
        lines.push(`- ${attachment.name}${attachment.mime ? ` (${attachment.mime})` : ''}`);
      });
    }

    return lines.join('\n');
  };

  const sendSubmissionNotification = async (form, submission) => {
    const emailSettings = getEmailSettings();
    const recipients = Array.isArray(emailSettings.adminEmails) ? emailSettings.adminEmails : [];

    if (!recipients.length) {
      strapi.log.warn('[form-builder] No admin notification recipients configured. Skipping submission email notification.');
      return;
    }

    if (!ensureSendGridConfigured(emailSettings.sendgridApiKey)) {
      return;
    }

    const pdfBuffer = await exportService.generatePdfBuffer(form, [submission]);
    const pdfBase64 = pdfBuffer.toString('base64');

    const safeFormName = (form.name || 'form')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '_')
      .replace(/_{2,}/g, '_')
      .replace(/^_|_$/g, '');

    const fromEmail = emailSettings.fromEmail?.trim() || recipients[0];

    const textBody = buildSubmissionEmailBody(form, submission);
    const htmlBody = textBody
      .split('\n')
      .map((line) => `<p>${line ? escapeHtml(line) : '&nbsp;'}</p>`)
      .join('');

    const message = {
      to: recipients,
      from: fromEmail,
      subject: `New submission for "${form.name}"`,
      text: textBody,
      html: htmlBody,
      attachments: [
        {
          content: pdfBase64,
          filename: `${safeFormName || 'form'}-submission-${submission.id}.pdf`,
          type: 'application/pdf',
          disposition: 'attachment',
        },
      ],
    };

    strapi.log.info('[form-builder] Sending submission notification email');
    try {
      await sgMail.send(message);
      strapi.log.info('[form-builder] Submission notification email sent successfully');
    } catch (error) {
      strapi.log.error('[form-builder] Failed to send submission notification email', error);
    }
  };

  return {
    sendSubmissionNotification,
  };
};

export default createNotificationService;
