import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Button, EmptyState, formatEgp, ProductImage } from '../components/ui';
import { useCart } from '../context/CartContext';
import { AppLink, useRouter } from '../lib/router';

export function CartPage() {
  const { items, totalCount, subtotal, updateQty, removeItem } = useCart();
  const { navigate } = useRouter();

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8">
        <EmptyState
          variant="cart"
          title="سلة التسوق فارغة"
          description="لم تقم بإضافة أي منتجات إلى السلة بعد. تصفح المنتجات المتاحة واختر ما يناسبك."
          actionLabel="تصفح المنتجات"
          onAction={() => navigate('/products')}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
      <div className="flex items-center justify-center sm:justify-between relative">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#171717] tabular-nums">
          السلة ({totalCount})
        </h1>
        <AppLink
          to="/products"
          className="hidden sm:inline-block text-sm font-bold text-[#FF7900] hover:underline"
        >
          متابعة التسوق
        </AppLink>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cart Items */}
        <div className="lg:col-span-8 space-y-3">
          {items.map((item) => (
            <div
              key={`${item.productId}:${item.propertyId}`}
              className="rounded-2xl border border-[#E8E8E8] bg-white p-3.5 sm:p-4 flex gap-3.5 items-start"
            >
              <AppLink
                to={`/product/${encodeURIComponent(item.productId)}`}
                className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-xl overflow-hidden border border-[#E8E8E8]"
              >
                <ProductImage src={item.image} alt={item.productName} aspectClass="aspect-square" />
              </AppLink>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <AppLink
                    to={`/product/${encodeURIComponent(item.productId)}`}
                    className="text-sm sm:text-base font-bold text-[#171717] hover:text-[#FF7900] line-clamp-2"
                  >
                    {item.productName}
                  </AppLink>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId, item.propertyId)}
                    aria-label={`حذف ${item.productName}`}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-400 hover:text-[#D93636] hover:bg-[#D93636]/10 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-neutral-500">{item.propertyLabel}</p>

                {!item.pricingAvailable && (
                  <p className="text-[11px] font-medium text-[#D93636]">
                    سعر هذا المنتج غير متوفر حاليًا — يرجى تحديث السلة أو حذفه.
                  </p>
                )}

                <div className="flex items-center justify-between gap-3 pt-2">
                  <span className="text-sm sm:text-base font-extrabold text-[#D93636] tabular-nums">
                    {formatEgp(item.unitPriceSnapshot * item.quantity)}
                  </span>

                  <div className="inline-flex items-center rounded-full border border-[#E8E8E8] bg-[#F7F7F7] h-9 px-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateQty(item.productId, item.propertyId, item.quantity - 1)
                      }
                      aria-label="إنقاص الكمية"
                      className="w-9 h-full flex items-center justify-center text-[#171717] hover:text-[#FF7900] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQty(item.productId, item.propertyId, item.quantity + 1)
                      }
                      aria-label="زيادة الكمية"
                      className="w-9 h-full flex items-center justify-center text-[#171717] hover:text-[#FF7900] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-4 rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-5 space-y-4">
          <h2 className="text-base font-extrabold text-[#171717]">ملخص الطلب</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-neutral-600">
              <span>إجمالي المنتجات</span>
              <span className="font-bold text-[#171717] tabular-nums">{formatEgp(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-neutral-600">
              <span>الشحن</span>
              <span className="text-xs font-medium text-neutral-500">
                يُحدد عند اختيار المحافظة
              </span>
            </div>
            <div className="pt-3 border-t border-[#E8E8E8] flex items-center justify-between">
              <span className="font-extrabold text-[#171717]">الإجمالي المبدئي</span>
              <span className="text-lg font-extrabold text-[#D93636] tabular-nums">
                {formatEgp(subtotal)}
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => navigate('/checkout')}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>إتمام الطلب</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              fullWidth
              onClick={() => navigate('/products')}
            >
              متابعة التسوق
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
