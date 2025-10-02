// Standard component for form inputs
// With styling and validation

// styles from the current auricore website form

const FormInput = ({ value, setValue, placeholder = "", tall = false }: { value: string, setValue: (arg1: string) => void, placeholder?: string, tall?: boolean }) => {
    return tall ? (
        <>
            <textarea
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 text-neutral-900 font-light"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
                rows={4}
            ></textarea>
        </>
    ) : (
        <>
            <input
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 text-neutral-900 font-light"
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
            ></input>
        </>
    )
}

export default FormInput