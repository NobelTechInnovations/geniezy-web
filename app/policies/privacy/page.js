import { PolicyPage, H2, H3, P, List, A, Contents } from '../_components/Policy';
import { LegalName, GrievanceOfficer, CompanyDetails, CookieSettingsButton } from '../../components/legal/BusinessInfo';

export const metadata = {
  title: 'Privacy policy',
  description: 'What personal data Oykloom collects, why, who it is shared with, how long it is kept and your rights.',
};

const SECTIONS = [
  ['who', 'Who we are'],
  ['collect', 'What we collect'],
  ['use', 'Why we use it'],
  ['share', 'Who we share it with'],
  ['sellers', 'Sellers and delivery partners'],
  ['keep', 'How long we keep it'],
  ['rights', 'Your rights'],
  ['security', 'Security'],
  ['children', 'Children'],
  ['changes', 'Changes'],
  ['contact', 'Contact'],
];

export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy policy" updated="27 December 2026" intro="This policy explains what personal data Oykloom handles when you shop, sell or deliver with us, on this website and in our apps, and the choices you have.">
      <Contents items={SECTIONS} />

      <H2 id="who">1. Who we are</H2>
      <P>
        <LegalName /> runs Oykloom and decides how your personal data is used for the purposes below. Under the Digital Personal Data Protection
        Act, 2023 we are the data fiduciary. Questions and requests go to our grievance officer (see <a href="#contact" className="font-medium text-brand hover:underline">Contact</a>).
      </P>

      <H2 id="collect">2. What we collect</H2>
      <List>
        <li><strong>Account:</strong> your mobile number, your name, and your email if you add it. If you continue with Google, Google gives us the name, email address and account ID of the Google account you choose.</li>
        <li><strong>Addresses and location:</strong> the delivery addresses you save and the delivery location you choose. We use your device’s location only when you ask us to and allow it in your browser or phone. If someone else receives an order, also the name and number you give for them: please ask them first.</li>
        <li><strong>Orders:</strong> what you bought, amounts, delivery status, cancellations, returns and refunds, the photos you add to a return, and the photos the delivery partner takes when handing over a parcel or collecting a return.</li>
        <li><strong>Café orders:</strong> the dishes, your note for the kitchen or the delivery partner, amounts and delivery status.</li>
        <li><strong>Payments:</strong> the payment method type and PayU’s payment reference and status. Card and bank details are entered on PayU’s page; we do not receive them. If you save a card there, PayU keeps it and we only see its brand and last digits. UPI IDs you save with us or give for a refund are kept with your account or that return.</li>
        <li><strong>Gift cards:</strong> the name and number of the person you send one to, and your message.</li>
        <li><strong>Pay Later waitlist, only if you join it:</strong> your name as on your PAN card, your PAN and your date of birth. The PAN is stored encrypted, and our staff see only its last four characters.</li>
        <li><strong>What you write:</strong> reviews, return reasons, complaints and chats with customer care.</li>
        <li><strong>Cart and wishlist.</strong></li>
        <li><strong>Only if you allow personalisation:</strong> a random visitor ID, the products and categories you view, your searches, and what you click and add to your cart. See the <A href="/policies/cookies">cookie policy</A>.</li>
        <li><strong>Notifications in our apps, only if you allow them:</strong> a code Google gives your phone, so that messages reach it, which messages you opened, and whether you want offers.</li>
        <li><strong>Technical:</strong> IP address, browser or phone type and app version in our server logs, to keep the service secure. If a page of our app breaks, the app also tells us what went wrong, with its version and the phone’s system version, but not who you are. These reports are deleted 90 days after the fault was last seen.</li>
      </List>

      <H2 id="use">3. Why we use it</H2>
      <List>
        <li>To create your account and sign you in (we send login codes by WhatsApp or SMS).</li>
        <li>To take, deliver and support your orders, including returns and refunds.</li>
        <li>To answer customer care requests and complaints.</li>
        <li>To tell you about your orders, returns and refunds, and, unless you switch them off in the app, about offers.</li>
        <li>To prevent fraud and misuse, for example counting each sponsored-product click once.</li>
        <li>To keep tax and accounting records and to meet other legal duties.</li>
        <li>With your consent, to show “Recently viewed” and suggestions based on what you looked at.</li>
        <li>We count how often each product is bought, across all shoppers, to show bestsellers and “customers also bought”. These counts do not identify you.</li>
      </List>
      <P>
        We do not sell your personal data. Sponsored products are chosen from the page you are on (your search, the category or your cart),
        not from a profile of you.
      </P>

      <H2 id="share">4. Who we share it with</H2>
      <List>
        <li><strong>The seller of your order:</strong> your first name, initial, PIN code and the items; and your full name, address and phone number only while they ship a standard order to you or collect a return. See <A href="/policies/data-sharing">when we share your details</A>.</li>
        <li><strong>The café of a food order:</strong> your first name, initial and PIN code, the dishes and your note for the kitchen.</li>
        <li><strong>Delivery partners:</strong> the name, phone number and address of whoever receives the order, and any note you leave for them.</li>
        <li><strong>PayU</strong>, our payment partner, for online payments and refunds.</li>
        <li><strong>Messaging providers</strong> that deliver login codes and order updates by WhatsApp, SMS or email, and <strong>Google (Firebase)</strong>, which brings notifications to your phone: the text of the notification and the phone’s code.</li>
        <li><strong>Google</strong>, if you choose “Continue with Google”: it learns that you signed in to Oykloom.</li>
        <li><strong>Our AI provider</strong>, when you chat with customer care: an AI answers first. It gets what you write there and your last five orders (number, date, status, amount and how you paid), not your name, phone number or address unless you write them. Ask for a person at any time.</li>
        <li><strong>Oyklane Ads</strong>, which supplies the ads marked “Ads by Oyklane”: the address and category of the page you are on, your IP address, browser or phone type, screen width and a random number (deleted when you close the tab; in our app, when you delete the app), to choose an ad, limit how often you see it, count views, clicks and visitors, and spot false clicks. If you allow personalisation, also the words you searched. Never your name, phone number, email, address or orders. See the <A href="/policies/cookies">cookie policy</A>.</li>
        <li><strong>OpenFreeMap</strong>, whose maps our apps show: your IP address and the part of the map on your screen. It is not told who you are or what you ordered.</li>
        <li><strong>Cloud hosting and storage providers</strong> that run our servers.</li>
        <li><strong>Government authorities</strong>, when the law requires it.</li>
      </List>
      <P>Providers that handle data for us may use it only to do that work for us.</P>

      <H2 id="sellers">5. Sellers and delivery partners</H2>
      <H3>Sellers</H3>
      <List>
        <li>We collect business details (name, address, GSTIN or PAN), verification documents, bank details for payouts, and the products, photos and prices you list.</li>
        <li>Your shop name is shown to shoppers on your products.</li>
        <li>When you use “Fill with AI”, the product photo and the text you typed are sent to our AI provider to draft the listing. No shopper’s data is part of that.</li>
      </List>
      <H3>Delivery partners</H3>
      <List>
        <li>We collect your phone number, identity documents (such as PAN), driving licence, vehicle and insurance details, bank details for payouts, an emergency contact, your location while you are online in the delivery app, and the orders you carry with their delivery photos and codes.</li>
      </List>

      <H2 id="keep">6. How long we keep it</H2>
      <List>
        <li>Account details, for as long as your account is open. When you <A href="/delete-account">delete your account</A>, they are erased at once; a one-way code of your number is kept for a year, so that first-order offers can’t be used twice.</li>
        <li>The code of a phone that gets our notifications, until you sign out on it or delete your account.</li>
        <li>Orders, invoices and payment records, for as long as tax and accounting laws require.</li>
        <li>Personalisation data (the products you view, your searches and clicks), for 180 days, after which it is deleted automatically, or sooner if you turn personalisation off. Turning it off deletes the visitor ID and viewing history on your device and the views, searches and clicks we hold for that ID (and for your account, if you are signed in).</li>
        <li>Server logs, for a short time, for security.</li>
        <li>Complaints you send us and our replies, for as long as consumer protection laws require.</li>
      </List>

      <H2 id="rights">7. Your rights</H2>
      <List>
        <li>Ask for a summary of the personal data we hold about you and how we use it.</li>
        <li>Correct, complete or update it. Most of it you can change yourself on your account page.</li>
        <li>Erase it: <A href="/delete-account">delete your account</A> yourself at any time, or ask us. We keep what the law makes us keep, such as tax records.</li>
        <li>Withdraw consent for personalisation at any time: <CookieSettingsButton className="font-medium text-brand hover:underline">open cookie settings</CookieSettingsButton>. This does not affect what was done before.</li>
        <li>Nominate someone to use these rights for you if you die or cannot act yourself.</li>
        <li>Complain to our grievance officer. If you are not satisfied with the answer, you may complain to the Data Protection Board of India.</li>
      </List>
      <P>Write from the phone number or email on your account so we can check it is you.</P>

      <H2 id="security">8. Security</H2>
      <P>
        The site uses HTTPS, sign-in is by one-time code, payment keys are stored encrypted, and only staff who need personal data can see it.
        No system is perfectly secure; if a breach affects your data, we will tell you and the authorities as the law requires.
      </P>

      <H2 id="children">9. Children</H2>
      <P>You must be 18 or older to use Oykloom. We do not knowingly collect children’s personal data; if you think we have, tell us and we will delete it.</P>

      <H2 id="changes">10. Changes</H2>
      <P>We may update this policy. The date at the top shows the latest version, and we announce important changes on the site.</P>

      <H2 id="contact">11. Contact</H2>
      <P>For privacy questions and requests, write to our grievance officer:</P>
      <GrievanceOfficer />
      <CompanyDetails />
    </PolicyPage>
  );
}
