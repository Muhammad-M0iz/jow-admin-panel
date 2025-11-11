import { errors } from '@strapi/utils';

const { ApplicationError } = errors;

const getService = () => strapi.service('plugin::form-builder.service');

const find = async (ctx) => {
  try {
    return await getService().findSubmissions({ query: ctx.query, auth: ctx.state.auth });
  } catch (err) {
    strapi.log.error('[form-builder] Failed to fetch submissions (content API)', err);
    throw new ApplicationError('Failed to fetch submissions');
  }
};

const update = async (ctx) => {
  const { id } = ctx.params;
  const { body } = ctx.request;

  try {
    return await getService().updateSubmission(id, body);
  } catch (err) {
    strapi.log.error('[form-builder] Failed to update submission', err);
    throw new ApplicationError('Failed to update submission');
  }
};

const deleteForm = async (ctx) => {
  const { id } = ctx.params;

  try {
    return await getService().deleteSubmission(id);
  } catch (err) {
    strapi.log.error('[form-builder] Failed to delete submission', err);
    throw new ApplicationError('Failed to delete submission');
  }
};

export default {
  find,
  update,
  delete: deleteForm,
};