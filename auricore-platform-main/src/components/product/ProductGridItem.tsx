import Skeleton from "react-loading-skeleton";
import type { FullProduct } from "../../types/product"
import ProductImage from "./ProductImage";
import { getPriceOfProduct } from "../../types/utils";

const ProductGridItem = (product: FullProduct) => {
  const formatPercentage = (percentage: number) => {
    return percentage > 0 ? `+${percentage.toFixed(1)}%` : `${percentage.toFixed(1)}%`;
  };

  const getPercentageColor = (percentage: number) => {
    return percentage > 0 ? 'bg-green-800' : 'bg-red-800';
  };

  // try to display prices in order of preference:
  const { displayPrice, displayPriceName } = getPriceOfProduct(product);
  if (!displayPrice) {
    return <></>;
  }

  return (
    <a
      className="block transition-all duration-300 overflow-hidden group w-64"
      id={`product-grid-item-${product.product_id}`}
      href={`/products/${product.slug}`}
    >
      <div className="relative px-4">
        {/* Rate Percentage Badge */}
        {/* <div className={`absolute top-3 left-3 ${getPercentageColor(product.rate_percentage)} text-white px-3 py-1.5 rounded-full text-sm font-semibold z-10`}>
          {formatPercentage(product.rate_percentage)}
        </div> */}

        {/* Product Image */}
        <ProductImage product={product} height="260px" factor={1 / 2} className="w-[180px] h-[260px]" />

        {/* Brand */}
        <p className="text-gray-400 text-xs font-light tracking-wide uppercase pt-8">
          {product.brand}
        </p>

        {/* Product Name */}
        {/* I want display name to always be two lines */}
        <h2 className="text-black text-lg font-light leading-tight uppercase line-clamp-2 h-[2.55rem]">
          {product.display_name}
        </h2>


        {/* Price */}
        <p className="text-blue-500 font-light mt-3">
          <span className="text-2xl">${displayPrice.toFixed(2)}</span>
          <span className="text-xs font-medium block uppercase">{displayPriceName}</span>
          {/* <span className="text-xs ml-2">{displayPriceName}</span> */}
        </p>
      </div>
    </a>
  );
};

export default ProductGridItem


export const LoadingProductGridItem = () => {
  return (
    // generate it with react-loading-skeleton <Skeleton/> to resemble the sizes etc of the orginal.

    <div className="transition-all duration-300 overflow-hidden group w-64 px-4 items-center">
      <Skeleton height={260} />
      <div className="mt-8"></div>
      <Skeleton count={2} />
    </div>

  )
}