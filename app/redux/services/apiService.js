import axios from 'axios';
import { getSessionId } from '../../services/browsingHistory/sessionId';
import { personalisationAllowed } from '../../services/consent';
import { currentToken, endSession, isPrivatePath, loginUrl } from '../../services/session';

// API Configuration
const API_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000',
  versions: {
    v1: {
      shop: 'v1/shop',
      catalog: 'v1/shop/gz/catalog',
      orders: 'v1/shop/orders',
      events: 'v1/shop/gz/events',
      homeFeed: 'v1/shop/gz/home-feed',
      recommendations: 'v1/shop/gz/recommendations',
      wishlist: 'v1/shop/gz/wishlist',
      ads: 'v1/shop/gz/ads',
      site: 'v1/shop/gz/site',
      reviews: 'v1/shop/gz/reviews',
      complaints: 'v1/shop/complaints',
      account: 'v1/shop/account',
    }
  }
};

// Create an Axios instance with default config
const api = axios.create({
  baseURL: API_CONFIG.baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper function to get versioned endpoint
const getVersionedEndpoint = (version, service, endpoint) => {
  const basePath = API_CONFIG.versions[version]?.[service];
  if (!basePath) {
    throw new Error(`Invalid version or service: ${version}/${service}`);
  }
  return `${basePath}/${endpoint}`.replace(/\/+/g, '/');
};

// Every filter/sort the listing engine understands (category, search, browse).
const LISTING_KEYS = [
  'lat', 'lng', 'includeOutOfRange', 'anonId', 'brand', 'minPrice', 'maxPrice', 'discount',
  'inStock', 'delivery', 'sub', 'attrs', 'sort', 'page', 'limit', 'category', 'adSlots',
];
const listingParams = (params = {}) => Object.fromEntries(
  LISTING_KEYS.filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '').map((k) => [k, params[k]]),
);

// Request interceptor for adding auth token
api.interceptors.request.use(
  (config) => {
    // Get token from localStorage — 'geniezy_token' is the actual key used
    // everywhere else in the app (login, checkout, logout); this previously
    // read a 'token' key that nothing ever wrote, so it silently never
    // attached auth for any call that didn't set the header manually itself.
    const token = typeof window !== 'undefined' ? localStorage.getItem('geniezy_token') : null;
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

// A 401 for a call that carried this device's token means the sign-in ended
// (30 days, or signed out elsewhere): sign out here at once, and on a page
// that needs it, go to sign-in and come back. Guests' 401s change nothing.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const sent = String(error.config?.headers?.Authorization || '').replace(/^Bearer\s+/i, '');
    const token = currentToken();
    if (error.response?.status === 401 && token && sent === token) {
      await endSession();
      const here = `${window.location.pathname}${window.location.search}`;
      if (isPrivatePath(window.location.pathname)) window.location.replace(loginUrl(here));
    }
    return Promise.reject(error);
  }
);

// Category API endpoints
export const categoryApi = {
  /**
   * Get all parent categories
   * @param {string} version - API version (default: 'v1')
   * @returns {Promise} Promise object with category data
   */
  getParentCategories: async (version = 'v1') => {
    try {
      const endpoint = getVersionedEndpoint(version, 'catalog', 'listing');
      const response = await api.get(endpoint, {
        params: {
          tree: false,
          'main-category': ''
        }
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Every top-level category with its sub-categories (for the All categories page).
   */
  getCategoryTree: async (version = 'v1') => {
    const endpoint = getVersionedEndpoint(version, 'catalog', 'listing');
    const response = await api.get(endpoint, { params: { tree: true, limit: 100 } });
    return response.data;
  },

  /**
   * Get child categories for a given main category id
   * @param {string} mainCategoryId - The id of the main category
   * @param {string} version - API version (default: 'v1')
   * @returns {Promise} Promise object with child category data
   */
  getChildCategories: async (mainCategoryId, version = 'v1') => {
    try {
      const endpoint = getVersionedEndpoint(version, 'catalog', 'listing');
      const response = await api.get(endpoint, {
        params: {
          tree: false,
          'main-category': mainCategoryId,
          limit: 4
        }
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get products for a given category id
   * @param {string} categoryId - The id of the category
   * @param {Object} filters - Optional filters/location
   * @param {number} filters.lat - Buyer latitude (from getLocationFromLocalStorage)
   * @param {number} filters.lng - Buyer longitude
   * @param {number} filters.minPrice - Minimum price filter
   * @param {number} filters.maxPrice - Maximum price filter
   * @param {string} filters.brand - Comma-separated brand names
   * @param {string} filters.subcategory - Comma-separated subcategory ids
   * @param {number} filters.page - Page number
   * @param {number} filters.limit - Page size
   * @param {boolean} filters.includeOutOfRange - Also return products from
   *   sellers outside the buyer's delivery range, each annotated with
   *   `delivery_type: 'same_day' | 'standard'` instead of being hidden.
   * @param {string} version - API version (default: 'v1')
   * @returns {Promise} Promise object with category products data
   */
  getCategoryProducts: async (categoryId, filters = {}, version = 'v1') => {
    try {
      const endpoint = getVersionedEndpoint(version, 'catalog', `${categoryId}/items`);
      const response = await api.get(endpoint, { params: listingParams(filters) });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /** Header mega menu + footer: { departments (3 levels, with counts), popular_searches, top_brands }. */
  getMenu: async (version = 'v1') => {
    const endpoint = getVersionedEndpoint(version, 'catalog', 'menu');
    const response = await api.get(endpoint);
    return response.data;
  },

  /** Every product (optionally one `category`), same filters/sorts/facets as a category page. */
  browse: async (params = {}, version = 'v1') => {
    const endpoint = getVersionedEndpoint(version, 'catalog', 'nearby');
    const response = await api.get(endpoint, { params: listingParams(params) });
    return response.data;
  },
};

// Backend-owned search. `search` powers the tracked /search results page;
// `suggest` feeds the as-you-type list under the header search box
// (Search.js). Both come from Oykloom's own catalog; Algolia is no longer used.
export const searchApi = {
  /** Header search box suggestions: { query, suggestions: [{ _id, product_id, title, type, sku, delivery_type }] } */
  suggest: async ({ q, lat, lng } = {}, version = 'v1') => {
    const endpoint = getVersionedEndpoint(version, 'catalog', 'suggest');
    const response = await api.get(endpoint, { params: { q, lat, lng } });
    return response.data;
  },

  search: async (params = {}, version = 'v1') => {
    try {
      const endpoint = getVersionedEndpoint(version, 'catalog', 'search');
      const response = await api.get(endpoint, { params: { q: params.q, ...listingParams(params) } });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

export const productApi = {
  /**
   * Get product details by gspin
   * @param {string} gspin - The product gspin
   * @param {Object} params - Query parameters
   * @param {string} params.pid - Product ID
   * @param {string} params.type - Product type (simple/variable)
   * @param {string} params.p_sku - Product SKU
   * @param {string} version - API version (default: 'v1')
   * @returns {Promise} Promise object with product data
   */
  getProductInfo: async (gspin, queryParams = {}, version = 'v1') => {
    try {
      if (!gspin) {
        throw new Error('GSPIN is required');
      }

      // gspin identifies the product; pid is only a hint the server ignores.
      // lat/lng (buyer location) let the server say same-day vs standard.
      const { pid, type, p_sku, lat, lng } = queryParams;

      const endpoint = getVersionedEndpoint(version, 'catalog', `listing/${gspin}/info`);

      const response = await api.get(endpoint, {
        params: { pid, type, p_sku, lat, lng }
      });

      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getProductImages: async (gspin, queryParams = {}) => {
    try {
      if (!gspin) {
        throw new Error('GSPIN is required');
      }

      const { pid, type, p_sku } = queryParams;
      const endpoint = getVersionedEndpoint('v1', 'catalog', `listing/${gspin}/images`);
      
      const response = await api.get(endpoint, {
        params: {
          pid,
          type,
          p_sku
        }
      });

      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get product recommendations for a given category and item
   * @param {string} categoryId - The category ID
   * @param {string} itemId - The item ID
   * @param {string} version - API version (default: 'v1')
   * @returns {Promise} Promise object with recommended products data
   */
  getProductRecommendations: async (categoryId, itemId, version = 'v1') => {
    try {
      if (!categoryId) {
        throw new Error('Category ID is required');
      }

      if (!itemId) {
        throw new Error('Item ID is required');
      }

      const endpoint = getVersionedEndpoint(version, 'catalog', `${categoryId}/item/${itemId}/suggestions`);

      const response = await api.get(endpoint);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Unscoped, location/price/brand-filterable product listing — groundwork
   * for a future "products near you" home-page section.
   * @param {Object} filters - lat, lng, minPrice, maxPrice, brand, category, page, limit
   * @param {string} version - API version (default: 'v1')
   */
  getNearbyProducts: async (filters = {}, version = 'v1') => {
    try {
      const endpoint = getVersionedEndpoint(version, 'catalog', 'nearby');
      const { lat, lng, minPrice, maxPrice, brand, category, page, limit } = filters;
      const response = await api.get(endpoint, {
        params: { lat, lng, minPrice, maxPrice, brand, category, page, limit }
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

// Customer's own order history (auth required — the interceptor above
// attaches the geniezy_token automatically).
/** Buyer complaints (grievances): file one, follow it by reference. */
export const complaintApi = {
  options: async () => (await api.get(getVersionedEndpoint('v1', 'complaints', 'options'))).data,
  list: async () => (await api.get(getVersionedEndpoint('v1', 'complaints', ''))).data,
  get: async (reference) => (await api.get(getVersionedEndpoint('v1', 'complaints', encodeURIComponent(reference)))).data,
  /** { category, subject, details, order_number? } → { reference, … } */
  file: async (body) => (await api.post(getVersionedEndpoint('v1', 'complaints', ''), body)).data,
  /** The buyer's reply in the complaint's chat (staff and, for an order, the seller read it). */
  reply: async (reference, text) => (await api.post(`${getVersionedEndpoint('v1', 'complaints', encodeURIComponent(reference))}/messages`, { text })).data,
};

/** A picture the API serves, as it names it: a path on the API, or a full address. */
export const fileUrl = (path) => (String(path || '').startsWith('/') ? `${API_CONFIG.baseURL.replace(/\/+$/, '')}${path}` : path);

export const orderApi = {
  /**
   * All orders placed by the logged-in customer, newest first. A single
   * checkout can produce several orders (one per seller) — each is
   * returned as its own entry, not grouped.
   */
  getMyOrders: async (version = 'v1') => {
    try {
      const endpoint = getVersionedEndpoint(version, 'orders', '');
      const response = await api.get(endpoint);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /** Single order detail, including delivery address. */
  getOrderDetail: async (orderId, version = 'v1') => {
    try {
      if (!orderId) throw new Error('Order ID is required');
      const endpoint = getVersionedEndpoint(version, 'orders', orderId);
      const response = await api.get(endpoint);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /** Cancel before the delivery partner picks it up: { reason (key of cancel_reasons), note } */
  cancelOrder: async (orderId, body, version = 'v1') => {
    const response = await api.post(getVersionedEndpoint(version, 'orders', `${orderId}/cancel`), body);
    return response.data;
  },

  /** One photo for a return → data.url, to send with the request. */
  addReturnPhoto: async (photo, version = 'v1') => {
    const form = new FormData();
    form.append('image', photo, 'photo.jpg');
    const response = await api.post(getVersionedEndpoint(version, 'orders', 'return-photos'), form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return response.data;
  },

  /** Return delivered items: { items: [{ item_id, qty }], reason, details, upi, photos: [url] } */
  requestReturn: async (orderId, body, version = 'v1') => {
    const response = await api.post(getVersionedEndpoint(version, 'orders', `${orderId}/return`), body);
    return response.data;
  },

  /** Keep the item after all, until it is collected. */
  cancelReturn: async (orderId, version = 'v1') => {
    const response = await api.post(getVersionedEndpoint(version, 'orders', `${orderId}/return/cancel`), {});
    return response.data;
  },

  /** Orders with a return or a refund, newest first. */
  getMyReturns: async (version = 'v1') => {
    const response = await api.get(getVersionedEndpoint(version, 'orders', 'returns'));
    return response.data;
  },

  /** Cancel and return reasons, return windows and refund days (public). */
  getOptions: async (version = 'v1') => {
    const response = await api.get(getVersionedEndpoint(version, 'orders', 'options'));
    return response.data;
  },
};

// Fire-and-forget behavior tracking (view/search events) — powers the
// home feed's personalization. Works for guests (anonId) and logged-in
// customers alike (the interceptor attaches the auth header when present;
// the backend's optionalAuth middleware never requires it).
// Best-effort device-type guess from viewport width — matches the
// mobile/tablet/desktop breakpoints used elsewhere in the app (Header.js,
// resize_window presets). Not exact device detection, just a coarse signal
// for organic-reach-by-device reporting.
const guessDeviceType = () => {
  if (typeof window === 'undefined') return null;
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
};

// Sponsored listings: tell the server a sponsored product was opened. Sent
// with keepalive so it survives the navigation to the product page; the
// seller is charged for it (at most once per buyer per product per 30 min).
// Who runs the shop, for the footer and policy pages: legal name, address,
// GSTIN, customer care and grievance officer (admin ▸ Settings ▸ Business).
export const siteApi = {
  get: async (version = 'v1') => {
    const { data } = await api.get(getVersionedEndpoint(version, 'site', ''));
    return data?.data || null;
  },
  /** Someone opened an affiliate's link (shared/referral.js). Best effort. */
  /** Share & earn: { rates: [{ id, name, slug, rate_percent }], up_to_percent, max_per_order, window_days, return_window_days } */
  affiliateRules: async (version = 'v1') => (await api.get(getVersionedEndpoint(version, 'site', 'affiliate'))).data?.data,
  affiliateClick: (code, version = 'v1') => api.post(getVersionedEndpoint(version, 'site', 'affiliate-click'), { code }).catch(() => {}),
};

/** The signed-in buyer's own money: Oykloom balance, gift cards, and checkout's offers. */
export const accountApi = {
  /** { gift, earned, total, entries } */
  wallet: async () => (await api.get(getVersionedEndpoint('v1', 'account', 'wallet'))).data?.data,
  /** { joined, code, status, link, clicks, unsettled, settled, orders, rules } */
  affiliate: async () => (await api.get(getVersionedEndpoint('v1', 'account', 'affiliate'))).data?.data,
  joinAffiliate: async () => (await api.post(getVersionedEndpoint('v1', 'account', 'affiliate/join'), {})).data?.data,
  /** { bought, received, limits: { min, max, validity_days }, designs, payu } */
  giftCards: async () => (await api.get(getVersionedEndpoint('v1', 'account', 'gift-cards'))).data?.data,
  /** One card the buyer bought, after PayU. */
  giftCard: async (id) => (await api.get(getVersionedEndpoint('v1', 'account', `gift-cards/${encodeURIComponent(id)}`))).data?.data,
  /** { amount, to: 'phone'|'self', phone, name, from_name, message, design } → the PayU form */
  buyGiftCard: async (body) => (await api.post(getVersionedEndpoint('v1', 'account', 'gift-cards'), body)).data?.data,
  /** → { added, wallet } */
  redeemGiftCard: async (code) => (await api.post(getVersionedEndpoint('v1', 'account', 'gift-cards/redeem'), { code })).data?.data,
  /** The buyer: { name, phone, email, addresses } */
  profile: async () => (await api.get('v1/shop/auth/profile')).data?.data,
  /** A saved address; id = one to change. */
  saveAddress: async (body, id) => (await (id ? api.put(`v1/shop/auth/addresses/${encodeURIComponent(id)}`, body) : api.post('v1/shop/auth/add-address', body))).data?.data,
  makeDefaultAddress: async (id) => (await api.post(`v1/shop/auth/addresses/${encodeURIComponent(id)}/default`, {})).data?.data,
  removeAddress: async (id) => (await api.delete(`v1/shop/auth/addresses/${encodeURIComponent(id)}`)).data?.data,
  /** Before deleting the account: { can_delete, waiting, balance, refund_coming, goes, stays } */
  deletionCheck: async () => (await api.get('v1/shop/auth/delete-account')).data?.data,
  deleteAccount: async (body) => (await api.post('v1/shop/auth/delete-account', { confirm: true, ...body })).data?.data,
  /** Oykloom's offers and balance for the cart: { address_id, offer_code, use_balance } (checkout/bill.js reads the answer). */
  checkoutExtras: async (body) => (await api.post(getVersionedEndpoint('v1', 'account', 'checkout-extras'), body)).data?.data,
};

export const adApi = {
  click: (adToken, anonId) => {
    if (typeof window === 'undefined' || !adToken) return;
    try {
      const token = localStorage.getItem('geniezy_token');
      const url = `${API_CONFIG.baseURL.replace(/\/+$/, '')}/${getVersionedEndpoint('v1', 'ads', 'click')}`;
      fetch(url, {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ token: adToken, anonId }),
      }).catch(() => {});
    } catch {
      // best-effort: never block the buyer
    }
  },
  /**
   * One sponsored space of the website ([] when no campaign fits, or on any error).
   * @param {'header'|'menu'|'strip'|'sidebar'|'spotlight'|'row'|'footer'} params.space
   * Also category, q or product (what the page is about), exclude (ids already shown), lat, lng, anonId.
   */
  space: async ({ exclude = [], ...params } = {}, version = 'v1') => {
    try {
      const response = await api.get(getVersionedEndpoint(version, 'ads', 'space'), {
        params: { ...params, exclude: exclude.slice(0, 60).join(',') || undefined, includeOutOfRange: true },
      });
      return response.data?.data?.sponsored || [];
    } catch {
      return [];
    }
  },
  /** Sponsored listings from the categories of the cart's products: [] when none run (or on any error). */
  cart: async (productIds, { lat, lng, anonId } = {}, version = 'v1') => {
    if (!productIds?.length) return [];
    try {
      const response = await api.get(getVersionedEndpoint(version, 'ads', 'cart'), {
        params: { product_ids: productIds.slice(0, 30).join(','), lat, lng, includeOutOfRange: true, anonId },
      });
      return response.data?.data?.sponsored || [];
    } catch {
      return [];
    }
  },
};

export const eventApi = {
  /**
   * @param {Object} event
   * @param {'view_product'|'view_category'|'search'|'add_to_cart'|'purchase'|
   *   'product_impression'|'product_click'|'product_scroll'|'product_content_read'|'product_image_view'|
   *   'remove_from_cart'|'wishlist'|'checkout_started'|
   *   'recommendation_impression'|'recommendation_click'} event.eventType
   * @param {string} [event.productId]
   * @param {string} [event.categoryId]
   * @param {string} [event.searchQuery]
   * @param {string} [event.anonId]
   * @param {string} [event.source] - homepage|category|search|pdp|cart|checkout
   * @param {number} [event.position] - 1-based ranking position, for click/impression events
   * @param {string} [event.placement] - homepage|category|pdp_similar|pdp_fbt|cart|search (recommendation rail)
   * @param {string[]} [event.productIds] - batch impression: every product shown
   * @param {number[]} [event.positions] - parallel array to productIds
   * @param {string} [event.basedOn] - category_affinity|co_view|co_purchase|trending|default
   * @param {string} [event.sessionId] - defaults to the current tab's session id if omitted
   * @param {string} [event.deviceType] - defaults to a viewport-width guess if omitted
   */
  track: async (event, version = 'v1') => {
    // Behaviour events feed personalisation: sent only after the visitor allows it (cookie banner).
    if (!personalisationAllowed()) return;
    try {
      const endpoint = getVersionedEndpoint(version, 'events', 'track');
      const payload = {
        sessionId: getSessionId(),
        deviceType: guessDeviceType(),
        ...event, // caller-supplied values win if explicitly passed
      };
      // Never let a tracking failure surface to the caller — this must
      // not block or error out the actual page the user is looking at.
      await api.post(endpoint, payload).catch(() => {});
    } catch {
      // swallow — tracking is best-effort only
    }
  },

  /** Personalisation turned off: the server deletes this visitor's (and the signed-in buyer's) behaviour events. */
  forget: async (anonId, version = 'v1') => {
    try {
      await api.post(getVersionedEndpoint(version, 'events', 'forget'), { anonId: anonId || null });
    } catch {
      // best effort: the events also stop being used once the ID is gone
    }
  },
};

// The buyer's dynamic home page feed — cold-start default sections until
// enough behavior signal exists for this identity, then personalized.
export const homeFeedApi = {
  getFeed: async (params = {}, version = 'v1') => {
    try {
      const endpoint = getVersionedEndpoint(version, 'homeFeed', '');
      const { lat, lng, anonId, includeOutOfRange } = params;
      const response = await api.get(endpoint, { params: { lat, lng, anonId, includeOutOfRange } });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /** Recently viewed products as listing cards: { products }. */
  getRecent: async ({ lat, lng, anonId, exclude } = {}, version = 'v1') => {
    const endpoint = getVersionedEndpoint(version, 'homeFeed', 'recent');
    const response = await api.get(endpoint, { params: { lat, lng, anonId, exclude } });
    return response.data;
  },
};

// Context-aware recommendations (Phase 4, M3) — one endpoint, ranked
// product rails, reused on every major page via <RecommendationRail>.
export const recommendationApi = {
  /**
   * @param {Object} params
   * @param {'home'|'category'|'search'|'pdp'|'cart'|'results'} params.context
   * @param {string} [params.shown] - results: ids of the products on the page, comma-separated
   * @param {string} [params.categoryId]
   * @param {string} [params.productId]
   * @param {string} [params.searchQuery]
   * @param {string[]} [params.cartProductIds]
   * @param {number} [params.lat]
   * @param {number} [params.lng]
   * @param {string} [params.anonId]
   */
  getRecommendations: async (params = {}, version = 'v1') => {
    try {
      const endpoint = getVersionedEndpoint(version, 'recommendations', '');
      const { context, categoryId, productId, searchQuery, cartProductIds, shown, lat, lng, anonId, includeOutOfRange } = params;
      const response = await api.get(endpoint, {
        params: {
          context, categoryId, productId, searchQuery, shown, lat, lng, anonId, includeOutOfRange,
          cartProductIds: Array.isArray(cartProductIds) ? cartProductIds.join(',') : cartProductIds,
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

// Wishlist (Phase 4, M9) — all routes require auth; the request interceptor
// above already attaches the token when one exists, so a logged-out call
// simply comes back 401 and callers should treat that as "not wishlisted /
// prompt login" rather than a hard error.
export const wishlistApi = {
  list: async (version = 'v1') => {
    try {
      const endpoint = getVersionedEndpoint(version, 'wishlist', '');
      const response = await api.get(endpoint);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  toggle: async (payload, version = 'v1') => {
    try {
      const endpoint = getVersionedEndpoint(version, 'wishlist', 'toggle');
      const response = await api.post(endpoint, payload);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  check: async (productId, version = 'v1') => {
    try {
      const endpoint = getVersionedEndpoint(version, 'wishlist', `check/${productId}`);
      const response = await api.get(endpoint);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

/** Ratings and reviews of a product (by product_id). */
export const reviewApi = {
  /** { summary: { count, average, stars }, reviews, page, pages, viewer: { can_review, reason, my_review } } */
  list: async (productId, { page = 1, sort = 'recent' } = {}, version = 'v1') => {
    const endpoint = getVersionedEndpoint(version, 'reviews', encodeURIComponent(productId));
    const response = await api.get(endpoint, { params: { page, sort } });
    return response.data;
  },
  /** Adds or edits the signed-in buyer's review: { rating, title, body }. Only after delivery; it goes live after the checks. */
  save: async (productId, review, version = 'v1') => {
    const endpoint = getVersionedEndpoint(version, 'reviews', encodeURIComponent(productId));
    const response = await api.post(endpoint, review);
    return response.data;
  },
  /** Deletes the signed-in buyer's review of the product. */
  remove: async (productId, version = 'v1') => {
    const endpoint = getVersionedEndpoint(version, 'reviews', encodeURIComponent(productId));
    const response = await api.delete(endpoint);
    return response.data;
  },
};

export { getVersionedEndpoint };
export default api;