// This component is for the productpage main display, which includes the product image, title, description, and metrics.

import { useEffect, useRef, useState } from 'react';
import MetricsArc from './MetricsArc';
import { getPriceOfProduct, type ChartData } from '../../types/utils';
import type { FullProduct, Product } from '../../types';
import Skeleton from 'react-loading-skeleton';
import ProductImage from './ProductImage';
import PriceHistoryScatter from './PriceHistoryScatter';
import ConditionPrices from './ConditionPrices';


const ProductDisplay = ({ priceHistoryData, product }: { priceHistoryData: ChartData, product: FullProduct | null }) => {
    const containerRef = useRef(null);
    const [dimensions, setDimensions] = useState<{ width: number, height: number }>({ width: 0, height: 0 });
    const { displayPrice, displayPriceName } = product ? getPriceOfProduct(product) : { displayPrice: undefined, displayPriceName: '' };

    // Placeholder for before the actual data is loaded.
    // TODO: color shouldn't be here, but done automatically by the MetricsArc component.
    const colors = ["#2563eb", "#3b82f6", "#60a5fa", "#93c5fd", "#bfdbfe"];
    // const priceData = [
    //     { id: 'new', label: 'New price', value: product?.new_price ? "$" + (product.new_price).toFixed(2) : <Skeleton width={100} />, color: colors[0] },
    //     { id: 'like new', label: 'Like new price', value: product?.like_new_price ? "$" + (product.like_new_price).toFixed(2) : <Skeleton width={100} />, color: colors[1] },
    //     { id: 'excellent', label: 'Excellent price', value: product?.excellent_price ? "$" + (product.excellent_price).toFixed(2) : <Skeleton width={100} />, color: colors[2] },
    //     { id: 'good', label: 'Good price', value: product?.good_price ? "$" + (product.good_price).toFixed(2) : <Skeleton width={100} />, color: colors[3] },
    //     { id: 'fair', label: 'Fair price', value: product?.fair_price ? "$" + (product.fair_price).toFixed(2) : <Skeleton width={100} />, color: colors[4] },
    // ];

    const metricsData = [
        { id: 'price', label: displayPriceName, value: '$' + (displayPrice?.toFixed(2) || 'N/A'), color: '#2563eb' },
        { id: 'liquidity', label: 'Liquidity', value: '13.5%', color: '#3b82f6' },
        { id: 'risk', label: 'Risk Score', value: '19/100', color: '#60a5fa' },
        { id: 'volatility', label: 'Market Volatility', value: '35.3%', color: '#93c5fd' }
    ];


    // 1. Responsive dimensions
    useEffect(() => {
        const resizeObserver = new ResizeObserver(entries => {
            for (let entry of entries) {
                const { width } = entry.contentRect;
                setDimensions(prev => ({ ...prev, width }));
            }
        });

        if (containerRef.current) {
            resizeObserver.observe(containerRef.current);
        }

        return () => resizeObserver.disconnect();
    }, []);

    return (
        <div className='w-full mx-auto px-6 bg-white'>
            <div className="text-center mb-8" ref={containerRef}>
                <h1 className="text-3xl font-bold tracking-[0.15em] uppercase mt-36 mb-24 text-neutral-800">
                    {product?.display_name || <Skeleton width={400} />}
                </h1>

                <ProductImage product={product} />

                <p className="font-light mb-16 mt-12 text-lg max-w-96 text-center mx-auto">
                    {/* @ts-ignore */}
                    The {product?.display_name} is a {product?.gender} {category(product?.category)}{product?.colorway && ` of the ${product.colorway.toLowerCase()} variety`}.
                </p>

                <MetricsArc width={dimensions.width} metricsData={metricsData} />
            </div>

            <div className="max-w-4xl px-8 mx-auto -mt-24 flex gap-20 items-center justify-center">
                <div>
                    <ConditionPrices product={product} />
                </div>
                <PriceHistoryScatter chartData={priceHistoryData} />
            </div>
        </div>
    )
}

export default ProductDisplay;

const category = (category: string | undefined) => {
    if (!category) return '';
    const categoryMap: Record<string, string> = {
        'sneakers': 'sneaker',
        'bags': 'bag',
        'accessories': 'accessory',
        'electronics': 'electronic',
        'collectibles': 'collectible'
    };
    return categoryMap[category] || category;
}

export function extendScatterDataByTwoDays(data: ChartData): ChartData {
    if (!data || data.length === 0) {
        console.log('No data provided');
        return data;
    }

    // Group data by date to understand the structure
    const dataByDate = {};
    data.forEach(point => {
        if (!dataByDate[point.date]) {
            dataByDate[point.date] = [];
        }
        dataByDate[point.date].push(point);
    });

    const dates = Object.keys(dataByDate).sort((a, b) => new Date(b) - new Date(a)); // newest first
    const extendedData = [...data];

    // Get the last two dates for pattern analysis
    const mostRecentDate = dates[0];
    const secondMostRecentDate = dates[1];

    const mostRecentPoints = dataByDate[mostRecentDate];
    const secondMostRecentPoints = dataByDate[secondMostRecentDate] || mostRecentPoints;

    // Calculate new dates (going forward in time)
    const baseDate = new Date(mostRecentDate);
    const newDate1 = new Date(baseDate);
    newDate1.setDate(newDate1.getDate() + 2);
    const newDate2 = new Date(baseDate);
    newDate2.setDate(newDate2.getDate() + 4);

    const newDateString1 = newDate1.toISOString().split('T')[0];
    const newDateString2 = newDate2.toISOString().split('T')[0];

    // Calculate means for the last few dates to get a more stable trend
    const recentMeans = [];

    // Calculate means for up to 3 most recent dates for smoother trend
    for (let i = 0; i < Math.min(3, dates.length); i++) {
        const points = dataByDate[dates[i]];
        const mean = points.reduce((sum, p) => sum + p.value, 0) / points.length;
        recentMeans.push(mean);
    }

    // Use a very conservative mean trend (average of recent changes)
    let meanTrend = 0;
    if (recentMeans.length >= 2) {
        const trends = [];
        for (let i = 0; i < recentMeans.length - 1; i++) {
            trends.push(recentMeans[i] - recentMeans[i + 1]);
        }
        // Use average trend but dampen it significantly
        meanTrend = (trends.reduce((sum, t) => sum + t, 0) / trends.length) * 0.5; // 50% dampening
    }

    // Function to extrapolate a single point while preserving mean
    function extrapolatePoint(recentPoint, olderPoint, dateString, dayOffset, targetMean) {
        // Use mostly the recent point value with tiny adjustments
        const baseValue = recentPoint.value;

        // Add very small random variation that centers around the mean adjustment
        const meanAdjustment = (targetMean - recentMeans[0]) * 0.8; // 80% of needed adjustment
        const pointAdjustment = meanAdjustment + ((Math.random() - 0.5) * 0.02 * recentPoint.value); // ±1% random

        const newValue = Math.round((baseValue + pointAdjustment) * 100) / 100;

        // Handle color extrapolation
        let newColor = recentPoint.color;

        // If we have color categories, try to maintain some logic
        const colorMap = {
            'green': ['green', 'lightgreen', 'darkgreen'],
            'orange': ['orange', 'darkorange', 'gold'],
            'red': ['red', 'darkred', 'crimson'],
            'blue': ['blue', 'lightblue', 'darkblue'],
            'yellow': ['yellow', 'gold', 'orange']
        };

        // Add some color variation occasionally
        if (Math.random() < 0.1) { // 10% chance to vary color
            const baseColorFamily = Object.keys(colorMap).find(family =>
                colorMap[family].includes(recentPoint.color.toLowerCase())
            );
            if (baseColorFamily) {
                const variants = colorMap[baseColorFamily];
                newColor = variants[Math.floor(Math.random() * variants.length)];
            }
        }

        return {
            date: dateString,
            value: Math.max(0, newValue), // ensure non-negative values
            color: newColor
        };
    }

    // Generate new points for each of the two new dates
    const newPointsForDate1 = [];
    const newPointsForDate2 = [];

    // Calculate very conservative target means
    const currentMean = recentMeans[0];
    const targetMean1 = currentMean + (meanTrend * 0.7); // Further dampen the trend
    const targetMean2 = currentMean + (meanTrend * 1.2); // Very gradual progression

    // Create the same number of points as the most recent date
    for (let i = 0; i < mostRecentPoints.length; i++) {
        const recentPoint = mostRecentPoints[i];
        const olderPoint = secondMostRecentPoints[i] || secondMostRecentPoints[0];

        // Generate point for first new date
        newPointsForDate1.push(extrapolatePoint(recentPoint, olderPoint, newDateString1, 1, targetMean1));

        // Generate point for second new date (very similar to first)
        const similarPoint = { ...recentPoint };
        newPointsForDate2.push(extrapolatePoint(similarPoint, recentPoint, newDateString2, 1, targetMean2));
    }

    // Fine-tune adjustment to match target means exactly but gently
    function adjustToTargetMean(points, targetMean) {
        const currentMean = points.reduce((sum, p) => sum + p.value, 0) / points.length;
        const adjustment = targetMean - currentMean;

        // Apply adjustment proportionally based on point's distance from current mean
        return points.map(point => {
            const distanceFromMean = point.value - currentMean;
            const proportionalAdjustment = adjustment + (distanceFromMean * 0.1); // Very gentle
            return {
                ...point,
                value: Math.max(0, Math.round((point.value + proportionalAdjustment) * 100) / 100)
            };
        });
    }

    const adjustedPointsDate1 = adjustToTargetMean(newPointsForDate1, targetMean1);
    const adjustedPointsDate2 = adjustToTargetMean(newPointsForDate2, targetMean2);

    // Add new points to the beginning of the array (since data is reverse chronological)
    const result = [...adjustedPointsDate2, ...adjustedPointsDate1, ...extendedData];

    // Log mean information for verification
    console.log(`Recent means: ${recentMeans.map(m => m.toFixed(2)).join(', ')}`);
    console.log(`Dampened mean trend per day: ${meanTrend.toFixed(2)}`);
    console.log(`Target mean for ${newDateString1}: ${targetMean1.toFixed(2)}`);
    console.log(`Target mean for ${newDateString2}: ${targetMean2.toFixed(2)}`);
    console.log(`Actual change: ${(targetMean2 - currentMean).toFixed(2)} over 2 days`);

    return result;
}