// Simple in-memory rate limiter for form submissions
const rateLimitStore = new Map();

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, data] of rateLimitStore.entries()) {
    if (now > data.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

const rateLimit = (config) => {
  const {
    windowMs = 60 * 1000, // 1 minute default
    max = 5, // 5 requests per window default
    message = 'Too many submissions, please try again later.',
    keyGenerator = (ctx) => {
      // Use IP address as default key
      return ctx.request.ip || ctx.request.header['x-forwarded-for'] || 'unknown';
    },
  } = config || {};

  return async (ctx, next) => {
    const key = `form-submit:${keyGenerator(ctx)}`;
    const now = Date.now();

    let record = rateLimitStore.get(key);

    if (!record || now > record.resetTime) {
      // Create new window
      record = {
        count: 0,
        resetTime: now + windowMs,
      };
    }

    record.count += 1;
    rateLimitStore.set(key, record);

    // Set rate limit headers
    ctx.set('X-RateLimit-Limit', String(max));
    ctx.set('X-RateLimit-Remaining', String(Math.max(0, max - record.count)));
    ctx.set('X-RateLimit-Reset', String(Math.ceil(record.resetTime / 1000)));

    if (record.count > max) {
      ctx.status = 429;
      ctx.body = {
        error: {
          status: 429,
          name: 'TooManyRequestsError',
          message,
        },
      };
      return;
    }

    await next();
  };
};

export default {
  rateLimit,
};
