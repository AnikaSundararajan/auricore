import { GetCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { useEffect, useState } from "react";
import type { FullProduct } from "../../types";
import { docClient } from "./client";

export const getProduct = async (productId: string) => {
    if (!productId) {
        throw new Error("Product ID is required");
    }
    try {
        const command = new GetCommand({
            TableName: "FinalProductsTable",
            Key: {
                product_id: productId,
            },
        });

        const result = await docClient.send(command);
        return result.Item; // Will be undefined if not found
    } catch (error) {
        console.error("Error fetching product:", error);
        throw error;
    }
};

export const getProducts = async (
    limit: number = 30,
    lastEvaluatedKey?: Record<string, any>
) => {
    try {
        const command = new ScanCommand({
            TableName: "FinalProductsTable",
            Limit: limit,
            ExclusiveStartKey: lastEvaluatedKey,
        });

        const result = await docClient.send(command);

        return {
            items: result.Items || [],
            lastEvaluatedKey: result.LastEvaluatedKey,
            count: result.Count || 0,
        };
    } catch (error) {
        console.error("Error fetching products:", error);
        throw error;
    }
};

// make a useGetProducts hook that uses the getProducts function
export const useGetProducts = (limit: number = 30) => {
    const [products, setProducts] = useState<FullProduct[]>([]);
    const [lastEvaluatedKey, setLastEvaluatedKey] = useState<
        Record<string, any> | undefined
    >(undefined);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<Error | null>(null);

    const fetchProducts = async () => {
        setLoading(true);
        try {
            const result = await getProducts(limit, lastEvaluatedKey);
            setProducts((prev) => [
                ...prev,
                ...((result.items as FullProduct[]) ?? []),
            ]);
            setLastEvaluatedKey(result.lastEvaluatedKey);
        } catch (err) {
            setError(err as Error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    return { products, loading, error, fetchProducts };
};

// Get products with optional filtering - using the same smart approach as your Python API
export const getProductsFiltered = async (
    page: number = 1,
    limit: number = 30,
    brands?: string, // "rolex,omega,casio"
    categories?: string, // "watches,jewelry"
    genders?: string // "men,women"
) => {
    try {
        // Parse comma-separated strings into arrays
        const brandArray = brands
            ? brands
                  .split(",")
                  .map((b) => b.trim())
                  .filter((b) => b)
            : [];
        const categoryArray = categories
            ? categories
                  .split(",")
                  .map((c) => c.trim())
                  .filter((c) => c)
            : [];
        const genderArray = genders
            ? genders
                  .split(",")
                  .map((g) => g.trim())
                  .filter((g) => g)
            : [];

        // Build filter expression dynamically
        const filterExpressions: string[] = [];
        const expressionAttributeValues: Record<string, any> = {};

        // Handle multiple brands with IN operator
        if (brandArray.length > 0) {
            // For each brand, create both lowercase and sentence case versions
            brandArray.forEach((brand, index) => {
                expressionAttributeValues[`:brand${index * 2}`] = brand; // lowercase
                // title where first letter of every word is uppercase
                expressionAttributeValues[`:brand${index * 2 + 1}`] = brand
                    .split(" ")
                    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(" ");
            });

            if (brandArray.length === 1) {
                filterExpressions.push("brand IN (:brand0, :brand1)");
            } else {
                const brandConditions = brandArray
                    .map(
                        (_, index) =>
                            `:brand${index * 2}, :brand${index * 2 + 1}`
                    )
                    .join(", ");
                filterExpressions.push(`brand IN (${brandConditions})`);
            }
        }

        // Handle multiple categories
        if (categoryArray.length > 0) {
            // For each category, create both lowercase and sentence case versions
            categoryArray.forEach((category, index) => {
                expressionAttributeValues[`:category${index * 2}`] = category; // lowercase
                expressionAttributeValues[`:category${index * 2 + 1}`] =
                    category.charAt(0).toUpperCase() + category.slice(1); // sentence case
            });

            if (categoryArray.length === 1) {
                filterExpressions.push("category IN (:category0, :category1)");
            } else {
                const categoryConditions = categoryArray
                    .map(
                        (_, index) =>
                            `:category${index * 2}, :category${index * 2 + 1}`
                    )
                    .join(", ");
                filterExpressions.push(`category IN (${categoryConditions})`);
            }
        }

        // Handle multiple genders
        if (genderArray.length > 0) {
            // For each gender, create both lowercase and sentence case versions
            genderArray.forEach((gender, index) => {
                expressionAttributeValues[`:gender${index * 2}`] = gender; // lowercase
                expressionAttributeValues[`:gender${index * 2 + 1}`] =
                    gender.charAt(0).toUpperCase() + gender.slice(1); // sentence case
            });

            if (genderArray.length === 1) {
                filterExpressions.push("gender IN (:gender0, :gender1)");
            } else {
                const genderConditions = genderArray
                    .map(
                        (_, index) =>
                            `:gender${index * 2}, :gender${index * 2 + 1}`
                    )
                    .join(", ");
                filterExpressions.push(`gender IN (${genderConditions})`);
            }
        }

        // Add price filter condition - at least one of the 5 price fields should be defined and not -1
        const priceConditions = [
            "(attribute_exists(new_price) AND new_price <> :minusOne)",
            "(attribute_exists(like_new_price) AND like_new_price <> :minusOne)",
            "(attribute_exists(excellent_price) AND excellent_price <> :minusOne)",
            "(attribute_exists(good_price) AND good_price <> :minusOne)",
            "(attribute_exists(fair_price) AND fair_price <> :minusOne)",
        ];
        filterExpressions.push(`(${priceConditions.join(" OR ")})`);
        expressionAttributeValues[":minusOne"] = -1;

        // Smart pagination approach - but now we only collect valid items
        const validItems: any[] = [];
        let lastEvaluatedKey: Record<string, any> | undefined;
        let scanCount = 0;
        const maxScans = 10; // Limit scan operations to prevent timeouts
        const scanBatchSize = 1000; // Scan more items per operation

        // Calculate target items needed (we need items for pages 1 through requested page)
        const targetItems = page * limit;

        while (validItems.length < targetItems && scanCount < maxScans) {
            const scanCommand = new ScanCommand({
                TableName: "FinalProductsTable",
                Limit: scanBatchSize,
                ExclusiveStartKey: lastEvaluatedKey,
                FilterExpression: filterExpressions.join(" AND "),
                ExpressionAttributeValues: expressionAttributeValues,
            });

            const result = await docClient.send(scanCommand);
            const items = result.Items || [];

            console.log(`Scan ${scanCount + 1}: found ${items.length} items`);

            // Additional client-side validation to ensure at least one price field meets criteria
            const filteredItems = items.filter((item) => {
                const priceFields = [
                    "new_price",
                    "like_new_price",
                    "excellent_price",
                    "good_price",
                    "fair_price",
                ];
                return priceFields.some(
                    (field) =>
                        item[field] !== undefined &&
                        item[field] !== null &&
                        item[field] !== -1
                );
            });

            validItems.push(...filteredItems);
            lastEvaluatedKey = result.LastEvaluatedKey;
            scanCount++;

            // If we have enough items or no more data, break
            if (validItems.length >= targetItems || !lastEvaluatedKey) {
                break;
            }
        }

        console.log(
            `Total valid items collected: ${validItems.length} items after ${scanCount} scans`
        );

        // Now paginate the collected valid results
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const paginatedItems = validItems.slice(startIndex, endIndex);

        const totalItems = validItems.length;
        const totalPages = Math.ceil(totalItems / limit);
        const hasMoreData = !!lastEvaluatedKey;

        return {
            items: paginatedItems,
            currentPage: page,
            hasNextPage:
                page < totalPages || (page === totalPages && hasMoreData),
            hasPreviousPage: page > 1,
            isEmpty: paginatedItems.length === 0,
            totalItems,
            totalPages,
            hasMoreData,
            appliedFilters: {
                brands: brandArray,
                categories: categoryArray,
                genders: genderArray,
                priceFilter:
                    "at least one price field (new_price, like_new_price, excellent_price, good_price, fair_price) exists and != -1",
            },
        };
    } catch (error) {
        console.error("Error fetching filtered products:", error);
        throw error;
    }
};

export const useGetFilteredProducts = (
    page: number = 1,
    limit: number = 30,
    brand?: string,
    category?: string,
    gender?: string
) => {
    const [products, setProducts] = useState<FullProduct[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<Error | null>(null);
    const [pagination, setPagination] = useState<{
        currentPage: number;
        hasNextPage: boolean;
        hasPreviousPage: boolean;
        isEmpty: boolean;
        appliedFilters: Record<string, string | null>;
        totalPages: number;
        totalItems: number;
        hasMoreData: boolean;
    }>({
        currentPage: 1,
        hasNextPage: false,
        hasPreviousPage: false,
        isEmpty: false,
        appliedFilters: {},
        totalPages: 0,
        totalItems: 0,
        hasMoreData: false,
    });

    const fetchProducts = async () => {
        setLoading(true);
        try {
            const result = await getProductsFiltered(
                page,
                limit,
                brand,
                category,
                gender
            );
            setProducts(result.items);
            setPagination({
                currentPage: result.currentPage,
                hasNextPage: result.hasNextPage,
                hasPreviousPage: result.hasPreviousPage,
                isEmpty: result.isEmpty,
                appliedFilters: result.appliedFilters,
                totalPages: result.totalPages,
                totalItems: result.totalItems,
                hasMoreData: result.hasMoreData,
            });
        } catch (error) {
            setError(error as Error);
        } finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        fetchProducts();
    }, [page, limit, brand, category, gender]);
    return { products, loading, error, pagination, fetchProducts };
};
