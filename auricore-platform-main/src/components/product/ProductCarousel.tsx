import { useState } from "react";
import type { ProductWithPrice } from "../../types"
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductGridItem from "./ProductGridItem";

const ProductCarousel = ({ title, products, itemsPerView = 3, emptyMessage = "No products yet." }: { title: string; products: ProductWithPrice[]; itemsPerView: number; emptyMessage?: string }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const scrollLeft = () => {
    setCurrentIndex(prev => Math.max(0, prev - 1));
  };

  const scrollRight = () => {
    setCurrentIndex(prev => Math.min(products.length - itemsPerView, prev + 1));
  };

  const maxIndex = Math.max(0, products.length - itemsPerView);
  const canScrollLeft = currentIndex > 0;
  const canScrollRight = currentIndex < maxIndex;

  // Get the 3 products to display - not needed anymore since we're showing all with transform

  return (
    <div className="mb-8 w-full px-6">
      {/* Title */}
      <div className="mb-4">
        <h2 className="text-2xl font-light text-neutral-800 uppercase">{title}</h2>
      </div>

      {
        // Empty State
        products.length === 0 ? (
          <div className="mt-8">
            <p className="text-neutral-500">{emptyMessage}</p>
          </div>
        ) : (
          // Non-empty State: carousel with side arrows and sliding animation
          <>
            {/* Carousel Container with Side Arrows */}
            < div className="relative flex items-center">
              {/* Left Arrow */}
              <button
                onClick={scrollLeft}
                disabled={!canScrollLeft}
                className={`p-3 rounded-full bg-white shadow-lg hover:shadow-xl transition-all duration-200 mr-4 ${canScrollLeft
                  ? 'hover:bg-neutral-50 cursor-pointer'
                  : 'opacity-50 cursor-not-allowed'
                  }`}
              >
                <ChevronLeft size={24} className="text-neutral-700" />
              </button>

              {/* Products Container - Shows 3 items with sliding animation */}
              <div className="flex-1 overflow-hidden">
                <div
                  className="flex gap-4 transition-transform duration-300 ease-in-out"
                  style={{
                    transform: `translateX(-${currentIndex * (256 + 16)}px)`,
                    width: `${Math.min(products.length, itemsPerView) * (256 + 16)}px`
                  }}
                >
                  {products.map((product, index) => (
                    <div key={product.product_id || index} className="w-64 flex-shrink-0">
                      <ProductGridItem {...product} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Arrow */}
              <button
                onClick={scrollRight}
                disabled={!canScrollRight}
                className={`p-3 rounded-full bg-white shadow-lg hover:shadow-xl transition-all duration-200 ml-4 ${canScrollRight
                  ? 'hover:bg-neutral-50 cursor-pointer'
                  : 'opacity-50 cursor-not-allowed'
                  }`}
              >
                <ChevronRight size={24} className="text-neutral-700" />
              </button>
            </div>

            {/* Optional: Dots indicator */}
            {
              products.length > itemsPerView && (
                <div className="flex justify-center mt-8 gap-2">
                  {Array.from({ length: maxIndex + 1 }, (_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentIndex(i)}
                      className={`w-2 h-2 rounded-full transition-colors ${i === currentIndex ? 'bg-neutral-800' : 'bg-neutral-300'
                        }`}
                    />
                  ))}
                </div>
              )
            }
          </>
        )
      }
    </div >
  );
};

export default ProductCarousel;