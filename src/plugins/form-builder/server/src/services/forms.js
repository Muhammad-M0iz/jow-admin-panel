import { sanitizeOutput, sanitizeQuery } from './sanitizers';

const createFormService = ({ strapi }) => {
  const findForms = async ({ query, auth }) => {
    const contentType = strapi.contentType('plugin::form-builder.form');
    const sanitizedQuery = await sanitizeQuery(strapi, contentType, query, auth);
    const documents = await strapi.documents(contentType.uid).findMany(sanitizedQuery);
    return sanitizeOutput(strapi, contentType, documents, auth);
  };

  const findFormsWithCounts = async () => {
    const forms = await strapi.documents('plugin::form-builder.form').findMany({
      populate: ['submissions'],
    });

    return forms.map((form) => ({
      ...form,
      submissions_count: form.submissions?.length || 0,
    }));
  };

  const findFormById = async (id) =>
    strapi.documents('plugin::form-builder.form').findOne({
      documentId: id,
    });

  const createForm = async (data) =>
    strapi.documents('plugin::form-builder.form').create({
      data,
    });

  const updateForm = async (id, data) =>
    strapi.documents('plugin::form-builder.form').update({
      documentId: id,
      data,
    });

  const deleteForm = async (id) =>
    strapi.documents('plugin::form-builder.form').delete({
      documentId: id,
    });

  return {
    findForms,
    findFormsWithCounts,
    findFormById,
    createForm,
    updateForm,
    deleteForm,
  };
};

export default createFormService;
