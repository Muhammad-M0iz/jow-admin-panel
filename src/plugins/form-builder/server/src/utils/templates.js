const templates = [
  {
    id: 'contact-us',
    name: 'Contact Us',
    description: 'Collect contact details and a message from visitors.',
    category: 'Lead capture',
    fields: [
      {
        id: 'full_name',
        type: 'text',
        label: 'Full name',
        placeholder: 'Jane Doe',
        required: true,
      },
      {
        id: 'email',
        type: 'email',
        label: 'Email address',
        placeholder: 'jane@example.com',
        required: true,
      },
      {
        id: 'phone',
        type: 'phone',
        label: 'Phone number',
        placeholder: '+1 202 555 0147',
        required: false,
      },
      {
        id: 'message',
        type: 'text',
        label: 'How can we help?',
        placeholder: 'Tell us a bit about your enquiry…',
        required: true,
      },
    ],
  },
  {
    id: 'admission-application',
    name: 'Admission Application',
    description: 'Accept student admission requests with guardian contact details.',
    category: 'Education',
    fields: [
      {
        id: 'applicant_full_name',
        type: 'text',
        label: 'Applicant full name',
        placeholder: 'Aisha Khan',
        required: true,
      },
      {
        id: 'date_of_birth',
        type: 'date',
        label: 'Date of birth',
        required: true,
      },
      {
        id: 'guardian_name',
        type: 'text',
        label: 'Parent or guardian name',
        placeholder: 'Imran Khan',
        required: true,
      },
      {
        id: 'guardian_email',
        type: 'email',
        label: 'Parent or guardian email',
        placeholder: 'guardian@example.com',
        required: true,
      },
      {
        id: 'contact_number',
        type: 'phone',
        label: 'Contact number',
        placeholder: '+971 55 123 4567',
        required: false,
      },
      {
        id: 'grade_applying_for',
        type: 'select',
        label: 'Grade applying for',
        required: true,
        options: ['Kindergarten', 'Primary', 'Middle School', 'High School'],
      },
      {
        id: 'previous_school',
        type: 'text',
        label: 'Previous school (if any)',
        placeholder: 'Al Noor International School',
        required: false,
      },
      {
        id: 'supporting_documents',
        type: 'upload',
        label: 'Supporting documents',
        required: false,
      },
    ],
  },
  {
    id: 'support-request',
    name: 'Support Request',
    description: 'Let customers raise support tickets complete with priority.',
    category: 'Support',
    fields: [
      {
        id: 'requester_name',
        type: 'text',
        label: 'Full name',
        required: true,
      },
      {
        id: 'requester_email',
        type: 'email',
        label: 'Email address',
        required: true,
      },
      {
        id: 'priority',
        type: 'select',
        label: 'Priority',
        required: true,
        options: ['Low', 'Medium', 'High'],
      },
      {
        id: 'topic',
        type: 'text',
        label: 'Topic',
        required: true,
      },
      {
        id: 'description',
        type: 'text',
        label: 'Describe the issue',
        placeholder: 'Share as much detail as possible…',
        required: true,
      },
      {
        id: 'attachments',
        type: 'upload',
        label: 'Attachments',
        required: false,
      },
    ],
  },
];

const getTemplates = () => templates.map((template) => ({
  ...template,
  fields: template.fields.map((field) => ({ ...field })),
}));

const getTemplateById = (id) => {
  const template = templates.find((item) => item.id === id);
  if (!template) {
    return null;
  }

  return {
    ...template,
    fields: template.fields.map((field) => ({ ...field })),
  };
};

export { getTemplates, getTemplateById };
