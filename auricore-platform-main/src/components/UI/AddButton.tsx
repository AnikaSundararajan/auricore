import { Plus } from "lucide-react"

const AddButton = ({ onClick, className = "" }: { onClick: () => void, className?: string }) => {
    return (
        <button
            onClick={onClick}
            className={`w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center hover:bg-blue-600 transition-colors ${className}`}
        >
            <Plus size={20} />
        </button>
    )
}
export default AddButton


export const AddButtonNeutral = ({ onClick, className = "" }: { onClick: () => void, className?: string }) => {
    return (
        <button
            onClick={onClick}
            className={`w-8 h-8 text-neutral-700 border border-neutral-700 hover:bg-neutral-700 rounded-full flex items-center justify-center hover:text-white transition-colors ${className}`}
        >
            <Plus size={20} />
        </button>
    )
}
