import {
  BookOpen,
  Briefcase,
  Cpu,
  Dumbbell,
  KeyRound,
  Package,
  Shirt,
} from 'lucide-react';
import type { ItemCategory } from '../types/hub';

interface CategoryIconProps {
  category: ItemCategory;
  className?: string;
}

export function CategoryIcon({ category, className = 'w-5 h-5' }: CategoryIconProps) {
  switch (category) {
    case 'Electronics':
      return <Cpu className={className} />;
    case 'ID Cards & Keys':
      return <KeyRound className={className} />;
    case 'Books & Stationery':
      return <BookOpen className={className} />;
    case 'Bags & Wallets':
      return <Briefcase className={className} />;
    case 'Accessories & Clothing':
      return <Shirt className={className} />;
    case 'Sports & Lab Gear':
      return <Dumbbell className={className} />;
    case 'Other':
    default:
      return <Package className={className} />;
  }
}
