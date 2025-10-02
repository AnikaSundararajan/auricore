import Skeleton from "react-loading-skeleton";
import type { Transaction } from "../../types"

// Potential concern: if buy items < sell items, the number of items in stock will be negative.
// This could happen if the user doesn't log all their buy transactions or only started logging them recently ?

const TransactionSummary = ({ transactions, displayPrice }: { transactions: Transaction[], displayPrice: number | undefined }) => {
    const buyTransactions = transactions.filter(transaction => transaction.transaction_type === 'buy');
    const sellTransactions = transactions.filter(transaction => transaction.transaction_type === 'sell');
    const averageBuyPrice = buyTransactions.reduce((acc, transaction) => acc + transaction.price_amount, 0) / (buyTransactions.length || 1);
    const averageSellPrice = sellTransactions.reduce((acc, transaction) => acc + transaction.price_amount, 0) / (sellTransactions.length || 1);
    const averageProfitPerItem = (averageSellPrice - averageBuyPrice).toFixed(2);
    const averagePriceInStock = displayPrice?.toFixed(2) || <Skeleton width={100} />
    const numberOfItemsInStock = buyTransactions.length - sellTransactions.length; // Assuming this is how you calculate items in stock
    // const averageRevenue = (averageSellPrice * sellTransactions.length).toFixed(2);
    //     profit per item data
    // average price of item in stock

    // average rev
    // average cost
    // number of items in stock

    return sellTransactions.length === 0 ? (
        <p className="mt-3">You currently have <Em>{numberOfItemsInStock}</Em> items in stock, each worth a price of <Em>${averagePriceInStock}</Em> on average. You bought the items for an average price of <Em>${averageBuyPrice.toFixed(2)}</Em>.</p>
    ) : buyTransactions.length === 0 ? (
        <p className="mt-3">You have sold this item <Em>{sellTransactions.length}</Em> times for an average price of <Em>${averageSellPrice.toFixed(2)}</Em>.</p>
    ) : (
        <>
            <p>In the past, you sold this item for an average price of <Em>${averageSellPrice.toFixed(2)}</Em> and bought it for an average of <Em>${averageBuyPrice.toFixed(2)}</Em>, leading to an average profit of <Em>${averageProfitPerItem}</Em> per item.</p>
            <p className="mt-3">
                You currently have <Em>{numberOfItemsInStock}</Em> items in stock{numberOfItemsInStock > 0 ? <span>, each worth a price of <Em>${averagePriceInStock}</Em> on average</span> : "."}
            </p>
        </>
    )
}

export default TransactionSummary


const Em = ({ children }: { children: React.ReactNode }) => (
    <span className="font-semibold text-lg">
        {children}
    </span>
);
