import type { StrapiApp } from '@strapi/strapi/admin';
import ar from '../extensions/translations/ar.json';
export default {
  config: {
    locales: [
      'ur', 
      "ar",
    ],
    translations: {
      ar,
    }
  },

  bootstrap(app: StrapiApp) {
    console.log('Strapi admin app loaded');
  },
};