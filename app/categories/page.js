import CategoriesClient from './CategoriesClient';

export const metadata = {
  title: 'All categories',
  description: 'Browse every category on Oykloom: groceries, fresh food, fashion, home and more from sellers near you.',
};

export default function CategoriesPage() {
  return <CategoriesClient />;
}
