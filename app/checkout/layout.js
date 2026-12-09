import CheckoutShell from './CheckoutShell';

export const metadata = { title: 'Checkout' };

export default function CheckoutLayout({ children }) {
  return <CheckoutShell>{children}</CheckoutShell>;
}
