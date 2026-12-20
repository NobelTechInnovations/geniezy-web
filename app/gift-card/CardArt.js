import { Cake, Gem, Gift, HeartHandshake, Sparkles } from "lucide-react";
import { rupees } from "../shared/payment";

/** Oykloom's own card designs, the same as in the app: a colour and a sign for each occasion. */
export const DESIGN = {
  classic: { name: 'Classic', bg: '#0B503D', Icon: Gift },
  birthday: { name: 'Birthday', bg: '#A3204F', Icon: Cake },
  thanks: { name: 'Thank you', bg: '#1D4F9C', Icon: HeartHandshake },
  festive: { name: 'Festive', bg: '#B8460B', Icon: Sparkles },
  wedding: { name: 'Wedding', bg: '#6E5617', Icon: Gem },
};
export const designOf = (key) => DESIGN[key] || DESIGN.classic;

/** The card as it looks: the design, the amount and the note. small: for lists, without the note. */
export default function CardArt({ design, amount, to, from, note, small }) {
  const { bg, Icon } = designOf(design);
  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden text-white ${small ? 'h-20 w-32 shrink-0 rounded-xl p-2.5' : 'min-h-48 w-full rounded-2xl p-5'}`}
      style={{ backgroundColor: bg }}
    >
      <span aria-hidden="true" className={`absolute rounded-full border-white/10 ${small ? '-bottom-10 -right-8 h-24 w-24 border-[12px]' : '-bottom-24 -right-16 h-56 w-56 border-[28px]'}`} />
      <div className="flex items-center justify-between">
        <span className={`font-bold tracking-wide ${small ? 'text-[11px]' : 'text-base'}`}>oykloom</span>
        <Icon className={`text-lime ${small ? 'h-4 w-4' : 'h-7 w-7'}`} aria-hidden="true" />
      </div>
      <div className="relative min-w-0">
        {!small && <p className="truncate text-xs font-semibold text-white/90">Gift card{to ? ` for ${to}` : ''}</p>}
        <p className={`font-bold leading-tight ${small ? 'text-lg' : 'text-4xl'}`}>{amount > 0 ? rupees(amount) : '₹0'}</p>
        {!small && note && <p className="mt-1 line-clamp-2 break-words text-sm">“{note}”</p>}
        {!small && from && <p className="truncate text-sm font-medium text-lime">From {from}</p>}
      </div>
    </div>
  );
}
