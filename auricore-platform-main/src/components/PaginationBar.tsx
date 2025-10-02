const PaginationBar = ({ currentPage, totalPages, setPage }: { currentPage: number, totalPages: number, setPage: (page: number) => void }) => {
    // if more than 5 pages, show
    // 1, ... currentPage - 2, currentPage - 1, currentPage, currentPage + 1, currentPage + 2, ..., totalPages

    const pages = [];
    if (totalPages <= 7) {
        for (let i = 1; i <= totalPages; i++) {
            pages.push(i);
        }
    } else {
        if (currentPage <= 4) {
            for (let i = 1; i <= 4; i++) {
                pages.push(i);
            }
        } else {
            pages.push(1);
            pages.push('...');
            if (currentPage === 5) {
                pages.push(3);
                pages.push(4);
            } else if (currentPage === 6) {
                pages.push(4);
            }
        }

        // if we are within last 4 pages, show all last 4 pages
        if (currentPage > totalPages - 4) {
            if (currentPage === totalPages - 3) {
                pages.push(totalPages - 5);
            }
            for (let i = totalPages - 4; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            for (let i = Math.max(5, currentPage - 2); i <= Math.min(totalPages - 1, currentPage + 2); i++) {
                pages.push(i);
            }
            pages.push('...');
            pages.push(totalPages);
        }
    }

    return (
        <div className="flex justify-center items-center gap-8">
            {pages.map((page, index) => typeof page === 'number' ? (
                <PageNumber key={page} onClick={() => setPage(page)} isSelected={page === currentPage}>
                    {page}
                </PageNumber>
            ) : (
                <span key={"..." + index}>{page}</span>
            ))}
        </div>
    )
}
export default PaginationBar


const PageNumber = ({ children, onClick, isSelected }: { children: React.ReactNode, onClick: (page: number) => void, isSelected: boolean }) => {
    return (
        <button className={`block cursor-pointer p-2 w-12 rounded-md border transition-colors text ${isSelected ? 'bg-neutral-500 text-white font-normal border-neutral-500' : 'border-transparent hover:border-neutral-500'}`} onClick={() => onClick(children as number)}>
            {children}
        </button>
    )
}