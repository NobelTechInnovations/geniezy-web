'use client';

import { useState, useEffect, useRef, use } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import SafeRichText from '../../../shared/components/SafeRichText';
import SafeHtml from '../../../shared/components/SafeHtml';
import { useSearchParams, useRouter } from 'next/navigation';
import ProductGallerySection from '@/app/components/product-detail/ProductGallerySection';
import ProductInfoSection from '@/app/components/product-detail/ProductInfoSection';
import ProductCartSection from '@/app/components/product-detail/ProductCartSection';
import { productApi, eventApi } from '@/app/redux/services/apiService';
import { getLocationFromLocalStorage, locationLabel } from '@/app/services/deliveryLocation';
import { useDeliveryLocation } from '@/app/hooks/useDeliveryLocation';
import { getCategoryRoute } from '@/app/shared/utils/getCategoryRoute';
import usePageTitle from '@/app/hooks/usePageTitle';
import { getAnonymousId } from '@/app/services/browsingHistory/anonymousId';
import RecommendationRail from '@/app/components/common/RecommendationRail';
import { useBrowsingHistory } from '@/app/hooks/useBrowsingHistory';
import RecentViewProducts from '@/app/components/home/RecentViewProducts';
import ProductReviews from '@/app/components/product-detail/ProductReviews';
import { MoreInCategory, SameCategoryGrid } from '@/app/components/product-detail/CategoryRows';
import SponsoredSpace from '@/app/components/ads/SponsoredSpace';
import OyklaneSpace from '@/app/components/ads/OyklaneSpace';
import { categoryWords } from '@/app/shared/oyklaneAds';
import { cartService } from '@/app/services/cart/cartService';
import { createSwitch } from '@/app/shared/atOnce';
import { reason } from '@/app/shared/reason';
import { setAdding } from '@/app/gp/cart/adding';
import ProductSkeleton from '@/app/components/product-detail/ProductSkeleton';
import { wishlistApi } from '@/app/redux/services/apiService';
import { useToast } from '@/app/components/ui/Toast';
import { loginUrl, signedIn } from '@/app/services/session';
import useOrderPolicy, { returnLabel } from '@/app/hooks/useOrderPolicy';



const ProductPage = ({ params, first }) => {
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [exchange, setExchange] = useState('no');
  const [selectedPlans, setSelectedPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [productData, setProductData] = useState(null);
  const [productImages, setProductImages] = useState([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [cartMessage, setCartMessage] = useState({ show: false, type: '', message: '' });
  const [isWishlisted, setIsWishlisted] = useState(false);
  const heart = useRef(null); // the wishlist button: turns at once, sent after it
  const policy = useOrderPolicy();

  const router = useRouter();
  const searchParams = useSearchParams();
  const showToast = useToast();

  // params is a Promise in Next.js 15 client components — must be unwrapped
  // with React.use(), otherwise productId/slug are undefined and every
  // product page fails with "Missing required parameters".
  const unwrappedParams = use(params);
  const { productId, slug } = unwrappedParams;
  const gspin = productId;

  // Get search params
  const pid = searchParams.get('pid');
  const p_sku = searchParams.get('p_sku');
  const type = searchParams.get('type');

  const { addToHistory } = useBrowsingHistory();
  const shown = useRef(null); // { gspin, product } on screen: refreshing the same product keeps the page up
  const request = useRef({ key: '', promise: null }); // the newest load; answers to older ones are dropped
  const { ready: locationReady, location } = useDeliveryLocation();
  const locationKey = location ? `${location.latitude},${location.longitude}` : '';
  usePageTitle(productData?.title);

  // Set mounted state
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Function to fetch product data and images
  const fetchProductDetailsAndImages = async (currentGspin, currentPid, currentType, currentPSku, isLatest) => {
    // gspin (product_id) is the only required param — the backend looks up by
    // product_id directly; pid is a MongoDB _id hint that not all navigations supply.
    if (!currentGspin) {
      setError('Missing required parameters');
      setLoading(false);
      return;
    }

    // Another option or delivery place of the same product: the page stays up while it refreshes.
    if (shown.current?.gspin !== currentGspin) setLoading(true);
    setError(null);

    try {
      // Fetch product data
      // console.log('Fetching product data with params:', { gspin: currentGspin, pid: currentPid, type: currentType, p_sku: currentPSku });
      const location = getLocationFromLocalStorage();
      const dataResponse = await productApi.getProductInfo(currentGspin, {
        pid: currentPid,
        type: currentType,
        p_sku: currentPSku,
        lat: location?.latitude,
        lng: location?.longitude,
      }, 'v1');
      // console.log('Product data API Response:', dataResponse);

      if (!dataResponse.success) {
        throw new Error(dataResponse.message || 'Failed to fetch product data');
      }

      const data = dataResponse.data;
      if (!data) {
        throw new Error('No product data received');
      }

      // A link without an option (or with one that is gone) opens on the server's pick.
      const sku = data.selected_combination?.sku || data.sku || currentPSku;
      const imagesResponse = await productApi.getProductImages(currentGspin, { pid: currentPid, type: currentType, p_sku: sku });
      // console.log('Product images API Response:', imagesResponse);
      if (!isLatest()) return;

      let images = [];
      let initialSelectedImageIndex = 0;

      if (imagesResponse.success && imagesResponse.data) {
          images = imagesResponse.data.map(img => img.url) || [];
           // Find and set initial selected image to primary image if available
          const primaryImageIndex = imagesResponse.data.findIndex(img => img.is_primary);
          if (primaryImageIndex !== -1 && images[primaryImageIndex]) { // Also check if image exists at that index
              initialSelectedImageIndex = primaryImageIndex;
          } else if (images.length > 0) {
              initialSelectedImageIndex = 0;
          } else {
              initialSelectedImageIndex = 0;
          }
      }

      const amount = (v) => { const n = parseFloat(v?.$numberDecimal ?? v); return Number.isFinite(n) ? n : null; };
      const price = amount(data.type === 'variable' && data.selected_combination ? data.selected_combination.price : data.price?.selling_price);
      const mrp = amount(data.price?.mrp);
      const below = price != null && mrp > price;

      // Transform API response to match UI requirements
      const transformedData = {
        id: data._id,
        title: data.title,
        category: data.category_id || '',
        brand: data.meta?.brand_details?.name || 'Generic',
        storeLink: "#",
        type: data.type,
        sku,
        price,
        originalPrice: below ? mrp : null, // the M.R.P., when the price is below it
        discount: below ? `${Math.round(((mrp - price) / mrp) * 100)}%` : null,
        // Ratings/reviews, "bought in past month" counters, card-issuer
        // cashback/EMI offers and third-party protection plans were all
        // hardcoded placeholder numbers (see git history) with no backing
        // data source — removed rather than kept as invented figures. They
        // return once a real ratings/reviews/promotions system exists.
        // Variants carry their own stock; simple products use meta.stock.
        stock: Number(data.type === 'variable' && data.selected_combination ? data.selected_combination.stock : data.meta?.stock) || 0,
        inStock: Number(data.type === 'variable' && data.selected_combination ? data.selected_combination.stock : data.meta?.stock) > 0,
        // Product information buyers are owed (Legal Metrology): who made and packed it, and its weight.
        details: [
          ['Brand', data.meta?.brand_details?.name],
          ['Manufacturer', data.meta?.brand_details?.manufacturer],
          ['Packed by', data.meta?.brand_details?.packer],
          ['Weight', Number(data.meta?.weight) > 0 ? (Number(data.meta.weight) >= 1000 ? `${+(Number(data.meta.weight) / 1000).toFixed(2)} kg` : `${Number(data.meta.weight)} g`) : null],
          ['Condition', data.condition ? data.condition.charAt(0).toUpperCase() + data.condition.slice(1) : null],
          ['SKU', data.selected_combination?.sku || data.unified_sku],
        ].filter(([, v]) => v),
        images: images,
        // The product's main photo, for option buttons without a photo of their own
        // (older servers don't send it: the first gallery photo that isn't this option's own).
        mainImage: data.main_image
          || images.find((u) => !(data.selected_combination?.imageUrl || []).includes(u))
          || images[0] || null,
        description: data.description?.description || '',
        htmlDescription: data.description?.html_description || '',
        // The seller's Product story (rich content from the seller panel), or null.
        story: data.story?.html ? data.story : null,
        features: data.meta?.attributes?.map(attr => `${attr.name}: ${attr.value}`) || [],
        specifications: Object.fromEntries(
          data.meta?.attributes?.map(attr => [attr.name, attr.value]) || []
        ),
        variations: data.variations || [],
        selected_combination: data.selected_combination || null,
        // 'same_day' | 'standard' for the buyer's saved location; null when
        // no location is set.
        deliveryType: data.delivery_type || null,
        // Grocery and other same-day-only departments: "standard" means no
        // store near this buyer can deliver it (checkout would refuse it).
        sameDayOnly: Boolean(data.same_day_only),
        categoryPath: Array.isArray(data.category_path) && data.category_path.length ? data.category_path : (data.category_id ? [data.category_id] : []),
        seller: {
            // Phone-only/business-incomplete sellers legitimately have no
            // business_name/business_address — null (not the truthy string
            // 'N/A') lets ProductCartSection's `||` chain correctly fall
            // through to seller.name / fully hide the address line. See
            // marketplace-project-setup memory for the original bug.
            name: data.seller?.name || null,
            businessName: data.seller?.business?.business_name || null,
            customerCare: data.seller?.customer_care || null,
            rating: data.seller?.rating || null,
            // The service already joins the street address and pincode ("…, Mumbai, 400050").
            businessAddress: data.seller?.address
              || (data.seller?.business?.business_address
                ? [data.seller.business.business_address, data.seller.business.pincode].filter(Boolean).join(', ')
                : null)
        }
      };

      // Update states once data is processed
      setProductData(transformedData);
      setProductImages(images);
      setSelectedImage(initialSelectedImageIndex); // Set selected image here after images are set

      // Add product to browsing history
      addToHistory({
        type: 'product',
        gspin: data.product_id,
        productName: data.title,
        productImage: images[initialSelectedImageIndex] || '',
        categoryId: btoa(data.category_id?._id),
        categoryName: data.category_id?.name,
        brand: data.meta?.brand_details?.name || 'Generic',
        sku: data.selected_combination?.sku || data.unified_sku,
        product_type: data.type === 'simple' ? 'simple' : 'variable_combination',
      });

      // Server-side tracking (separate from the local IndexedDB history
      // above) — feeds the home feed's category-affinity personalization.
      // Fire-and-forget: never blocks or errors this page.
      eventApi.track({
        eventType: 'view_product',
        productId: data.product_id,
        categoryId: data.category_id?._id,
        anonId: getAnonymousId(),
      });

      // Set the flag to true after successful data load
      shown.current = { gspin: currentGspin, product: transformedData };
      setIsDataLoaded(true);

    } catch (error) {
      // console.error('Error fetching data:', error);
      if (!isLatest()) return;
      request.current = { key: '', promise: null };
      // 404: not sold here (any more); the page says so instead of reporting a fault.
      setError(error.response?.status === 404 ? null : reason(error, 'Check your connection and try again.'));
      shown.current = null;
      setProductData(null); // Clear data on error
      setProductImages([]); // Clear images on error
      setIsDataLoaded(false); // Reset flag on error
    }
    setLoading(false);
  };

  /** Loads the product with this option once, however many times it is asked for. */
  const loadProduct = (sku) => {
    const key = [gspin, type, sku, locationKey].join('|');
    if (request.current.key !== key) {
      const promise = fetchProductDetailsAndImages(gspin, pid, type, sku, () => request.current.key === key);
      request.current = { key, promise };
    }
    return request.current.promise;
  };

  // Effect to fetch product data and images when params change
  useEffect(() => {
    if (!locationReady) return;
    loadProduct(p_sku);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gspin, pid, type, p_sku, locationReady, locationKey]); // product params, or the delivery location, changed

  // Check wishlist status once we know the product and the viewer is
  // logged in. Guests simply never see the heart as filled — the toggle
  // endpoint itself requires auth, so there's nothing to check for them.
  useEffect(() => {
    if (!isMounted || !gspin) return undefined;
    const send = async () => {
      const product = shown.current?.product;
      const res = await wishlistApi.toggle({
        productId: gspin,
        sku: product?.sku || p_sku,
        type: type || (product?.type === 'simple' ? 'simple' : 'variable_combination'),
        title: product?.title,
        images: product?.images,
        price: product?.price,
        sellerName: product?.seller?.businessName || product?.seller?.name,
      });
      return Boolean(res?.data?.wishlisted);
    };
    const start = (on) => {
      setIsWishlisted(on);
      heart.current = createSwitch({
        on,
        show: setIsWishlisted,
        send,
        done: (saved) => showToast(saved ? 'Added to wishlist' : 'Removed from wishlist'),
        failed: () => showToast('Could not update wishlist', 'error'),
      });
      return heart.current;
    };
    const first = start(false);
    if (signedIn()) {
      // Tapped before this answer came: the tap counts.
      wishlistApi.check(gspin).then((res) => { if (res?.data?.wishlisted && heart.current === first && !first.touched) start(true); }).catch(() => {});
    }
    return () => heart.current.leave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMounted, gspin]);

  const handleToggleWishlist = () => {
    if (signedIn()) {
      heart.current?.flip();
      return;
    }
    showToast('Please log in to use your wishlist', 'error');
    router.push(loginUrl(window.location.pathname + window.location.search));
  };

  // Handle variation selection and update URL and re-fetch data
  const handleVariationSelectInPage = (variation) => {
    const currentSearchParams = new URLSearchParams(searchParams);
    currentSearchParams.set('p_sku', variation.sku);
    loadProduct(variation.sku); // at once; the address follows
    // Preserve other existing search params
    const newUrl = `${window.location.pathname}?${currentSearchParams.toString()}`;
    router.replace(newUrl, { scroll: false });
  };

  // Shared by both "Add to Cart" and "Buy Now" — the two buttons only
  // differ in where they send the user afterwards.
  const addProductToCartAndTrack = async () => {
    await request.current.promise; // an option picked a moment ago: that one goes in, at its price
    const product = shown.current?.product || productData;
    const cartData = {
      gspin,
      pid: pid || product.id,
      p_sku: product.sku || p_sku,
      type,
      quantity,
      ...product
    };

    const response = await cartService.addToCart(cartData);

    if (response.success) {
      // Server-side tracking — completes the view -> cart -> purchase
      // funnel the seller analytics endpoints report on.
      const unitPrice = product.price?.selling_price?.$numberDecimal
        ?? product.price?.selling_price
        ?? product.price?.$numberDecimal
        ?? product.price
        ?? null;
      eventApi.track({
        eventType: 'add_to_cart',
        // gspin is the route param and equals the API's product_id
        // business key (productData is a transformed view-model that
        // doesn't carry it through under that name).
        productId: gspin,
        categoryId: product.category?._id,
        anonId: getAnonymousId(),
        price: unitPrice != null ? Number(unitPrice) : null,
        quantity,
        value: unitPrice != null ? Number(unitPrice) * quantity : null,
      });
    }

    return response;
  };

  // On to the next page. The button that was pressed stays off until this one is gone
  // (it waits for a promise that never ends): a double click isn't a second item.
  const goOn = (address) => {
    router.push(address);
    return new Promise(() => {});
  };

  // Shown at once and sent at the same moment; a refusal takes it back.
  const handleAddToCart = async () => {
    await request.current.promise; // an option picked a moment ago: its name and photo
    const product = shown.current?.product || productData;
    const sending = addProductToCartAndTrack().catch(() => ({ success: false }));

    if (window.innerWidth >= 768) {
      // Computer: the "added to cart" page opens now and shows the answer when it comes.
      setAdding({ sending, back: window.location.pathname + window.location.search });
      const params = new URLSearchParams({ itemName: product.title });
      if (product.images?.[0]) params.set('itemImage', product.images[0]);
      await goOn(`/gp/cart?${params}`);
    }
    // Phone: a message; the buyer stays on the product.
    const takeBack = showToast(`"${product.title}" added to cart`);
    const answer = await sending;
    if (!answer.success) {
      takeBack();
      showToast(answer.message || 'Could not add to cart', 'error');
    }
  };

  // Buy Now — adds the item to the real cart (there's no separate
  // single-item checkout model) then goes straight to /checkout, skipping
  // the "added to cart" confirmation step Add to Cart shows.
  const handleBuyNow = async () => {
    try {
      const response = await addProductToCartAndTrack();
      if (response.success) {
        // A guest's item waits in the cart on this device and joins their
        // account cart when they sign in; then straight on to checkout.
        await goOn(signedIn() ? '/checkout' : loginUrl('/checkout'));
      } else {
        showToast(response.message || 'Could not proceed to checkout', 'error');
      }
    } catch (error) {
      console.error('Error on Buy Now:', error);
      showToast('Could not proceed to checkout', 'error');
    }
  };

  if (loading) {
    return <ProductSkeleton first={first} />;
  }

  if (error) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-canvas px-4">
        <div role="alert" className="card max-w-sm p-8 text-center">
          <h1 className="text-lg font-semibold text-gray-900">We couldn&apos;t load this product</h1>
          <p className="mb-5 mt-1 text-sm text-gray-600">{error}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => window.location.reload()} className="btn h-11 px-6 text-sm">Try again</button>
            <Link href="/" className="btn-plain h-11 px-6 text-sm">Back to home</Link>
          </div>
        </div>
      </main>
    );
  }

  if (!productData) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-canvas px-4">
        <div className="card max-w-sm p-8 text-center">
          <h1 className="text-lg font-semibold text-gray-900">Product not found</h1>
          <p className="mb-5 mt-1 text-sm text-gray-600">It isn&apos;t on sale on Oykloom right now.</p>
          <Link href="/" className="btn h-11 px-6 text-sm">Back to home</Link>
        </div>
      </main>
    );
  }

  // The product's own category and its parent, for the rows under the details.
  const categoryChain = productData.categoryPath.filter((c) => c && c._id && c.name);
  const leafCategory = categoryChain[categoryChain.length - 1] || null;
  const parentCategory = categoryChain.length >= 2 ? categoryChain[categoryChain.length - 2] : null;
  const sellerName = productData.seller?.businessName || productData.seller?.name || 'Marketplace seller';

  // Product details: the category's specifications, then what the seller entered, once each.
  const detailRows = [];
  const seenDetail = new Set();
  const addDetail = (k, v) => {
    const key = String(k ?? '').trim();
    const value = String(v ?? '').trim();
    if (!key || !value || seenDetail.has(key.toLowerCase())) return;
    seenDetail.add(key.toLowerCase());
    detailRows.push([key, value]);
  };
  Object.entries(productData.specifications).forEach(([k, v]) => addDetail(k, v));
  productData.details.forEach(([k, v]) => addDetail(k, v));
  if (leafCategory) addDetail('Category', leafCategory.name);
  addDetail('Sold by', sellerName);

  const returnsRule = returnLabel(policy, productData.sameDayOnly);
  const returnsText = returnsRule ? `${returnsRule}. Start a return from Your orders.` : 'Start a return from Your orders after delivery.';
  const deliveryText = productData.deliveryType === 'same_day'
    ? 'Delivered today from a store near you when you order in time.'
    : productData.deliveryType === 'standard'
      ? 'Standard delivery through Oykloom. The delivery charge is shown in your cart and at checkout.'
      : 'Set your delivery location to see delivery for your area.';

  return (
    <main className="flex flex-col min-h-screen bg-canvas">

      {/* Breadcrumb: Home › department › … › leaf */}
      <nav aria-label="Breadcrumb">
        <div className="w-full px-3 sm:px-4 lg:px-6 pt-3">
          <div className="flex items-center gap-1.5 text-[13px] text-gray-600 overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
            <Link href="/" className="hover:text-brand transition-colors">Home</Link>
            {productData.categoryPath.map((c) => (
              <span key={c._id} className="flex items-center gap-1.5">
                <span className="text-gray-400" aria-hidden="true">›</span>
                <Link href={getCategoryRoute(c)} className="hover:text-brand transition-colors">{c.name}</Link>
              </span>
            ))}
            <span className="text-gray-400" aria-hidden="true">›</span>
            <span className="text-gray-800 font-medium truncate max-w-[50vw]" aria-current="page">{productData.title}</span>
          </div>
        </div>
      </nav>

      {/* ── 3-col product section ─────────────────────────────────────── */}
      <div className="w-full py-3 sm:px-4 sm:py-4 lg:px-6">
        <div className="card grid grid-cols-1 gap-5 rounded-none border-x-0 p-3 sm:rounded-2xl sm:border-x sm:p-5 lg:grid-cols-12 lg:gap-6">
          {/* Gallery — 5 cols */}
          <ProductGallerySection
            selectedImage={selectedImage}
            setSelectedImage={setSelectedImage}
            productData={productData}
          />

          {/* Info — 4 cols */}
          <div className="lg:col-span-4">
            <ProductInfoSection
              productData={productData}
              productId={gspin}
              onVariationSelect={handleVariationSelectInPage}
            />
          </div>

          {/* Buy box — 3 cols */}
          <ProductCartSection
            productData={productData}
            quantity={quantity}
            exchange={exchange}
            setQuantity={setQuantity}
            setExchange={setExchange}
            deliveryType={productData.deliveryType}
            notDeliverable={productData.sameDayOnly && productData.deliveryType === 'standard'}
            sameDayOnly={productData.sameDayOnly}
            locationText={location ? locationLabel(location) : null}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            isWishlisted={isWishlisted}
            onToggleWishlist={handleToggleWishlist}
          />
        </div>
      </div>

      {/* ── Sponsored, then the description, details and specifications ─── */}
      <div className="w-full px-3 sm:px-4 lg:px-6 pb-4 flex flex-col gap-4">
        <SponsoredSpace space="strip" productId={gspin} />

        {productData.description && (
          <section className="card" aria-labelledby="pdp-description">
            <div className="px-5 py-4 border-b border-gray-200">
              <h2 id="pdp-description" className="text-base font-semibold text-gray-900">About this product</h2>
            </div>
            <SafeRichText
              text={productData.description}
              className="px-5 py-4 text-sm text-gray-700 leading-relaxed prose prose-sm max-w-none"
            />
          </section>
        )}

        {/* The seller's Product story: their own rich section (photos, layouts), sanitised when saved */}
        {productData.story && (
          <section className="card overflow-hidden" aria-labelledby="pdp-story">
            <div className="px-5 py-4 border-b border-gray-200">
              <h2 id="pdp-story" className="text-base font-semibold text-gray-900">Product story</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                From {productData.brand && productData.brand !== 'Generic' ? productData.brand : (productData.seller?.businessName || productData.seller?.name || 'the seller')}
              </p>
            </div>
            <SafeHtml html={productData.story.html} className="mx-auto max-w-5xl px-5 py-5 text-[15px] leading-relaxed text-gray-700" />
          </section>
        )}

        {detailRows.length > 0 && (
          <section className="card overflow-hidden" aria-labelledby="pdp-specs">
            <div className="px-5 py-4 border-b border-gray-200">
              <h2 id="pdp-specs" className="text-base font-semibold text-gray-900">Product details</h2>
            </div>
            <dl className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-10 px-5 pb-2">
              {detailRows.map(([key, value]) => (
                <div key={key} className="grid grid-cols-5 gap-3 py-2.5 border-b border-gray-100">
                  <dt className="col-span-2 text-sm text-gray-600">{key}</dt>
                  <dd className="col-span-3 text-sm text-gray-900 break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* What a buyer checks before ordering: who sells it, returns, delivery */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <section className="card p-5" aria-labelledby="pdp-seller">
            <h2 id="pdp-seller" className="text-sm font-semibold text-gray-900">Sold by</h2>
            <p className="mt-2 text-sm font-semibold text-gray-900">{sellerName}</p>
            {productData.seller?.businessAddress && (
              <p className="mt-1 text-xs leading-relaxed text-gray-600">{productData.seller.businessAddress}</p>
            )}
            {productData.seller?.rating?.count > 0 ? (
              <p className="mt-2 text-xs text-gray-700">
                Seller rating <span className="font-semibold">{productData.seller.rating.average.toFixed(1)} / 5</span> from {productData.seller.rating.count} review{productData.seller.rating.count === 1 ? '' : 's'}
              </p>
            ) : (
              <p className="mt-2 text-xs text-gray-500">No seller rating yet</p>
            )}
            {/* The seller hasn't given a customer-care contact yet: say so, and where to go meanwhile. */}
            {!(productData.seller?.customerCare?.phone || productData.seller?.customerCare?.email) && (
              <p className="mt-1 text-xs text-gray-600">
                This seller hasn&apos;t added a customer-care contact yet. For help with an order, <Link href="/account/complaints?new=1" className="text-brand hover:underline">contact Oykloom</Link>.
              </p>
            )}
            {(productData.seller?.customerCare?.phone || productData.seller?.customerCare?.email) && (
              <p className="mt-1 text-xs text-gray-700">
                Seller customer care:{' '}
                {productData.seller.customerCare.phone && <a className="text-brand hover:underline" href={`tel:${productData.seller.customerCare.phone.replace(/[^\d+]/g, '')}`}>{productData.seller.customerCare.phone}</a>}
                {productData.seller.customerCare.phone && productData.seller.customerCare.email && ' · '}
                {productData.seller.customerCare.email && <a className="text-brand hover:underline" href={`mailto:${productData.seller.customerCare.email}`}>{productData.seller.customerCare.email}</a>}
              </p>
            )}
          </section>
          <section className="card p-5" aria-labelledby="pdp-returns">
            <h2 id="pdp-returns" className="text-sm font-semibold text-gray-900">Returns &amp; refunds</h2>
            <p className="mt-2 text-sm text-gray-700">{returnsText}</p>
            <Link href="/policies/returns" className="mt-2 inline-block text-xs font-medium text-brand hover:underline">Read the returns policy</Link>
          </section>
          <section className="card p-5" aria-labelledby="pdp-delivery">
            <h2 id="pdp-delivery" className="text-sm font-semibold text-gray-900">Delivery</h2>
            <p className="mt-2 text-sm text-gray-700">{deliveryText}</p>
            <Link href="/policies/shipping" className="mt-2 inline-block text-xs font-medium text-brand hover:underline">Delivery charges and times</Link>
          </section>
        </div>
      </div>

      {/* ── Below the details, in this order: an ad from Oyklane Ads, related products, the seller's own
          section, more rows, sponsored listings, reviews, then this category ── */}
      <div className="w-full px-3 sm:px-4 lg:px-6 pb-8 flex flex-col gap-4">
        <OyklaneSpace space="product" words={categoryWords(productData.categoryPath)} />

        <RecommendationRail
          context="pdp"
          productId={gspin}
          placements={['pdp_similar']}
          titles={{ pdp_similar: 'Related products' }}
          loadingTitle="Related products"
        />

        {productData.htmlDescription && (
          <section className="card" aria-labelledby="pdp-from-seller">
            <div className="px-5 py-4 border-b border-gray-200">
              <h2 id="pdp-from-seller" className="text-base font-semibold text-gray-900">From the seller</h2>
              <p className="text-xs text-gray-500 mt-0.5">Written by {productData.seller?.businessName || productData.seller?.name || 'the seller'}</p>
            </div>
            <SafeHtml html={productData.htmlDescription} className="px-5 py-5 text-sm text-gray-700 leading-relaxed" />
          </section>
        )}

        <RecommendationRail
          context="pdp"
          productId={gspin}
          placements={['pdp_fbt', 'pdp_also_explored']}
          loadingTitle="More to explore"
        />
        {parentCategory && <MoreInCategory category={parentCategory} leafId={leafCategory?._id} productId={gspin} />}

        <SponsoredSpace space="row" productId={gspin} title="Sponsored products related to this item" />

        <ProductReviews productId={gspin} productName={productData.title} />

        {leafCategory && <SameCategoryGrid category={leafCategory} productId={gspin} />}

        <RecentViewProducts exclude={gspin} />
      </div>
    </main>
  );
};

export default ProductPage;