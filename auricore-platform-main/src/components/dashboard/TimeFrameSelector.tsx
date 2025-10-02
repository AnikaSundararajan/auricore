
const TimeFrameSelector = ({ timeFrame, setTimeFrame }: {
    timeFrame: Period,
    setTimeFrame: (x: Period) => void
}) => {
    return (
        <div className="flex space-x-2 bg-white p-2 rounded-lg shadow-sm w-fit">
            {PERIODS.map((period) => (
                <button
                    key={period}
                    onClick={() => setTimeFrame(period)}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${timeFrame === period
                        ? 'bg-blue-500 text-white'
                        : 'text-neutral-600 hover:bg-neutral-100'
                        }`}
                >
                    {period}
                </button>
            ))}
        </div>
    )
}
export default TimeFrameSelector
export const PERIODS: Period[] = ['All', '1Y', '6M', '1M', '5D', '1D'];
export type Period = 'All' | '1Y' | '6M' | '1M' | '5D' | '1D';
