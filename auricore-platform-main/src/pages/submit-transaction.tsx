import React, { useState, useEffect } from "react"
import Navbar from "../components/Navbar"
import RecordTransactionForm from "../components/RecordTransactionForm"
import { getUser } from "../services/api"
import { AuthContext } from "../App"

const Transaction = () => {
    const { user } = React.useContext(AuthContext);

    // Redirect or show access denied if user isn't logged in
    if (!user) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-800 mb-4">Access Denied</h1>
                    <p className="text-gray-600">You must be logged in to access this page.</p>
                </div>
            </div>
        )
    }

    const userId = user.uid
    const [businessId, setBusinessId] = useState<string>("")

    // Fetch user data to get business_id using the getUser function
    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const userData = await getUser(userId)
                setBusinessId(userData.business_id)
            } catch (error) {
                console.error("Error fetching user data:", error)
            }
        }

        fetchUserData()
    }, [userId])

    return (
        <>
            <Navbar />
            <div className="mt-12 px-4 max-w-4xl mx-auto pb-24">
                <RecordTransactionForm businessId={businessId} userId={userId} />
            </div>
        </>
    )
}

export default Transaction