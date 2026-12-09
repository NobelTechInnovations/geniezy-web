import { redirect } from 'next/navigation';

// No aisle picked: groceries are the main same-day aisle.
export default function DeliveryNowPage() {
  redirect('/delivery-now/grocery-fresh');
}
