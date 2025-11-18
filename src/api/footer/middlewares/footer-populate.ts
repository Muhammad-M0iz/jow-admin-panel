import type { Core } from '@strapi/strapi';

// This query populates only the fields you requested
const populateQuery = {
  // 1. Populate the 'contact' component
  contact: true,

  // 2. Populate the 'Quicklinks' relation and its nested items
  Quicklinks: {
    populate: {
      // 3. Populate 'menu_items' within 'Quicklinks'
      menu_items: {
        populate: {
          // 4. Populate the relations inside 'menu_items'
          parent: true,
          page_link: true,
          children: true 
        }
      }
    }
  },

  // 5. Populate the 'importantLinks' relation
  importantLinks: {
    populate: {
      // 6. Populate the 'links' component within 'importantLinks'
      links: true
    }
  }
};

export default (config, { strapi }: { strapi: Core.Strapi }) => {
  return async (ctx, next) => {
    strapi.log.info('In page-populate middleware.');

    // Merge the query to ensure only the fields you want are populated
    // while still allowing other query params if needed.
    ctx.query.populate = {
      ...populateQuery,
      ...ctx.query.populate,
    };
    
    await next();
  };
};