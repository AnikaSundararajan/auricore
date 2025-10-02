const PieGroupSelector = ({ pieGroupCategory, setPieGroupCategory }: { pieGroupCategory: "brand" | "category"; setPieGroupCategory: (value: "brand" | "category") => void; }) => {
    return (
        <div className="flex items-center space-x-2">
            <label htmlFor="pieGroupCategory" className="text-sm text-neutral-600">Group by:</label>
            <div className="relative">
                <select
                    id="pieGroupCategory"
                    value={pieGroupCategory}
                    onChange={(e) => setPieGroupCategory(e.target.value as "brand" | "category")}
                    className="py-2 pr-10 pl-3 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none bg-transparent w-full text-sm"
                >
                    <option value="brand">Brand</option>
                    <option value="category">Category</option>
                </select>
                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
                    <svg className="w-3 h-3 text-neutral-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </div>
            </div>
        </div>
    )
}
export default PieGroupSelector