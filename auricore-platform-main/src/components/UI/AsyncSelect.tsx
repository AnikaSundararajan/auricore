import { Check, ChevronDown } from "lucide-react";
import { useEffect, useState, useRef } from "react";

type Option = { id: string; name: string };

// Reusable Select Component when the options are fetched asynchronously
const AsyncSelect = ({
    fetchOptions,
    placeholder,
    value,
    onChange,
    disabled = false,
    className = ""
}: {
    fetchOptions: (query: string) => Promise<Option[]>;
    placeholder?: string;
    value?: Option;
    onChange: (option: Option) => void;
    disabled?: boolean;
    className?: string;
}) => {
    const [query, setQuery] = useState<string>('');
    const [options, setOptions] = useState<Option[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [isOpen, setIsOpen] = useState<boolean>(false);

    const selectRef = useRef<HTMLDivElement>(null);

    // Handle click outside to close dropdown
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);


    // Fetch options on mount and when query changes
    useEffect(() => {
        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const results = await fetchOptions(query);
                setOptions(results);
            } catch (error) {
                console.error('Failed to fetch options:', error);
                setOptions([]);
            } finally {
                setLoading(false);
            }
        }, 200);

        return () => clearTimeout(timer);
    }, [query, fetchOptions]);

    const handleSelect = (option: Option) => {
        onChange(option);
        setIsOpen(false);
        setQuery('');
    };

    const handleInputChange = (newQuery: string) => {
        setQuery(newQuery);
        if (!isOpen) setIsOpen(true);
    };

    const displayValue = value ? value.name : '';

    return (
        <div className={`relative ${className}`} ref={selectRef}>
            <div className="relative">
                <input
                    type="text"
                    className="w-full h-12 px-4 pr-10 border border-gray-300 rounded bg-white text-neutral-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder={displayValue || placeholder}
                    value={query}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onFocus={() => setIsOpen(true)}
                    disabled={disabled}
                />
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3"
                    disabled={disabled}
                >
                    <ChevronDown className="h-5 w-5 text-neutral-400" />
                </button>
            </div>

            {isOpen && (
                <div className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded bg-white border border-gray-300 shadow-lg">
                    {loading ? (
                        <div className="px-4 py-3 text-neutral-500">Loading...</div>
                    ) : options.length === 0 ? (
                        <div className="px-4 py-3 text-neutral-500">No results found</div>
                    ) : (
                        options.map((option) => (
                            <div
                                key={option.id}
                                className={`relative cursor-pointer select-none py-3 pl-4 pr-9 hover:bg-neutral-50 ${value?.id === option.id ? 'bg-blue-50 text-blue-900' : 'text-neutral-900'
                                    }`}
                                onClick={() => handleSelect(option)}
                            >
                                <span className="block truncate">{option.name}</span>
                                {value?.id === option.id && (
                                    <span className="absolute inset-y-0 right-0 flex items-center pr-4">
                                        <Check className="h-5 w-5 text-blue-600" />
                                    </span>
                                )}
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};


export default AsyncSelect;