// Displays a price history graph for a product based on data that will be provided into the component.

import { useEffect, useRef } from "react";
import * as d3 from 'd3';
import type { ChartData } from "../../types/utils";

const PriceHistoryScatter = ({ chartData }: { chartData: ChartData }) => {
    // 6. Chart setup (separate and optimized)
    const chartRef = useRef(null);
    const themeColor = "#2563eb"; // Main theme color for the chart

    // sort sortedData chronologically
    const sortedData = chartData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    useEffect(() => {
        if (!sortedData || sortedData.length === 0) return; // No data to display

        const chartSvg = d3.select(chartRef.current);

        // Create persistent chart structure
        let chartGroup = chartSvg.select('.chart-group');
        if (chartGroup.empty()) {
            chartSvg.selectAll('*').remove(); // Only clear once
            chartGroup = chartSvg.append('g').attr('class', 'chart-group');

            const margin = { top: 20, right: 30, bottom: 40, left: 60 };
            const width = 600 - margin.left - margin.right;
            const height = 300 - margin.bottom - margin.top;

            const parseDate = d3.timeParse("%Y-%m-%d");
            const data = sortedData.map(d => ({
                date: parseDate(d.date),
                value: d.value,
                originalDate: d.date,
                color: d.color // Use color from data or default theme color
            }));

            const xScale = d3.scalePoint()
                .domain(data.map(d => d.date))
                .range([0, width])
                .padding(0);

            const [minValue, maxValue] = d3.extent(data, d => d.value);
            const valueRange = maxValue - minValue;

            const yScale = d3.scaleLinear()
                // 40% padding on bottom side, 10% on top side, but the scale cannot extend lower than 0
                .domain([Math.max(0, minValue - valueRange * 0.4), maxValue + valueRange * 0.1])
                .nice() // Round the domain to nice values
                .range([height, 0]);

            const g = chartGroup
                .attr("transform", `translate(${margin.left}, ${margin.top})`);

            g.append("g")
                .attr("transform", `translate(0, ${height})`)
                .call(d3.axisBottom(xScale)
                    .tickFormat(d => d3.timeFormat("%b %d")(d))
                    // I want to show three ticks evenly spaced, including the last one
                    .tickValues(xScale.domain().filter((d, i) => {
                        const totalTicks = xScale.domain().length;
                        const step = Math.ceil(totalTicks / 3);
                        return i % step === (totalTicks - 1) % step;
                    })));

            g.append("g")
                .call(d3.axisLeft(yScale)
                    .tickFormat(d => `${(d / 1000).toFixed(2)}k`));

            // Create tooltip
            const tooltip = d3.select("body").append("div")
                .attr("class", "d3-tooltip")
                .style("position", "absolute")
                // .style("visibility", "hidden")
                .style("background-color", "rgba(0, 0, 0, 0.8)")
                .style("color", "white")
                .style("padding", "8px 12px")
                .style("border-radius", "4px")
                .style("font-size", "12px")
                .style("font-weight", "500")
                .style("pointer-events", "none")
                .style("z-index", "100")
                // .style("opacity", "100")
                .style("transition", "opacity 0.2s");

            // Add all data points
            const points = g.selectAll(".data-point")
                .data(data)
                .enter()
                .append("g")
                .attr("class", "data-point");

            // Add hover rings (initially hidden)
            points.append("circle")
                .attr("class", "hover-ring")
                .attr("cx", d => xScale(d.date))
                .attr("cy", d => yScale(d.value))
                .attr("r", 8)
                .attr("fill", "none")
                .attr("stroke", d => d.color || themeColor)
                .attr("stroke-width", 2)
                .attr("opacity", 0);

            // Add data points
            points.append("circle")
                .attr("class", "point")
                .attr("cx", d => xScale(d.date))
                .attr("cy", d => yScale(d.value))
                .attr("r", 3)
                .attr("fill", d => {
                    return d.color || themeColor; // Use color from data or default theme color
                }) // Use color from data or default theme color
                .style("cursor", "pointer");

            // Add hover interactions
            points
                .on("mouseenter", function (event, d) {
                    // Show hover ring
                    d3.select(this).select(".hover-ring")
                        .transition()
                        .duration(150)
                        .attr("opacity", 0.5);

                    // Show tooltip
                    tooltip
                        // .style("visibility", "visible")
                        .style("opacity", "1")
                        .html(`$${d.value.toFixed(2)}<br/>${d.originalDate}`)
                        // .style("left", 0) // Position tooltip at mouse cursor
                        // .style("top", 0) // Position tooltip at mouse cursor
                        .style("left", (event.pageX + 10) + "px")
                        .style("top", (event.pageY - 10) + "px")
                })
                .on("mouseleave", function () {
                    // Hide hover ring
                    d3.select(this).select(".hover-ring")
                        .transition()
                        .duration(150)
                        .attr("opacity", 0);

                    // Hide tooltip
                    // tooltip
                    //     .transition()
                    //     .duration(200)
                    //     .style("opacity", "0")
                    //     .on("end", function () {
                    //         d3.select(this).style("visibility", "hidden");
                    //     });
                })

            // Cleanup function to remove tooltip when component unmounts
            return () => {
                d3.select(".d3-tooltip").remove();
            };
        }
    }, [sortedData]);

    return (
        <>
            <div className="flex flex-col items-center">
                <svg ref={chartRef} width="600" height="300"></svg>
            </div>
        </>
    )
}

export default PriceHistoryScatter




// try:
// sorted_prices = sorted([p for p in all_prices if p > 0])
// if len(sorted_prices) < 4:
//     return True

// n = len(sorted_prices)
// q1_idx = n // 4
// q3_idx = 3 * n // 4

// q1 = sorted_prices[q1_idx]
// q3 = sorted_prices[q3_idx]
// iqr = q3 - q1

// lower_multiplier = 1.2
// upper_multiplier = 2.8

// lower_bound = q1 - lower_multiplier * iqr
// upper_bound = q3 + upper_multiplier * iqr

// return lower_bound <= price <= upper_bound
// we want to only retain prices that are within a certain range.
// just do the above logic in javascript
export function getOnlyValidPrices(chartData: ChartData): ChartData {
    const validPrices = chartData.filter(p => p.value > 0);
    if (validPrices.length < 4) return validPrices; // Not enough data to filter

    const sortedPrices = validPrices.slice().sort((a, b) => a.value - b.value);
    const n = sortedPrices.length;
    const q1Idx = Math.floor(n / 4);
    const q3Idx = Math.floor(3 * n / 4);

    const q1 = sortedPrices[q1Idx].value;
    const q3 = sortedPrices[q3Idx].value;
    const iqr = q3 - q1;

    const lowerMultiplier = 0.1;
    const upperMultiplier = 2.8;

    // const lowerBound = q1 - lowerMultiplier * iqr;
    // const upperBound = q3 + upperMultiplier * iqr;

    const q2 = sortedPrices[Math.floor(n / 2)].value; // Median
    const lowerBound = q2 - lowerMultiplier * iqr;
    const upperBound = q2 + upperMultiplier * iqr;

    const filtered = validPrices.filter(p => p.value >= lowerBound && p.value <= upperBound);

    console.log(`Filtered prices: ${filtered.length} out of ${validPrices.length} valid prices within bounds [${lowerBound.toFixed(2)}, ${upperBound.toFixed(2)}], median: ${q2.toFixed(2)}, q1: ${q1.toFixed(2)}, q3: ${q3.toFixed(2)}, iqr: ${iqr.toFixed(2)}`);

    return filtered;
}
