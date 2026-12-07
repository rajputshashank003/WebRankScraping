import { useId } from "react";

interface SparklineProps {
    values: number[];
    width?: number;
    height?: number;
}

// Tiny trend line of average ranks. Lower rank is better, so the y axis is flipped:
// a line going up means the project is climbing on Google.
export default function Sparkline({ values, width = 120, height = 36 }: SparklineProps) {
    const gradientId = useId();
    if (values.length < 2) {
        return <div style={{ width, height }} className="grid place-items-center text-[11px] font-medium text-subtle">Trend after 2 scrapes</div>;
    }

    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const pad = 4;
    const points = values.map((v, i) => {
        const x = pad + (i / (values.length - 1)) * (width - pad * 2);
        const y = pad + ((v - min) / span) * (height - pad * 2);
        return [x, y] as const;
    });
    const line = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    const area = `${line} L${points[points.length - 1][0].toFixed(1)},${height} L${points[0][0].toFixed(1)},${height} Z`;
    const improving = values[values.length - 1] <= values[0];
    const color = improving ? "var(--color-up)" : "var(--color-down)";
    const [lastX, lastY] = points[points.length - 1];

    return (
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
            <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={color} stopOpacity="0.22" />
                    <stop offset="1" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>
            <path d={area} fill={`url(#${gradientId})`} />
            <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={lastX} cy={lastY} r="3" fill={color} />
        </svg>
    );
}
