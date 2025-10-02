import { CONDITION_COLORS, type Condition } from "../../config/constants"
import type { FullProduct } from "../../types"

const ConditionPrices = ({ product }: {
    product: FullProduct | null
}) => {
    const conditions: { id: Condition, label: string, price: number | undefined }[] = [
        { id: 'new', label: 'New', price: product?.new_price },
        { id: 'like new', label: 'Like New', price: product?.like_new_price },
        { id: 'excellent', label: 'Excellent', price: product?.excellent_price },
        { id: 'good', label: 'Good', price: product?.good_price },
        { id: 'fair', label: 'Fair', price: product?.fair_price }
    ]
    return product ? (
        <div className="flex flex-col gap-8">
            {/* only display the ones we have data for. those without data is -1 */}
            {conditions.map(condition => condition.price !== -1 ? (
                <div key={condition.id}>
                    <p className="mb-2">
                        <span className={`uppercase font-medium text-sm py-1 px-2 rounded-lg ${CONDITION_COLORS[condition.id]}`}>
                            {condition.label}
                        </span>
                    </p>
                    <p className="text-3xl">{`$${condition.price!.toFixed(2)}`}</p>
                </div>
            ) : null)}
        </div>
    ) : null
}
export default ConditionPrices