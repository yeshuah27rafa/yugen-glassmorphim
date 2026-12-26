// Iconografía consistente de Lucide React para acciones y navegación.
import {
  ArrowRight, ArrowUpRight, Check, ChevronRight, Ellipsis, Eye, Filter,
  Heart, House, LayoutGrid, Menu, Minus, Plus, RefreshCw, Search, ShoppingBag, Trash2,
  UserRound, X
} from "lucide-react";

const ICONS = {
  "arrow-right": ArrowRight, "arrow-up-right": ArrowUpRight, check: Check,
  "chevron-right": ChevronRight, menu: Menu, more: Ellipsis, eye: Eye,
  filter: Filter, heart: Heart, home: House, catalog: LayoutGrid, minus: Minus,
  plus: Plus, search: Search, bag: ShoppingBag, trash: Trash2, user: UserRound,
  close: X, refresh: RefreshCw
};

export default function Icon({ name, size = 18, strokeWidth = 1.8, className, fill = "none" }) {
  const IconComponent = ICONS[name] || Ellipsis;
  return <IconComponent size={size} strokeWidth={strokeWidth} className={className} fill={fill} aria-hidden="true" focusable="false"/>;
}
