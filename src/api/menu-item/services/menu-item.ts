import { factories } from "@strapi/strapi";

const allowedLocations = ["Header", "Footer"] as const;
type MenuLocation = (typeof allowedLocations)[number];

function buildMenuTree(items: any[]) {
  const itemMap: Record<number, any> = {};

  items.forEach((item) => {
    itemMap[item.id] = { ...item, children: [] };
  });

  const tree: any[] = [];

  Object.values(itemMap).forEach((item: any) => {
    const parentId = item.parent?.id ?? null;

    if (parentId && itemMap[parentId]) {
      itemMap[parentId].children.push(item);
    } else {
      tree.push(item);
    }
  });

  const sortTree = (nodes: any[]) => {
    nodes.sort((a, b) => a.order - b.order);
    nodes.forEach((node) => sortTree(node.children));
  };

  sortTree(tree);
  return tree;
}

function normalizeNode(node: any): any {
  return {
    id: node.id,
    title: node.title,
    order: node.order,
    url:
      node.custom_url ||
      (node.page_link?.slug ? `/${node.page_link.slug}` : null),
    children: node.children.map((child: any) => normalizeNode(child)),
  };
}

export default factories.createCoreService("api::menu-item.menu-item", ({ strapi }) => ({
  async getNavigationTree(locale: string, rawLocation: string) {
    const location: MenuLocation = allowedLocations.includes(rawLocation as any)
      ? (rawLocation as MenuLocation)
      : "Header";

    const flatItems = await strapi.entityService.findMany(
      "api::menu-item.menu-item",
      {
        locale,
        filters: {
          menu_location: { $eq: location },
        },
        sort: ["order"],

        // Return ALL records
        pagination: { limit: -1 },

        populate: {
          page_link: { fields: ["slug"] },
          parent: { fields: ["id"] },
        },
      }
    );

    const nested = buildMenuTree(flatItems);
    return nested.map((node) => normalizeNode(node));
  },
}));
