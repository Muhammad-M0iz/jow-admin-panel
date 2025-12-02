export default ({ env }) => {
  const provider = env('UPLOAD_PROVIDER', 'local');
  let providerConfig;

  if (provider === 'aws-s3') {
    providerConfig = {
      provider: '@strapi/provider-upload-aws-s3',
      providerOptions: {
        accessKeyId: env('AWS_ACCESS_KEY_ID'),
        secretAccessKey: env('AWS_ACCESS_SECRET'),
        region: env('AWS_REGION'),
        params: {
          Bucket: env('AWS_BUCKET'),
        },
        baseUrl: env('CDN_URL'),
      },
    };
  }

  else if (provider === 'bunny') {
    providerConfig = {
      provider: '@nexide/strapi-provider-bunny',
      providerOptions: {
        api_key: env('BUNNY_API_KEY'),
        storage_zone: env('BUNNY_STORAGE_ZONE'),
        hostname: env('BUNNY_HOSTNAME'),
        pull_zone: env('BUNNY_PULL_ZONE'),
      },
    };
  }

  else {
    providerConfig = {
      provider: 'local',
      providerOptions: {},
    };
  }

  return {
    upload: {
      config: providerConfig,
    },
    meilisearch: {
      config: {
        host: env('MEILISEARCH_HOST'),
        apiKey: env('MEILISEARCH_API_KEY'),
        // Content type configurations with generated links
        'news-article': {
          transformEntry({ entry }) {
            return {
              ...entry,
              contentType: 'news-article',
              link: entry.slug ? `/news/${entry.slug}` : '/jamia-news',
            };
          },
        },
        page: {
          transformEntry({ entry }) {
            return {
              ...entry,
              contentType: 'page',
              link: entry.slug ? `/${entry.slug}` : null,
            };
          },
        },
        event: {
          transformEntry({ entry }) {
            return {
              ...entry,
              contentType: 'event',
              link: entry.slug ? `/events/${entry.slug}` : '/events',
            };
          },
        },
        department: {
          transformEntry({ entry }) {
            return {
              ...entry,
              contentType: 'department',
              link: entry.slug ? `/departments/${entry.slug}` : '/departments',
            };
          },
        },
        program: {
          transformEntry({ entry }) {
            return {
              ...entry,
              contentType: 'program',
              link: entry.slug ? `/programs/${entry.slug}` : '/programs',
            };
          },
        },
        announcement: {
          transformEntry({ entry }) {
            return {
              ...entry,
              contentType: 'announcement',
              link: '/announcements',
            };
          },
        },
        'faculty-member': {
          transformEntry({ entry }) {
            return {
              ...entry,
              contentType: 'faculty-member',
              link: '/faculty',
            };
          },
        },
        testimonial: {
          transformEntry({ entry }) {
            return {
              ...entry,
              contentType: 'testimonial',
              link: '/testimonials',
            };
          },
        },
        'photo-album': {
          transformEntry({ entry }) {
            return {
              ...entry,
              contentType: 'photo-album',
              link: entry.slug ? `/gallery/${entry.slug}` : '/gallery',
            };
          },
        },
        video: {
          transformEntry({ entry }) {
            return {
              ...entry,
              contentType: 'video',
              link: '/video-gallery',
            };
          },
        },
        download: {
          transformEntry({ entry }) {
            return {
              ...entry,
              contentType: 'download',
              link: '/downloads',
            };
          },
        },
      },
    },
    'form-builder': {
      enabled: true,
      resolve: './src/plugins/form-builder',
    },
    'deep-populate': {
      enabled: true,
      config:{
        useCache: true,
        replaceWildcard:true,
        localizations:true
      }
    }
  };
};