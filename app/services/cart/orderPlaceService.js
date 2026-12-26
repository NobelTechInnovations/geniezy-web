import api from '@/app/redux/services/apiService';
import { noAnswer, untilAnswered } from '@/app/checkout/orderOnce';



export const OrderService = {

    /** Which payment options are switched on (public); payu_ways: the ways the PayU account takes. */
    paymentMethods: async () => {
        try {
            const response = await api.get('/v1/shop/payments/methods');
            return response.data?.data || { cod: true, payu: false };
        } catch {
            return { cod: true, payu: false };
        }
    },

    /** PayU form for an order group placed with payment_method "payu". way: the row picked at checkout; PayU's page opens on it. */
    payuStart: async (orderGroupId, way) => {
        const token = typeof window !== 'undefined' ? localStorage.getItem('geniezy_token') : null;
        if (!token) throw new Error('Please sign in again to pay.');
        try {
            const response = await api.post('/v1/shop/payments/payu/start', { order_group_id: orderGroupId, way }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!response.data?.success) throw new Error(response.data?.message || 'Could not start the payment');
            return response.data.data;
        } catch (error) {
            throw new Error(error.response?.data?.message || error.message || 'Could not start the payment. Please try again.');
        }
    },

    /** Sends the browser to PayU's payment page (a normal form POST). */
    goToGateway: (pay) => {
        const form = document.createElement('form');
        form.method = pay.method || 'POST';
        form.action = pay.action;
        Object.entries(pay.fields || {}).forEach(([name, value]) => {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = name;
            input.value = value ?? '';
            form.appendChild(input);
        });
        document.body.appendChild(form);
        form.submit();
    },

    /** Places the order; throws an Error carrying the server's message on failure. payload.request_id (orderOnce.js) makes a repeat harmless. */
    orderPlace: async (payload = {}) => {
        const token = typeof window !== 'undefined' ? localStorage.getItem('geniezy_token') : null;
        if (!token) throw new Error('Please sign in again to place your order.');
        try {
            const response = await untilAnswered(() => api.post('/v1/shop/cart/checkout/placeorder', payload, {
                headers: { Authorization: `Bearer ${token}` }
            }));
            if (!response.data?.success) throw new Error(response.data?.message || 'Order placement failed');
            return response.data;
        } catch (error) {
            if (error.isAxiosError && noAnswer(error)) throw Object.assign(new Error('We couldn’t tell whether your order went through. Look at your orders before you try again.'), { unsure: true });
            throw new Error(error.response?.data?.message || error.message || 'We couldn’t place your order. Please try again.');
        }
    }
}