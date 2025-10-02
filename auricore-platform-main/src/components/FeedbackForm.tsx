// Feedback form component
// 1. Create a form with fields for feedback message, category, ...
// 2. Send to API on submit

import { useState } from "react"
import PrimaryButton from "./UI/PrimaryButton";
import Select from "react-select";
import FormInput from "./UI/FormInput";

const FeedbackForm = () => {
    const [feedbackMessage, setFeedbackMessage] = useState<string>("");
    const [category, setCategory] = useState<string>("");
    const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        // Here you would typically send the feedback to your API
        // axios.post(...)
        console.log("Feedback submitted:", { feedbackMessage, category });
        // Reset form fields after submission
        setFeedbackMessage("");
        setCategory("");
        setSubmitSuccess(true);
    };

    const categories = [
        { value: "pricing", label: "Pricing innaccuracy" },
        { value: "search", label: "Search innaccuracy" },
        { value: "missing_product", label: "Missing product" },
        { value: "other", label: "Other" }
    ]

    return submitSuccess ? (
        <p className="font-light">Thank you for your feedback!</p>
    ) : (
        <>
            <div>
                <p className="font-bold mb-2">Submit feedback:</p>
                <FormInput
                    placeholder="E.g. pricing of Gucci Bamboo Bag is too low"
                    value={feedbackMessage}
                    setValue={setFeedbackMessage}
                    tall={true}
                ></FormInput>
                <Select
                    className="mt-4 mb-8"
                    classNamePrefix="select"
                    defaultValue={categories[0]}
                    name="category"
                    options={categories}
                />
                <PrimaryButton onClick={handleSubmit}>
                    Submit
                </PrimaryButton>
            </div>
        </>
    )
}

export default FeedbackForm