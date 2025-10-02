
import { useContext, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import ProductCarousel from "../components/product/ProductCarousel";
import UserInfo from "../components/UserInfo";
import type { Product, Transaction, User } from "../types";
import Navbar from "../components/Navbar";
import { useNavigate } from 'react-router-dom';
import { AuthContext } from "../App";
import { getUser } from "../services/api"; // update if named differently
import { useFetch } from "../utils/fetcher";

export default function ProfilePage() {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();

    const [userData, setUserData] = useState<User | null>(null);

    useEffect(() => {
        const fetchUserData = async () => {
            if (!user) {
                console.error("User is not authenticated");
                return;
            }
            const result = await getUser(user.uid);
            setUserData(result);
        };
        fetchUserData();
    }, [user]);

    // Fetch transaction data using the businessId. Only fetch if we have a businessId
    const { data, error, isLoading, mutate: boundMutate } = useFetch<Transaction[]>(
        userData ? `/transaction?business_id=${userData?.business_id}&limit=${100}` : "",
        {
            revalidateOnFocus: false,
            refreshInterval: 60000, // Refresh every minute
        }
    );

    const sampleProducts: Product[] = []

    const handleAddTransaction = () => {
        navigate('/submit-transaction');
        window.location.href = '/submit-transaction';
    };

    return (
        <>
            <Navbar />

            <div className="bg-gray-50" style={{ minHeight: 'calc(100vh - 80px)' }}>
                <div className="max-w-6xl mx-auto px-8 pt-12">
                    {/* Top section - User Profile and My Favorites side by side */}
                    <div className="grid grid-cols-12 gap-6">
                        {/* Left side - User Profile */}
                        <div className="col-span-5">
                            {user && (
                                <UserInfo
                                    userData={userData}
                                />
                            )}
                        </div>

                        {/* Right side - MY FAVORITES */}
                        <div className="col-span-7 mt-16">
                            <ProductCarousel
                                title="MY FAVORITES"
                                products={sampleProducts}
                                itemsPerView={2}
                                emptyMessage="No favorites yet. Add a favorite by clicking the heart button next to any product, and it'll appear here."
                            />
                        </div>
                    </div>

                    {/* Bottom section - MY TRANSACTIONS */}
                    <div className="w-full mt-24">
                        <div className="items-center justify-between">
                            <button
                                onClick={handleAddTransaction}
                                className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center hover:bg-blue-600 transition-colors float-right"
                            >
                                <Plus size={20} />
                            </button>
                        </div>
                        <div className="pb-12">
                            <ProductCarousel
                                title="MY TRANSACTIONS"
                                products={data?.map((transaction: Transaction) => ({
                                    id: transaction.product_id,
                                    name: "Gucci Bamboo Bag", // Replace with actual product name if available
                                    price: transaction.price_amount,
                                    imageUrl: "https://media.gucci.com/style/DarkGray_Center_0_0_980x980/1636974024/675797_10ODT_8454_010_070_0000_Light-gucci-bamboo-1947-small-bag.jpg",
                                    description: "Gucci Bamboo 1947 Small Bag",
                                    brand: "Gucci",
                                    rate_percentage: 7.09,
                                })) || []}
                                itemsPerView={3}
                                emptyMessage="No transactions yet."
                            />
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
