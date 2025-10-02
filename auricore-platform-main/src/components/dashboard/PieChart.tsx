import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

interface DataItem {
    label: string;
    value: number;
}

const PieChart = ({ data, colors, title = "Inventory", subtext = "Items" }: {
    data: DataItem[];
    colors?: string[];
    title?: string;
    subtext?: string;
}) => {
    const svgRef = useRef<SVGSVGElement | null>(null);
    const [tooltip, setTooltip] = useState<{
        show: boolean;
        x: number;
        y: number;
        data: DataItem | null;
    }>({ show: false, x: 0, y: 0, data: null });

    const themeColors = colors || [
        '#1E293B', // slate-800
        '#475569', // slate-600
        '#64748B', // slate-500
        '#7DD3FC', // sky-300
        '#A5B4FC', // indigo-300
        '#60A5FA', // sky-400
        '#3B82F6', // blue-600
        '#4F46E5', // indigo-700
        '#8B5CF6', // purple-500
        '#EC4899', // pink-500
        '#F59E0B', // amber-500
        '#F97316', // orange-500
        '#10B981', // emerald-500
        '#34D399', // emerald-400
        '#22C55E', // green-500

    ];

    useEffect(() => {
        if (!data || data.length === 0) return;

        const svg = d3.select(svgRef.current);
        svg.selectAll("*").remove(); // Clear previous render

        const width = 400;
        const height = 400;
        const radius = Math.min(width, height) / 2;

        const g = svg
            .attr("width", width)
            .attr("height", height)
            .style("background", "transparent")
            .append("g")
            .attr("transform", `translate(${width / 2}, ${height / 2})`);

        const pie = d3.pie<DataItem>()
            .value(d => d.value)
            .sort(null);

        const arc = d3.arc<d3.PieArcDatum<DataItem>>()
            .innerRadius(radius * 0.5) // Creates donut hole
            .outerRadius(radius * 0.8);

        const arcs = g.selectAll(".arc")
            .data(pie(data))
            .enter()
            .append("g")
            .attr("class", "arc");

        arcs.append("path")
            .attr("d", arc)
            .attr("fill", (d, i) => themeColors[i % themeColors.length])
            .style("stroke", "white")
            .style("stroke-width", "2px")
            .style("cursor", "pointer")
            .on("mouseover", function (event, d) {
                // Darken the color on hover
                d3.select(this).attr("fill", d3.color(themeColors[d.index % themeColors.length])!.darker(0.3).toString());

                // Calculate the centroid of the arc for consistent positioning
                // const centroid = arc.centroid(d);
                // const x = centroid[0] + width / 2; // Convert to SVG coordinates
                // const y = centroid[1] + height / 2;
                // Calculate angle of the slice
                const angle = (d.startAngle + d.endAngle) / 2; // Middle angle of the slice
                const tooltipRadius = radius; // Position outside the chart

                // Convert polar coordinates to cartesian
                const x = 200 + Math.cos(angle - Math.PI / 2) * tooltipRadius - 36; // Convert to SVG coordinates
                const y = 200 + Math.sin(angle - Math.PI / 2) * tooltipRadius - 24;
                console.log("Tooltip position:", x, y);

                // Show tooltip
                setTooltip({
                    show: true,
                    x: x,
                    y: y,
                    data: d.data
                });
            })
            .on("mouseout", function (event, d) {
                // Reset color
                d3.select(this).attr("fill", (_, i) => themeColors[d.index % themeColors.length]);

                // Hide tooltip
                setTooltip({ show: false, x: 0, y: 0, data: null });
            });

    }, [data]);

    if (!data || data.length === 0) {
        return <div className="bg-white p-6 rounded-lg">No data available</div>;
    }

    const total = data.reduce((sum, item) => sum + item.value, 0);

    return (
        <div className="bg-white p-6 rounded-lg relative">
            <h3 className="text-lg font-medium mb-4">{title}</h3>
            <div className="flex items-center justify-center">
                <div className="relative w-[400px] h-[400px]">
                    <svg ref={svgRef} className='relative z-20'></svg>
                    <div className="absolute inset-0 flex items-center justify-center z-10">
                        <div className="text-center">
                            <div className="text-4xl font-medium">{total}</div>
                            <div className="text-lg text-neutral-500">{subtext}</div>
                        </div>
                    </div>
                    {tooltip.show && (
                        <div
                            className="absolute bg-white border border-gray-300 rounded-lg p-2 shadow-lg z-30"
                            style={{ left: tooltip.x, top: tooltip.y }}
                        >
                            <div className="text-sm font-medium">{tooltip.data?.label}</div>
                            <div className="text-xs text-gray-500">{tooltip.data?.value} {subtext}</div>
                        </div>
                    )}
                </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
                {data.map((item, index) => (
                    <div key={index} className="flex items-center">
                        <div
                            className="w-3 h-3 rounded-full mr-2"
                            style={{ backgroundColor: themeColors[index % themeColors.length] }}
                        />
                        {item.label}
                    </div>
                ))}
            </div>
        </div>
    );
};
export default PieChart;