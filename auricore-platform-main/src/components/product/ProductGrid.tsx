import type { FullProduct } from "../../types"
import ProductGridItem, { LoadingProductGridItem } from "./ProductGridItem"

const ProductGrid = ({ products }: { products: FullProduct[] }) => {
    if (!products || products.length === 0) {
        return <div className="text-center text-gray-500">No products found.</div>;
    }

    // if a product doesn't have new_price or like_new_price or excellent or good or fair (meaning it's -1), we dont display it
    // and we only display a number divisible by 3. so if 1 doesnt have, then we display 27

    // const filteredProducts = products.filter(product =>
    //     (product.new_price && product.new_price !== -1) ||
    //     (product.like_new_price && product.like_new_price !== -1) ||
    //     (product.excellent_price && product.excellent_price !== -1) ||
    //     (product.good_price && product.good_price !== -1) ||
    //     (product.fair_price && product.fair_price !== -1)
    // );
    // const productsToDisplay = filteredProducts.length % 3 === 0 ? filteredProducts : filteredProducts.slice(0, filteredProducts.length - (filteredProducts.length % 3));
    // console.log(products.length, filteredProducts.length, productsToDisplay.length);
    // console.log(productsToDisplay.map(product => ({ display_name: product.display_name, new_price: product.new_price, excellent_price: product.excellent_price, good_price: product.good_price, fair_price: product.fair_price })));

    return (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-16 justify-center justify-items-center">
            {products.map((product: FullProduct) => (
                <ProductGridItem key={product.product_id} {...product} />
            ))}
        </div>
    )
}

export default ProductGrid

export const LoadingProductGrid = () => {
    return (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-16 justify-center">
            {Array.from({ length: 6 }).map((_, index) => (
                <LoadingProductGridItem key={index} />
            ))}
        </div>
    )
}
