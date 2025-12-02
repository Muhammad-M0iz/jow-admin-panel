import { errors } from '@strapi/utils';
import { sanitizeOutput, sanitizeQuery } from './sanitizers';
import { validateField } from './validation';

const { ApplicationError } = errors;

const createSubmissionService = ({ strapi, formService, uploadService, notificationService }) => {
  const findSubmissions = async ({ query, auth }) => {
    const contentType = strapi.contentType('plugin::form-builder.submission');
    const sanitizedQuery = await sanitizeQuery(strapi, contentType, query, auth);
    const documents = await strapi.documents(contentType.uid).findMany(sanitizedQuery);
    return sanitizeOutput(strapi, contentType, documents, auth);
  };

  const updateSubmission = async (id, data) =>
    strapi.documents('plugin::form-builder.submission').update({
      documentId: id,
      data,
    });

  const deleteSubmission = async (id) =>
    strapi.documents('plugin::form-builder.submission').delete({
      documentId: id,
    });

  const submitForm = async ({ formId, body, files }) => {
    const form = await formService.findFormById(formId);

    if (!form) {
      throw new ApplicationError('Form not found');
    }

    // Validate section fields - fields are nested in sections
    (form.fields || []).forEach((section) => {
      // If it's a section, validate its childFields
      if (section.type === 'section' && Array.isArray(section.childFields)) {
        section.childFields.forEach((field) => {
          let value = body[field.id];
          // Check files for upload fields
          if (field.type === 'upload' && files && files[field.id]) {
            value = files[field.id];
          }
          validateField(value, field);
        });
      } else {
        // Legacy: direct field validation
        let value = body[section.id];
        // Check files for upload fields
        if (section.type === 'upload' && files && files[section.id]) {
          value = files[section.id];
        }
        validateField(value, section);
      }
    });

    const { uploadedFieldValues, flattenedAttachments } = await uploadService.handleFileUploads(form, files);

    // Create submission with attachments linked
    const submissionData = {
      form: { connect: [formId] },
      data: {
        ...body,
        ...uploadedFieldValues,
      },
    };

    // If there are attachments, connect them
    if (flattenedAttachments.length > 0) {
      submissionData.attachments = flattenedAttachments.map(f => f.id);
    }

    const submission = await strapi.documents('plugin::form-builder.submission').create({
      data: submissionData,
    });

    const submissionForNotification = {
      id: submission.id,
      createdAt: submission.createdAt || new Date().toISOString(),
      data: {
        ...body,
        ...uploadedFieldValues,
      },
      attachments: flattenedAttachments,
    };

    try {
      await notificationService.sendSubmissionNotification(form, submissionForNotification);
    } catch (notificationErr) {
      strapi.log.error('[form-builder] Failed to send submission email notification', notificationErr);
    }

    return submission;
  };

  const getFormSubmissions = async (formId) => {
    const submissions = await strapi.documents('plugin::form-builder.submission').findMany({
      filters: { form: { documentId: formId } },
      populate: ['attachments', 'form'],
      sort: { createdAt: 'desc' },
    });

    const form = await formService.findFormById(formId);

    if (!form) {
      throw new ApplicationError('Form not found');
    }

    return {
      form,
      submissions,
    };
  };

  return {
    findSubmissions,
    updateSubmission,
    deleteSubmission,
    submitForm,
    getFormSubmissions,
  };
};

export default createSubmissionService;
