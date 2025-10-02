// The metrics arc is displayed on the product page. Made in d3.js
// This one has five elements with the various prices and doesn't have a dropdown menu / the graph is always displayed.

import { useEffect, useRef, useState } from "react";
import * as d3 from 'd3';

const MetricsArc = ({ width, metricsData }: { width: number, metricsData: any }) => {
    const svgRef = useRef(null);
    const [hoveredDot, setHoveredDot] = useState<string | null>(null);

    // Tunable parameters
    const spaceBetween = 20;
    const radius = 560;
    const dotRadius = 28;
    const startAngle = 45;
    const svgHeight = 500;

    const selectedDot = 'price'; // hardcoded for now, can be changed later

    const angle = (i: number) => i < 2 ? 90 + (-i + 3 / 2) * spaceBetween : 90 - (i - 3 / 2) * spaceBetween;

    // 2. Initial setup - create persistent DOM structure
    useEffect(() => {
        if (!width) return;

        const svg = d3.select(svgRef.current);

        // Create persistent groups (only once)
        let mainGroup = svg.select('.main-group');
        if (mainGroup.empty()) {
            mainGroup = svg.append('g').attr('class', 'main-group');
        }

        let arcGroup = mainGroup.select('.arc-group');
        if (arcGroup.empty()) {
            arcGroup = mainGroup.append('g').attr('class', 'arc-group');
        }

        let dotsGroup = mainGroup.select('.dots-group');
        if (dotsGroup.empty()) {
            dotsGroup = mainGroup.append('g').attr('class', 'dots-group');
        }

        let labelsGroup = mainGroup.select('.labels-group');
        if (labelsGroup.empty()) {
            labelsGroup = mainGroup.append('g').attr('class', 'labels-group');
        }

        let linesGroup = mainGroup.select('.lines-group');
        if (linesGroup.empty()) {
            linesGroup = mainGroup.append('g').attr('class', 'lines-group');
        }
    }, [width]);

    // 3. Update positions and arc on resize
    useEffect(() => {
        if (!width) return;

        const svg = d3.select(svgRef.current);
        const centerX = width / 2;
        const centerY = -(radius * startAngle / 90 + 100);

        // Update arc
        const arc = d3.arc()
            .innerRadius(radius)
            .outerRadius(radius)
            .startAngle(((startAngle + 90) * Math.PI) / 180)
            .endAngle(((360 - startAngle) * Math.PI) / 180);

        const arcGroup = svg.select('.arc-group');
        let arcPath = arcGroup.select('.guide-arc');
        if (arcPath.empty()) {
            arcPath = arcGroup.append('path').attr('class', 'guide-arc');
        }

        arcPath
            .transition()
            .duration(300)
            .attr('d', arc())
            .attr('transform', `translate(${centerX}, ${centerY})`)
            .attr('fill', 'none')
            .attr('stroke', '#d1d5db')
            .attr('stroke-width', 2)
            .attr('opacity', 0.6);

        // Update dots positions with data join
        const dotsGroup = svg.select('.dots-group');
        const dots = dotsGroup.selectAll('.metric-dot')
            .data(metricsData, d => d.id);

        // ENTER: New dots
        const dotsEnter = dots.enter()
            .append('g')
            .attr('class', d => `metric-dot metric-dot-${d.id}`)

        // Add hover ring to new dots
        dotsEnter.append('circle')
            .attr('class', 'hover-ring')
            .attr('r', dotRadius + 8)
            .attr('fill', 'white')
            .attr('stroke-width', 2)
            .attr('opacity', 1);

        // Add main dot to new dots
        dotsEnter.append('circle')
            .attr('class', 'main-dot')
            .attr('r', dotRadius);

        // UPDATE: Position all dots (enter + existing)
        const dotsUpdate = dotsEnter.merge(dots);

        dotsUpdate.each(function (d, i) {
            const angleRad = (angle(i) * Math.PI) / 180;
            const dotX = centerX + Math.cos(angleRad) * radius;
            const dotY = centerY + Math.sin(angleRad) * radius;

            const dotGroup = d3.select(this);

            // Transition dot positions
            dotGroup.transition()
                .duration(300)
                .attr('transform', `translate(${dotX}, ${dotY})`);

            // Update hover ring
            dotGroup.select('.hover-ring')
                .attr('stroke', d.color)
                .attr('opacity', (hoveredDot === d.id || selectedDot === d.id) ? 1 : 0);

            // Update main dot
            dotGroup.select('.main-dot')
                .attr('fill', d.color);
        });

        // Update labels
        const labelsGroup = svg.select('.labels-group');
        const labels = labelsGroup.selectAll('.metric-label')
            .data(metricsData, d => d.id);

        // ENTER: New labels
        const labelsEnter = labels.enter()
            .append('g')
            .attr('class', 'metric-label');

        labelsEnter.append('text')
            .attr('class', 'label-text')
            .attr('text-anchor', 'middle')
            .attr('font-size', '14px')
            .attr('font-weight', '700')
            .classed('text-neutral-800', true);

        labelsEnter.append('text')
            .attr('class', 'value-text')
            .attr('text-anchor', 'middle')
            .attr('font-size', '16px')
            .attr('font-weight', '300')
            .classed('text-neutral-800', true);

        // Update dropdown lines
        const linesGroup = svg.select('.lines-group');
        const lines = linesGroup.selectAll('.dropdown-line')
            .data(metricsData, d => d.id);

        // ENTER: New lines
        const linesEnter = lines.enter()
            .append('line')
            .attr('class', d => `dropdown-line dropdown-line-${d.id}`)
            .attr('stroke-width', 2)
            .attr('opacity', d => 1)
            .attr('stroke-linecap', 'round');

        // UPDATE: Position all lines
        const linesUpdate = linesEnter.merge(lines);

        linesUpdate.each(function (d, i) {
            if (i != 0) return; // only have line for first line
            const angleRad = (angle(i) * Math.PI) / 180;
            const dotX = centerX + Math.cos(angleRad) * radius;
            const dotY = centerY + Math.sin(angleRad) * radius;

            d3.select(this)
                .transition()
                .duration(300)
                .attr('x1', dotX)
                .attr('y1', dotY + dotRadius + 8)
                .attr('x2', dotX)
                .attr('y2', dotY + dotRadius + 280)
                .attr('stroke', d.color);

            // add a small circle at the end of the line
            d3.select(this.parentNode)
                .append('circle')
                .attr('cx', dotX)
                .attr('cy', dotY + dotRadius + 280)
                .attr('r', 4)
                .attr('fill', d.color);
        });

        // UPDATE: Position all labels
        const labelsUpdate = labelsEnter.merge(labels);

        labelsUpdate.each(function (d, i) {
            const angl = angle(i) + (i === 0 ? 2 : 0);
            const angleRad = (angl * Math.PI) / 180;
            const textRadius = radius + dotRadius + 50;
            const textX = centerX + Math.cos(angleRad) * textRadius;
            const textY = centerY + Math.sin(angleRad) * textRadius;

            const labelGroup = d3.select(this);

            labelGroup.select('.label-text')
                .transition()
                .duration(300)
                .attr('x', textX)
                .attr('y', textY)
                .text(d.label);

            labelGroup.select('.value-text')
                .transition()
                .duration(300)
                .attr('x', textX)
                .attr('y', textY + 20)
                .text(d.value);
        });

        // Add event handlers (only once)
        // dotsUpdate
        //     .on('mouseenter', function (event, d) {
        //         setHoveredDot(d.id);
        //     })
        //     .on('mouseleave', function (event, d) {
        //         setHoveredDot(null);
        //     })

    }, [width, metricsData]);

    // 4. Update hover states with transitions
    useEffect(() => {
        const svg = d3.select(svgRef.current);

        // Update hover rings
        svg.selectAll('.hover-ring')
            .transition()
            .duration(200)
            .attr('opacity', function () {
                const dotData = d3.select(this.parentNode).datum();
                return (hoveredDot === dotData.id || selectedDot === dotData.id) ? 1 : 0;
            });

    }, [hoveredDot]);


    return (
        <div className="flex justify-center">
            <svg
                ref={svgRef}
                width={width}
                height={svgHeight}
                className="block -mt-20"
            />
        </div>
    )
}

export default MetricsArc