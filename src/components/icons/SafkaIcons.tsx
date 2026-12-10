import React from 'react';
import {
  Bell,
  Grid2x2,
  Headphones,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  Menu,
  PackageCheck,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  User,
} from 'lucide-react';

interface IconProps {
  className?: string;
}

const DEFAULT_STROKE = 1.85;

export function HomeIcon({ className = 'w-5 h-5' }: IconProps) {
  return <Home className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}

export function ProductsIcon({ className = 'w-5 h-5' }: IconProps) {
  return <Grid2x2 className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}

export function CartIcon({ className = 'w-5 h-5' }: IconProps) {
  return <ShoppingCart className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}

export function OrdersIcon({ className = 'w-5 h-5' }: IconProps) {
  return <PackageCheck className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}

export function SearchIcon({ className = 'w-5 h-5' }: IconProps) {
  return <Search className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}

export function MenuIcon({ className = 'w-5 h-5' }: IconProps) {
  return <Menu className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}

export function UserIcon({ className = 'w-5 h-5' }: IconProps) {
  return <User className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}

export function FavoritesIcon({ className = 'w-5 h-5' }: IconProps) {
  return <Heart className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}

export function FiltersIcon({ className = 'w-5 h-5' }: IconProps) {
  return <SlidersHorizontal className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}

export function CategoriesIcon({ className = 'w-5 h-5' }: IconProps) {
  return <LayoutGrid className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}

export function NotificationsIcon({ className = 'w-5 h-5' }: IconProps) {
  return <Bell className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}

export function LocationIcon({ className = 'w-5 h-5' }: IconProps) {
  return <MapPin className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}

export function SupportIcon({ className = 'w-5 h-5' }: IconProps) {
  return <Headphones className={className} strokeWidth={DEFAULT_STROKE} aria-hidden="true" />;
}
