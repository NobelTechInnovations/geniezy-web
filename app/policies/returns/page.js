import { PolicyPage } from '../_components/Policy';
import ReturnsPolicy from './ReturnsPolicy';

export const metadata = {
  title: 'Cancellation, return & refund policy',
  description: 'When you can cancel or return an Oykloom order, and how refunds work.',
};

export default function ReturnsPolicyPage() {
  return (
    <PolicyPage title="Cancellation, return & refund policy" intro="How cancelling, returning and getting your money back works on Oykloom." updated={null}>
      <ReturnsPolicy />
    </PolicyPage>
  );
}
