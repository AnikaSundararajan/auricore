// this component is for displaying the transactions *per product* on the product pagea

import TransactionGraph from "./TransactionGraph"
import { useFetch } from "../../utils/fetcher"
import type { Product, Transaction } from "../../types"
import Skeleton from "react-loading-skeleton"
import { AddButtonNeutral } from "../UI/AddButton"
import TransactionTable from "./TransactionTable"
import TransactionSummary from "./TransactionSummary"
import { useEffect, useState } from "react"
import Modal from "../UI/Modal"
import RecordTransactionForm from "../RecordTransactionForm"
import type { ChartData } from "../../types/utils"
import { getUser } from "../../services/api"
import { AuthContext } from "../../App"
import React from "react"
import PrimaryButton from "../UI/PrimaryButton"
import { useNavigate } from "react-router-dom"

const TransactionDisplay = ({ productPriceHistoryData, product, displayPrice }: { productPriceHistoryData: ChartData, product: Product | null, displayPrice: number | undefined }) => {
    const { user } = React.useContext(AuthContext);
    // Get the logged-in user's ID from session/auth context
    const userId = user?.uid
    const isLoggedIn = user !== null;

    const [businessId, setBusinessId] = useState<string>("")
    const [userLoading, setUserLoading] = useState(true)
    const [userError, setUserError] = useState<string | null>(null)

    // Fetch user data to get business_id using the getUser function
    useEffect(() => {
        const fetchUserData = async () => {
            if (!userId) {
                setUserError("No user ID available")
                setUserLoading(false)
                return
            }

            try {
                setUserLoading(true)
                const userData = await getUser(userId)
                setBusinessId(userData.business_id)
                setUserError(null)
            } catch (error) {
                setUserError("Failed to load user data")
                console.error("Error fetching user data:", error)
            } finally {
                setUserLoading(false)
            }
        }

        fetchUserData()
    }, [userId])

    // Fetch transaction data for the product using the businessId and productId.
    // Only fetch if we have a businessId
    const { data, error, isLoading, mutate: boundMutate } = useFetch<Transaction[]>(
        businessId ? `/transaction?business_id=${businessId}&product_id=${product?.product_id}&limit=${100}` : "",
        {
            revalidateOnFocus: false,
            refreshInterval: 60000, // Refresh every minute
        }
    )
    if (error) {
        console.error("Error fetching transaction data:", error);
    }
    const noTransactions = error && error.status === 404;

    // Function to refresh the transaction data after a new transaction is recorded
    const refreshTransactionData = () => {
        boundMutate();
    }

    // sort by date from oldest to newest
    const sortedData = data?.sort((a, b) => new Date(a.transaction_timestamp).getTime() - new Date(b.transaction_timestamp).getTime()) || [];

    const buyTransactionData = sortedData.filter(transaction => transaction.transaction_type === 'buy').map(transaction => ({
        // format date to YYYY-MM-DD format
        date: new Date(transaction.transaction_timestamp).toISOString().slice(0, 10),
        value: transaction.price_amount
    })) || [];
    const sellTransactionData = sortedData?.filter(transaction => transaction.transaction_type === 'sell').map(transaction => ({
        date: new Date(transaction.transaction_timestamp).toISOString().slice(0, 10),
        value: transaction.price_amount
    })) || [];

    // Show loading state while fetching user data
    if (userLoading) {
        return (
            <div className="bg-neutral-50">
                <div className="my-36 py-36 px-6 max-w-4xl mx-auto">
                    <Skeleton count={3} height={100} style={{ marginBottom: '16px' }} />
                </div>
            </div>
        )
    }

    // Show error if user data fetch fails
    if (isLoggedIn && (userError || !businessId)) {
        return (
            <div className="bg-neutral-50">
                <div className="my-36 py-36 px-6 max-w-4xl mx-auto">
                    <div className="text-red-500 text-center mt-4">
                        {userError || "Unable to load business data. Please try again later."}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="bg-neutral-50">
            <div className="py-24 px-6 max-w-4xl mx-auto">
                <div>
                    <div className="flex items-top justify-between mb-4 mt-12">
                        <h2 className="text-3xl font-bold mb-6">Transaction History</h2>
                        {product?.product_id ? <AddTransactionButton className="float-right" product={product} businessId={businessId} refreshTransactionData={refreshTransactionData} /> : <></>}
                    </div>
                </div>

                {!isLoggedIn ? (
                    <div className="text-neutral-500 text-xl pb-12">
                        Log in to record transaction history and obtain smart insights.
                    </div>
                ) : (
                    <>
                        {isLoading ? (
                            <Skeleton count={2} height={20} style={{ marginBottom: '8px' }} />
                        ) : noTransactions ? (
                            <div className="text-neutral-500 text-xl">
                                No transactions found for this product.
                            </div>
                        ) : (
                            <div className="text-xl font-light text-neutral-600 mb-8">
                                <TransactionSummary transactions={data || []} displayPrice={displayPrice} />
                                {/* This section displays the transaction history for the product, including details such as date, price,
                            and buyer/seller information. It provides insights into the product's market activity and trends. */}
                            </div>
                        )}
                        <div className="mt-12">
                            <TransactionGraph
                                chartData={productPriceHistoryData}
                                buyTransactionData={buyTransactionData}
                                sellTransactionData={sellTransactionData}
                            />
                        </div>

                        <div className="mt-12 mb-12">
                            {
                                isLoading ? (
                                    <Skeleton count={2} height={48} style={{ marginBottom: '13px' }} />
                                ) : error ? (
                                    noTransactions ? (
                                        <></>
                                    ) : (
                                        <div className="text-red-500 text-center mt-4">
                                            Error fetching transaction data. Please try again later.
                                        </div>
                                    )) : (
                                    <TransactionTable transactions={sortedData.reverse()} product={product} />
                                )
                            }
                        </div>
                    </>
                )}
            </div>
        </div >
    )
}

export default TransactionDisplay


function AddTransactionButton({ className, product, businessId, refreshTransactionData }: {
    className?: string,
    product: Product,
    businessId: string,
    refreshTransactionData: () => void
}) {
    const [isOpen, setIsOpen] = useState(false);

    const handleAddTransaction = () => {
        setIsOpen(true);
    }

    // When we submit, close the modal and refresh the transaction data.
    // We can do this by passing a callback to the RecordTransactionForm component.
    const onSubmitCallback = () => {
        setIsOpen(false);
        refreshTransactionData();
    }

    const { user } = React.useContext(AuthContext);
    const isLoggedIn = user !== null;

    const navigate = useNavigate();

    return (
        <>
            <AddButtonNeutral className={className} onClick={handleAddTransaction} />
            {isOpen && (isLoggedIn ? (
                <Modal isOpen={isOpen} onClose={() => setIsOpen(false)}>
                    <div className="px-6 py-4">
                        <RecordTransactionForm userId={user.uid} product={product} businessId={businessId} onSubmitCallback={onSubmitCallback} />
                    </div>
                </Modal>
            ) : (
                <Modal isOpen={isOpen} onClose={() => setIsOpen(false)}>
                    <div className="px-6 py-4">
                        <div className="text-neutral-500 text-xl">
                            Please log in to add a transaction.
                        </div>
                        <PrimaryButton onClick={() => navigate('/login')} className="mt-8">
                            Log In
                        </PrimaryButton>
                    </div>
                </Modal>
            ))}
        </>
    )
}
