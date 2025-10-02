import { useContext, useEffect, useState } from "react";
import PieChart from "./PieChart";
import { useFetch } from "../../utils/fetcher";
import type { Product, TransactionWithUser, User, TransactionCycle, TransactionCycleStrict } from "../../types";
import { AuthContext } from "../../App";
import { getUser } from "../../services/api";
import ProfitGraph from "./ProfitGraph";
import PieGroupSelector from "./PieGroupSelector";
import TimeFrameSelector, { type Period } from "./TimeFrameSelector";
import FullTransactionsTable from "./FullTransactionsTable";
import Stats from "./Stats";

const TransactionsDashboard = () => {
    const { user } = useContext(AuthContext);
    // Fetch user data
    if (!user) {
        return <div>Please log in to view your transactions.</div>;
    }
    const [userData, setUserData] = useState<User | null>(null);

    useEffect(() => {
        const fetchUserData = async () => {
            const result = await getUser(user.uid);
            setUserData(result);
        };
        fetchUserData();
    }, [user]);


    const query = userData?.business_id ? `/transaction?get_users=${true}&business_id=` + userData.business_id : null;
    const { data: transactions, isLoading: transactionsLoading, error: transactionsError } = useFetch<TransactionWithUser[]>(query);
    if (transactionsError) {
        console.log(query)
        console.error("Error fetching transactions:", transactionsError);
    }
    const [timeFrame, setTimeFrame] = useState<Period>('6M');
    const [pieGroupCategory, setPieGroupCategory] = useState<"brand" | "category">('brand');

    const allProductIds = transactions?.map(transaction => transaction.product_id) || [];
    const uniqueProductIds = Array.from(new Set(allProductIds));
    const productQuery = !!transactions ? `/products/bulk?ids=${uniqueProductIds.join(',')}` : null;
    const { data: products, error: productsError, isLoading: productsLoadings } = useFetch<{ data: Product[], success: boolean }>(
        productQuery,
        {
            revalidateOnFocus: false,
            refreshInterval: 60000, // Refresh every minute
        }
        , "https://d3qwrosmyl.execute-api.us-east-1.amazonaws.com/prod"
    );

    const cycleTransactions: TransactionCycleStrict[] = transactions?.filter(transaction => transaction.transaction_type === "sell").map(tx => {
        const correspondingBought = transactions?.find(b => b.transaction_type === "buy" && b.id === tx.buy_transaction_id);
        const correspondingProduct = products?.data.find(product => product.product_id === tx.product_id);
        return {
            ...tx,
            amountSold: tx.price_amount,
            product: correspondingProduct || null,
            amountBought: correspondingBought ? correspondingBought.price_amount : 0,
            dateBought: correspondingBought ? new Date(correspondingBought.transaction_timestamp).toLocaleDateString() : 'N/A',
            dateSold: new Date(tx.transaction_timestamp).toLocaleDateString(),
            employee: tx.user.name || 'Unknown', // sold employee name
        };
    }) || [];

    // inventory transactions don't have a corresponding sell transaction
    const inventory: TransactionCycle[] = transactions?.filter(transaction => transaction.transaction_type === "buy" && !cycleTransactions.some(sellTx => sellTx.buy_transaction_id === transaction.id)).map(tx => ({
        ...tx,
        amountBought: tx.price_amount,
        amountSold: null,
        product: products?.data.find(product => product.product_id === tx.product_id) || null,
        dateBought: new Date(tx.transaction_timestamp).toLocaleDateString(),
        dateSold: null,
        employee: tx.user.name || 'Unknown', // bought employee name
    })) || [];

    const mockTransactions = [...cycleTransactions, ...inventory];

    // find only the transactions that are within the selected time frame
    const cycleTransactionsInTimeFrame = cycleTransactions.filter(transaction => {
        const transactionDate = new Date(transaction.transaction_timestamp);
        const now = new Date();
        switch (timeFrame) {
            case '1Y':
                return transactionDate >= new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
            case '6M':
                return transactionDate >= new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
            case '1M':
                return transactionDate >= new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
            case '5D':
                return transactionDate >= new Date(now.getFullYear(), now.getMonth(), now.getDate() - 5);
            case '1D':
                return transactionDate >= new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
            default:
                return true;
        }
    });
    const inventoryInTimeFrame = inventory.filter(transaction => {
        const transactionDate = new Date(transaction.transaction_timestamp);
        const now = new Date();
        switch (timeFrame) {
            case '1Y':
                return transactionDate >= new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
            case '6M':
                return transactionDate >= new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
            case '1M':
                return transactionDate >= new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
            case '5D':
                return transactionDate >= new Date(now.getFullYear(), now.getMonth(), now.getDate() - 5);
            case '1D':
                return transactionDate >= new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
            default:
                return true;
        }
    });
    const transactionsInTimeFrame = [...cycleTransactionsInTimeFrame, ...inventoryInTimeFrame];

    return (
        <div className="bg-neutral-100 min-h-screen">
            <div className="mx-auto px-10 py-6">
                {/* Time Frame Selector */}
                <div className="mb-6 flex items-center justify-between">
                    <TimeFrameSelector timeFrame={timeFrame} setTimeFrame={setTimeFrame} />
                    <PieGroupSelector pieGroupCategory={pieGroupCategory} setPieGroupCategory={setPieGroupCategory} />
                </div>

                {/* Pie Charts Section */}
                <div className="grid grid-cols-2 gap-6 mb-6">
                    <PieChart
                        data={
                            // generate data based on cycleTransactions
                            // where you calculate the total profit for each category
                            cycleTransactionsInTimeFrame.reduce((acc, transaction) => {
                                const category = pieGroupCategory === 'brand' ? transaction.product?.brand : transaction.product?.category;
                                if (!category) return acc; // Skip if no category or brands
                                const existing = acc.find(item => item.label === category);
                                if (existing) {
                                    existing.value += transaction.amountSold || 0; // Increment profit for the category
                                } else {
                                    acc.push({ label: category, value: transaction.amountSold || 0 }); // Add new category
                                }
                                return acc;
                            }, [] as { label: string; value: number }[])

                        }
                        title={"Profit"}
                        subtext={"USD"}
                    />
                    <PieChart
                        data={
                            inventoryInTimeFrame.reduce((acc, transaction) => {
                                const category = pieGroupCategory === 'brand' ? transaction.product?.brand : transaction.product?.category;
                                if (!category) return acc; // Skip if no category or brand
                                // const category = transaction[pieGroupCategory];
                                const existing = acc.find(item => item.label === category);
                                if (existing) {
                                    existing.value += 1; // Increment count for the category
                                } else {
                                    acc.push({ label: category, value: 1 }); // Add new category
                                }
                                return acc;
                            }, [] as { label: string; value: number }[])
                        }
                        colors={[
                            '#1E40AF', // blue-800
                            '#3B82F6', // blue-600
                            '#60A5FA', // blue-500
                            '#93C5FD', // sky-400
                            '#BFDBFE'  // sky-300
                        ]}
                    />
                </div>

                {/* Stats Section and Graph */}
                <div className="mb-6 flex gap-8 items-center">
                    <Stats cycleTransactions={cycleTransactionsInTimeFrame} allTransactions={transactionsInTimeFrame} />
                    <div className="flex-1 h-[703.875px]">
                        <ProfitGraph transactions={cycleTransactionsInTimeFrame} />
                    </div>
                </div>

                <FullTransactionsTable transactions={transactionsInTimeFrame} />

            </div>
        </div>
    );
};

export default TransactionsDashboard;