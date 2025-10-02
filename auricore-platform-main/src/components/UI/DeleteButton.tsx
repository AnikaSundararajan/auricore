import type { MouseEventHandler, ReactNode } from "react"

const DeleteButton = ({ children, onClick, className = "", item = "transaction" }: { children: ReactNode, onClick: MouseEventHandler<HTMLButtonElement>, className?: string, item?: string }) => {
    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        // Make an alert to confirm the action
        if (window.confirm(`Are you sure you want to delete this ${item}? This action cannot be undone.`)) {
            onClick(event); // Call the provided onClick handler if confirmed
        } else {
            event.preventDefault();
            event.stopPropagation(); // this prevents the window from refreshing or navigating away
        }
    };

    return (
        <button
            onClick={handleClick}
            className={`py-2 sm:py-3 px-4 sm:px-6 font-medium rounded-lg transition-all duration-300 flex items-center justify-center text-sm sm:text-base bg-transparent hover:bg-red-50 text-red-600 border border-red-200 hover:border-red-300 ${className}`}
        >{children}</button>
    )
}

export default DeleteButton




