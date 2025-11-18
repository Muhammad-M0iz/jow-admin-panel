import { factories } from "@strapi/strapi";

export default factories.createCoreController("api::menu-item.menu-item", ({ strapi }) => ({
  async getNavigation(ctx) {
    try {
      const locale = ctx.query.locale || "en";
      const location = ctx.query.menu_location || "Header";

      const menu = await strapi
        .service("api::menu-item.menu-item")
        .getNavigationTree(locale, location);

      ctx.body = menu;
    } catch (err) {
      ctx.badRequest("Failed to build navigation", { details: err.message });
    }
  },
}));
