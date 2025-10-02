import { useEffect, useRef, useMemo, useState } from 'react';
import * as d3 from 'd3';
import type { TransactionCycleStrict } from '../../types';

const ProfitGraph = ({ transactions }: { transactions: TransactionCycleStrict[] }) => {
    const svgRef = useRef<SVGSVGElement | null>(null);
    const tooltipRef = useRef<SVGSVGElement | null>(null);
    const [hoveredData, setHoveredData] = useState(null);

    // Process transactions to calculate profit over time
    const profitData = useMemo(() => {
        if (!transactions) return [];

        const cycleTransactions: (TransactionCycleStrict & { date: Date, dateString: string, profit: number })[] = transactions.map(tx => {
            const profit = tx.amountSold - tx.amountBought;
            return {
                ...tx,
                profit,
                date: new Date(tx.transaction_timestamp),
                dateString: new Date(tx.transaction_timestamp).toLocaleDateString(),
            };
        }) || [];
        console.log(cycleTransactions);

        // Sort by date
        cycleTransactions.sort((a, b) => a.date.getTime() - b.date.getTime());

        // Calculate cumulative profit
        let cumulativeProfit = 0;
        const chartData = cycleTransactions.map(tx => {
            cumulativeProfit += tx.profit;
            return {
                date: tx.date,
                dateString: tx.dateString,
                profit: cumulativeProfit,
                transactionProfit: tx.profit,
                amountSold: tx.amountSold,
                amountBought: tx.amountBought
            };
        });

        return chartData;
    }, [transactions]);

    useEffect(() => {
        if (!profitData || profitData.length === 0) return;

        const svg = d3.select(svgRef.current);
        const tooltip = d3.select(tooltipRef.current);

        // Clear previous content
        svg.selectAll("*").remove();

        // Get actual SVG dimensions with a resize observer
        const resizeObserver = new ResizeObserver(entries => {
            const svgRect = entries[0].contentRect;
            drawChart(svgRect.width, svgRect.height);
        });

        resizeObserver.observe(svg.node());

        const drawChart = (containerWidth, containerHeight) => {
            // Clear previous content
            svg.selectAll("*").remove();

            const margin = { top: 20, right: 30, bottom: 40, left: 60 };
            const width = containerWidth - margin.left - margin.right;
            const height = containerHeight - margin.top - margin.bottom;

            if (width <= 0 || height <= 0) return;

            // Create scales
            const xScale = d3.scaleTime()
                .domain(d3.extent(profitData, d => d.date))
                .range([0, width]);

            const yScale = d3.scaleLinear()
                .domain(d3.extent(profitData, d => d.profit))
                .nice()
                .range([height, 0]);

            // Create line generator
            const line = d3.line()
                .x(d => xScale(d.date))
                .y(d => yScale(d.profit))
                .curve(d3.curveMonotoneX);

            // Create area generator
            const area = d3.area()
                .x(d => xScale(d.date))
                .y0(height)
                .y1(d => yScale(d.profit))
                .curve(d3.curveMonotoneX);

            // Create main group
            const g = svg.append("g")
                .attr("transform", `translate(${margin.left},${margin.top})`);

            // Create gradient
            const defs = svg.append("defs");
            const gradient = defs.append("linearGradient")
                .attr("id", "profit-gradient")
                .attr("gradientUnits", "userSpaceOnUse")
                .attr("x1", 0).attr("y1", 0)
                .attr("x2", 0).attr("y2", height);

            gradient.append("stop")
                .attr("offset", "0%")
                .attr("stop-color", "#3B82F6")
                .attr("stop-opacity", 0.3);

            gradient.append("stop")
                .attr("offset", "100%")
                .attr("stop-color", "#3B82F6")
                .attr("stop-opacity", 0.05);

            // Add grid lines
            g.selectAll(".grid-line")
                .data(yScale.ticks(5))
                .enter()
                .append("line")
                .attr("class", "grid-line")
                .attr("x1", 0)
                .attr("x2", width)
                .attr("y1", d => yScale(d))
                .attr("y2", d => yScale(d))
                .attr("stroke", "#E5E7EB")
                .attr("stroke-width", 1)
                .attr("opacity", 0.5);

            // Add area
            g.append("path")
                .datum(profitData)
                .attr("fill", "url(#profit-gradient)")
                .attr("d", area)
                .style("opacity", 0)
                .transition()
                .duration(1000)
                .style("opacity", 1);

            // Add line
            const path = g.append("path")
                .datum(profitData)
                .attr("fill", "none")
                .attr("stroke", "#3B82F6")
                .attr("stroke-width", 2)
                .attr("d", line);

            // Animate line drawing
            const totalLength = path.node().getTotalLength();
            path
                .attr("stroke-dasharray", totalLength + " " + totalLength)
                .attr("stroke-dashoffset", totalLength)
                .transition()
                .duration(1500)
                .ease(d3.easeLinear)
                .attr("stroke-dashoffset", 0);

            // Add dots
            const dots = g.selectAll(".dot")
                .data(profitData)
                .enter().append("circle")
                .attr("class", "dot")
                .attr("cx", d => xScale(d.date))
                .attr("cy", d => yScale(d.profit))
                .attr("r", 0)
                .attr("fill", "#3B82F6")
                .attr("stroke", "white")
                .attr("stroke-width", 2)
                .style("cursor", "pointer");

            // Animate dots
            dots.transition()
                .delay((d, i) => i * 100 + 800)
                .duration(300)
                .attr("r", 4);

            // Add invisible overlay for better hover detection
            g.selectAll(".hover-area")
                .data(profitData)
                .enter().append("circle")
                .attr("class", "hover-area")
                .attr("cx", d => xScale(d.date))
                .attr("cy", d => yScale(d.profit))
                .attr("r", 15)
                .attr("fill", "transparent")
                .style("cursor", "pointer")
                .on("mouseover", function (event, d) {
                    // Enlarge dot
                    d3.select(this.parentNode)
                        .select(`.dot:nth-child(${d3.select(this).datum() === d ? Array.from(this.parentNode.children).indexOf(this) : -1})`)
                        .transition()
                        .duration(200)
                        .attr("r", 6);

                    setHoveredData(d);

                    // Position tooltip
                    const [mouseX, mouseY] = d3.pointer(event, document.body);
                    tooltip
                        .style("left", (mouseX + 10) + "px")
                        .style("top", (mouseY - 10) + "px")
                        .style("opacity", 1);
                })
                .on("mouseout", function (event, d) {
                    // Reset dot size
                    d3.select(this.parentNode)
                        .selectAll(".dot")
                        .transition()
                        .duration(200)
                        .attr("r", 4);

                    setHoveredData(null);
                    tooltip.style("opacity", 0);
                });

            // Add X axis
            g.append("g")
                .attr("transform", `translate(0,${height})`)
                .call(d3.axisBottom(xScale)
                    .ticks(d3.timeMonth.every(1))
                    .tickFormat(d3.timeFormat("%m/%d"))
                )
                .selectAll("text")
                .style("font-size", "12px")
                .style("fill", "#6B7280");

            // Add Y axis
            g.append("g")
                .call(d3.axisLeft(yScale)
                    .ticks(5)
                    .tickFormat(d => `${d}`)
                )
                .selectAll("text")
                .style("font-size", "12px")
                .style("fill", "#6B7280");

            // Style axes
            g.selectAll(".domain, .tick line")
                .style("stroke", "none");
        };

        // Initial draw
        const svgRect = svg.node().getBoundingClientRect();
        if (svgRect.width > 0 && svgRect.height > 0) {
            drawChart(svgRect.width, svgRect.height);
        }

        // Cleanup
        return () => {
            resizeObserver.disconnect();
        };
    }, [profitData]);

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 h-full flex flex-col">
            <div className="mb-6 flex-shrink-0">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">Profit Over Time</h3>
                <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                        <span className="text-sm text-gray-600">Cumulative Profit</span>
                    </div>
                    <div className="text-sm text-gray-500">
                        {profitData.length} transactions
                    </div>
                </div>
            </div>

            <div className="flex-1 relative overflow-hidden">
                {profitData.length > 0 ? (
                    <>
                        <svg
                            ref={svgRef}
                            className="w-full h-full overflow-visible"
                        />

                        {/* Custom D3 Tooltip */}
                        <div
                            ref={tooltipRef}
                            className="absolute pointer-events-none bg-white p-3 border border-gray-200 rounded-lg shadow-lg transition-opacity duration-200 z-10"
                            style={{ opacity: 0 }}
                        >
                            {hoveredData && (
                                <>
                                    <p className="text-gray-600 text-sm mb-1">{hoveredData.dateString}</p>
                                    <p className="text-blue-600 font-semibold">
                                        Cumulative Profit: ${hoveredData.profit?.toFixed(2)}
                                    </p>
                                    <p className="text-gray-500 text-sm">
                                        Transaction: +${hoveredData.transactionProfit?.toFixed(2)}
                                    </p>
                                    <p className="text-gray-500 text-sm">
                                        Sold: ${hoveredData.amountSold?.toFixed(2)} | Bought: ${hoveredData.amountBought?.toFixed(2)}
                                    </p>
                                </>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="h-full flex items-center justify-center text-gray-500">
                        <div className="text-center">
                            <div className="text-4xl mb-4">📈</div>
                            <p className="text-lg font-medium mb-2">No profit data available</p>
                            <p className="text-sm">Complete some sell transactions to see your profit graph</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProfitGraph;
