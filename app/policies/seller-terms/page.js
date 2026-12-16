import { PolicyPage, H2, P, List, A, Contents } from '../_components/Policy';
import { LegalName } from '../../components/legal/BusinessInfo';

export const metadata = {
  title: 'Seller terms',
  description: 'Terms for selling on Oykloom: listings, orders, what Oykloom charges, GST on its fees, payouts and sponsored products.',
};

const SECTIONS = [
  ['joining', 'Joining'],
  ['listings', 'Listings'],
  ['orders', 'Orders, stock and timing'],
  ['fees', 'What Oykloom charges'],
  ['gst', 'GST'],
  ['payouts', 'Payouts'],
  ['ads', 'Sponsored products'],
  ['conduct', 'Conduct'],
  ['ending', 'Suspension and leaving'],
  ['law', 'Law and contact'],
];

export default function SellerTermsPage() {
  return (
    <PolicyPage
      title="Seller terms"
      intro="These terms apply to everyone who sells on Oykloom. They work together with the terms of use and the privacy policy. Current amounts are on the Fees page of your seller panel."
    >
      <Contents items={SECTIONS} />

      <H2 id="joining">1. Joining</H2>
      <List>
        <li>These terms are an agreement between you, the seller, and <LegalName />.</li>
        <li>Register with your mobile number and give your real business name, address, GSTIN or PAN, and the bank account for payouts. We may ask for documents to verify them.</li>
        <li>You hold the registrations and licences your products need (for example GST and, for food, FSSAI) and follow the labelling and safety laws for them.</li>
      </List>

      <H2 id="listings">2. Listings</H2>
      <List>
        <li>List only products you have and are allowed to sell. Titles, photos, descriptions, prices and stock must be accurate, with the details the law requires, such as MRP, net quantity, country of origin and expiry date where they apply.</li>
        <li>“Fill with AI” drafts the description, category and details from your photo and title. Check the draft before you publish; you are responsible for what is published.</li>
        <li>We review listings and may reject, pause or remove one that is wrong, unsafe or unlawful, and tell you why.</li>
      </List>

      <H2 id="orders">3. Orders, stock and timing</H2>
      <List>
        <li>Confirm and pack every order within the time shown in your seller panel; same-day orders have a short window. Shipping late carries a late-shipping charge, and an order not shipped in time is cancelled automatically with an auto-cancellation charge.</li>
        <li>When an order is cancelled or rejected, its stock goes back to your listing automatically.</li>
        <li>Cancel only when you truly cannot fulfil an order. Seller cancellations carry a charge, because the shopper is let down.</li>
        <li>Use shoppers’ names, phone numbers and addresses only to fulfil their orders.</li>
      </List>

      <H2 id="fees">4. What Oykloom charges</H2>
      <P>Oykloom charges only for its own services, each taken from the sale before your payout:</P>
      <List>
        <li><strong>Commission</strong>: a percentage of the sale price. It can differ by department.</li>
        <li><strong>Platform fee</strong>: a fixed amount per unit sold.</li>
        <li><strong>Sponsored products</strong>, if you advertise: what your ad clicks cost.</li>
        <li><strong>Charges</strong> for late shipping, automatic cancellation, seller cancellation and some returns.</li>
      </List>
      <P>
        <strong>Delivery is paid by the shopper</strong> at checkout and is never taken from your sales. The Fees page and the payout estimate in
        your seller panel show the current amounts and what you receive from a sale. When fees change we show it there first; orders already
        placed keep the fees they were placed with.
      </P>

      <H2 id="gst">5. GST</H2>
      <List>
        <li>GST is added to Oykloom’s fees and charges. Oykloom is GST-registered in Delhi: sellers registered in Delhi pay CGST and SGST on our fees, sellers in other states pay IGST.</li>
        <li>Oykloom does not deduct GST on your sales. You charge, file and pay the GST on your own sales yourself, on the GST portal.</li>
      </List>

      <H2 id="payouts">6. Payouts</H2>
      <List>
        <li>A sale is paid to you after it is delivered and the waiting period has passed: 15 days after delivery today, as shown in your seller panel. A sale with an open return waits until the return is settled.</li>
        <li>You receive the sale amount minus Oykloom’s fees, the GST on them and any charges, in the bank account saved in your seller panel.</li>
      </List>

      <H2 id="ads">7. Sponsored products</H2>
      <List>
        <li>You choose the products, where they show (search, categories), your bid per click and a daily budget. Ads are labelled Sponsored.</li>
        <li>You pay only when a shopper opens your product from the ad, and repeated clicks by the same shopper within 30 minutes are counted once. The cost, with GST, is taken from your payouts.</li>
        <li>Ads never change where your products appear in ordinary results.</li>
      </List>

      <H2 id="conduct">8. Conduct</H2>
      <List>
        <li>No fake orders or reviews, no paying for ratings, and no asking shoppers to buy outside Oykloom.</li>
        <li>No counterfeit, stolen, prohibited or unsafe goods.</li>
        <li>Answer shoppers and our team politely and in good time.</li>
        <li>Talk to shoppers only in the complaint chat in your seller panel. Don’t share phone numbers, emails or links there, or ask to talk elsewhere.</li>
        <li>Use a shopper’s name, address and phone number only to ship their order or collect their return, and never keep, share or market to them. <A href="/policies/data-sharing">When we share your details</A> explains what you see and when.</li>
        <li>Ask for a review or for a review to be reconsidered only through your seller panel, and never offer anything in return.</li>
      </List>

      <H2 id="ending">9. Suspension and leaving</H2>
      <List>
        <li>We may pause your listings or account if you break these terms or the law, and we will tell you why.</li>
        <li>You may stop selling at any time once your open orders and returns are finished. Money you are owed is paid out as usual.</li>
      </List>

      <H2 id="law">10. Law and contact</H2>
      <P>
        These terms are governed by the laws of India, and the courts at New Delhi have jurisdiction. Questions and complaints: see{' '}
        <A href="/policies/grievance">grievance redressal</A>.
      </P>
    </PolicyPage>
  );
}
