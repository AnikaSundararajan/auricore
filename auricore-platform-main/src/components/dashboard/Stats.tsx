import type { TransactionCycle } from "../../types";

const Stats = ({ cycleTransactions, allTransactions }: { cycleTransactions: TransactionCycle[], allTransactions: TransactionCycle[] }) => {
    return (
        <div className="w-72 flex flex-col gap-4">
            {/* Stats - 5 squares */}
            <StatsSquare title="Total Profit" value={
                // profit is the total amount sold minus the total amount bought
                (cycleTransactions.reduce((acc, transaction) => acc + (transaction.amountSold || 0), 0) - cycleTransactions.reduce((acc, transaction) => acc + (transaction.amountBought || 0), 0)).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
            } />
            <StatsSquare title="Total Cycles completed" value={cycleTransactions.length} />
            <StatsSquare title="Average Profit Per Sale" value={
                (cycleTransactions.reduce((acc, transaction) => acc + (transaction.amountSold || 0), 0) / cycleTransactions.length || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
            } />
            <StatsSquare title="Highest Transaction" value={
                Math.max(...cycleTransactions.map(tx => tx.amountSold || 0)).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
            } />
            {/* Add revenue and total cost/purchases */}
            <StatsSquare title="Total Revenue" value={
                cycleTransactions.reduce((acc, transaction) => acc + (transaction.amountSold || 0), 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
            } />
            <StatsSquare title="Total Purchases" value={
                allTransactions.reduce((acc, transaction) => acc + transaction.amountBought, 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
            } />

        </div>
    )
}
export default Stats




const StatsSquare = ({ title, value }: { title: string; value: string | number }) => (
    <div className="bg-white p-6 rounded-lg">
        <h3 className="text-sm opacity-90">{title}</h3>
        <p className="text-3xl font-medium">{value}</p>
    </div>
);