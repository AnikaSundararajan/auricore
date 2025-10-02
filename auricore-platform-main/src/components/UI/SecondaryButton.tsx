import type { MouseEventHandler, ReactNode } from "react"

const SecondaryButton = ({ children, onClick }: { children: ReactNode, onClick: MouseEventHandler<HTMLButtonElement> }) => {
    return (
        <button
            onClick={onClick}
            className="py-2 sm:py-3 px-4 sm:px-6 font-medium rounded-lg transition-all duration-300 flex items-center justify-center text-sm sm:text-base bg-transparent hover:bg-blue-50 text-blue-600 border border-blue-200 hover:border-blue-300 "
        >{children}</button>
    )
}

export default SecondaryButton




