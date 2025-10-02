import { useImageWhitespaceDetection } from "../../hooks/useWhitespaceDetection";
import type { Product } from "../../types";

const ProductImage = ({
    product,
    height = '384px', // Fixed height (equivalent to h-96)
    factor = 2 / 3, // Factor to adjust cropping based on whitespace percentage
    constant = 0,
    className = ''
}: { product: Product | null, height?: string, factor?: number, constant?: number, className?: string }) => {
    const { hasSignificantWhitespace, whitespacePercentage, isLoading: whitespaceLoading, bottomWhitespacePercentage } = useImageWhitespaceDetection(product?.main_image_url);

    // Calculate container and image styles for cropping based on whitespace
    const getContainerStyles = () => {
        if (whitespaceLoading || !product?.main_image_url) {
            return {}; // Default while loading
        }

        if (hasSignificantWhitespace) {
            return {
                height: height,
                overflow: 'hidden'
            };
        }

        return {}; // Default styling
    };

    const getImageStyles = () => {
        if (whitespaceLoading || !product?.main_image_url) {
            return {}; // Default while loading
        }

        if (hasSignificantWhitespace) {
            // Move image up to crop from the top
            const cropPercentage = (whitespacePercentage - bottomWhitespacePercentage) * factor + constant; // Cap at 50% to avoid over-cropping

            return {
                transform: `translateY(-${cropPercentage}%)`, // Move image up to crop top whitespace
                height: 'auto' // Maintain aspect ratio
            };
        }

        return {}; // Default styling
    };

    return (


        <div
            style={getContainerStyles()}
            className={"flex items-center " + className}
        >
            <img
                className='w-96 mx-auto rounded-lg'
                src={product?.main_image_url}
                alt={product?.canonical_name || 'Product image'}
                style={getImageStyles()}
            />
        </div>
    )
}
export default ProductImage