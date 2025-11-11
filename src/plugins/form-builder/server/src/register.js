

export default ({ strapi }) => {
  strapi.customFields.register({
    name: 'form-type',
    plugin: 'form-builder',
    type: 'string',
  });
};