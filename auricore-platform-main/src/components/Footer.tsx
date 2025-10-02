const Footer = ({ className, border = true }: { className?: string, border?: boolean }) => {
    return (
        <footer className={`py-16 ${border ? 'border-t border-neutral-200' : ''} ${className}`}>
            <div className="max-w-6xl mx-auto px-4 text-center">
                <div className="mb-6">
                    <div className="text-xl font-medium text-neutral-900 mb-2">Auricore</div>
                    <p className="text-neutral-600 text-sm">Smart pricing for luxury resellers</p>
                </div>
                <div className="flex flex-wrap justify-center items-center gap-6 text-sm text-neutral-500">
                    <span>© 2025 Auricore</span>
                    <a href="#" className="hover:text-neutral-900 transition-colors">Privacy Policy</a>
                    <a href="mailto:contact@auricore.com" className="hover:text-neutral-900 transition-colors">contact@auricore.com</a>
                </div>
            </div>
        </footer>
    )
}
export default Footer