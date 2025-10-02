import { useState } from "react";
import type { TransactionCycle } from "../../types";
import { CONDITION_COLORS, type Condition } from "../../config/constants";

const FullTransactionsTable = ({ transactions }: { transactions: TransactionCycle[] }) => {
    const [searchTerm, setSearchTerm] = useState<string>('');

    const filteredTransactions = transactions.filter(transaction =>
        transaction.product?.canonical_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        transaction.employee.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <>
            {/* Search Bar */}
            <div className="mb-6">
                <input
                    type="text"
                    placeholder="Search transactions..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full p-3 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
            </div>

            {/* Transactions Table */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="px-6 py-4 border-b border-neutral-200">
                    <h3 className="text-lg font-semibold text-neutral-900">Recent Transactions</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-neutral-200">
                        <thead className="bg-neutral-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Employee</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Product</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Date Bought</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Date Sold</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Amount Bought</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Amount Sold</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Category</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">Condition</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-neutral-200">
                            {filteredTransactions.map((transaction) => (
                                <tr key={transaction.id} className="hover:bg-neutral-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-neutral-900">{transaction.employee}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-500">
                                        <a href={`/products/${transaction.product?.slug}`} className="hover:underline">
                                            {transaction.product?.display_name}
                                        </a>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-500">{transaction.dateBought}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-500">{transaction.dateSold || 'Not sold'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-500">${transaction.amountBought}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-500">{transaction.amountSold ? `$${transaction.amountSold}` : 'Not sold'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-500">{transaction.product?.category}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <Condition c={transaction.condition} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    )
}
export default FullTransactionsTable

const Condition = ({ c }: { c: Condition }) => {
    return (
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${CONDITION_COLORS[c]}`}>
            {c}
        </span>
    )
}
