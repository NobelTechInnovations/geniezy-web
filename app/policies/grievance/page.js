import { PolicyPage, H2, P, List, A } from '../_components/Policy';
import { CustomerCare, GrievanceOfficer, CompanyDetails } from '../../components/legal/BusinessInfo';

export const metadata = {
  title: 'Grievance redressal',
  description: 'How to complain about an order, a seller, a listing or your personal data, and who Oykloom’s grievance officer is.',
};

export default function GrievancePage() {
  return (
    <PolicyPage
      title="Grievance redressal"
      intro="If something has gone wrong with an order, a seller, a listing, a review or your personal data, here is how to raise it and what happens next."
    >
      <H2 id="first">1. Start with customer care</H2>
      <P>Most problems with an order (a late delivery, a wrong item, a refund) are solved fastest from the order itself:</P>
      <List>
        <li>Open <A href="/orders">Your orders</A>, choose the order, and cancel or return it from there.</li>
        <li>Or write to customer care:</li>
      </List>
      <CustomerCare />

      <H2 id="officer">2. Our grievance officer</H2>
      <P>If customer care has not solved your complaint, or it is about your personal data or content on the site, write to our grievance officer:</P>
      <GrievanceOfficer />

      <P>The quickest way is to <A href="/account/complaints?new=1">raise a complaint online</A> while signed in: you get a reference number at once and can follow it on the same page.</P>

      <H2 id="how">3. What to include</H2>
      <List>
        <li>Your name and the phone number or email on your account.</li>
        <li>The order number, product or page your complaint is about.</li>
        <li>What went wrong, what you would like us to do, and any photos or documents that help.</li>
      </List>

      <H2 id="timeline">4. What happens next</H2>
      <List>
        <li>We acknowledge your complaint within 24 hours and give you a reference to follow it up. A complaint raised online gets its reference straight away; follow it on <A href="/account/complaints">your complaints page</A>.</li>
        <li>We resolve it within 15 days of receiving it and tell you what we decided and why.</li>
        <li>Where the problem lies with a seller, we take it up with the seller and keep you informed.</li>
      </List>

      <H2 id="further">5. If you are not satisfied</H2>
      <List>
        <li>You can contact the National Consumer Helpline (1915) or file a complaint with a consumer commission, including online through e-Daakhil.</li>
        <li>For a complaint about your personal data, you can approach the Data Protection Board of India after our grievance officer has replied.</li>
      </List>

      <H2 id="company">6. Who we are</H2>
      <CompanyDetails />
      <P>See also our <A href="/policies/terms">terms of use</A> and <A href="/policies/privacy">privacy policy</A>.</P>
    </PolicyPage>
  );
}
