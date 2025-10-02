import { useEffect, useState } from 'react';
import Navbar from '../../components/Navbar';
import Modal from '../../components/UI/Modal';
import AdvancedPricingForm from '../../components/product/AdvancedPrice';
import ProductDisplay, { extendScatterDataByTwoDays } from '../../components/product/ProductDisplay';
import TransactionDisplay from '../../components/transaction/TransactionDisplay';
import { useParams } from 'react-router-dom';
import type { Product, FullProduct } from '../../types';
import { useFetch } from '../../utils/fetcher';
import { getProduct } from '../../services/dynamo/getProduct';
import Footer from '../../components/Footer';
import PrimaryButton from '../../components/UI/PrimaryButton';
import { getOnlyValidPrices } from '../../components/product/PriceHistoryScatter';


type Price = {
    price: number;
    created_at: string; // date string: just date, no time
    id: string;
    url: string;
    condition: string;
}


const ProductPage = () => {
    const { slug } = useParams();

    const { data, error, isLoading } = useFetch<{ data?: Product, success: boolean }>('/products/slug/' + slug, undefined, "https://d3qwrosmyl.execute-api.us-east-1.amazonaws.com/prod");
    const product = data?.data ? data.data : null;
    const { data: priceHistoryData, error: priceHistoryError, isLoading: isPriceHistoryLoading } = useFetch<{ data?: { price_history: Price[], product_id: string }, success: boolean }>(
        product?.product_id ? '/pricing/history/' + product.product_id : null,
        {
            revalidateOnFocus: false,
            refreshInterval: 60000, // Refresh every minute
        },
        "https://4nvu0z8lu6.execute-api.us-east-1.amazonaws.com/prod"
    );
    const { data: displayPrice } = useFetch<{ average_price: number, product_id: string, price_count: number }>(
        product?.product_id ? '/pricing/average/' + product.product_id : null,
        {
            revalidateOnFocus: false,
            refreshInterval: 60000, // Refresh every minute
        },
        "https://4nvu0z8lu6.execute-api.us-east-1.amazonaws.com/prod"
    );

    const [dynamoProduct, setDynamoProduct] = useState<FullProduct | null>(null);

    useEffect(() => {
        if (!product?.product_id) return;

        const fetchProduct = async () => {
            try {
                const productData = await getProduct(product?.product_id);

                // @ts-ignore
                setDynamoProduct(productData);
            } catch (err) {
                console.error("Error fetching product from DynamoDB:", err);
            }
        };

        fetchProduct();
    }, [product?.product_id]);

    if (priceHistoryError) console.error(priceHistoryError)
    if (error) console.error(error)

    const priceHistory = priceHistoryData?.data?.price_history.map((p: Price) => ({
        date: p.created_at,
        value: p.price,
        // color: new green, like new yellow green, excellent yello, good orange, fair red
        color: p.condition.toLowerCase() === 'new' ? 'green' :
            p.condition.toLowerCase() === 'like new' ? '#3b82f6' :
                p.condition.toLowerCase() === 'excellent' ? 'yellow' :
                    p.condition.toLowerCase() === 'good' ? 'orange' :
                        p.condition.toLowerCase() === 'fair' ? 'red' :
                            '#2563eb', // default color if condition is not recognized
    })) || [];
    const priceHistoryExtended = product?.slug === "hermes-garden-party-tote-36-leather" ? getOnlyValidPrices(extendScatterDataByTwoDays(priceHistory)) : getOnlyValidPrices(priceHistory);


    // i want to aggregate by date and get the average price for each date
    const pH = priceHistoryExtended.reduce((acc: Record<string, { total: number, count: number }>, curr: { date: string, value: number }) => {
        const date = curr.date
        if (!acc[date]) {
            acc[date] = { total: 0, count: 0 };
        }
        acc[date].total += curr.value;
        acc[date].count += 1;
        return acc;
    }, {});

    const uniquePriceHistory = Object.entries(pH || {}).map(([date, { total, count }]) => ({
        date,
        value: total / count
    })) as { date: string, value: number }[];

    return (
        <>
            <Navbar shadow={false} />

            <div className="w-full mx-auto bg-white">
                <ProductDisplay priceHistoryData={priceHistoryExtended} product={dynamoProduct} displayPrice={displayPrice?.average_price} />
                <div className='mt-36'></div>
                <TransactionDisplay productPriceHistoryData={uniquePriceHistory} product={product} displayPrice={displayPrice?.average_price} />
                <FooterButtons />
            </div>
            <Footer />
        </>
    );
};

export default ProductPage;


function FooterButtons() {
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

    const openModal = () => setIsModalOpen(true);
    const closeModal = () => setIsModalOpen(false);

    return (
        <>
            <div className='max-w-3xl mx-auto px-6 my-24 flex justify-center items-center gap-x-8'>
                <PrimaryButton
                    onClick={openModal}
                // className="underline hover:text-blue-600 transition-colors text-lg font-light text-neutral-500"
                >
                    Advanced Pricing
                </PrimaryButton>

                {/* <SecondaryButton
                    onClick={openModal}
                // className="underline hover:text-blue-600 transition-colors text-lg font-light text-neutral-500"
                >
                    Price filter
                </SecondaryButton> */}

            </div>

            <Modal isOpen={isModalOpen} onClose={closeModal}>
                <AdvancedPricingForm />
            </Modal>
        </>
    );
}
