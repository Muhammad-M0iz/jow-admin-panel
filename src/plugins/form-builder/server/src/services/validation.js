import { errors } from '@strapi/utils';

const { ValidationError } = errors;

export const validateField = (value, field) => {
  if (field.required && (value === undefined || value === null || value === '')) {
    throw new ValidationError(`${field.label} is required`);
  }

  if (value) {
    switch (field.type) {
      case 'email': {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
          throw new ValidationError(`${field.label} must be a valid email`);
        }
        break;
      }
      case 'number':
        if (isNaN(value)) {
          throw new ValidationError(`${field.label} must be a number`);
        }
        break;
      case 'phone': {
        const phoneRegex = /^\+?[\d\s-]+$/;
        if (!phoneRegex.test(value)) {
          throw new ValidationError(`${field.label} must be a valid phone number`);
        }
        break;
      }
      case 'cnic': {
        // Pakistani CNIC: 5 digits - 7 digits - 1 digit (e.g. 12345-1234567-1)
        const cnicRegex = /^\d{5}-\d{7}-\d{1}$/;
        if (!cnicRegex.test(value)) {
          throw new ValidationError(`${field.label} must be a valid Pakistani CNIC (format: 12345-1234567-1)`);
        }
        break;
      }
      case 'url':
        try {
          new URL(value);
        } catch {
          throw new ValidationError(`${field.label} must be a valid URL`);
        }
        break;
      case 'date': {
        const dateValue = new Date(value);
        if (isNaN(dateValue.getTime())) {
          throw new ValidationError(`${field.label} must be a valid date`);
        }
        break;
      }
      case 'datetime': {
        const datetimeValue = new Date(value);
        if (isNaN(datetimeValue.getTime())) {
          throw new ValidationError(`${field.label} must be a valid date and time`);
        }
        break;
      }
      case 'time': {
        const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/;
        if (!timeRegex.test(value)) {
          throw new ValidationError(`${field.label} must be a valid time (HH:MM or HH:MM:SS)`);
        }
        break;
      }
      case 'select':
      case 'radio':
        if (field.validation?.options && !field.validation.options.includes(value)) {
          throw new ValidationError(`${field.label} must be one of the provided options`);
        }
        break;
      case 'multiselect':
        if (!Array.isArray(value)) {
          throw new ValidationError(`${field.label} must be an array of values`);
        }
        if (field.validation?.options) {
          const invalidValues = value.filter((item) => !field.validation.options.includes(item));
          if (invalidValues.length > 0) {
            throw new ValidationError(`${field.label} contains invalid options`);
          }
        }
        break;
      case 'boolean':
        if (typeof value !== 'boolean') {
          throw new ValidationError(`${field.label} must be a boolean value`);
        }
        break;
      case 'upload':
        break;
      case 'repeater': {
        // Repeater value should be an array of row objects
        if (!Array.isArray(value)) {
          throw new ValidationError(`${field.label} must be an array of entries`);
        }
        const childFields = field.childFields || [];
        // Validate each row
        value.forEach((row, rowIndex) => {
          if (!row || typeof row !== 'object') {
            throw new ValidationError(`${field.label} row ${rowIndex + 1} is invalid`);
          }
          // Validate each child field in the row
          childFields.forEach((childField) => {
            const childValue = row[childField.id];
            const childLabel = `${field.label} → Row ${rowIndex + 1} → ${childField.label || childField.id}`;
            // Check required
            if (childField.required && (childValue === undefined || childValue === null || childValue === '')) {
              throw new ValidationError(`${childLabel} is required`);
            }
            // Type-specific validation for child fields
            if (childValue) {
              switch (childField.type) {
                case 'email': {
                  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                  if (!emailRegex.test(childValue)) {
                    throw new ValidationError(`${childLabel} must be a valid email`);
                  }
                  break;
                }
                case 'number':
                  if (isNaN(childValue)) {
                    throw new ValidationError(`${childLabel} must be a number`);
                  }
                  break;
                case 'phone': {
                  const phoneRegex = /^\+?[\d\s-]+$/;
                  if (!phoneRegex.test(childValue)) {
                    throw new ValidationError(`${childLabel} must be a valid phone number`);
                  }
                  break;
                }
                case 'cnic': {
                  const cnicRegex = /^\d{5}-\d{7}-\d{1}$/;
                  if (!cnicRegex.test(childValue)) {
                    throw new ValidationError(`${childLabel} must be a valid CNIC (format: 12345-1234567-1)`);
                  }
                  break;
                }
                case 'date': {
                  const dateValue = new Date(childValue);
                  if (isNaN(dateValue.getTime())) {
                    throw new ValidationError(`${childLabel} must be a valid date`);
                  }
                  break;
                }
                case 'select':
                  if (childField.options && !childField.options.includes(childValue)) {
                    throw new ValidationError(`${childLabel} must be one of the provided options`);
                  }
                  break;
                default:
                  break;
              }
            }
          });
        });
        break;
      }
      default:
        break;
    }

    if (field.validation?.pattern) {
      const regex = new RegExp(field.validation.pattern);
      if (!regex.test(value)) {
        throw new ValidationError(`${field.label} does not match the required pattern`);
      }
    }
  }
};
