import Skeleton from "react-loading-skeleton"
import type { Product, Transaction } from "../../types"
import TransactionTableItem from "./TransactionTableItem"

// TODO: pagination?

const TransactionTable = ({ transactions, product }: { transactions: Transaction[], product: Product | null }) => {
    return (
        <div>
            <p className="text-sm mb-4 font-normal text-neutral-400">Your transactions with {product?.display_name || <Skeleton />}</p>
            <div className="border-b border-neutral-300"></div>
            {transactions.map((transaction: Transaction) => (
                <TransactionTableItem key={transaction.id} transaction={transaction} product={product} />
            ))}
        </div>
    )
}
export default TransactionTable