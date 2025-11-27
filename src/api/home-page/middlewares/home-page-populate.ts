import type { Core } from '@strapi/strapi';
import { populate } from 'dotenv';

/**
 * This is the specific, nested populate query for the Home Page.
 * It manually specifies all relations, media, and nested components,
 * and relies on the default behavior for top-level component fields.
 */
const populateQuery = {
  // 1. Populate the top-level fields
  fields: ['seo_title', 'seo_description'],

  // 2. Populate the Dynamic Zone
  page_sections: {
    // 3. Use the 'on:' syntax to specify components
    on: {
      // --- Hero Section ---
      'home-page-widgets.hero-section': {
        // NO 'fields' array here. 'title', 'subtitle', etc., are returned by default.
        populate: {
          background_image: {
            fields: ['id', 'url', 'alternativeText', 'width', 'height'],
          },
        },
      },

      // --- Carousel Widget ---
      'home-page-widgets.carousel-widget': {
        // NO 'fields' array here.
        populate: {
          slides: { // 'slides' is a component-in-a-component, so 'fields' is OK
            fields: ['id', 'title'],
            populate: {
              image: {
                fields: ['id', 'url', 'alternativeText', 'width', 'height'],
              },
            },
          },
        },
      },

      // --- News Feed Widget ---
      'home-page-widgets.news-feed-widget': {
        // NO 'fields' array here.
        populate: {
          featured_news: { // This is a RELATION, so 'fields' is OKAY here.
            fields: ['id', 'title', 'link', 'date'],
            populate: {
              cover_image: {
                fields: ['id', 'url', 'alternativeText'],
              },
            },
          }
        },
      },

      // --- Message Widget ---
      'home-page-widgets.message-widget': {
        // NO 'fields' array here.
        populate: {
          author_photo: {
            fields: ['id', 'url', 'alternativeText'],
          },
        },
      },

      // --- Statistics Widget ---
      'home-page-widgets.statistics-widget': {
        // NO 'fields' array here.
        populate: {
          stats: { // component-in-a-component
            fields: ['id', 'number', 'label'], // Added 'id'
          },
        },
      },

      // --- Item Grid Block (for Programs) ---
      'page-sections.item-grid-block': {
        // NO 'fields' array here.
        populate: {
          featured_programs: { // RELATION, so 'fields' is OKAY
            fields: ['id', 'title', 'link'],
            populate: {
              featured_image: {
                fields: ['id', 'url', 'alternativeText'],
              },
            },
          },
          items: { // component-in-a-component //add media to items
            fields: ['id', 'item_title', 'item_subtitle', 'item_link'],
            populate: {
              photo: {
                fields: ['id', 'url', 'alternativeText'],
              },
            },
          },
        },
      },

      // --- Rich Text Block ---
      'page-sections.rich-text-block': {
        // NO 'fields' array here. 'body' is returned by default.
        populate: {},
      },

    "home-page-widgets.announcements":{
      populate:{
        announcements:{
          fields:['id','date','title','subtitle'],
        }
      }
    },
      // --- Events Widget ---
      'home-page-widgets.events-widget': {
        // NO 'fields' array here.
        populate: {
          featured_events: { // RELATION, so 'fields' is OKAY
            fields: ['id', 'title', 'link', 'event_date', 'location'],
            populate: {
              featured_image: {
                fields: ['id', 'url', 'alternativeText'],
              },
            },
          },
        },
      },

      // --- Important Links Widget ---
      'page-sections.important-links-widget': {
        // NO 'fields' array here.
        populate: {
          links: { // component-in-a-component
            fields: ['id', 'label', 'url'], // Added 'id'
          },
        },
      },

      // --- Get in Touch Widget ---
      'page-sections.get-in-touch-widget': {
        // NO 'fields' array here and no relations to populate.
        populate: {},
      },
    },
  },
};

export default (config, { strapi }: { strapi: Core.Strapi }) => {
  return async (ctx, next) => {
    strapi.log.info('In home-page-populate middleware.');

    // Inject the deep populate query into the context
    ctx.query.populate = populateQuery;

    // Continue to the next middleware or the controller
    await next();
  };
};