import { PolicyPage, H2, P, List, A } from '../_components/Policy';
import { CookieSettingsButton } from '../../components/legal/BusinessInfo';

export const metadata = {
  title: 'Cookie policy',
  description: 'What Oykloom stores on your device, why, for how long, and how to change your choice.',
};

// Keep these rows in step with services/consent.js and the storage keys the site uses.
const ESSENTIAL = [
  ['Sign-in (cookies __Host-oyk_session and oyk_in; your name and mobile number in local storage)', 'Keeps you signed in. The first cookie is your sign-in key: only our server can read it', '30 days, or until you sign out'],
  ['Cart (browser database)', 'Remembers what is in your cart', 'Until you empty the cart or clear site data'],
  ['Delivery location (local storage)', 'Shows what can be delivered to you and how fast', 'Until you change it'],
  ['Your cookie choice (local storage)', 'Remembers the choice you made in the cookie banner', 'Until you change it'],
  ['Affiliate link (local storage)', 'If you came from someone’s affiliate link: their code and when you opened it, so they can earn from your order', '90 days, or until you open another affiliate link'],
  ['Sponsored product in the header (session storage)', 'Keeps the same sponsored product in the header while you move between pages', '15 minutes, or until you close the tab'],
  ['Tab ID (session storage)', 'Counts each sponsored-product click once, so sellers are not charged twice', 'Deleted when you close the tab'],
  ['Ad number (session storage)', 'A random number for Oyklane Ads, so the same ad is not shown to you too often, and to count visitors and spot false clicks', 'Deleted when you close the tab'],
];

const PERSONALISATION = [
  ['Visitor ID (local storage)', 'Links your visits so we can show “Recently viewed” and suggestions for you', 'Until you turn personalisation off or clear site data'],
  ['Viewing history (browser database)', '“Recently viewed” products, kept on your device', 'Until you turn personalisation off or clear site data'],
  ['Visit ID (session storage)', 'Groups the pages you view in one visit', 'Deleted when you close the tab'],
];

function StorageTable({ caption, rows }) {
  return (
    <div className="mt-3 overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full min-w-[520px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-gray-50 text-gray-900">
          <tr>
            <th scope="col" className="px-3 py-2 font-semibold">What</th>
            <th scope="col" className="px-3 py-2 font-semibold">Why</th>
            <th scope="col" className="px-3 py-2 font-semibold">How long</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {rows.map(([what, why, howLong]) => (
            <tr key={what}>
              <td className="px-3 py-2 align-top">{what}</td>
              <td className="px-3 py-2 align-top">{why}</td>
              <td className="px-3 py-2 align-top">{howLong}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function CookiePolicyPage() {
  return (
    <PolicyPage
      updated="20 December 2026"
      title="Cookie policy"
      intro="Cookies are small files a website stores in your browser. Oykloom also uses your browser’s local storage, session storage and database, which work the same way. This page lists all of them."
    >
      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-brand-faint p-4 text-sm">
        <p className="flex-1">You can change your choice at any time.</p>
        <CookieSettingsButton className="btn min-h-11 px-4 text-sm">
          Open cookie settings
        </CookieSettingsButton>
      </div>

      <H2 id="essential">Essential (always on)</H2>
      <P>The shop needs these to work, so they are on for everyone.</P>
      <StorageTable caption="Essential storage" rows={ESSENTIAL} />

      <H2 id="personalisation">Personalisation (only with your OK)</H2>
      <P>
        Off until you choose “Accept all” or turn it on under “Choose”. When it is on, we also record the products and categories you view, your
        searches, and what you click and add to your cart, linked to your visitor ID (and to your account when you are signed in).
      </P>
      <StorageTable caption="Personalisation storage" rows={PERSONALISATION} />
      <P>
        Turning personalisation off deletes the visitor ID and viewing history on your device, and the views, searches and clicks we hold for that ID
        and for your account. Orders are not affected.
      </P>

      <H2 id="third-parties">Third parties</H2>
      <List>
        <li>We use no third-party advertising or analytics cookies.</li>
        <li>Sponsored products are chosen from the page you are on, not from tracking you across sites.</li>
        <li>
          Ads marked “Ads by Oyklane” come from Oyklane Ads. When one is about to show, your browser asks Oyklane Ads for it and sends the page’s
          address and category, your screen width and the ad number above (and, if personalisation is on, the words you searched). As with any
          website, it also sees your IP address and browser. It sets no cookies on our site. Opening an ad takes you through Oyklane Ads to the
          advertiser’s website, which is told that you came from that ad. Both have their own policies.
        </li>
        <li>When you pay online you move to PayU’s payment page, which may set its own cookies under PayU’s policies.</li>
      </List>

      <H2 id="browser">Your browser</H2>
      <P>
        You can also delete or block cookies and site data in your browser’s settings. Blocking essential storage signs you out and empties your
        cart. More about your data: <A href="/policies/privacy">privacy policy</A>.
      </P>
    </PolicyPage>
  );
}
