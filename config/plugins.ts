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