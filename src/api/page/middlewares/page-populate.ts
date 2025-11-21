import type { Core } from '@strapi/strapi';
import { populate } from 'dotenv';

/**
 * This is the specific, nested populate query for the 'Page' collection.
 * It populates all components in the Dynamic Zone AND the parent/child relations.
 */
const populateQuery = {
  // 1. Populate the top-level 'parent' page (for breadcrumbs)
  // We only need its title and slug.
  parent: {
    fields: ['title', 'slug'],
  },

  // 2. Populate the list of 'children' pages (for sub-menus)
  // We only need their title and slug.
  children: {
    fields: ['title', 'slug'],
  },

  forms:{
    populate: "*",
  },

  // 3. Populate the Dynamic Zone
  content_sections: {
    // 4. Use the 'on:' syntax to specify components
    on: {
      // --- Rich Text Block ---
      'page-sections.rich-text-block': {
        fields: ['id', 'body'],
      },

      // --- Featured Image ---
      'page-sections.featured-image': {
        fields: ['id'],
        populate: {
          image: {
            fields: ['id', 'url', 'alternativeText'],
          },
        },
      },

      // --- Item Grid Block ---
      'page-sections.item-grid-block': {
        fields: ['id', 'title'],
        populate: {
          items: {
            fields: ['id', 'item_title', 'item_subtitle', 'item_link'],
          },
          featured_programs: {
            fields: ['id', 'title', 'slug'],
          },
        },
      },

      // --- Get in Touch Widget ---
      'page-sections.get-in-touch-widget': {
        fields: ['id', 'title', 'description', 'contact_number', 'button_label', 'button_link','email'],
      },

      // --- Important Links Widget ---
      'page-sections.important-links-widget': {
        fields: ['id', 'title'],
        populate: {
          links: {
            fields: ['id', 'label', 'url'],
          },
        },
      },

      'page-sections.testimonials-widget': {
        populate: {
          testimonials: {
            fields: ['id', 'author_name','designation', 'body'],
            populate: {
              photo:{
                fields: ['id', 'url', 'alternativeText'],
              }
            },
          },
        },
      },
'page-sections.quick-links': {
        fields: ['id', 'title'],
        populate: {
          menu_items: {
            fields:[],
            populate: {
              page_link: {
                fields: ['id', 'slug', 'title'] 
              }
            }
          },
        },
      },
"home-page-widgets.events-widget":{
          populate: {
          featured_events: { // RELATION, so 'fields' is OKAY
            fields: ['id', 'title', 'slug', 'event_date', 'location','body'],
            populate: {
              featured_image: {
                fields: ['id', 'url', 'alternativeText'],
              },
            },
          },
        },
},
'home-page-widgets.news-feed-widget': {
        fields: ['title'],
        populate: {
          featured_news: {
            fields: ['id', 'title', 'body', 'slug', 'date','category'],
            populate: {
              cover_image: {
                fields: ['id', 'url', 'alternativeText'],
              },
              }
            }
        }
      },
      'page-sections.video': {
        fields: ['id', 'title'],
        populate: {
          videos: {
            fields: ['id', 'title', 'description'],
            populate: {
              video_file: {
                fields: ['id', 'url', 'name'],
              },
            },
          },
        },
      },
      'page-sections.photo-album-widget': {
        fields: ['id', 'title'],
        populate: {
          photo_albums: {
            fields: ['id', 'title', 'slug', 'description'],
            populate: {
              photos: {
                fields: ['id', 'url', 'alternativeText', 'caption'],
              },
            },
          },
        },
      },
'page-sections.downloads':{
  fields: ['id', 'title'],
  populate:{
    downloads:{
      fields: ['id', 'title'],
      populate:{
        file:{
          fields: ['id', 'url','name'],
        }
      }
    }
  }
},
      // --- Faculty Widget ---
'page-sections.faculty-widget': {
        // NO 'fields' array here. 'title' and 'subtitle' are returned by default.
        // The relation name is 'faculty_members' (from image_fefb07.png)
        populate: {
          faculty_members: { // This is the RELATION
            // 1. Select the simple fields. 'departments' is REMOVED from this list.
            fields: ['id', 'name', 'designation', 'subtitle'],
            
            // 2. Add a POPULATE block for the nested relations
            populate: {
              photo: { // Populate the faculty member's photo
                fields: ['id', 'url', 'alternativeText'],
              },
              departments: { // Populate the department relation
                fields: ['id', 'name'], // Get the department's name
              },
            },
          },
        },
      },
    },
  },
};

export default (config, { strapi }: { strapi: Core.Strapi }) => {
  return async (ctx, next) => {
    strapi.log.info('In page-populate middleware.');
    ctx.query.populate = populateQuery;
    await next();
  };
};