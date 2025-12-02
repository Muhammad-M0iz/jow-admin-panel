import { errors } from '@strapi/utils';

const { ValidationError } = errors;

// Helper to extract all fields from sections (including nested childFields)
const getAllFields = (fields) => {
  const allFields = [];
  
  for (const field of fields) {
    if (field.type === 'section' && Array.isArray(field.childFields)) {
      allFields.push(...field.childFields);
    } else if (field.type === 'repeater' && Array.isArray(field.childFields)) {
      allFields.push(...field.childFields);
    } else {
      allFields.push(field);
    }
  }
  
  return allFields;
};

const createUploadService = ({ strapi }) => {
  const handleFileUploads = async (form, files) => {
    if (!files) {
      return { uploadedFieldValues: {}, flattenedAttachments: [] };
    }

    const allFields = getAllFields(form.fields || []);
    const fileFields = allFields.filter((field) => field.type === 'upload');
    
    const uploadedFieldValues = {};
    const flattenedAttachments = [];

    for (const fileKey of Object.keys(files)) {
      const field = fileFields.find(f => f.id === fileKey);
      const fieldFiles = files[fileKey];
      
      if (!fieldFiles) {
        continue;
      }

      if (field?.validation?.allowedTypes) {
        const allowedMimes = field.validation.allowedTypes.map((type) => `${type}/*`);
        const candidates = Array.isArray(fieldFiles) ? fieldFiles : [fieldFiles];

        candidates.forEach((file) => {
          if (!allowedMimes.some((mime) => file.mimetype.match(mime))) {
            throw new ValidationError(
              `File type not allowed for ${field?.label || fileKey}. Allowed types: ${field.validation.allowedTypes.join(', ')}`
            );
          }
        });
      }

      const uploadedFiles = await strapi.plugins.upload.services.upload.upload({
        data: {},
        files: fieldFiles,
      });

      const normalized = Array.isArray(uploadedFiles) ? uploadedFiles : [uploadedFiles];
      
      uploadedFieldValues[fileKey] = normalized.map(f => ({
        id: f.id,
        name: f.name,
        url: f.url,
        mime: f.mime,
        size: f.size,
        ext: f.ext,
      }));
      
      flattenedAttachments.push(...normalized);
    }

    return { uploadedFieldValues, flattenedAttachments };
  };

  return {
    handleFileUploads,
  };
};

export default createUploadService;
