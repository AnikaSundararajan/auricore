const PriceInput = ({ value, onChange }: { value: string, onChange: (arg1: any) => void }) => {
    return (
        <div className="relative mt-1">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <span className="text-neutral-700 font-light">
                    $
                </span>
            </div>
            <input
                inputMode="numeric"
                className="font-light w-full pl-7 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 text-neutral-900"
                type="text"
                value={value}
                onChange={onChange}
            />
        </div>
    )
}

export default PriceInput