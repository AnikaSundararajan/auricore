import { ArrowDownRight, ArrowUpLeft, Maximize2, Pencil } from "lucide-react"
import type { Product, Transaction } from "../../types"
import { CURRENCY_SYMBOLS } from "../../config/constants"
import { useState } from "react"
import Modal from "../UI/Modal"
import SecondaryButton from "../UI/SecondaryButton"
import RecordTransactionForm from "../RecordTransactionForm"
import { mutate } from "swr"
import Skeleton from "react-loading-skeleton"

// TODO: Add ability to delete and edit transactions
// TODO: Add the % lower or higher than the price of the product on the date?
// TODO: Add the ability to filter by date range
// TOOD: Add the ability to filter by transaction type (buy/sell)
// TODO: Add the ability to filter by condition?

const TransactionTableItem = ({ transaction, product }: { transaction: Transaction, product: Product | null }) => {
    const [isOpen, setIsOpen] = useState(false)
    const handleOpenDetails = () => {
        setIsOpen(true)
    }

    return (
        <div className="relative group flex items-center gap-8 w-full py-4 px-1 border-b border-neutral-300 text-neutral-700 text-lg hover:bg-neutral-100 transition-colors">

            <div className="flex items-center gap-4 min-w-0 flex-1">
                <span className="inline-block">{transaction.transaction_type == "buy" ? <ArrowDownRight strokeWidth={1} /> : <ArrowUpLeft strokeWidth={1} />}</span>
                <span className="inline-block">{new Date(transaction.transaction_timestamp).toLocaleDateString('en-US')}</span>
            </div>

            <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="inline-block text-black font-medium">{CURRENCY_SYMBOLS[transaction.currency]}{transaction.price_amount.toFixed(2)}</span>
                <span className="inline-block">{transaction.currency}</span>
            </div>

            <span className="inline-block truncate w-20">{transaction.condition}</span>

            {/* Additional optional attribute span */}
            {/* With commas in between */}
            <span className="inline-block min-w-0 flex-1 truncate">
                {[
                    transaction.size ? `Size: ${transaction.size}` : null,
                    transaction.color ? `Color: ${transaction.color}` : null,
                    transaction.colorway ? `Colorway: ${transaction.colorway}` : null,
                    transaction.box_papers !== null ? (transaction.box_papers ? "With box & papers" : "No box & papers") : null,
                    transaction.dust_bag !== null ? (transaction.dust_bag ? "With dust bag" : "No dust bag") : null
                ].filter(Boolean).join(", ")}
            </span>
            <span className="inline-block min-w-0 flex-1 truncate">
                {transaction.notes || ""}
            </span>

            <button
                className="absolute right-2 hover:bg-[#ededed] text-neutral-700 p-2 rounded-sm opacity-0 group-hover:opacity-100 transition"
                onClick={handleOpenDetails}
            >
                <Maximize2
                    size={16}
                    strokeWidth={1.5}
                    stroke="currentColor"
                />
            </button>

            <DetailsModal transaction={transaction} onClose={() => setIsOpen(false)} isOpen={isOpen} product={product} />

        </div>
    )
}
export default TransactionTableItem


const DetailsModal = ({ transaction, onClose, isOpen, product }: { transaction: Transaction, onClose: () => void, isOpen: boolean, product: Product | null }) => {
    const [isEditMode, setIsEditMode] = useState(false);

    const handleEditSubmit = () => {
        setIsEditMode(false);
        // mutate the swr
        mutate(`/transaction?business_id=${transaction.business_id}&product_id=${transaction.product_id}&limit=${100}`);
    }

    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            <div className="max-w-2xl mx-auto p-6">
                {
                    isEditMode ? (
                        product ? (
                            <RecordTransactionForm
                                product={product}
                                userId={transaction.user_id}
                                businessId={transaction.business_id}
                                initialData={{ ...transaction, transaction_timestamp: new Date(transaction.transaction_timestamp).toISOString().slice(0, 16) }}
                                onSubmitCallback={handleEditSubmit}
                                transactionId={transaction.id}
                            />) : (
                            <Skeleton count={2} height={48} style={{ marginBottom: '12px' }} />
                        )
                    ) : (
                        <>
                            {/* Edit button */}
                            < button
                                onClick={() => setIsEditMode(true)}
                                className="relative float-right rounded-md p-2 transition-colors text-neutral-700 hover:bg-neutral-100"
                            >
                                <Pencil
                                    size={20}
                                    strokeWidth={1}
                                    className=""
                                />
                            </button>

                            <h2 className="text-lg font-semibold mb-2">Transaction Details</h2>
                            <p><strong>Product:</strong> {product?.display_name || <Skeleton />}</p>
                            {/* display the employee name here too. */}
                            <p><strong>Type:</strong> {transaction.transaction_type}</p>
                            <p><strong>Date:</strong> {new Date(transaction.transaction_timestamp).toLocaleDateString('en-US')}</p>
                            <p><strong>Amount:</strong> {CURRENCY_SYMBOLS[transaction.currency]}{transaction.price_amount.toFixed(2)} {transaction.currency}</p>
                            <p><strong>Condition:</strong> {transaction.condition}</p>
                            <p><strong>Size:</strong> {transaction.size || "N/A"}</p>
                            <p><strong>Color:</strong> {transaction.color || "N/A"}</p>
                            <p><strong>Colorway:</strong> {transaction.colorway || "N/A"}</p>
                            <p><strong>Box & Papers:</strong> {transaction.box_papers !== null ? (transaction.box_papers ? "Yes" : "No") : "N/A"}</p>
                            <p><strong>Dust Bag:</strong> {transaction.dust_bag !== null ? (transaction.dust_bag ? "Yes" : "No") : "N/A"}</p>
                            <p><strong>Notes:</strong> {transaction.notes || "No notes provided."}</p>

                            <div className="mt-8">
                                <SecondaryButton onClick={onClose}>
                                    <span >Close</span>
                                </SecondaryButton>
                            </div>
                        </>
                    )}
            </div>
        </Modal >
    )
}
