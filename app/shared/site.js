// Site-wide names and links for the buyer website.

export const SITE_NAME = 'Oykloom';

// The seller panel runs on its own host (seller.<domain>). Baked in at build
// time from .env.production; links to it are hidden when it isn't set.
export const SELLER_PANEL_URL = (process.env.NEXT_PUBLIC_SELLER_PANEL_URL || '').replace(/\/$/, '');
