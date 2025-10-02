import { useEffect, useState } from "react";
import FilterSection from "./FilterSection"
import ProductGrid, { LoadingProductGrid } from "./product/ProductGrid";
import { useGetFilteredProducts } from "../services/dynamo";
import { BRANDS } from "../config/data";
import PaginationBar from "./PaginationBar";

const LIMIT = 30; // Number of products per page

const HomePage = () => {
    const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({
        category: [],
        brand: [],
        gender: []
    });

    const [page, setPage] = useState(1);

    // When the selected filters change, reset the page to 1
    useEffect(() => setPage(1), [selectedFilters]);

    const { products: productsWithPrices, loading, error, pagination } = useGetFilteredProducts(
        page, // page
        LIMIT, // limit
        selectedFilters.brand.length > 0 ? selectedFilters.brand.join(',') : undefined,
        selectedFilters.category.length > 0 ? selectedFilters.category.join(',') : undefined,
        selectedFilters.gender.length > 0 ? selectedFilters.gender.join(',') : undefined,
    );

    // const { brands: allBrands, loading: brandsLoading, error: brandsError } = useGetAllBrands();
    // used cached stuff instead
    const allBrands = BRANDS;

    const filterCategories = {
        category: ['accessories', 'bags', 'clothing', 'jewelry', 'shoes', 'watches'],
        brand: [],
        gender: ['men', 'women', 'unisex'],
    };

    const handleFilterToggle = (category: string, item: string) => {
        setSelectedFilters(prev => ({
            ...prev,
            [category]: prev[category].includes(item)
                ? prev[category].filter(i => i !== item)
                : [...prev[category], item]
        }));
    };
    const hasMoreData = pagination.hasMoreData && page < pagination.totalPages;
    return (
        <div className="mx-auto px-10 py-6 flex gap-8 lg:gap-16">
            {/* Left Sidebar - Filters */}
            <div className="w-56 rounded-lg p-4 h-fit hidden md:block">
                <FilterSection
                    title="BY CATEGORY"
                    items={filterCategories.category}
                    selectedItems={selectedFilters.category}
                    onItemToggle={(item) => handleFilterToggle('category', item)}
                />

                <FilterSection
                    title="BY BRAND"
                    items={allBrands}
                    selectedItems={selectedFilters.brand}
                    onItemToggle={(item) => handleFilterToggle('brand', item)}
                />

                <FilterSection
                    title="BY GENDER"
                    items={filterCategories.gender}
                    selectedItems={selectedFilters.gender}
                    onItemToggle={(item) => handleFilterToggle('gender', item)}
                />
            </div>

            {/* Main Content */}
            <div className="flex-1">
                {/* Only show My Favorites if logged in */}
                {/* {user && <ProductCarousel title="My Favorites" products={productsWithPrices} itemsPerView={3} />} */}

                {/* Always show Trending */}
                {/* <div className="mb-4 mt-24 px-6">
                    <h2 className="text-2xl font-light text-neutral-800 uppercase">Trending</h2>
                </div> */}
                {/* <div className="px-16"> */}
                {(!loading) ? (
                    <>
                        <ProductGrid products={productsWithPrices} />
                        <p className="mt-24 mb-12 text-neutral-500">
                            Displaying item {page * LIMIT - (LIMIT - 1)} to {page * LIMIT} of
                            {' '}
                            {hasMoreData ? `${round(pagination.totalItems)}+` : pagination.totalItems}
                            {' '}
                            items.
                        </p>
                        <PaginationBar
                            currentPage={page}
                            totalPages={pagination.totalPages}
                            setPage={setPage}
                        />
                    </>
                ) : <LoadingProductGrid />}
                {/* </div> */}
            </div>
        </div>
    )
}
export default HomePage;


const round = (num: number) => {
    if (num < 100) return Math.floor(num / 10) * 10;
    return Math.floor(num / 100) * 100;
}
