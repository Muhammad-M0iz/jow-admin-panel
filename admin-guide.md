# Strapi Admin Panel Client-Side Setup Guide

This guide will help you set up navigation, pages, and forms for your website from the Strapi admin panel.

---

## 1. Setting Up Navigation Items

### Step 1: Create a New Navigation Item
1. Go to **Content Manager** → **Menu Item** section.  
2. Click **Create a new entry**.  

   ![Menu Item collection type](./admin-guide-images/image.png)

### Step 2: Fill in Navigation Details

| Field | Description | Tips |
|-------|-------------|------|
| **Title** | Name of the navigation item | Keep it short and descriptive |
| **Order** | Position of the nav item in the menu | Lower numbers appear first |
| **Location** | Where the item should appear: **Header** or **Footer** | Choose based on your site layout |
| **Parent** | Parent navigation item (optional) | Leave empty for root-level nav items |
| **Page** | Page to show when the item is clicked | Select from existing pages |
| **Custom URL** | Optional external link | Use full URL (e.g., `https://example.com`) |

> **Tip:** Only fill either **Page** or **Custom URL**. If both are filled, the custom URL usually takes priority.

### Step 3: Publish
Click **Publish** to save the navigation item.  

![Navigation item setup](./admin-guide-images/image-1.png)

### Step 4: Verify on Client Side
Once published, the navigation item will appear in the chosen menu location (Header or Footer).

> **Warning:** If the navigation item does not appear:
> - Clear your browser cache or refresh the page.
> - Check if the order value places it in a visible position.
> - Ensure the parent navigation (if any) is published.

---

## 2. Setting Up Pages

1. Go to the **Page** section under **Content Manager**.  

   ![Page section](./admin-guide-images/image-2.png)

2. Click **Create new entry**.  
3. Fill in the details:  
   - **Title**: Name of the page.  
   - **Slug**: Unique identifier for the page.  
     > **Tip:** Use either auto-generated slugs and avoid `/` as it’s not supported by Strapi admin panel.  
4. Build your page by adding components from either **Dynamic Page** or **Home Section**.  

   ![Add components](./admin-guide-images/image-4.png)

---

## 3. Creating Forms Using the Form Plugin

### Step 1: Access the Form Plugin
1. Go to the **Plugin** section from the home panel.  

   ![Plugin interface](./admin-guide-images/image-5.png)  
2. You will see the form interface:  

   ![Form interface](./admin-guide-images/image-6.png)  
3. Click **New Form** to create a form.  

   ![New form](./admin-guide-images/image-7.png)

### Step 2: Add Form Details
1. Enter the **Form Name**.  

   ![Form name](./admin-guide-images/image-8.png)  
2. Add the required fields.  
3. Click **Save Changes** after adding all fields.  

   ![Saved form](./admin-guide-images/image-9.png)

---

## 4. Adding Forms to Pages
1. Edit the page where you want to add a form.  
2. In the **Form Section**, select your form from the dropdown.  

   ![Choose form](./admin-guide-images/image-13.png)  
3. Click **Publish** to make the form visible on the client side.  

   ![Published form](./admin-guide-images/image-12.png)  
4. Refresh the page to see the form live.  

   ![Form on client side](./admin-guide-images/image-11.png)

> **Note:** Upon submission, you will receive the form responses via email.  

   ![Form submission email](./admin-guide-images/image-10.png)
