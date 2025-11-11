import { errors } from '@strapi/utils';

const { ApplicationError, ValidationError } = errors;

const getService = () => strapi.service('plugin::form-builder.service');

const find = async (ctx) => {
  try {
    return await getService().findForms({ query: ctx.query, auth: ctx.state.auth });
  } catch (err) {
    strapi.log.error('[form-builder] Failed to fetch forms', err);
    throw new ApplicationError('Failed to fetch forms');
  }
};

const findPopulated = async () => {
  try {
    return await getService().findFormsWithCounts();
  } catch (err) {
    strapi.log.error('[form-builder] Failed to fetch forms', err);
    throw new ApplicationError('Failed to fetch forms');
  }
};

const findOne = async (ctx) => {
  const { id } = ctx.params;

  try {
    const form = await getService().findFormById(id);

    if (!form) {
      return ctx.notFound('Form not found');
    }

    return form;
  } catch (err) {
    strapi.log.error('[form-builder] Failed to fetch form', err);
    throw new ApplicationError('Failed to fetch form');
  }
};

const create = async (ctx) => {
  const { body } = ctx.request;

  try {
    return await getService().createForm(body);
  } catch (err) {
    strapi.log.error('[form-builder] Failed to create form', err);
    throw new ApplicationError('Failed to create form');
  }
};

const update = async (ctx) => {
  const { id } = ctx.params;
  const { body } = ctx.request;

  try {
    return await getService().updateForm(id, body);
  } catch (err) {
    strapi.log.error('[form-builder] Failed to update form', err);
    throw new ApplicationError('Failed to update form');
  }
};

const deleteForm = async (ctx) => {
  const { id } = ctx.params;

  try {
    return await getService().deleteForm(id);
  } catch (err) {
    strapi.log.error('[form-builder] Failed to delete form', err);
    throw new ApplicationError('Failed to delete form');
  }
};

const submit = async (ctx) => {
  const { id } = ctx.params;
  const { body } = ctx.request;
  const files = ctx.request.files;

  try {
    const submission = await getService().submitForm({ formId: id, body, files });

    return {
      success: true,
      submission: {
        id: submission.id,
        createdAt: submission.createdAt,
      },
    };
  } catch (err) {
    if (err instanceof ValidationError) {
      return ctx.badRequest(err.message);
    }

    strapi.log.error('[form-builder] Failed to submit form', err);
    throw new ApplicationError('Failed to submit form');
  }
};

const getSubmissions = async (ctx) => {
  const { id } = ctx.params;

  try {
    const { form, submissions } = await getService().getFormSubmissions(id);

    return {
      formName: form.name,
      submissions,
    };
  } catch (err) {
    strapi.log.error('[form-builder] Failed to fetch submissions', err);
    throw new ApplicationError('Failed to fetch submissions');
  }
};

const exportSubmissions = async (ctx) => {
  const { id } = ctx.params;

  try {
    const { buffer, contentType, filename } = await getService().exportSubmissions({
      formId: id,
      format: ctx.query?.format,
    });

    ctx.set('Content-Type', contentType);
    ctx.set('Content-Disposition', `attachment; filename="${filename}"`);

    return buffer;
  } catch (err) {
    if (err instanceof ValidationError) {
      return ctx.badRequest(err.message);
    }

    strapi.log.error('[form-builder] Failed to export submissions', err);
    throw new ApplicationError('Failed to export submissions');
  }
};

export default {
  find,
  findPopulated,
  findOne,
  create,
  update,
  delete: deleteForm,
  submit,
  getSubmissions,
  exportSubmissions,
};