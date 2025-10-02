// Toggle Component

export type Option = {
    label: string;
    value: string | boolean;
}
const defaultOptions = [
    { label: "Yes", value: true },
    { label: "No", value: false }
]

const Toggle = ({ selected, onChange, className = "", options = defaultOptions, optional = false }: {
    selected: string | boolean, // this is the value of the selected option
    onChange: (v: Option | null) => void,
    className?: string,
    options?: Option[],
    optional?: boolean
}) => {
    return (
        <div className={`flex space-x-2 ${className}`}>
            <button
                type="button"
                onClick={() => onChange(options[0])}
                className={`px-6 py-2 rounded text-sm font-medium transition-colors ${selected === options[0].value
                    ? 'bg-blue-500 text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
            >
                {options[0].label}
            </button>
            <button
                type="button"
                onClick={() => onChange(options[1])}
                className={`px-6 py-2 rounded text-sm font-medium transition-colors ${selected === options[1].value
                    ? 'bg-blue-500 text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
            >
                {options[1].label}
            </button>
            {optional && (
                <button
                    type="button"
                    onClick={() => onChange(null)}
                    className={`px-6 py-2 rounded text-xs font-medium text-neutral-400 pl-10`}
                >
                    Clear
                </button>
            )}
        </div>
    );
};

export default Toggle;