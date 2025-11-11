export const sanitizeQuery = (strapi, contentType, query, auth) =>
  strapi.contentAPI.sanitize.query(query, contentType, { auth });

export const sanitizeOutput = (strapi, contentType, data, auth) =>
  strapi.contentAPI.sanitize.output(data, contentType, { auth });
