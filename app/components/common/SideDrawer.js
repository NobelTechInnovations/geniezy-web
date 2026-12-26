import S3Image from '@/app/shared/utils/S3Image';
import React from 'react';
import Link from 'next/link';
import { FiX, FiPackage, FiShoppingBag } from 'react-icons/fi';
import { formatIndianPrice } from '@/app/shared/utils/priceFormat';

// Cart transformer returns snake_case: product_details.{ product_name, product_images, product_price }
// Local (IndexedDB) items use productData.{ title, image, price } via cartService
// This helper normalises both shapes so the drawer renders correctly.
function getItemDisplay(item) {
  // API-backed items (logged in) use product_details
  if (item.product_details) {
    return {
      name: item.product_details.product_name || 'Product',
      image: item.product_details.product_images?.[0] || null,
      price: Number(item.product_details.product_price ?? item.price ?? 0),
    };
  }
  // camelCase shape (mapApiItemToUi in cart/page.js) — productDetails
  if (item.productDetails) {
    return {
      name: item.productDetails.name || 'Product',
      image: item.productDetails.images?.[0] || null,
      price: Number(item.productDetails.price ?? item.price ?? 0),
    };
  }
  // Guest/IndexedDB items — productData
  if (item.productData) {
    return {
      name: item.productData.title || 'Product',
      image: item.productData.image || null,
      price: Number(item.productData.price ?? 0),
    };
  }
  return { name: 'Product', image: null, price: 0 };
}

const SideDrawer = ({ isOpen, onClose, cartItems }) => {
  const subtotal = (cartItems || []).reduce((sum, item) => {
    const { price } = getItemDisplay(item);
    return sum + price * (item.quantity || 1);
  }, 0);

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40"
          onClick={onClose}
        />
      )}

      <div
        className={`fixed right-0 top-0 z-50 flex h-full w-88 max-w-[92vw] transform flex-col border-l border-gray-200 bg-white shadow-xl transition-[transform,visibility] duration-300 ease-out ${
          isOpen ? 'visible translate-x-0' : 'invisible translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <div className="flex items-center gap-2">
            <FiShoppingBag className="h-5 w-5 text-brand" />
            <span className="font-semibold text-gray-800">
              Cart ({cartItems?.length || 0})
            </span>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
            aria-label="Close cart"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* Items list */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {(!cartItems || cartItems.length === 0) ? (
            <div className="py-10 text-center text-sm text-gray-600">
              Your cart is empty
            </div>
          ) : (
            cartItems.map((item, index) => {
              const { name, image, price } = getItemDisplay(item);
              const qty = item.quantity || 1;
              return (
                <div key={item.id || item._id || index} className="flex gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-white p-1">
                    {image ? (
                      <S3Image
                        src={image}
                        alt={name}
                        sizes="64px"
                        className="h-full w-full"
                        objectFit="contain"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-gray-400"><FiPackage className="h-5 w-5" aria-hidden="true" /></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 font-medium leading-tight line-clamp-2">
                      {name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-sm font-semibold text-gray-900">
                        {formatIndianPrice(price)}
                      </span>
                      {qty > 1 && (
                        <span className="text-xs text-gray-600">× {qty}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {cartItems && cartItems.length > 0 && (
          <div className="border-t px-4 py-3 space-y-3">
            <div className="flex justify-between text-sm text-gray-700">
              <span>Subtotal</span>
              <span className="font-semibold">{formatIndianPrice(subtotal)}</span>
            </div>
            <Link
              href="/cart"
              onClick={onClose}
              className="btn h-11 w-full text-sm"
            >
              View cart and check out
            </Link>
          </div>
        )}
      </div>
    </>
  );
};

export default SideDrawer;
