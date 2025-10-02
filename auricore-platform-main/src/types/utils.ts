import type { FullProduct } from "./product";

export type ChartDataItem = {
    date: string; // Date in 'YYYY-MM-DD' format
    value: number; // Price value
    color?: string; // Optional color for the point, used in PriceHistoryScatter
};

export type ChartData = ChartDataItem[];

export const getPriceOfProduct = (
    product: FullProduct
): { displayPrice: number | null; displayPriceName: string } =>
    product.new_price !== -1
        ? {
              displayPrice: product.new_price,
              displayPriceName: "New price",
          }
        : product.like_new_price !== -1
        ? {
              displayPrice: product.like_new_price,
              displayPriceName: "Like new price",
          }
        : product.excellent_price !== -1
        ? {
              displayPrice: product.excellent_price,
              displayPriceName: "Excellent price",
          }
        : product.good_price !== -1
        ? {
              displayPrice: product.good_price,
              displayPriceName: "Good price",
          }
        : product.fair_price !== -1
        ? {
              displayPrice: product.fair_price,
              displayPriceName: "Fair price",
          }
        : {
              displayPrice: null,
              displayPriceName: "No Price Available",
          };
