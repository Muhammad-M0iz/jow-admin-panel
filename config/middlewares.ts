module.exports = [
  'strapi::errors',
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'connect-src': ["'self'", 'https:'].concat(process.env.BUNNY_PULL_ZONE ? [process.env.BUNNY_PULL_ZONE] : []),
          'img-src': ["'self'", 'data:', 'blob:', 'market-assets.strapi.io'].concat(process.env.BUNNY_PULL_ZONE ? [process.env.BUNNY_PULL_ZONE] : []),
          'media-src': ["'self'", 'data:', 'blob:'].concat(process.env.BUNNY_PULL_ZONE ? [process.env.BUNNY_PULL_ZONE] : []),
          upgradeInsecureRequests: null,
        },
      },
    },
  },
  'strapi::cors',
  'strapi::poweredBy',
  'strapi::logger',
  'strapi::query',
  'strapi::body',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
];