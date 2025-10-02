import { useEffect, useRef } from "react";
import * as d3 from 'd3';
import type { ChartData } from "../../types/utils";

const buyColor = "#93c5fd"; // Blue-300
const sellColor = "#3b82f6"; // Blue-500

const TransactionGraph = ({ chartData, buyTransactionData, sellTransactionData }: {
    chartData: ChartData;
    buyTransactionData: ChartData;
    sellTransactionData: ChartData;
}) => {
    const chartRef = useRef(null);

    useEffect(() => {
        if (!chartData || chartData.length === 0) return; // No data to display

        const chartSvg = d3.select(chartRef.current);
        chartSvg.selectAll('*').remove(); // Clear previous render

        const margin = { top: 20, right: 30, bottom: 40, left: 60 };
        const width = 600 - margin.left - margin.right;
        const height = 300 - margin.bottom - margin.top;

        const g = chartSvg.append('g')
            .attr("transform", `translate(${margin.left}, ${margin.top})`);

        // Parse dates and prepare data
        const parseDate = d3.timeParse("%Y-%m-%d");

        // convert the data into the format required by d3
        // if there is a date pasing error, log it to the console and remove the entry.
        const parseDataToD3 = (data: ChartData) => {
            return data.map(d => {
                const date = parseDate(d.date);
                if (!date) {
                    console.error(`Invalid date format: ${d.date}`);
                    return null;
                }
                return { date, value: d.value };
            }).filter(d => d !== null);
        };

        const marketData = parseDataToD3(chartData);
        const buyData = parseDataToD3(buyTransactionData);
        const sellData = parseDataToD3(sellTransactionData);

        // Create scales
        const allDates = [
            ...marketData.map(d => d.date),
            ...buyData.map(d => d.date),
            ...sellData.map(d => d.date)
        ];
        const allValues = [
            ...marketData.map(d => d.value),
            ...buyData.map(d => d.value),
            ...sellData.map(d => d.value)
        ];

        const xDomain = d3.extent(allDates);

        if (!xDomain[0] || !xDomain[1]) {
            console.error("Invalid date range for x-axis. Ensure your data contains valid dates.");
            return;
        }

        const xScale = d3.scaleTime()
            .domain(xDomain)
            .range([0, width]);

        // Ensure yscale extends beyond the min and max values of all datasets
        const yMin = Math.min(...allValues) * 0.95; // 5% below the minimum value
        const yMax = Math.max(...allValues) * 1.05; // 5% above the maximum value
        const yScale = d3.scaleLinear()
            .domain([yMin, yMax])
            .range([height, 0]);

        // Create line generator for market data
        const line = d3.line<{ date: Date; value: number }>()
            .x(d => xScale(d.date))
            .y(d => yScale(d.value))
            .curve(d3.curveCardinal);

        // Add market data line
        const path = g.append("path")
            .datum(marketData)
            .attr("fill", "none")
            .attr("stroke", "#1f2937")
            .attr("stroke-width", 2)
            .attr("d", line);

        // Animate line drawing
        const totalLength = path.node()!.getTotalLength();
        path
            .attr("stroke-dasharray", totalLength + " " + totalLength)
            .attr("stroke-dashoffset", totalLength)
            .transition()
            .duration(1200)
            .attr("stroke-dashoffset", 0);

        // Add buy transaction line
        if (buyData.length > 0) {
            const buyLine = d3.line<{ date: Date; value: number }>()
                .x(d => xScale(d.date))
                .y(d => yScale(d.value))
                .curve(d3.curveCardinal);

            const buyPath = g.append("path")
                .datum(buyData)
                .attr("fill", "none")
                .attr("stroke", buyColor)
                .attr("stroke-width", 2)
                .attr("d", buyLine);

            // Animate buy line drawing
            const buyLength = buyPath.node()!.getTotalLength();
            buyPath
                .attr("stroke-dasharray", buyLength + " " + buyLength)
                .attr("stroke-dashoffset", buyLength)
                .transition()
                .delay(600)
                .duration(1000)
                .attr("stroke-dashoffset", 0);

            // Add hollow buy scatter points
            const buyCircles = g.selectAll(".buy-point")
                .data(buyData)
                .enter()
                .append("circle")
                .attr("class", "buy-point")
                .attr("cx", d => xScale(d.date))
                .attr("cy", d => yScale(d.value))
                .attr("r", 0)
                .attr("fill", "#FAFAFA")
                .attr("stroke", buyColor)
                .attr("stroke-width", 2);

            // Animate buy scatter points
            buyCircles
                .transition()
                .delay((d, i) => 1000 + i * 100)
                .duration(400)
                .attr("r", 4);
        }

        // Add sell transaction line
        if (sellData.length > 0) {
            const sellLine = d3.line<{ date: Date; value: number }>()
                .x(d => xScale(d.date))
                .y(d => yScale(d.value))
                .curve(d3.curveCardinal);

            const sellPath = g.append("path")
                .datum(sellData)
                .attr("fill", "none")
                .attr("stroke", sellColor)
                .attr("stroke-width", 2)
                .attr("d", sellLine);

            // Animate sell line drawing
            const sellLength = sellPath.node()!.getTotalLength();
            sellPath
                .attr("stroke-dasharray", sellLength + " " + sellLength)
                .attr("stroke-dashoffset", sellLength)
                .transition()
                .delay(800)
                .duration(1000)
                .attr("stroke-dashoffset", 0);

            // Add hollow sell scatter points
            const sellCircles = g.selectAll(".sell-point")
                .data(sellData)
                .enter()
                .append("circle")
                .attr("class", "sell-point")
                .attr("cx", d => xScale(d.date))
                .attr("cy", d => yScale(d.value))
                .attr("r", 0)
                .attr("fill", "#FAFAFA")
                .attr("stroke", sellColor)
                .attr("stroke-width", 2);

            // Animate sell scatter points
            sellCircles
                .transition()
                .delay((d, i) => 1200 + i * 100)
                .duration(400)
                .attr("r", 4);
        }

        const xAxis = d3.axisBottom<Date>(xScale)
            .tickFormat(d3.timeFormat("%b %d"))
            .ticks(6);
        g.append("g")
            .attr("transform", `translate(0, ${height})`)
            .call(xAxis)
            .selectAll("text")
            .style("font-size", "12px")
            .style("font-weight", "300")
            .style("fill", "#6b7280");

        const yAxis = d3.axisLeft<number>(yScale)
            .tickFormat(d => `$${(d / 1000).toFixed(1)}k`)
            .ticks(5);
        g.append("g")
            .call(yAxis)
            .selectAll("text")
            .style("font-size", "12px")
            .style("font-weight", "300")
            .style("fill", "#6b7280");

        // Style axis lines
        g.selectAll(".domain")
            .style("stroke", "#e5e7eb");

        g.selectAll(".tick line")
            .style("stroke", "#e5e7eb");

    }, [chartData, buyTransactionData, sellTransactionData]);

    return (
        <div className="bg-neutral-50 p-6">
            <div className="mb-6 flex justify-center items-center">
                <svg ref={chartRef} width="600" height="300"></svg>
            </div>

            {/* Legend */}
            <div className="flex items-center space-x-8 text-sm font-light justify-center">
                <div className="flex items-center space-x-2">
                    <div className="relative">
                        <div className="w-5 h-0.5 bg-blue-300"></div>
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-neutral-50 border-2 border-blue-300 rounded-full"></div>
                    </div>
                    <span className="text-neutral-600">buy transactions</span>
                </div>
                <div className="flex items-center space-x-2">
                    <div className="relative">
                        <div className="w-5 h-0.5 bg-blue-500"></div>
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-neutral-50 border-2 border-blue-500 rounded-full"></div>
                    </div>
                    <span className="text-neutral-600">sell transactions</span>
                </div>
                <div className="flex items-center space-x-2">
                    <div className="w-5 h-0.5 bg-gray-800"></div>
                    <span className="text-neutral-600">Auricore smart market price</span>
                </div>
            </div>
        </div>
    );
};

export default TransactionGraph;