// defines the type for a product and product-related data structures
// this might change depending on the API response structure?

export type Product = {
    product_id: string; // Unique identifier for the product
    display_name: string; // Name of the product
    canonical_name: string; // Fuller name
    description: string; // Description of the product
    // price: number; // Price of the product
    main_image_url: string; // URL of the product image
    brand: string; // Brand of the product
    slug: string; // URL-friendly identifier for the product
    category: string; // Category of the product
    // rate_percentage: number; // Rate percentage change
};

export type ProductWithPrice = Product & { average_price?: number | null };

export type FullProduct = {
    new_price: number;
    like_new_price: number;
    excellent_price: number;
    good_price: number;
    fair_price: number;
    temp_avg_price: number;
    price_count: number;
} & Product;
