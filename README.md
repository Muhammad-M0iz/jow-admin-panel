# My Main CMS - Strapi Project

A comprehensive Strapi CMS with AWS S3/Bunny CDN media management, Meilisearch full-text search, multi-language support (Urdu/Arabic), and a custom Form Builder plugin.

## Table of Contents

- [Quick Start](#quick-start)
- [Features](#features)
- [Developer Documentation](#developer-documentation)
  - [AWS S3 + CDN Setup](#aws-s3--cdn-setup)
  - [Bunny Storage + CDN Setup](#bunny-storage--cdn-setup)
  - [Meilisearch Integration](#meilisearch-integration)
  - [Form Builder API](#form-builder-api)
  - [Localization Setup](#localization-setup)
- [Admin User Guide](#admin-user-guide)
- [Environment Variables](#environment-variables)

---

## Features

**Multi-language Admin Panel** (English, Urdu, Arabic)  
**AWS S3 or Bunny CDN** for media storage  
**Meilisearch** for full-text search  
**Email Notifications** via Brevo  
**File Upload & Management**  

---

## Quick Start

Strapi comes with a full featured [Command Line Interface](https://docs.strapi.io/dev-docs/cli) (CLI) which lets you scaffold and manage your project in seconds.

### `develop` / `dev`

Start your Strapi application with autoReload enabled. [Learn more](https://docs.strapi.io/dev-docs/cli#strapi-develop)

```bash
npm run dev
# or
npm run develop
```

### `start`

Start your Strapi application with autoReload disabled. [Learn more](https://docs.strapi.io/dev-docs/cli#strapi-start)

```bash
npm run start
```

### `build`

Build your admin panel. [Learn more](https://docs.strapi.io/dev-docs/cli#strapi-build)

```bash
npm run build
```

---

## Developer Documentation

### Environment Setup

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Configure your environment variables (see [Environment Variables](#environment-variables) below)

3. Install dependencies:
```bash
npm install
```

4. Build and start:
```bash
npm run build
npm run dev
```

---

## AWS S3 + CDN Setup

### For Developers: How to Integrate AWS S3

#### 1. Install Dependencies
Already included in `package.json`:
```json
"@strapi/provider-upload-aws-s3": "^5.30.0"
```

#### 2. Configure Environment Variables
Add to your `.env`:
```env
UPLOAD_PROVIDER=aws-s3
AWS_ACCESS_KEY_ID=your_access_key
AWS_ACCESS_SECRET=your_secret_key
AWS_REGION=us-east-1
AWS_BUCKET=your-bucket-name
CDN_URL=https://your-cloudfront-domain.cloudfront.net
```

#### 3. AWS IAM Policy Required
Create an IAM user with this policy:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::your-bucket-name/*",
        "arn:aws:s3:::your-bucket-name"
      ]
    }
  ]
}
```

#### 4. S3 Bucket CORS Configuration
```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedOrigins": ["*"],
    "ExposeHeaders": ["ETag"]
  }
]
```

### For Admins: Using AWS S3 Upload

1. Go to **Media Library** in the admin panel
2. Click **"Upload Assets"**
3. Select files (images, videos, documents)
4. Files are automatically uploaded to AWS S3
5. Access files via the CDN URL for faster delivery

**Benefits:**
- Unlimited storage
- Global CDN delivery
- Automatic backups
- High availability

---

## Bunny Storage + CDN Setup

### For Developers: How to Integrate Bunny CDN

#### 1. Install Dependencies
Already included:
```json
"@nexide/strapi-provider-bunny": "^1.3.5"
```

#### 2. Configure Environment Variables
```env
UPLOAD_PROVIDER=bunny
BUNNY_API_KEY=your-bunny-api-key
BUNNY_STORAGE_ZONE=your-storage-zone-name
BUNNY_HOSTNAME=storage.bunnycdn.com
BUNNY_PULL_ZONE=https://your-pull-zone.b-cdn.net
```

#### 3. Create Bunny Storage Zone
1. Go to [Bunny.net](https://bunny.net) dashboard
2. Navigate to **Storage** → **Add Storage Zone**
3. Copy the **Storage Zone Name** and **API Key**
4. Create a **Pull Zone** linked to your storage
5. Copy the **Pull Zone URL**

#### 4. Security Configuration
Update `config/middlewares.ts` (already configured):
```typescript
{
  name: 'strapi::security',
  config: {
    contentSecurityPolicy: {
      directives: {
        'connect-src': ["'self'", process.env.BUNNY_PULL_ZONE],
        'img-src': ["'self'", process.env.BUNNY_PULL_ZONE],
        'media-src': ["'self'", process.env.BUNNY_PULL_ZONE],
      },
    },
  },
}
```

### For Admins: Using Bunny CDN

1. Upload files via **Media Library**
2. Files are stored in Bunny Storage
3. Accessed through Bunny CDN for ultra-fast delivery
4. Automatic image optimization available

**Benefits:**
- Low cost (cheaper than AWS S3)
- Global CDN with 110+ locations
- Built-in image optimizer
- DDoS protection

---

## Meilisearch Integration

### For Developers: Setting Up Meilisearch

#### 1. Install Meilisearch

**Option A: Docker (Recommended)**
```bash
docker run -d \
  -p 7700:7700 \
  -e MEILI_MASTER_KEY=your_master_key \
  -v $(pwd)/meili_data:/meili_data \
  getmeili/meilisearch:latest
```

**Option B: Binary Download**
```bash
# Download and run Meilisearch
curl -L https://install.meilisearch.com | sh
./meilisearch --master-key=your_master_key
```

#### 2. Configure Environment
```env
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_API_KEY=your_master_key
```

#### 3. Install Plugin
Already included:
```json
"strapi-plugin-meilisearch": "^0.13.4"
```

#### 4. Configure Plugin
In `config/plugins.ts`:
```typescript
meilisearch: {
  config: {
    host: env('MEILISEARCH_HOST'),
    apiKey: env('MEILISEARCH_API_KEY'),
  },
}
```

#### 5. Index Your Content Types

Go to admin panel → **Meilisearch** plugin:
1. Select content types to index (e.g., Articles, Products)
2. Click **"Add to Meilisearch"**
3. Content is automatically indexed on create/update

#### 6. Frontend Search Implementation

```javascript
// Using Meilisearch JS client
import { MeiliSearch } from 'meilisearch';

const client = new MeiliSearch({
  host: 'http://localhost:7700',
  apiKey: 'your_public_search_key' // Generate a search-only key
});

// Search across content
const search = async (query) => {
  const results = await client.index('article').search(query, {
    limit: 20,
    attributesToHighlight: ['title', 'content'],
  });
  return results.hits;
};
```

### For Admins: Using Meilisearch

1. Go to **Meilisearch** in the admin sidebar
2. Enable indexing for content types (Articles, Products, etc.)
3. Content is automatically indexed when published
4. Users can search your content instantly


---

## Form Builder API

The custom **Form Builder** plugin ships with both public submission endpoints for frontend developers and secured management endpoints for admins. All routes are mounted under the `/form-builder` prefix.

### Public endpoints (no auth)

These endpoints are exposed via the Content API and can be consumed from websites, mobile apps, or third-party services using the standard Strapi API URL (for example `https://your-domain.com/form-builder/forms`).

#### `GET /form-builder/forms`
Returns a list of published forms with their metadata and field definitions.

```http
GET /form-builder/forms
```

Sample response:

```json
[
  {
    "id": "1",
    "name": "Contact Us",
    "fields": [
      { "id": "full_name", "label": "Full name", "type": "text", "required": true },
      { "id": "email", "label": "Email address", "type": "email", "required": true },
      { "id": "message", "label": "How can we help?", "type": "text", "required": true }
    ]
  }
]
```

#### `GET /form-builder/forms/:id`
Fetch a single form definition by its document id. Use this to render dynamic form UIs on the frontend.

#### `POST /form-builder/forms/:id/submit`
Submit a form. This endpoint is public (`auth: false`), so it can be called directly from the browser. Supports both JSON and `multipart/form-data` when uploads are included.

Example (JSON submission):

```powershell
Invoke-RestMethod `
  -Uri "https://your-domain.com/form-builder/forms/1/submit" `
  -Method Post `
  -ContentType "application/json" `
  -Body (@{
      full_name = "Aisha"
      email     = "aisha@example.com"
      message   = "Hello from the new landing page!"
    } | ConvertTo-Json)
```

Example (file upload with curl):

```bash
curl -X POST https://your-domain.com/form-builder/forms/1/submit \
  -F "resume=@/path/to/resume.pdf" \
  -F "full_name=Imran" \
  -F "email=imran@example.com"
```

Responses include a success flag and submission metadata:

```json
{
  "success": true,
  "submission": {
    "id": "5",
    "createdAt": "2025-11-10T12:00:41.910Z"
  }
}
```

> **Tip:** Every field definition can include optional `options`, `placeholder`, and validation settings. Respect the `required` flag and field `type` when building UI components.

### Authenticated endpoints (admin / integration tokens)

These routes require an **Admin JWT** (obtainable via `/admin/login`) or a Strapi **API Token** with the right permissions. Calls should include an `Authorization: Bearer <token>` header.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/admin/form-builder/templates` | List available form templates |
| `GET` | `/admin/form-builder/templates/:id` | Fetch a template definition |
| `GET` | `/admin/form-builder/forms` | List forms with submission counts |
| `GET` | `/admin/form-builder/forms/:id` | Retrieve a single form |
| `POST` | `/admin/form-builder/forms` | Create a new form |
| `PUT` | `/admin/form-builder/forms/:id` | Update a form |
| `DELETE` | `/admin/form-builder/forms/:id` | Delete a form |
| `GET` | `/admin/form-builder/forms/:id/submissions` | List submissions for a form |
| `GET` | `/admin/form-builder/forms/:id/export?format=xlsx|pdf` | Export submissions |

> Base URL: append these paths to your Strapi Admin API URL (e.g. `https://your-domain.com/admin/form-builder/forms`).

#### Create / update payload

```json
{
  "name": "Event RSVP",
  "fields": [
    {
      "id": "guest_name",
      "type": "text",
      "label": "Guest name",
      "required": true,
      "placeholder": "Jane Doe"
    },
    {
      "id": "attendance",
      "type": "radio",
      "label": "Will you attend?",
      "required": true,
      "options": ["Yes", "No"]
    }
  ]
}
```

The plugin automatically validates field types, options, and required rules. Attachments uploaded through submissions are available under the `attachments` relation.

### Webhooks and notifications

When a submission is stored, the plugin can send email notifications via SendGrid (configure keys in `config/plugins.ts`). Exports are available in PDF or XLSX using `/admin/form-builder/forms/:id/export`.

### Best practices for integrators

- Cache `GET /form-builder/forms` responses to avoid rebuilding forms on each page load.
- Use the submission id returned by the API to show confirmation messages or track analytics.
- Rate limit public submissions or add Captcha middleware if needed.
- For integrations (e.g. Zapier), create a Strapi API Token scoped to the required admin routes only.


---

## Localization Setup

### For Developers: Adding New Languages

#### 1. Update Admin App Configuration
Edit `src/admin/app.ts`:
```typescript
export default {
  config: {
    locales: ['ur', 'ar', 'fr'], // Add language codes
    translations: {
      ur: {
        'Auth.form.welcome.title': 'خوش آمدید',
        'Auth.form.email.label': 'ای میل',
        'global.settings': 'سیٹنگز',
      },
      ar: {
        'Auth.form.welcome.title': 'مرحبا',
        // Add Arabic translations
      },
    },
  },
};
```

#### 2. Create Translation Files
Create `src/admin/extensions/translations/{locale}.json`:
```json
{
  "Auth.form.welcome.title": "خوش آمدید",
  "Auth.form.email.label": "ای میل",
  "Auth.form.password.label": "پاس ورڈ",
  "global.settings": "سیٹنگز",
  "content-manager.plugin.name": "مواد کا انتظام"
}
```

#### 3. Supported Locales
Check Strapi's supported locales:
- English (en)
- Urdu (ur)
- Arabic (ar)
- French (fr)
- Spanish (es)
- [Full list](https://github.com/strapi/strapi/blob/main/packages/plugins/i18n/server/constants/iso-locales.json)

#### 4. Rebuild Admin Panel
```bash
npm run build
```

### For Admins: Switching Language

1. Log in to admin panel
2. Click your **profile icon** (top right)
3. Go to **"Profile"** → **"Experience"**
4. Select **"Interface Language"**
5. Choose your preferred language (English, Urdu, Arabic)
6. Refresh the page

**Current Languages:**
- English (default)
- Urdu (اردو)
- Arabic (العربية)

---

## Admin User Guide

### Form Builder dashboard

1. Navigate to **Plugins → Form Builder** in the admin sidebar.
2. The top of the page lists the available **templates**. Click *Use template* to start a new form pre-populated with recommended fields.
3. The **My forms** table lists every form with submission counts and quick actions (edit, export, delete, view submissions).

### Creating or editing a form

1. Click **Create new form** or open an existing form.
2. Give the form a name (required).
3. Use **Add field** to append inputs. Each field supports labels, type, placeholder, required flag, and (if applicable) selectable options.
4. Drag fields to reorder them. Save when done. Changes publish immediately to the public Content API.

### Reviewing submissions

1. In **My forms**, click **Submissions** for the relevant form.
2. Inspect submission details, attachments, and timestamps.
3. Update submission status or delete entries as needed.

### Exporting submissions

1. From the **My forms** table, click **Export** next to a form.
2. Choose the format (XLSX or PDF). A file will download with all submissions and summary metadata.

### Notifications & SendGrid

If SendGrid credentials are configured in `config/plugins.ts`, the plugin emails the configured recipients whenever a new submission is received. Update recipient addresses in the plugin configuration if the team changes.

### Tips for administrators

- Use templates to enforce consistent form structures across campaigns.
- Periodically export submissions for archival or reporting.
- Consider enabling reCAPTCHA or rate-limiting (via middleware) for high-traffic public forms.
- Check Meilisearch index status after creating new forms if the frontend relies on search-driven form discovery.

---

## Environment Variables

Copy `.env.example` to `.env` and configure:

### Core Strapi Settings
```env
HOST=0.0.0.0
PORT=1337
APP_KEYS=generate_random_keys
API_TOKEN_SALT=generate_random
ADMIN_JWT_SECRET=generate_random
TRANSFER_TOKEN_SALT=generate_random
JWT_SECRET=generate_random
ENCRYPTION_KEY=generate_random
```

### Upload Provider
```env
# Options: local, aws-s3, bunny
UPLOAD_PROVIDER=local
```

### AWS S3 Configuration
```env
AWS_ACCESS_KEY_ID=your_key
AWS_ACCESS_SECRET=your_secret
AWS_REGION=us-east-1
AWS_BUCKET=your-bucket-name
CDN_URL=https://your-cdn-url.cloudfront.net
```

### Bunny CDN Configuration
```env
BUNNY_API_KEY=your_bunny_key
BUNNY_STORAGE_ZONE=your_storage_zone
BUNNY_HOSTNAME=storage.bunnycdn.com
BUNNY_PULL_ZONE=https://your-pull-zone.b-cdn.net
```

### Meilisearch Configuration
```env
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_API_KEY=your_master_key
```

### Email Configuration (Brevo)
```env
BREVO_API_KEY=your_brevo_key
EMAIL_DEFAULT_FROM=noreply@yourdomain.com
EMAIL_DEFAULT_SENDER_NAME=Your App Name
EMAIL_DEFAULT_REPLY_TO=noreply@yourdomain.com
```

---

##  Additional Resources

### Strapi Documentation
- [Resource center](https://strapi.io/resource-center)
- [Official documentation](https://docs.strapi.io)
- [Tutorials](https://strapi.io/tutorials)
- [Blog](https://strapi.io/blog)

### Community Support
- [Discord](https://discord.strapi.io)
- [Forum](https://forum.strapi.io/)
- [GitHub](https://github.com/strapi/strapi)

---

##  Project Structure

```
my-main-cms/
├── config/
│   ├── admin.ts              # Admin panel config
│   ├── api.ts                # API config
│   ├── database.ts           # Database config
│   ├── middlewares.ts        # Security & CORS
│   ├── plugins.ts            # Plugin configuration
│   └── server.ts             # Server config
├── src/
│   ├── admin/
│   │   ├── app.ts            # Admin customization
│   │   └── extensions/
│   │       └── translations/ # Custom translations
│   ├── api/                  # Your content types
│   └── plugins/              # Custom plugins
├── .env                      # Environment variables
└── package.json              # Dependencies
```

---

---

##  Deployment

### Production Build
```bash
NODE_ENV=production npm run build
NODE_ENV=production npm run start
```

### Deployment Options
Strapi gives you many deployment options including [Strapi Cloud](https://cloud.strapi.io). 

**Recommended Platforms:**
- AWS EC2 / Elastic Beanstalk
- DigitalOcean App Platform
- Heroku
- Railway
- Render
- Strapi Cloud

Browse the [deployment documentation](https://docs.strapi.io/dev-docs/deployment) for detailed guides.

---

##  Security Best Practices

1. **Never commit `.env` file** (already in `.gitignore`)
2. **Use strong random keys** for all secrets
3. **Enable HTTPS** in production
4. **Configure CORS** properly in `middlewares.ts`
5. **Set up rate limiting** for API endpoints
6. **Regular backups** of database and uploads
7. **Update dependencies** regularly: `npm audit fix`

---

##  Troubleshooting

### Plugin Not Showing in Admin
```bash
npm run build
# Clear browser cache and refresh
```

### Meilisearch Connection Error
```bash
# Check if Meilisearch is running
curl http://localhost:7700/health

# Restart Meilisearch
docker restart meilisearch_container
```

### Upload Provider Not Working
1. Check `.env` configuration
2. Verify credentials (AWS/Bunny)
3. Check `config/plugins.ts` settings
4. Review `config/middlewares.ts` CSP settings

### Localization Not Showing
1. Rebuild admin: `npm run build`
2. Clear browser cache
3. Check `src/admin/app.ts` configuration
4. Verify translation files exist

---

## 📞 Support

For issues specific to:
- **Strapi Core**: [GitHub Issues](https://github.com/strapi/strapi/issues)
- **This Project**: Check documentation or create an issue
- **Form Builder Plugin**: See `FORM_BUILDER_GUIDE.md`

---

## 📝 License

See `license.txt` for license information.

---

## ✨ Features Summary

| Feature | Status | Documentation |
|---------|--------|---------------|
| Multi-language Admin | ✅ | [Localization](#localization-setup) |
| AWS S3 Upload | ✅ | [AWS S3](#aws-s3--cdn-setup) |
| Bunny CDN Upload | ✅ | [Bunny CDN](#bunny-storage--cdn-setup) |
| Meilisearch | ✅ | [Meilisearch](#meilisearch-integration) |
| Email (Brevo) | ✅ | Check `config/plugins.ts` |

---

**Built with ❤️ using Strapi v5**

## ✨ Community

- [Discord](https://discord.strapi.io) - Come chat with the Strapi community including the core team.
- [Forum](https://forum.strapi.io/) - Place to discuss, ask questions and find answers, show your Strapi project and get feedback or just talk with other Community members.
- [Awesome Strapi](https://github.com/strapi/awesome-strapi) - A curated list of awesome things related to Strapi.

---

<sub>🤫 Psst! [Strapi is hiring](https://strapi.io/careers).</sub>
