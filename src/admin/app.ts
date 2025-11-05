import type { StrapiApp } from '@strapi/strapi/admin';

export default {
  config: {
    locales: [
      'ur', 
      "ar",
    ],
    translations: {
      ur: {
        'Auth.form.welcome.title': 'خوش آمدید',
        'Auth.form.email.label': 'ای میل',
        'global.settings': 'سیٹنگز',
      },
    }
  },

  bootstrap(app: StrapiApp) {
    console.log('Strapi admin app loaded');
  },
};