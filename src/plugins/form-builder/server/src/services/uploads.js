import { errors } from '@strapi/utils';

const { ValidationError } = errors;

const createUploadService = ({ strapi }) => {
  const handleFileUploads = async (form, files) => {
    if (!files) {
      return { uploadedFieldValues: {}, flattenedAttachments: [] };
    }

    const fileFields = form.fields.filter((field) => field.type === 'upload');
    const uploadedFieldValues = {};
    const flattenedAttachments = [];

    for (const field of fileFields) {
      const fieldFiles = files[field.id];
      if (!fieldFiles) continue;

      if (field.validation?.allowedTypes) {
        const allowedMimes = field.validation.allowedTypes.map((type) => `${type}/*`);
        const candidates = Array.isArray(fieldFiles) ? fieldFiles : [fieldFiles];

        candidates.forEach((file) => {
          if (!allowedMimes.some((mime) => file.mimetype.match(mime))) {
            throw new ValidationError(
              `File type not allowed for ${field.label}. Allowed types: ${field.validation.allowedTypes.join(', ')}`
            );
          }
        });
      }

      const uploadedFiles = await strapi.plugins.upload.services.upload.upload({
        data: {
          ref: 'plugin::form-builder.submission',
          field: field.id,
        },
        files: fieldFiles,
      });

      const normalized = Array.isArray(uploadedFiles) ? uploadedFiles : [uploadedFiles];
      uploadedFieldValues[field.id] = normalized;
      flattenedAttachments.push(...normalized);
    }

    return { uploadedFieldValues, flattenedAttachments };
  };

  return {
    handleFileUploads,
  };
};

export default createUploadService;
