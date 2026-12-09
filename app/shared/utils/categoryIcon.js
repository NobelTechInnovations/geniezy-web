import {
  ShoppingBasket, Smartphone, Laptop, Tv, Shirt, Sofa, Sparkles, HeartPulse, Baby,
  Dumbbell, BookOpen, Car, PawPrint, LayoutGrid,
} from 'lucide-react';

// Department → icon, matched on slug/name so renamed or re-seeded
// departments keep a sensible icon. Order matters ("TVs & Appliances"
// must match before "Electronics").
const RULES = [
  [/grocer|food|fresh|kirana/, ShoppingBasket],
  [/mobile|tablet|phone/, Smartphone],
  [/\btv|appliance/, Tv],
  [/electronic|laptop|computer|camera/, Laptop],
  [/fashion|cloth|apparel|wear|footwear/, Shirt],
  [/home|kitchen|furnitur|decor/, Sofa],
  [/beauty|personal|cosmetic/, Sparkles],
  [/health|wellness|pharma|medic/, HeartPulse],
  [/baby|kid|toy/, Baby],
  [/sport|fitness|gym/, Dumbbell],
  [/book|stationer/, BookOpen],
  [/auto|car\b|bike|vehicle/, Car],
  [/pet/, PawPrint],
];

export function categoryIcon(category) {
  const text = `${category?.slug || ''} ${category?.name || ''}`.toLowerCase();
  for (const [re, Icon] of RULES) if (re.test(text)) return Icon;
  return LayoutGrid;
}
