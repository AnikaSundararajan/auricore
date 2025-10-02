import AsyncSelect from "react-select/async";
import type { configItem } from "./RecordTransactionForm";
import FormInput from "./UI/FormInput";
import Label from "./UI/FormInputLabel";
import PriceInput from "./UI/PriceInput";
import Toggle, { type Option } from "./UI/Toggle";
import Select from "react-select"

function FieldRenderer({ name, config, value, onChange }: {
    name: string,
    config: configItem,
    value: any,
    onChange: (name: string, value: any) => void
}) {
    const handleChange = (newValue: any) => {
        onChange(name, newValue) // Calls back to parent's handleFieldChange
    }
    let field = null;
    switch (config.type) {
        case 'toggle':
            field = <ToggleField value={value} handleChange={handleChange} config={config} />
            break;
        case 'number':
            field = <NumberField value={value || ""} onChange={handleChange} />
            break;
        case 'search':
            field = <SearchField value={value || ""} onChange={handleChange} />
            break;
        case "select":
            field = <SelectField value={value} onChange={handleChange} options={config.options || []} />
            break;
        case "textarea":
            field = <FormInput tall={true} value={value || ""} setValue={(text) => handleChange(text)} placeholder={config.placeholder} />
            break;
        case "text":
            field = <FormInput value={value || ""} setValue={(text: string) => handleChange(text)} placeholder={config.placeholder} />
            break;
        case "datetime":
            field = <DateField value={value} handleChange={handleChange} />
            break;
        // case "async-select":
        //     field = <AsyncSelect
        //         cacheOptions
        //         defaultOptions
        //         loadOptions={async (inputValue) => {
        //             const response = await fetch(`/api/products?search=${inputValue}`);
        //             const data = await response.json();
        //             return data.map((product: Product) => ({
        //                 value: product.id,
        //                 label: product.name
        //             }));
        //         }}
        //     />;
    }

    return (
        <div>
            <Label>{config.label} {config.required ? "*" : ""}</Label>
            {field}
        </div>
    )

}

export default FieldRenderer;

const ToggleField = ({ value, handleChange, config }: { value: boolean | string, handleChange: (value: string | boolean | null) => void, config: configItem }) => {
    const customOnChange = (newValue: Option | null) => {
        handleChange(newValue === null ? null : newValue?.value);
    }

    return <Toggle selected={value} onChange={customOnChange} options={config?.toggleOptions} optional={!config.required} />
}

const NumberField = ({ value, onChange }: { value: string, onChange: (value: number) => void }) => {
    return <PriceInput value={value} onChange={st => onChange(st.target.value)} />
}

const SearchField = ({ value, onChange }: { value: string, onChange: (value: string) => void }) => {
    return <FormInput value={value} setValue={(t) => onChange(t)} />
}

const SelectField = ({ value, onChange, options }: { value: string, onChange: (value: string) => void, options: string[] | Option[] }) => {
    const formattedOptions = !options[0]?.value ? options.map(option => ({
        value: option,
        label: option.charAt(0).toUpperCase() + option.slice(1) // Capitalize first letter
    })) : options;
    const selectedOption = formattedOptions.find(opt => opt.value === value);
    return (
        <Select
            className="mt-4 mb-8"
            classNamePrefix="select"
            name="category"
            options={formattedOptions}
            value={selectedOption}
            onChange={(option) => onChange(option?.value || '')}
        />
    )
}

const DateField = ({ value, handleChange }: { value: string, handleChange: (value: string) => void }) => {
    return (
        <input
            type="datetime-local"
            className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 text-neutral-900 font-light"
            value={value}
            onChange={(e) => handleChange(e.target.value)}
        />
    )
}