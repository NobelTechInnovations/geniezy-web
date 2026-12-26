import { PolicyPage, H2, P, List, A, Contents } from '../_components/Policy';
import { LegalName, CompanyDetails, CustomerCare } from '../../components/legal/BusinessInfo';

export const metadata = {
  title: 'Terms of use',
  description: 'The terms for shopping on Oykloom: accounts, orders, prices, payments, reviews and how results are ranked.',
};

const SECTIONS = [
  ['about', 'About Oykloom'],
  ['account', 'Your account'],
  ['listings', 'Products and listings'],
  ['prices', 'Prices, fees and taxes'],
  ['orders', 'Orders, cancellations and returns'],
  ['payments', 'Payments and refunds'],
  ['ranking', 'How products are ranked'],
  ['reviews', 'Reviews and ratings'],
  ['fair-use', 'Using Oykloom fairly'],
  ['content', 'Content and trademarks'],
  ['responsibility', 'Our responsibility'],
  ['changes', 'Changes to these terms'],
  ['law', 'Law and disputes'],
  ['contact', 'Contact'],
];

export default function TermsPage() {
  return (
    <PolicyPage title="Terms of use" updated="26 December 2026" intro="Please read these terms before you shop. By using Oykloom you accept them; if you do not agree, please do not use the site.">
      <Contents items={SECTIONS} />

      <H2 id="about">1. About Oykloom</H2>
      <P>
        Oykloom is an online marketplace. Independent sellers, from local shops to brands, list and sell their products on it;
        Oykloom provides the website, payments and the delivery network. These terms are an agreement between you and <LegalName /> (“Oykloom”, “we”).
      </P>
      <P>
        When you buy a product, the contract of sale is between you and the seller named under <strong>Sold by</strong> on the product page.
        Oykloom is not the seller unless the page says so.
      </P>

      <H2 id="account">2. Your account</H2>
      <List>
        <li>You sign in with your mobile number and a one-time code. Anyone with your phone and code can use your account, so keep both safe.</li>
        <li>You must be 18 or older to create an account and place orders.</li>
        <li>Give your real name, phone number and address, so sellers and delivery partners can reach you.</li>
        <li>We may suspend an account used for fraud, fake orders, abuse of returns or cash on delivery, or anything else that breaks these terms. We will tell you why.</li>
      </List>

      <H2 id="listings">3. Products and listings</H2>
      <List>
        <li>Sellers write their listings: title, photos, description, price and stock. Each seller is responsible for their listing being accurate and lawful, and for the product’s quality, warranty and guarantee.</li>
        <li>Some sellers draft their listings with AI tools. The seller checks and publishes the listing and remains responsible for it.</li>
        <li>The seller’s name is shown under Sold by on every product. If a listing looks wrong or unsafe, tell customer care; we remove listings that break our rules or the law.</li>
      </List>

      <H2 id="prices">4. Prices, fees and taxes</H2>
      <List>
        <li>Sellers set product prices in Indian rupees. Product prices include taxes.</li>
        <li>Delivery, platform and handling fees, when they apply, are shown in the order summary before you pay. Delivery depends on where the seller is and how much the order weighs.</li>
        <li>You pay the price shown in the order summary when you place the order, even if the listing changes later.</li>
        <li>If a listing carries an obvious price mistake, the seller may cancel the order and any payment is refunded in full.</li>
      </List>

      <H2 id="orders">5. Orders, cancellations and returns</H2>
      <List>
        <li>Placing an order is an offer to buy. The seller accepts it by confirming and packing it. A seller may decline an order, for example when an item is out of stock; any online payment is then refunded in full.</li>
        <li>A basket with items from several shops becomes one order per shop, each delivered on its own.</li>
        <li>Cancelling, returning and refunds follow the <A href="/policies/returns">cancellation, return &amp; refund policy</A>. Delivery follows the <A href="/policies/shipping">shipping &amp; delivery policy</A>.</li>
      </List>

      <H2 id="payments">6. Payments and refunds</H2>
      <List>
        <li>Online payments (cards, UPI, net banking and wallets, as offered at checkout) are processed by our payment partner PayU. You enter card details on PayU’s secure page; Oykloom never sees or stores them.</li>
        <li>Cash on delivery is offered where available. Please pay the amount shown on your order.</li>
        <li>Refunds of online payments go back to the payment method you used, within the time given in the <A href="/policies/returns">refund policy</A>.</li>
        <li>If money left your account but the order failed, the payment is reversed by PayU or your bank. If it is not, write to customer care with the order number. For a charge-back, contact your card issuer or bank.</li>
        <li>Oykloom does not take recurring payments.</li>
      </List>

      <H2 id="ranking">7. How products are ranked</H2>
      <P>Search and category pages are ordered by <strong>Relevance</strong> unless you choose another order. Relevance uses, in this order:</P>
      <List>
        <li>for a search, how well the product matches the words you typed. Among close matches, products whose main photo has a plain white background come first, and products that are out of stock come later;</li>
        <li>when you have set a delivery location, whether a nearby shop can deliver it to you the same day;</li>
        <li>whether it is in stock;</li>
        <li>a popularity score: what shoppers viewed, added to their carts and bought over the last 30 days (recent activity counts more), the ratings buyers gave, whether the listing has a photo, a white background behind its main photo and a brand, the size of the discount, and a short boost for new listings. Products without a price or stock move down.</li>
      </List>
      <P>You can instead sort by popularity, price, newest, discount, best sellers, customer rating or trending, and filter by brand, price, delivery and more.</P>
      <P>
        <strong>Sponsored</strong> products are paid placements. They are always labelled Sponsored, are chosen from products that match the page
        (your search, the category, the product you are looking at or your cart; on pages like the home page, the departments you visit), the seller’s bid and how often shoppers open the ad, and the seller pays only when a shopper opens one.
        Sellers cannot pay to change where their products appear in ordinary results.
      </P>

      <H2 id="reviews">8. Reviews and ratings</H2>
      <List>
        <li>Only shoppers who received a product can review it, so every review is marked “Verified purchase”. A product’s rating is the average of its published reviews.</li>
        <li>Reviews must be honest, about the product, and free of abuse, advertising and personal details. Every new or edited review is checked before it goes live, usually within minutes; reviews our checks hold back are read by our team. We remove reviews that break these rules; we do not remove a review because it is negative.</li>
        <li>If your reviews look like spam (many at once, the same text again, links or phone numbers), new ones wait for our team for up to 30 days.</li>
        <li>A seller may ask Oykloom to email you once, within 60 days of delivery, to invite a review of an item, and may ask you once to reconsider a 1- or 2-star review. Oykloom sends these emails; the seller never sees your email address and cannot offer anything in return for a review or a change. You never have to change your review.</li>
      </List>

      <H2 id="fair-use">9. Using Oykloom fairly</H2>
      <List>
        <li>Do not place fake orders, write fake reviews, or misuse returns, refunds or cash on delivery.</li>
        <li>Do not copy the site with bots or scrapers, try to break its security, or use it for anything unlawful.</li>
        <li>We may limit cash on delivery or returns on accounts that misuse them.</li>
      </List>

      <H2 id="content">10. Content and trademarks</H2>
      <P>
        The site’s design, text and the Oykloom name and logo belong to Oykloom. Product names, photos and descriptions belong to the sellers or
        their licensors. Do not copy them for commercial use without permission.
      </P>
      <P>
        Details of some everyday items contain information from <A href="https://world.openfoodfacts.org">Open Food Facts</A>, Open Beauty Facts, Open
        Products Facts and Open Pet Food Facts, which is made available under the <A href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License (ODbL)</A>.
        Photos from there are credited on the item’s page and shared under <A href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</A>.
      </P>

      <H2 id="responsibility">11. Our responsibility</H2>
      <List>
        <li>We run the marketplace with reasonable care and help you settle problems with sellers. Each seller is responsible for the products they sell.</li>
        <li>Nothing in these terms takes away your rights under the Consumer Protection Act, 2019 or any other law.</li>
        <li>As far as the law allows, Oykloom is not liable for indirect or unforeseeable losses, or for delays caused by events outside our control.</li>
      </List>

      <H2 id="changes">12. Changes to these terms</H2>
      <P>We may update these terms. The date at the top shows the latest version, and we announce important changes on the site. An order follows the terms in force when it was placed.</P>

      <H2 id="law">13. Law and disputes</H2>
      <P>
        These terms are governed by the laws of India, and the courts at New Delhi have jurisdiction. This does not affect your right to file a
        complaint with a consumer commission where you live. Please tell us first: see <A href="/policies/grievance">grievance redressal</A>.
      </P>

      <H2 id="contact">14. Contact</H2>
      <CustomerCare />
      <CompanyDetails />
    </PolicyPage>
  );
}
