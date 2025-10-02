// Displays a price history graph for a product based on data that will be provided into the component.

import { useEffect, useRef } from "react";
import * as d3 from 'd3';
import type { ChartData } from "../../types/utils";

const PriceHistoryGraph = ({ chartData }: { chartData: ChartData }) => {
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
                value: d.value
            }));

            const xScale = d3.scalePoint()
                .domain(data.map(d => d.date))
                .range([0, width])
                .padding(0);

            const [minValue, maxValue] = d3.extent(data, d => d.value);
            const valueRange = maxValue - minValue;

            const yScale = d3.scaleLinear()
                .domain([minValue - valueRange * 0.4, maxValue + valueRange * 0.1]) // 40% padding on bottom side, 10% on top side
                .range([height, 0]);

            const line = d3.line()
                .x(d => xScale(d.date))
                .y(d => yScale(d.value))
                .curve(d3.curveCardinal);

            const area = d3.area()
                .x(d => xScale(d.date))
                .y0(height)
                .y1(d => yScale(d.value))
                .curve(d3.curveCardinal);

            const g = chartGroup
                .attr("transform", `translate(${margin.left}, ${margin.top})`);

            // Add gradient
            const gradient = chartSvg.append("defs")
                .append("linearGradient")
                .attr("id", "area-gradient")
                .attr("gradientUnits", "userSpaceOnUse")
                .attr("x1", 0).attr("y1", 0)
                .attr("x2", 0).attr("y2", height);

            gradient.append("stop")
                .attr("offset", "0%")
                .attr("stop-color", themeColor)
                .attr("stop-opacity", 0.6);

            gradient.append("stop")
                .attr("offset", "100%")
                .attr("stop-color", themeColor)
                .attr("stop-opacity", 0.1);

            // Add area with transition
            g.append("path")
                .datum(data)
                .attr("fill", "url(#area-gradient)")
                .attr("d", area)
                .attr("opacity", 0)
                .transition()
                .duration(800)
                .attr("opacity", 1);

            // Add line with transition
            const path = g.append("path")
                .datum(data)
                .attr("fill", "none")
                .attr("stroke", themeColor)
                .attr("stroke-width", 2)
                .attr("d", line);

            // Animate line drawing
            const totalLength = path.node().getTotalLength();
            path
                .attr("stroke-dasharray", totalLength + " " + totalLength)
                .attr("stroke-dashoffset", totalLength)
                .transition()
                .duration(1200)
                .attr("stroke-dashoffset", 0);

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

            // Add current price annotation
            const lastPoint = data[data.length - 1];
            g.append("circle")
                .attr("cx", xScale(lastPoint.date))
                .attr("cy", yScale(lastPoint.value))
                .attr("r", 0)
                .attr("fill", themeColor)
                .transition()
                .delay(1000)
                .duration(400)
                .attr("r", 4);

            g.append("text")
                .attr("x", xScale(lastPoint.date) - 10)
                .attr("y", yScale(lastPoint.value) - 10)
                .attr("font-size", "12px")
                .attr("font-weight", "600")
                .attr("fill", themeColor)
                .attr("opacity", 0)
                .text("$" + lastPoint.value.toFixed(0))
                .transition()
                .delay(1200)
                .duration(400)
                .attr("opacity", 1);
        }
    }, [sortedData]);

    return (
        <>
            <div className="flex flex-col items-center">
                <div className="flex justify-between items-center mb-4">
                    <div className="flex space-x-4 text-sm">
                        <button className="text-neutral-500 hover:text-blue-600 transition-colors">1D</button>
                        <button className="text-neutral-500 hover:text-blue-600 transition-colors">3D</button>
                        <button className="text-neutral-500 hover:text-blue-600 transition-colors">1W</button>
                        <button className="text-neutral-500 hover:text-blue-600 transition-colors">1Y</button>
                        <button className="text-neutral-500 hover:text-blue-600 transition-colors">5Y</button>
                        <button className="text-blue-600 font-medium">Max</button>
                    </div>
                </div>

                <svg ref={chartRef} width="600" height="300"></svg>
            </div>
        </>
    )
}

export default PriceHistoryGraph