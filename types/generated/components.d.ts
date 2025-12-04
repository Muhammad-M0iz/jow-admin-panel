import type { Schema, Struct } from '@strapi/strapi';

export interface HomePageWidgetsAnnouncements extends Struct.ComponentSchema {
  collectionName: 'components_home_page_widgets_announcements_s';
  info: {
    displayName: 'Announcement Widget';
    icon: 'bell';
  };
  attributes: {
    announcements: Schema.Attribute.Relation<
      'oneToMany',
      'api::announcement.announcement'
    >;
    title: Schema.Attribute.String;
  };
}

export interface HomePageWidgetsCarouselWidget extends Struct.ComponentSchema {
  collectionName: 'components_home_page_widgets_carousel_widgets';
  info: {
    displayName: 'Carousel Widget';
    icon: 'slideshow';
  };
  attributes: {
    slides: Schema.Attribute.Component<'shared.slide', true>;
  };
}

export interface HomePageWidgetsEventsWidget extends Struct.ComponentSchema {
  collectionName: 'components_home_page_widgets_events_widgets';
  info: {
    displayName: 'Events Widget';
    icon: 'calendar';
  };
  attributes: {
    featured_events: Schema.Attribute.Relation<'oneToMany', 'api::event.event'>;
  };
}

export interface HomePageWidgetsHeroSection extends Struct.ComponentSchema {
  collectionName: 'components_home_page_widgets_hero_sections';
  info: {
    displayName: 'Hero Section';
    icon: 'picture';
  };
  attributes: {
    background_image: Schema.Attribute.Media<
      'images' | 'files' | 'videos' | 'audios'
    >;
    button_label: Schema.Attribute.String;
    button_link: Schema.Attribute.String;
    subtitle: Schema.Attribute.String;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface HomePageWidgetsMessageWidget extends Struct.ComponentSchema {
  collectionName: 'components_home_page_widgets_message_widgets';
  info: {
    displayName: 'Message Widget';
  };
  attributes: {
    author_name: Schema.Attribute.String;
    author_photo: Schema.Attribute.Media<
      'images' | 'files' | 'videos' | 'audios'
    >;
    message_body: Schema.Attribute.Blocks;
    title: Schema.Attribute.String;
  };
}

export interface HomePageWidgetsNewsFeedWidget extends Struct.ComponentSchema {
  collectionName: 'components_home_page_widgets_news_feed_widgets';
  info: {
    displayName: 'News Feed Widget';
  };
  attributes: {
    featured_news: Schema.Attribute.Relation<
      'oneToMany',
      'api::news-article.news-article'
    >;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface HomePageWidgetsStatisticsWidget
  extends Struct.ComponentSchema {
  collectionName: 'components_home_page_widgets_statistics_widgets';
  info: {
    displayName: 'Statistics Widget';
    icon: 'information';
  };
  attributes: {
    stats: Schema.Attribute.Component<'shared.stat-item', true>;
    title: Schema.Attribute.String;
  };
}

export interface PageSectionsDownloads extends Struct.ComponentSchema {
  collectionName: 'components_page_sections_downloads';
  info: {
    displayName: 'Downloads';
    icon: 'arrowDown';
  };
  attributes: {
    downloads: Schema.Attribute.Relation<'oneToMany', 'api::download.download'>;
    title: Schema.Attribute.String;
  };
}

export interface PageSectionsFacultyWidget extends Struct.ComponentSchema {
  collectionName: 'components_page_sections_faculty_widgets';
  info: {
    displayName: 'Faculty Widget';
    icon: 'user';
  };
  attributes: {
    faculty_members: Schema.Attribute.Relation<
      'oneToMany',
      'api::faculty-member.faculty-member'
    >;
    subtitle: Schema.Attribute.String;
    title: Schema.Attribute.String;
  };
}

export interface PageSectionsFeaturedImage extends Struct.ComponentSchema {
  collectionName: 'components_page_sections_featured_images';
  info: {
    displayName: 'Featured Image';
    icon: 'picture';
  };
  attributes: {
    caption: Schema.Attribute.String;
    image: Schema.Attribute.Media<'images' | 'files' | 'videos' | 'audios'>;
  };
}

export interface PageSectionsGetInTouchWidget extends Struct.ComponentSchema {
  collectionName: 'components_page_sections_get_in_touch_widgets';
  info: {
    displayName: 'Get in Touch Widget';
    icon: 'phone';
  };
  attributes: {
    button_label: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'More Info'>;
    button_link: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'/contact'>;
    contact_number: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'+92 00000000'>;
    description: Schema.Attribute.String;
    email: Schema.Attribute.Email &
      Schema.Attribute.DefaultTo<'info@jamiaurwatulwusqa.com'>;
    title: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'More Information'>;
  };
}

export interface PageSectionsImportantLinksWidget
  extends Struct.ComponentSchema {
  collectionName: 'components_page_sections_important_links_widgets';
  info: {
    displayName: 'Important Links Widget';
    icon: 'link';
  };
  attributes: {
    links: Schema.Attribute.Component<'shared.link', true>;
    title: Schema.Attribute.String;
  };
}

export interface PageSectionsItemGridBlock extends Struct.ComponentSchema {
  collectionName: 'components_page_sections_item_grid_blocks';
  info: {
    displayName: 'Item Grid Block';
    icon: 'grid';
  };
  attributes: {
    featured_programs: Schema.Attribute.Relation<
      'oneToMany',
      'api::program.program'
    >;
    items: Schema.Attribute.Component<'shared.grid-item', true>;
    title: Schema.Attribute.String;
  };
}

export interface PageSectionsPhotoAlbumWidget extends Struct.ComponentSchema {
  collectionName: 'components_page_sections_photo_album_widgets';
  info: {
    displayName: 'Photo Album Widget';
    icon: 'picture';
  };
  attributes: {
    photo_albums: Schema.Attribute.Relation<
      'oneToMany',
      'api::photo-album.photo-album'
    >;
    title: Schema.Attribute.String;
  };
}

export interface PageSectionsQuickLinks extends Struct.ComponentSchema {
  collectionName: 'components_page_sections_quick_links';
  info: {
    displayName: 'Quick Links';
    icon: 'link';
  };
  attributes: {
    menu_items: Schema.Attribute.Relation<
      'oneToMany',
      'api::menu-item.menu-item'
    >;
    title: Schema.Attribute.String;
  };
}

export interface PageSectionsRichTextBlock extends Struct.ComponentSchema {
  collectionName: 'components_page_sections_rich_text_blocks';
  info: {
    displayName: 'Rich Text Block';
    icon: 'file';
  };
  attributes: {
    body: Schema.Attribute.RichText;
  };
}

export interface PageSectionsTestimonialsWidget extends Struct.ComponentSchema {
  collectionName: 'components_page_sections_testimonials_widgets';
  info: {
    displayName: 'Testimonials Widget';
    icon: 'emotionHappy';
  };
  attributes: {
    testimonials: Schema.Attribute.Relation<
      'oneToMany',
      'api::testimonial.testimonial'
    >;
  };
}

export interface PageSectionsVideo extends Struct.ComponentSchema {
  collectionName: 'components_page_sections_videos';
  info: {
    displayName: 'Video';
    icon: 'monitor';
  };
  attributes: {
    title: Schema.Attribute.String;
    videos: Schema.Attribute.Relation<'oneToMany', 'api::video.video'>;
  };
}

export interface SharedContactDetails extends Struct.ComponentSchema {
  collectionName: 'components_shared_contact_details';
  info: {
    displayName: 'contact details';
  };
  attributes: {
    email: Schema.Attribute.Email;
    location: Schema.Attribute.String;
    number: Schema.Attribute.String;
  };
}

export interface SharedContactEntry extends Struct.ComponentSchema {
  collectionName: 'components_shared_contact_entries';
  info: {
    displayName: 'Contact Entry';
    icon: 'phone';
  };
  attributes: {
    department: Schema.Attribute.Relation<
      'oneToOne',
      'api::department.department'
    >;
  };
}

export interface SharedGridItem extends Struct.ComponentSchema {
  collectionName: 'components_shared_grid_items';
  info: {
    displayName: 'Grid Item';
    icon: 'bulletList';
  };
  attributes: {
    item_link: Schema.Attribute.String;
    item_subtitle: Schema.Attribute.String;
    item_title: Schema.Attribute.String & Schema.Attribute.Required;
    photo: Schema.Attribute.Media<'images' | 'files'>;
  };
}

export interface SharedLink extends Struct.ComponentSchema {
  collectionName: 'components_shared_links';
  info: {
    displayName: 'Link';
    icon: 'link';
  };
  attributes: {
    announcements_date: Schema.Attribute.Date;
    isExternal: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    label: Schema.Attribute.String;
    subtitle: Schema.Attribute.String;
    url: Schema.Attribute.String;
  };
}

export interface SharedSlide extends Struct.ComponentSchema {
  collectionName: 'components_shared_slides';
  info: {
    displayName: 'Slide';
  };
  attributes: {
    image: Schema.Attribute.Media<
      'images' | 'files' | 'videos' | 'audios',
      true
    >;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedStatItem extends Struct.ComponentSchema {
  collectionName: 'components_shared_stat_items';
  info: {
    displayName: 'Stat Item';
  };
  attributes: {
    label: Schema.Attribute.String;
    number: Schema.Attribute.String;
  };
}

declare module '@strapi/strapi' {
  export module Public {
    export interface ComponentSchemas {
      'home-page-widgets.announcements': HomePageWidgetsAnnouncements;
      'home-page-widgets.carousel-widget': HomePageWidgetsCarouselWidget;
      'home-page-widgets.events-widget': HomePageWidgetsEventsWidget;
      'home-page-widgets.hero-section': HomePageWidgetsHeroSection;
      'home-page-widgets.message-widget': HomePageWidgetsMessageWidget;
      'home-page-widgets.news-feed-widget': HomePageWidgetsNewsFeedWidget;
      'home-page-widgets.statistics-widget': HomePageWidgetsStatisticsWidget;
      'page-sections.downloads': PageSectionsDownloads;
      'page-sections.faculty-widget': PageSectionsFacultyWidget;
      'page-sections.featured-image': PageSectionsFeaturedImage;
      'page-sections.get-in-touch-widget': PageSectionsGetInTouchWidget;
      'page-sections.important-links-widget': PageSectionsImportantLinksWidget;
      'page-sections.item-grid-block': PageSectionsItemGridBlock;
      'page-sections.photo-album-widget': PageSectionsPhotoAlbumWidget;
      'page-sections.quick-links': PageSectionsQuickLinks;
      'page-sections.rich-text-block': PageSectionsRichTextBlock;
      'page-sections.testimonials-widget': PageSectionsTestimonialsWidget;
      'page-sections.video': PageSectionsVideo;
      'shared.contact-details': SharedContactDetails;
      'shared.contact-entry': SharedContactEntry;
      'shared.grid-item': SharedGridItem;
      'shared.link': SharedLink;
      'shared.slide': SharedSlide;
      'shared.stat-item': SharedStatItem;
    }
  }
}
