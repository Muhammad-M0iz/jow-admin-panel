import createFormService from './forms';
import createExportService from './exports';
import createNotificationService from './notifications';
import createSubmissionService from './submissions';
import createTemplateService from './templates';
import createUploadService from './uploads';

const createService = (options) => {
  const formService = createFormService(options);
  const templateService = createTemplateService();
  const uploadService = createUploadService(options);
  const exportService = createExportService({ ...options, formService });
  const notificationService = createNotificationService({ ...options, exportService });
  const submissionService = createSubmissionService({
    ...options,
    formService,
    uploadService,
    notificationService,
  });

  return {
    ...templateService,
    ...formService,
    ...submissionService,
    exportSubmissions: exportService.exportSubmissions,
  };
};

export default createService;
