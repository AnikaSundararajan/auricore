// This component will display the advanced pricing filter form, send data to API for processing, and display the results.
// This could either be a popup in the product page or a separate page.
import { useState } from 'react';
import SecondaryButton from '../UI/SecondaryButton';
import Toggle from '../UI/Toggle';
import AsyncSelect from '../UI/AsyncSelect';

// Mock API data
const mockConditions = [
    { id: 1, name: 'Brand New', value: 'brand_new' },
    { id: 2, name: 'Like New', value: 'like_new' },
    { id: 3, name: 'Very Good', value: 'very_good' },
    { id: 4, name: 'Good', value: 'good' },
    { id: 5, name: 'Fair', value: 'fair' },
    { id: 6, name: 'Poor', value: 'poor' }
];

const mockSizes = [
    { id: 1, name: 'Small', value: 'small' },
    { id: 2, name: 'Medium', value: 'medium' },
    { id: 3, name: 'Large', value: 'large' },
    { id: 4, name: 'Extra Large', value: 'xl' },
    { id: 5, name: 'One Size', value: 'one_size' }
];

const mockColorways = [
    { id: 1, name: 'Black/White', value: 'black_white' },
    { id: 2, name: 'Navy/Red', value: 'navy_red' },
    { id: 3, name: 'Gray/Blue', value: 'gray_blue' },
    { id: 4, name: 'Brown/Tan', value: 'brown_tan' },
    { id: 5, name: 'Multi-Color', value: 'multi_color' }
];

const mockColors = [
    { id: 1, name: 'Black', value: 'black' },
    { id: 2, name: 'White', value: 'white' },
    { id: 3, name: 'Red', value: 'red' },
    { id: 4, name: 'Blue', value: 'blue' },
    { id: 5, name: 'Green', value: 'green' },
    { id: 6, name: 'Yellow', value: 'yellow' },
    { id: 7, name: 'Gray', value: 'gray' },
    { id: 8, name: 'Brown', value: 'brown' }
];

// Simulate API delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const fetchConditions = async (search = '') => {
    await delay(300);
    return mockConditions.filter(item =>
        item.name.toLowerCase().includes(search.toLowerCase())
    );
};

const fetchSizes = async (search = '') => {
    await delay(200);
    return mockSizes.filter(item =>
        item.name.toLowerCase().includes(search.toLowerCase())
    );
};

const fetchColorways = async (search = '') => {
    await delay(250);
    return mockColorways.filter(item =>
        item.name.toLowerCase().includes(search.toLowerCase())
    );
};

const fetchColors = async (search = '') => {
    await delay(200);
    return mockColors.filter(item =>
        item.name.toLowerCase().includes(search.toLowerCase())
    );
};


// Main Form Component
const AdvancedPricingForm = () => {
    const [formData, setFormData] = useState({
        condition: null,
        size: null,
        colorway: null,
        color: null,
        boxPapers: null,
        dustBag: null
    });

    const handleSubmit = (e: { preventDefault: () => void; }) => {
        e.preventDefault();
        console.log('Form submitted:', formData);
        alert('Form submitted! Check console for data.');
    };

    const updateFormData = (field: string, value: boolean | ((prevState: boolean) => boolean)) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    return (
        <div className="mx-auto p-6 bg-white">
            <div className="mb-12">
                <h1 className="text-2xl font-bold text-neutral-900 mb-2">Advanced pricing</h1>
                <p className="text-neutral-600">Our estimate from insert description</p>
            </div>

            <div className="space-y-10">
                {/* Condition */}
                <div className="flex items-center">
                    <label className="w-32 text-right pr-4 text-neutral-700 font-medium">
                        condition
                    </label>
                    <AsyncSelect
                        fetchOptions={fetchConditions}
                        placeholder="Select condition..."
                        value={formData.condition}
                        onChange={(value) => updateFormData('condition', value)}
                        className="flex-1"
                    />
                </div>

                {/* Size */}
                <div className="flex items-center">
                    <label className="w-32 text-right pr-4 text-neutral-700 font-medium">
                        size
                    </label>
                    <AsyncSelect
                        fetchOptions={fetchSizes}
                        placeholder="Select size..."
                        value={formData.size}
                        onChange={(value) => updateFormData('size', value)}
                        className="flex-1"
                    />
                </div>

                {/* Colorway */}
                <div className="flex items-center">
                    <label className="w-32 text-right pr-4 text-neutral-700 font-medium">
                        colorway
                    </label>
                    <AsyncSelect
                        fetchOptions={fetchColorways}
                        placeholder="Yes"
                        value={formData.colorway}
                        onChange={(value) => updateFormData('colorway', value)}
                        className="flex-1"
                    />
                </div>

                {/* Color */}
                <div className="flex items-center">
                    <label className="w-32 text-right pr-4 text-neutral-700 font-medium">
                        color
                    </label>
                    <AsyncSelect
                        fetchOptions={fetchColors}
                        placeholder="Yes"
                        value={formData.color}
                        onChange={(value) => updateFormData('color', value)}
                        className="flex-1"
                    />
                </div>

                {/* Box Papers */}
                <div className="flex items-center">
                    <label className="w-32 text-right pr-4 text-neutral-700 font-medium">
                        box papers
                    </label>
                    <Toggle
                        selected={formData.boxPapers}
                        onChange={(value) => updateFormData('boxPapers', value)}
                        className="flex-1"
                    />
                </div>

                {/* Dust Bag */}
                <div className="flex items-center">
                    <label className="w-32 text-right pr-4 text-neutral-700 font-medium">
                        dust bag
                    </label>
                    <Toggle
                        selected={formData.dustBag}
                        onChange={(value) => updateFormData('dustBag', value)}
                        className="flex-1"
                    />
                </div>

                {/* Submit Button */}
                <div className="pt-8 flex justify-end">
                    <SecondaryButton
                        onClick={handleSubmit}
                    // type="submit"
                    >
                        <span>Get Started</span>
                        <span>→</span>
                    </SecondaryButton>
                </div>
            </div>

            {/* Debug Info */}
            {/* <div className="mt-8 p-4 bg-neutral-50 rounded-lg">
                <h3 className="font-medium text-neutral-900 mb-2">Form Data (Debug):</h3>
                <pre className="text-sm text-neutral-600 overflow-x-auto">
                    {JSON.stringify(formData, null, 2)}
                </pre>
            </div> */}
        </div>
    );
};

export default AdvancedPricingForm;