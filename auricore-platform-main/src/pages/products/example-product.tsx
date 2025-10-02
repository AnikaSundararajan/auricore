import { useState } from 'react';
import Navbar from '../../components/Navbar';
import Modal from '../../components/UI/Modal';
import AdvancedPricingForm from '../../components/product/AdvancedPrice';
import ProductDisplay from '../../components/product/ProductDisplay';
import TransactionDisplay from '../../components/transaction/TransactionDisplay';


const ProductPage = () => {
    const priceHistoryData = [
        { date: '2025-06-04', value: 4650 },
        { date: '2025-06-05', value: 4680 },
        { date: '2025-06-06', value: 4720 },
        { date: '2025-06-07', value: 4695 },
        { date: '2025-06-08', value: 4710 },
        { date: '2025-06-09', value: 4690 },
        { date: '2025-06-10', value: 4730 },
        { date: '2025-06-11', value: 4760 },
        { date: '2025-06-12', value: 4740 },
        { date: '2025-06-13', value: 4780 },
        { date: '2025-06-14', value: 4770 },
        { date: '2025-06-15', value: 4790 },
        { date: '2025-06-16', value: 4800 },
        { date: '2025-06-17', value: 4820 },
        { date: '2025-06-18', value: 4795 },
        { date: '2025-06-19', value: 4785 },
        { date: '2025-06-20', value: 4810 },
        { date: '2025-06-21', value: 4830 },
        { date: '2025-06-22', value: 4815 },
        { date: '2025-06-23', value: 4825 },
        { date: '2025-06-24', value: 4805 },
        { date: '2025-06-25', value: 4790 },
        { date: '2025-06-26', value: 4810 },
        { date: '2025-06-27', value: 4800 },
        { date: '2025-06-28', value: 4750 },
        { date: '2025-06-29', value: 4820 },
        { date: '2025-06-30', value: 4830 },
        { date: '2025-07-01', value: 4825 },
        { date: '2025-07-02', value: 4840 },
        { date: '2025-07-03', value: 4885 },
        { date: '2025-07-04', value: 4900 }
    ];

    return (
        <>
            <Navbar shadow={false} />

            <div className="w-full mx-auto bg-white pb-48">
                <ProductDisplay priceHistoryData={priceHistoryData} />
                <TransactionDisplay productPriceHistoryData={priceHistoryData} />
                <FooterButtons />
            </div>
        </>
    );
};

export default ProductPage;


function FooterButtons() {
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

    const openModal = () => setIsModalOpen(true);
    const closeModal = () => setIsModalOpen(false);

    return (
        <>
            <div className='max-w-3xl mx-auto px-6 mt-36 flex justify-center items-center gap-x-8'>
                <button
                    onClick={openModal}
                    className="underline hover:text-blue-600 transition-colors text-lg font-light text-neutral-500"
                >
                    Advanced Pricing
                </button>

                <button
                    onClick={openModal}
                    className="underline hover:text-blue-600 transition-colors text-lg font-light text-neutral-500"
                >
                    Price filter
                </button>

            </div>

            <Modal isOpen={isModalOpen} onClose={closeModal}>
                <AdvancedPricingForm />
            </Modal>
        </>
    );
}
