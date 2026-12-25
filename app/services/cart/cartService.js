import api from '@/app/redux/services/apiService';
import { getLocationFromLocalStorage } from '../deliveryLocation';
import { addToCart, getCartItems, updateCartItem, updateCartItemQuantity, removeFromCart as removeLocalCartItem, clearCart } from '../indexedDB';

// Simple event to notify components of cart updates
const CART_UPDATE_EVENT = 'cartUpdate';
let mergeInFlight = null; // one guest-cart merge at a time

const dispatchCartUpdateEvent = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CART_UPDATE_EVENT));
  }
};

/** Where the buyer shops for: the shops near it set the price and stock of an item many shops sell, and the delivery. */
export const at = () => {
  const loc = getLocationFromLocalStorage();
  return loc?.latitude != null && loc?.longitude != null ? { lat: loc.latitude, lng: loc.longitude } : {};
};

export const cartService = {

  addToCart: async (productData) => {
    const { gspin, pid, p_sku, type, quantity } = productData;
    
    // Check if user is logged in by looking for token
    const token = typeof window !== 'undefined' ? localStorage.getItem('geniezy_token') : null;
    
    if (token) {
      // User is logged in, use API
      try {
        const response = await api.post('/v1/shop/cart/items', {
          productId: gspin,
          quantity: quantity,
          sku: p_sku,
          type: type === 'simple' ? 'simple' : 'variable_combination',
          ...(type === 'variable' && productData.selected_combination && {
            selected_combination: productData.selected_combination
          })
        }, {
          params: at(),
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        if (response.data?.success) {
          dispatchCartUpdateEvent();
        }
        return response.data;
      } catch (error) {
        console.error('Error adding to cart via API:', error);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to add item to cart'
        };
      }
    } else {
      // User is not logged in, use IndexedDB
      try {
        const cartItem = {
          gspin,
          pid,
          p_sku,
          type,
          quantity,
          productData: {
            title: productData.title,
            price: productData.price,
            image: productData.images?.[0],
            brand: productData.brand
          }
        };

        // For variable products, add additional details and update price/image from selected_combination
        if (productData.type === 'variable' && productData.selected_combination) {
          cartItem.productData.additional = productData.selected_combination.variant || {};
          cartItem.productData.price = productData.selected_combination.price?.$numberDecimal || productData.selected_combination.price;
          if (productData.selected_combination.images?.[0]?.url) {
            cartItem.productData.image = productData.selected_combination.images[0].url;
          }
        } else if (productData.type === 'simple') {
          // Listing cards send { selling_price, mrp }: keep the selling price only.
          cartItem.productData.price = productData.price?.$numberDecimal || productData.price?.selling_price?.$numberDecimal || productData.price?.selling_price || productData.price;
          if (productData.images?.[0]) {
            cartItem.productData.image = productData.images[0];
          }
        }

        const result = await addToCart(cartItem);
        dispatchCartUpdateEvent();
        return { 
          success: true, 
          message: 'Added to cart successfully',
          data: result
        };
      } catch (error) {
        console.error('Error adding to local cart:', error);
        return {
          success: false,
          message: 'Failed to add item to local cart'
        };
      }
    }
  },

  updateQuantity: async (id, quantity) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('geniezy_token') : null;
    
    if (token) {
      // User is logged in, use API
      try {
        const response = await api.put(`/v1/shop/cart/items/${id}`, { quantity }, {
          params: at(),
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        if (response.data?.success) {
          dispatchCartUpdateEvent();
        }
        return response.data;
      } catch (error) {
        console.error('Error updating cart quantity via API:', error);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to update quantity'
        };
      }
    } else {
      // User is not logged in, use IndexedDB
      try {
        const result = await updateCartItemQuantity(id, quantity);
        dispatchCartUpdateEvent();
        return {
          success: true,
          message: 'Quantity updated successfully',
          data: result
        };
      } catch (error) {
        console.error('Error updating local cart quantity:', error);
        return {
          success: false,
          message: 'Failed to update quantity'
        };
      }
    }
  },

  removeItem: async (id) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('geniezy_token') : null;

    if (token) {
      // User is logged in, use API
      try {
        const response = await api.delete(`/v1/shop/cart/items/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        if (response.data?.success) {
          dispatchCartUpdateEvent();
        }
        return response.data;
      } catch (error) {
        console.error('Error removing item via API:', error);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to remove item'
        };
      }
    } else {
      // User is not logged in, use IndexedDB
      try {
        await removeLocalCartItem(id);
        dispatchCartUpdateEvent();
        return {
          success: true,
          message: 'Item removed from local cart',
        };
      } catch (error) {
        console.error('Error removing local cart item:', error);
        return {
          success: false,
          message: 'Failed to remove item from local cart'
        };
      }
    }
  },

  getCartItems: async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('geniezy_token') : null;
    
    if (token) {
      // User is logged in, fetch from API
      try {
        const response = await api.get('/v1/shop/cart', {
          params: at(),
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        return response.data;
      } catch (error) {
        console.error('Error fetching cart from API:', error);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to fetch cart items'
        };
      }
    } else {
      // User is not logged in, fetch from IndexedDB
      try {
        const items = await getCartItems();
        return { 
          success: true, 
          data: items 
        };
      } catch (error) {
        console.error('Error fetching local cart:', error);
        return {
          success: false,
          message: 'Failed to fetch local cart items'
        };
      }
    }
  },

  /**
   * The cart a guest filled on this device joins their account cart. Called
   * when they sign in (before the next page reads the cart) and on later
   * visits if lines are still left here. The device's lines are cleared only
   * after the server has them, so nothing is lost if the network drops.
   */
  mergeGuestCart: (token) => {
    if (mergeInFlight) return mergeInFlight;
    mergeInFlight = (async () => {
      const items = await getCartItems().catch(() => []);
      if (!token || !items?.length) return { merged: 0 };
      const payload = items.map((item) => ({
        gspin: item.gspin,
        pid: item.pid,
        p_sku: item.p_sku,
        type: item.type,
        quantity: item.quantity,
        save_for_later: Boolean(item.saveForLater),
      }));
      const res = await api.post('/v1/shop/cart/items-bulk', payload, { headers: { Authorization: `Bearer ${token}` } });
      if (res.data?.success === false) throw new Error(res.data?.message || 'Could not add your cart');
      await clearCart();
      dispatchCartUpdateEvent();
      return { merged: items.length };
    })().finally(() => {
      mergeInFlight = null;
    });
    return mergeInFlight;
  },

  /** "Save for later" (true) or "Move to cart" (false), for guests and signed-in buyers alike. */
  setSavedForLater: async (id, saved) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('geniezy_token') : null;
    try {
      if (token) {
        const res = await api.post(`/v1/shop/cart/items/${id}/${saved ? 'save' : 'move'}`, {}, { params: at() });
        if (res.data?.success === false) return { success: false, message: res.data.message };
      } else {
        await updateCartItem(id, { saveForLater: Boolean(saved) });
      }
      dispatchCartUpdateEvent();
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || (saved ? 'Could not save it for later' : 'Could not move it to your cart') };
    }
  },

  /** Several items saved at once; '' or why one could not be. */
  saveAllForLater: async (ids) => {
    for (const id of ids) {
      const res = await cartService.setSavedForLater(id, true);
      if (!res.success) return res.message;
    }
    return '';
  },

  /** Every saved item back in the cart. `left`: how many stay saved because they can't be bought now. */
  moveAllToCart: async (ids) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('geniezy_token') : null;
    try {
      let left = 0;
      if (token) {
        const res = await api.post('/v1/shop/cart/saved/move', {}, { params: at() });
        if (res.data?.success === false) return { success: false, message: res.data.message };
        left = Number(res.data?.data?.left) || 0;
      } else {
        for (const id of ids) await updateCartItem(id, { saveForLater: false });
      }
      dispatchCartUpdateEvent();
      return { success: true, left };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || 'Could not move them to your cart' };
    }
  },
}; 