// hooks/useImageWhitespaceDetection.js
import { useState, useEffect } from "react";

export const useImageWhitespaceDetection = (
    imageUrl?: string,
    threshold = 240
) => {
    const [whitespaceData, setWhitespaceData] = useState({
        whitespacePercentage: 0,
        hasSignificantWhitespace: false,
        isLoading: true,
        topWhitespacePercentage: 0,
        bottomWhitespacePercentage: 0,
    });

    useEffect(() => {
        if (!imageUrl) return;

        const detectWhitespace = async () => {
            try {
                const img = new Image();
                img.crossOrigin = "anonymous";

                await new Promise((resolve, reject) => {
                    img.onload = resolve;
                    img.onerror = reject;
                    img.src = imageUrl;
                });

                const canvas = document.createElement("canvas");
                const ctx = canvas.getContext("2d");
                if (!ctx) {
                    throw new Error("Failed to get canvas context");
                }

                canvas.width = img.naturalWidth;
                canvas.height = img.naturalHeight;

                ctx.drawImage(img, 0, 0);

                const imageData = ctx.getImageData(
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );
                const data = imageData.data;

                // Helper function to get RGB values at a specific point
                const getRGB = (x: number, y: number) => {
                    const index = (y * canvas.width + x) * 4;
                    return {
                        r: data[index],
                        g: data[index + 1],
                        b: data[index + 2],
                    };
                };

                // Helper function to check if a row is mostly white
                const isRowWhite = (y: number) => {
                    let whitePixelCount = 0;
                    const samplePoints = Math.min(10, canvas.width);
                    const sampledColors = [];

                    for (let i = 0; i < samplePoints; i++) {
                        const x = Math.floor((canvas.width * i) / samplePoints);
                        const rgb = getRGB(x, y);
                        sampledColors.push(rgb);

                        if (
                            rgb.r >= threshold &&
                            rgb.g >= threshold &&
                            rgb.b >= threshold
                        ) {
                            whitePixelCount++;
                        }
                    }

                    const isWhite = whitePixelCount >= samplePoints * 0.95;

                    // Debug logging for specific rows
                    if (
                        y === 0 ||
                        y === 10 ||
                        y === canvas.height - 1 ||
                        y === canvas.height - 11
                    ) {
                        // console.log(`Row ${y}:`, {
                        //     isWhite,
                        //     whitePixelCount,
                        //     samplePoints,
                        //     threshold,
                        //     sampledColors: sampledColors.slice(0, 3), // Show first 3 samples
                        //     averageRGB: {
                        //         r:
                        //             sampledColors.reduce(
                        //                 (sum, c) => sum + c.r,
                        //                 0
                        //             ) / sampledColors.length,
                        //         g:
                        //             sampledColors.reduce(
                        //                 (sum, c) => sum + c.g,
                        //                 0
                        //             ) / sampledColors.length,
                        //         b:
                        //             sampledColors.reduce(
                        //                 (sum, c) => sum + c.b,
                        //                 0
                        //             ) / sampledColors.length,
                        //     },
                        // });
                    }

                    return isWhite;
                };

                // Check whitespace from top
                let topWhitespaceRows = 0;
                for (let y = 0; y < canvas.height; y++) {
                    if (isRowWhite(y)) {
                        topWhitespaceRows++;
                    } else {
                        // console.log(`Top whitespace stopped at row ${y}`);
                        break;
                    }
                }

                // Check whitespace from bottom
                let bottomWhitespaceRows = 0;
                for (let y = canvas.height - 1; y >= 0; y--) {
                    if (isRowWhite(y)) {
                        bottomWhitespaceRows++;
                    } else {
                        // console.log(`Bottom whitespace stopped at row ${y}`);
                        break;
                    }
                }

                const topWhitespacePercentage =
                    (topWhitespaceRows / canvas.height) * 100;
                const bottomWhitespacePercentage =
                    (bottomWhitespaceRows / canvas.height) * 100;

                // console.log(
                //     "Image dimensions:",
                //     canvas.width,
                //     "x",
                //     canvas.height
                // );
                // console.log("Threshold:", threshold);
                // console.log("Top whitespace rows:", topWhitespaceRows);
                // console.log("Bottom whitespace rows:", bottomWhitespaceRows);
                // console.log("Top whitespace %:", topWhitespacePercentage);
                // console.log("Bottom whitespace %:", bottomWhitespacePercentage);

                // Try a more adaptive threshold
                const adaptiveThreshold = 220; // Lower threshold
                // console.log(
                //     "--- Testing with adaptive threshold:",
                //     adaptiveThreshold,
                //     "---"
                // );

                // Test a few rows from top and bottom with lower threshold
                const testRows = [
                    0,
                    10,
                    20,
                    canvas.height - 21,
                    canvas.height - 11,
                    canvas.height - 1,
                ];
                testRows.forEach((y) => {
                    let whiteCount = 0;
                    const samplePoints = 10;
                    const colors = [];

                    for (let i = 0; i < samplePoints; i++) {
                        const x = Math.floor((canvas.width * i) / samplePoints);
                        const rgb = getRGB(x, y);
                        colors.push(rgb);

                        if (
                            rgb.r >= adaptiveThreshold &&
                            rgb.g >= adaptiveThreshold &&
                            rgb.b >= adaptiveThreshold
                        ) {
                            whiteCount++;
                        }
                    }

                    // console.log(`Row ${y} (adaptive):`, {
                    //     whiteCount,
                    //     isWhite: whiteCount >= samplePoints * 0.8,
                    //     avgColor: {
                    //         r:
                    //             colors.reduce((sum, c) => sum + c.r, 0) /
                    //             colors.length,
                    //         g:
                    //             colors.reduce((sum, c) => sum + c.g, 0) /
                    //             colors.length,
                    //         b:
                    //             colors.reduce((sum, c) => sum + c.b, 0) /
                    //             colors.length,
                    //     },
                    // });
                });

                const hasSignificantWhitespace =
                    topWhitespacePercentage > 20 &&
                    topWhitespacePercentage - bottomWhitespacePercentage > 10;
                // console.log(
                //     "Has significant whitespace:",
                //     hasSignificantWhitespace
                // );

                setWhitespaceData({
                    whitespacePercentage: topWhitespacePercentage,
                    hasSignificantWhitespace,
                    isLoading: false,
                    topWhitespacePercentage,
                    bottomWhitespacePercentage,
                });
            } catch (error) {
                console.error("Error detecting whitespace:", error);
                setWhitespaceData({
                    whitespacePercentage: 0,
                    hasSignificantWhitespace: false,
                    isLoading: false,
                    topWhitespacePercentage: 0,
                    bottomWhitespacePercentage: 0,
                });
            }
        };

        detectWhitespace();
    }, [imageUrl, threshold]);

    return whitespaceData;
};
