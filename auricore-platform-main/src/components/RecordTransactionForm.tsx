// Submit transaction form component
// This should probably be its own page instead of part of the profile page.

import { useState } from "react"
import PrimaryButton from "./UI/PrimaryButton";
import axios from "axios";
import { API_BASE_URL, CONDITIONS } from "../config/constants";
import FieldRenderer from "./FieldRenderer";
import type { Option } from "./UI/Toggle";
import DeleteButton from "./UI/DeleteButton";
import type { Product, Transaction, TransactionWithUser } from "../types";
import { useFetch } from "../utils/fetcher";

export type configItem = {
    type: 'hidden' | 'text' | 'number' | 'select' | 'toggle' | 'textarea' | 'search' | 'datetime',
    required: boolean,
    options?: string[] | Option[], // For select type
    toggleOptions?: Option[], // For toggle types
    label: string, // Optional label for the field
    placeholder?: string, // Optional placeholder for text inputs
    default?: string | number | boolean // Optional default value for select inputs
    showOnSell?: boolean // only shows if true
    hideOnBuy?: boolean // only hides if true
}
export type configDict = { [key: string]: configItem }

// these condition/color options are going to be rendered based on the options of the product.
// for now these are placeholders.
// it can be an AsyncSelect component.


const RecordTransactionForm = ({ businessId, userId, product = null, onSubmitCallback = null, initialData = null, transactionId = null }: {
    businessId: string;
    userId: string;
    product?: Product | null; // Optional product ID; if not provided, the user can search for a product.
    onSubmitCallback?: (() => void) | null; // Optional callback function to call after successful submission
    initialData?: { [key: string]: string | number | boolean | null } | null // Optional initial data to pre-fill the form
    transactionId?: string | null // Optional transaction ID for editing an existing transaction
}) => {
    const { data: transactions, error: buyTransactionsError } = useFetch<TransactionWithUser[]>(`/transaction?business_id=${businessId}&get_users=${true}&product_id=${product?.product_id || formData?.product_id || ''}`)
    if (buyTransactionsError) {
        console.error("Error fetching buy transactions:", buyTransactionsError);
    }
    // inventory means that the transaction is a buy transaction and that there isn't a corresponding sell transaction yet. where buy_transaction_id is a reference to the buy transaction that this sell transaction corresponds to.
    const inventory = transactions?.filter(tx => tx.transaction_type === "buy" && !transactions.some(sellTx => sellTx.buy_transaction_id === tx.id)) || [];
    const formConfig = createFormConfig(inventory);

    const [formData, setFormData] = useState<{ [key: string]: string | number | boolean | null | undefined }>(() => {
        // Initialize form data with default values
        let tempInitialData: { [key: string]: string | number | boolean | null } = {};

        if (initialData) {
            tempInitialData = { ...initialData }; // Use provided initial data if available
        } else {
            Object.keys(formConfig).forEach(key => {
                const config = formConfig[key];
                tempInitialData[key] = config.default || null;
            });
        }
        if (product) {
            tempInitialData.product_id = product.product_id; // Set product_id if provided
        }
        return tempInitialData;
    })
    const handleFieldChange = (fieldName: string, value: any) => setFormData(prev => ({
        ...prev,
        [fieldName]: value
    }))
    // check if all the required fields are filled out
    const isRequiredFieldsFilled = Object.entries(formConfig).every(([key, config]) => {
        if (config.required) {
            if (config.hideOnBuy && formData.transaction_type === "buy") {
                return true; // Skip required check if field is hidden on buy
            }
            const value = formData[key];
            if (value === null) return false;
        }
        return true;
    });
    const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [isLoading, setIsLoading] = useState<boolean>(false);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        // Validate required fields
        if (!isRequiredFieldsFilled) {
            setErrors(prev => ({
                ...prev,
                requiredFields: "Please fill out all required fields."
            }));
            return;
        } else {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors.requiredFields; // Clear the required fields error if all are filled
                return newErrors;
            });
        }

        setIsLoading(true);

        if (transactionId) {
            // If transactionId is provided, update the existing transaction
            axios.put(API_BASE_URL + `/transaction/${transactionId}`, {
                ...formData,
            }, {
                headers: {
                    'Content-Type': 'application/json'
                }
            }).then(response => {
                console.log("Transaction updated successfully:", response.data);
                setSubmitSuccess(true);
                setErrors({}); // Clear any previous errors
                if (onSubmitCallback) {
                    onSubmitCallback(); // Call the callbactransactionIdk function if provided
                }
            }).catch(error => {
                console.error("Error updating transaction:", error);
                setErrors(prev => ({
                    ...prev,
                    apiResponse: "Failed to update transaction. Please try again or contact support."
                }));
            }).finally(() => {
                setIsLoading(false);
            });
            return;
        }

        axios.post(API_BASE_URL + "/transaction", {
            ...formData,
            business_id: businessId,
            user_id: userId,
        }, {
            headers: {
                'Content-Type': 'application/json'
            }
        }).then(response => {
            console.log("Transaction recorded successfully:", response.data);
            setSubmitSuccess(true);
            setErrors({}); // Clear any previous errors
            if (onSubmitCallback) {
                onSubmitCallback(); // Call the callback function if provided
            }
        }).catch(error => {
            console.error("Error recording transaction:", error);
            setErrors(prev => ({
                ...prev,
                apiResponse: "Failed to record transaction. Please try again or contact support."
            }));
        }).finally(() => {
            setIsLoading(false);
        });
    };

    const handleDeleteTransaction = async (event: React.MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        setIsLoading(true);
        axios.delete(API_BASE_URL + `/transaction/${transactionId}`, {
            headers: {
                'Content-Type': 'application/json'
            }
        }).then(response => {
            console.log("Transaction deleted successfully:", response.data);
            setSubmitSuccess(true);
            setErrors({}); // Clear any previous errors
        }).catch(error => {
            console.error("Error deleting transaction:", error);
            setErrors(prev => ({
                ...prev,
                apiResponse: "Failed to delete transaction. Please try again or contact support."
            }));
        }).finally(() => {
            setIsLoading(false);
        });
    };

    return submitSuccess ? (
        <>
            <p className="mb-4">Thank you for recording a transaction!</p>
            <p>View your transactions on your <a href="/profile#my-transactions" className="underline hover:text-theme transition-colors">profile</a>.</p>
        </>
    ) : (
        <form style={{ minHeight: "80vh" }}>
            <div className="flex flex-col gap-6">
                {Object.entries(formConfig).map(([fieldName, config]) => {
                    if (product && fieldName === 'product_id') {
                        // If productId is provided, skip the product_id field
                        return <p key={"product"}>{transactionId ? "Editing" : "Record"} a transaction for the {product.canonical_name}</p>;
                    }
                    if (formData.transaction_type === "sell" && fieldName === "buy_transaction_id") {
                        const options: Option[] = inventory?.map(tx => ({ value: tx.id, label: `Bought by ${tx.user.name} on ${new Date(tx.transaction_timestamp).toLocaleDateString()} with ${tx.condition} condition` })) || [];
                        return (
                            <FieldRenderer
                                key={fieldName}
                                name={fieldName}
                                config={{ ...config, options }} // Pass the options for the select field
                                value={formData[fieldName]}
                                onChange={(fieldN, value) => {
                                    // set other values based on the selected buy transaction
                                    const selectedTransaction = transactions?.find(tx => tx.id === value);
                                    if (selectedTransaction) {
                                        setFormData(prev => ({
                                            ...prev,
                                            buy_transaction_id: value,
                                            condition: selectedTransaction.condition,
                                            size: selectedTransaction.size,
                                            color: selectedTransaction.color,
                                            colorway: selectedTransaction.colorway,
                                            box_papers: selectedTransaction.box_papers,
                                            dust_bag: selectedTransaction.dust_bag,
                                        }));
                                    }
                                    // handleFieldChange(fieldName, value)
                                }}
                            />
                        )

                    }
                    if (fieldName !== "transaction_type" && !formData.transaction_type) return;
                    if (formData.transaction_type === "buy" && config.hideOnBuy) return null; // Skip fields not needed for buy transactions
                    else {
                        if (formData.transaction_type === "sell" && !config.showOnSell) return null; // Skip fields not needed for sell transactions
                        return (
                            <FieldRenderer
                                key={fieldName}
                                name={fieldName}
                                config={config}
                                value={formData[fieldName]}
                                onChange={handleFieldChange}
                            // error={errors[fieldName]}
                            />
                        );
                    }
                })}
            </div>

            {/* Submit button */}
            {formData.transaction_type && <div className="mt-20">
                <PrimaryButton onClick={handleSubmit} isLoading={isLoading}>
                    Submit
                </PrimaryButton>
            </div>}

            {transactionId && <DeleteButton
                onClick={handleDeleteTransaction}
                className="mt-4"
            >Delete Transaction</DeleteButton>}

            {/* Error msg */}
            <div className="text-red-500 mt-4">
                {Object.entries(errors).map(([field, error]) => (
                    <p key={field}>{error}</p>
                ))}
            </div>
        </form >
    )
}

export default RecordTransactionForm



function createFormConfig(inventoryBuyTransactions: Transaction[] | undefined): configDict {
    const formConfig: configDict = {
        // business_id: { type: 'hidden', required: true, label: "Busienss ID" }, // This will be set from the session
        product_id: { type: 'search', required: true, label: 'Product', showOnSell: true },
        transaction_type: {
            type: 'toggle', required: true, toggleOptions: [{ label: 'Buy', value: "buy" }, { label: 'Sell', value: "sell" }], label: 'Transaction type', showOnSell: true,
        },
        buy_transaction_id: {
            type: "select", required: true, options: inventoryBuyTransactions?.map(tx => tx.id) || [], label: "Corresponding inventory item", placeholder: "Select a buy transaction", hideOnBuy: true, showOnSell: true,
        },
        price_amount: { type: 'number', required: true, label: 'Price', showOnSell: true },
        currency: { type: 'select', required: true, options: ['USD', 'EUR', 'GBP'], default: 'USD', label: 'Currency', showOnSell: true },
        transaction_timestamp: { type: 'datetime', required: true, label: 'Transaction date', default: new Date().toISOString().slice(0, 16), showOnSell: true },
        notes: { type: 'textarea', required: false, label: 'Notes', showOnSell: true },
        condition: { type: 'select', required: true, options: CONDITIONS, label: 'Condition' },
        size: { type: 'text', required: false, label: 'Size' },
        color: { type: 'text', required: false, label: 'Color' },
        colorway: { type: 'text', required: false, label: 'Colorway' },
        box_papers: { type: 'toggle', required: false, label: 'Box & papers' },
        dust_bag: { type: 'toggle', required: false, label: 'Dust bag' },
    }
    return formConfig;
}