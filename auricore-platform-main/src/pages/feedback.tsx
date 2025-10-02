import Navbar from "../components/Navbar"
import FeedbackForm from "../components/FeedbackForm"

const Feedback = () => {
    return (
        <>
            <Navbar />
            <div className="mt-10 px-4 max-w-4xl mx-auto">
                <FeedbackForm />
            </div>
        </>
    )
}

export default Feedback