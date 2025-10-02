import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import TransactionsDashboard from "../components/dashboard/TransactionsDashboard";
import HomePage from "../components/HomePage";
import Footer from "../components/Footer";

const home = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [activeTab, setActiveTab] = useState<'home' | 'transactions'>('home');

    useEffect(() => {
        const tabParam = searchParams.get('tab');
        if (tabParam === 'transactions') {
            setActiveTab('transactions');
        } else {
            setActiveTab('home');
        }
    }, [searchParams]);

    const handleTabChange = (tab: 'home' | 'transactions') => {
        setActiveTab(tab);
        setSearchParams({ tab });
    };

    return (
        <div className="min-h-screen">
            {/* Header */}
            <header>
                <PageHeader />
            </header>

            {/* Tab Navigation */}
            <div className="max-w-7xl mx-auto px-10 py-4">
                <div className="flex justify-end">
                    <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
                        <button
                            onClick={() => handleTabChange('home')}
                            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'home'
                                ? 'bg-white text-gray-900 shadow'
                                : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            Home
                        </button>
                        <button
                            onClick={() => handleTabChange('transactions')}
                            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'transactions'
                                ? 'bg-white text-gray-900 shadow'
                                : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            Transactions Dashboard
                        </button>
                    </div>
                </div>
            </div>

            {/* Content based on active tab */}
            {activeTab === 'home' ? (
                <>
                    <HomePage />
                    <Footer className="mt-32" />
                </>
            ) : (
                <>
                    <TransactionsDashboard />
                    <Footer className="bg-neutral-100 pt-16" border={false} />
                </>
            )}
        </div>
    );
};

export default home;