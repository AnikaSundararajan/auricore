import { ScanCommand } from "@aws-sdk/lib-dynamodb";
import { useEffect, useState } from "react";
import { docClient } from "./client";

export const getAllBrands = async () => {
    try {
        let allBrands = new Set<string>();
        let lastEvaluatedKey: Record<string, any> | undefined;

        do {
            const command = new ScanCommand({
                TableName: "FinalProductsTable",
                ProjectionExpression: "brand",
                ExclusiveStartKey: lastEvaluatedKey,
            });

            const result = await docClient.send(command);

            // Extract brands from this batch
            result.Items?.forEach((item) => {
                if (item.brand) {
                    // handle case sensitivity
                    allBrands.add(item.brand.toLowerCase());
                }
            });

            lastEvaluatedKey = result.LastEvaluatedKey;
        } while (lastEvaluatedKey);

        return Array.from(allBrands).sort(); // Return sorted array of unique brands
    } catch (error) {
        console.error("Error fetching brands:", error);
        throw error;
    }
};

export const useGetAllBrands = () => {
    const [brands, setBrands] = useState<string[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<Error | null>(null);

    const fetchBrands = async () => {
        setLoading(true);
        try {
            console.log("Fetching all brands...");
            const result = await getAllBrands();
            console.log("Brands fetched successfully:", result);
            setBrands(result);
        } catch (err) {
            setError(err as Error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBrands();
    }, []);

    return { brands, loading, error };
};
