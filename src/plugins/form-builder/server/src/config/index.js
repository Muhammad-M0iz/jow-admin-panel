const parseEmails = (value) => {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  return String(value)
    .split(',')
    .map((email) => email.trim())
    .filter(Boolean);
};

export default {
  default: ({ env }) => {
    const adminEmails = parseEmails(env('FORM_BUILDER_ADMIN_EMAIL'));

    return {
      email: {
        sendgridApiKey: env('SENDGRID_API_KEY'),
        fromEmail: env('FORM_BUILDER_FROM_EMAIL'),
        adminEmails,
      },
    };
  },
  validator(config) {
    if (!config?.email) {
      throw new Error('The form-builder plugin email configuration is required.');
    }

    if (!Array.isArray(config.email.adminEmails)) {
      throw new Error('form-builder: email.adminEmails must be an array.');
    }
  },
};
