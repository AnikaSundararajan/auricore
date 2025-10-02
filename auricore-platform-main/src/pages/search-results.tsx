// Homepage
// 1. Get a list of trending products from the API
// 2. Display the products in a grid layout through ProductGrid component.

import PageHeader from "../components/PageHeader"
import ProductGrid from "../components/product/ProductGrid"
import type { Product } from "../types"


const SearchResults = () => {
    // this should be fetched from the API
    const products: Product[] = [
        {
            productId: "c9b1a5d3e9f4bb0e8c2fd7d9a0d7f47f0a1b2c3d",
            name: "Gucci Bamboo Bag",
            description: "This is a sample product description.",
            price: 19.99,
            imageUrl: "https://media.gucci.com/style/DarkGray_Center_0_0_980x980/1636974024/675797_10ODT_8454_010_070_0000_Light-gucci-bamboo-1947-small-bag.jpg",
            brand: "GUCCI",
            rate_percentage: 7.09
        },
        {
            productId: "c9b1a5d3e9f4bb0e8c2fd7d9a0d7f47f0a1b2c3d",
            name: "Gucci Bamboo Bag",
            description: "This is a sample product description.",
            price: 19.99,
            imageUrl: "https://media.gucci.com/style/DarkGray_Center_0_0_980x980/1636974024/675797_10ODT_8454_010_070_0000_Light-gucci-bamboo-1947-small-bag.jpg",
            brand: "GUCCI",
            rate_percentage: 7.09
        },
    ]
    return (
        <>
            <div className="min-h-screen bg-neutral-50">
                {/* Header */}
                <header>
                    <PageHeader />
                </header>
                <div className="max-w-4xl mx-auto p-4">
                    <p>Your query returned the following possible matches:</p>
                    <ProductGrid products={products} />
                </div>
            </div>

        </>
    )
}

export default SearchResults