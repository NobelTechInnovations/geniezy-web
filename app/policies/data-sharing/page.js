import { PolicyPage, H2, P, List, A } from '../_components/Policy';

export const metadata = {
  title: 'When we share your details',
  description: 'What a seller, a café and a delivery partner see of your name, address and phone number, when, and how you and a seller talk.',
};

export default function DataSharingPage() {
  return (
    <PolicyPage
      title="When we share your details"
      updated="25 December 2026"
      intro="Oykloom stands between you and the sellers on the site. A seller gets your address and phone number only while they need them to get an order to you or a return back, and you and a seller talk only through Oykloom."
    >
      <H2 id="orders">1. What a seller sees on your order</H2>
      <List>
        <li><strong>When you order:</strong> your first name, the first letter of your last name, your PIN code and the items you bought. That is enough to pack the order.</li>
        <li><strong>Same-day delivery:</strong> Oykloom’s delivery partners bring these orders, so the seller never gets your address or phone number.</li>
        <li><strong>Standard delivery:</strong> the seller sends these by courier. From the moment they accept the order until it is delivered, they see your full name, delivery address and phone number, for the shipping label and the courier.</li>
        <li><strong>Returns:</strong> when an Oykloom delivery partner collects the item, the seller doesn’t get your address or phone number. When the seller has to collect it, they see your name, address and phone number from the approval until they have the item.</li>
        <li><strong>Afterwards:</strong> the seller is back to your first name, initial and PIN code.</li>
      </List>
      <P>A seller never sees your email address, your exact location on the map, your payment details or your other orders. Sellers may use your details only for your order; misusing them breaks the <A href="/policies/seller-terms">seller terms</A>.</P>

      <H2 id="talk">2. Talking to a seller</H2>
      <List>
        <li>There is no direct chat with sellers. To talk to the seller of an order, <A href="/account/complaints?new=1">raise a complaint</A> about that order. The seller replies in the same conversation, and Oykloom support reads it too and decides the complaint.</li>
        <li>In that conversation the seller sees your first name and initial and what you write. Phone numbers, email addresses and links in your messages are hidden from the seller.</li>
        <li>Sellers cannot send phone numbers, email addresses or links there, or ask you to talk outside Oykloom. If a seller contacts you some other way, tell us through <A href="/account/complaints?new=1">a complaint</A>.</li>
      </List>

      <H2 id="reviews">3. Reviews</H2>
      <List>
        <li>Your review shows your first name and the first letter of your last name.</li>
        <li>A seller can ask Oykloom to email you once, within 60 days of delivery, to ask for a review of an item, and once to ask you to reconsider a 1 or 2 star review. Oykloom sends these emails; the seller never gets your email address. You never have to reply or change your review.</li>
      </List>

      <H2 id="cafes">4. Restaurants and cafés</H2>
      <P>
        A restaurant sees your first name, the first letter of your last name, your PIN code, the dishes and your note for the kitchen. Oykloom’s
        delivery partners bring the food, so it never gets your address or phone number.
      </P>

      <H2 id="delivery">5. Delivery partners</H2>
      <P>
        The delivery partner bringing your order or collecting a return sees the name, address and phone number of the person to meet, and any note you leave
        for them. They don’t see your delivery code: give it to them only when you have your order in your hands.
      </P>

      <H2 id="staff">6. Oykloom staff</H2>
      <P>Our support staff see your details to handle your orders, returns and complaints. Notes they keep for each other on a complaint are never shown to sellers.</P>

      <H2 id="more">7. More</H2>
      <P>
        How we collect, keep and protect your data is in our <A href="/policies/privacy">privacy policy</A>. Questions or a concern about how your
        details were used: see <A href="/policies/grievance">grievance redressal</A>.
      </P>
    </PolicyPage>
  );
}
