import { getTemplates, getTemplateById } from '../utils/templates';

const createTemplateService = () => ({
  listTemplates: getTemplates,
  findTemplate: getTemplateById,
});

export default createTemplateService;
