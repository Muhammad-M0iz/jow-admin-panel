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

    (form.fields || []).forEach((field) => {
      const value = body[field.id];
      validateField(value, field);
    });

    const { uploadedFieldValues, flattenedAttachments } = await uploadService.handleFileUploads(form, files);

    const submission = await strapi.documents('plugin::form-builder.submission').create({
      data: {
        form: { connect: [formId] },
        data: {
          ...body,
          ...uploadedFieldValues,
        },
      },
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
