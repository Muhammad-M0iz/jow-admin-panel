import { errors } from '@strapi/utils';

const { ApplicationError } = errors;

const getService = () => strapi.service('plugin::form-builder.service');

const find = async () => {
  try {
    return getService().listTemplates();
  } catch (err) {
    strapi.log.error('[form-builder] Failed to load templates', err);
    throw new ApplicationError('Failed to load templates');
  }
};

const findOne = async (ctx) => {
  const { id } = ctx.params;

  try {
    const template = getService().findTemplate(id);

    if (!template) {
      return ctx.notFound('Template not found');
    }

    return template;
  } catch (err) {
    strapi.log.error('[form-builder] Failed to load template', err);
    throw new ApplicationError('Failed to load template');
  }
};

export default {
  find,
  findOne,
};
