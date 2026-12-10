import React, { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { AppLink, useRouter } from '../lib/router';
import { Button, formatEgp, ProductImage } from './ui';

export function CartDrawer() {
  const { items, totalCount, subtotal, drawerOpen, closeDrawer, updateQty, removeItem } = useCart();
  const { navigate } = useRouter();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/50"
        onClick={closeDrawer}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="سلة التسوق السريعة"
        className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-r border-[#E8E8E8]"
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-[#E8E8E8]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#FF7900]" />
            <h2 className="text-base font-extrabold text-[#171717] tabular-nums">
              السلة ({totalCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="إغلاق السلة"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-[#F7F7F7] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <div className="w-12 h-12 rounded-full bg-[#F7F7F7] border border-[#E8E8E8] text-neutral-400 flex items-center justify-center mx-auto">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-[#171717]">سلة التسوق فارغة حاليًا</p>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  closeDrawer();
                  navigate('/products');
                }}
              >
                تصفح المنتجات
              </Button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={`${item.productId}:${item.propertyId}`}
                className="rounded-xl border border-[#E8E8E8] bg-white p-3 flex gap-3 items-start"
              >
                <AppLink
                  to={`/product/${encodeURIComponent(item.productId)}`}
                  onClick={closeDrawer}
                  className="w-16 h-16 shrink-0 rounded-lg overflow-hidden border border-[#E8E8E8]"
                >
                  <ProductImage src={item.image} alt={item.productName} aspectClass="aspect-square" />
                </AppLink>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <AppLink
                      to={`/product/${encodeURIComponent(item.productId)}`}
                      onClick={closeDrawer}
                      className="text-xs sm:text-sm font-bold text-[#171717] line-clamp-2 hover:text-[#FF7900]"
                    >
                      {item.productName}
                    </AppLink>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId, item.propertyId)}
                      aria-label={`حذف ${item.productName}`}
                      className="w-7 h-7 rounded-md flex items-center justify-center text-neutral-400 hover:text-[#D93636] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-neutral-500">{item.propertyLabel}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-sm font-extrabold text-[#D93636] tabular-nums">
                      {formatEgp(item.unitPriceSnapshot * item.quantity)}
                    </span>
                    <div className="inline-flex items-center rounded-full border border-[#E8E8E8] bg-[#F7F7F7] h-8 px-0.5">
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.propertyId, item.quantity - 1)}
                        aria-label="إنقاص الكمية"
                        className="w-7 h-full flex items-center justify-center text-[#171717] hover:text-[#FF7900] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.propertyId, item.quantity + 1)}
                        aria-label="زيادة الكمية"
                        className="w-7 h-full flex items-center justify-center text-[#171717] hover:text-[#FF7900] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-4 border-t border-[#E8E8E8] bg-[#F7F7F7] space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-neutral-600">الإجمالي المبدئي</span>
              <span className="text-base font-extrabold text-[#D93636] tabular-nums">
                {formatEgp(subtotal)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  closeDrawer();
                  navigate('/cart');
                }}
              >
                عرض السلة
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  closeDrawer();
                  navigate('/checkout');
                }}
              >
                إتمام الطلب
              </Button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
