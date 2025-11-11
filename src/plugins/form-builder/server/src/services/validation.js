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
