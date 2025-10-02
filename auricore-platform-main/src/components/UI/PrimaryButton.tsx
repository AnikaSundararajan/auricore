import type { MouseEventHandler, ReactNode } from "react"

const PrimaryButton = ({ children, onClick, disabled = false, isLoading = false, className = "" }:
    { children: ReactNode, onClick: MouseEventHandler<HTMLButtonElement>, disabled?: boolean, isLoading?: boolean, className?: string }
) => {
    return (
        <div className="relative inline-block">
            <button
                onClick={onClick}
                disabled={disabled || isLoading}
                className={`py-2 sm:py-3 px-4 sm:px-6 font-medium rounded-lg transition-all duration-300 flex items-center justify-center text-sm sm:text-base bg-blue-600 enabled:hover:bg-blue-700 text-white shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
            ><span className={isLoading ? "invisible" : ""}>{children}</span></button>
            {isLoading && <div className="button-spinner z-10"></div>}
        </div>
    )
}

export default PrimaryButton