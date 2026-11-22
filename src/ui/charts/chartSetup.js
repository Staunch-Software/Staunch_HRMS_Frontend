import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  DoughnutController,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";

ChartJS.register(
  ArcElement, BarController, BarElement, CategoryScale, DoughnutController, Filler, Legend,
  LineController, LineElement, LinearScale, PointElement, Tooltip
);

// Fixed categorical order (validated for colour-blind separation); never cycle past it.
// "Other" / remainder series use CHART_OTHER.
export const CHART_COLORS = ["#2563EB", "#14B8A6", "#F59E0B", "#8B5CF6", "#60A5FA"];
export const CHART_OTHER = "#94A3B8";
export const CHART_NAMED = {
  blue: "#2563EB", sky: "#60A5FA", teal: "#14B8A6", amber: "#F59E0B", violet: "#8B5CF6", slate: "#94A3B8",
};

const FONT = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
ChartJS.defaults.font.family = FONT;
ChartJS.defaults.font.size = 12;
ChartJS.defaults.color = "#64748B";
ChartJS.defaults.animation.duration = 450;

export const colorAt = (i, label) =>
  /^others?$/i.test(String(label || "")) ? CHART_OTHER : CHART_COLORS[i % CHART_COLORS.length];

export const resolveColor = (color, i, label) => CHART_NAMED[color] || color || colorAt(i, label);

export const withAlpha = (hex, alpha) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

// White card-style tooltip.
export const tooltipStyle = (format) => ({
  backgroundColor: "#FFFFFF",
  titleColor: "#0F172A",
  bodyColor: "#475569",
  borderColor: "#E6E9F0",
  borderWidth: 1,
  cornerRadius: 10,
  padding: 12,
  boxPadding: 6,
  usePointStyle: true,
  titleFont: { family: FONT, size: 12, weight: "600" },
  bodyFont: { family: FONT, size: 12 },
  callbacks: format
    ? {
        label: (ctx) => {
          const value = ctx.parsed?.y ?? ctx.parsed?.x ?? ctx.parsed;
          return ` ${ctx.dataset.label ? `${ctx.dataset.label}: ` : ""}${format(value)}`;
        },
      }
    : undefined,
});

// Cartesian axes with a quiet y grid and no x grid.
export const cartesianScales = ({ yFormat, stacked = false, horizontal = false, beginAtZero = true, yMax }) => {
  const valueAxis = {
    stacked,
    beginAtZero,
    max: yMax,
    border: { display: false },
    grid: { color: "#EEF1F6", drawTicks: false },
    ticks: { padding: 8, maxTicksLimit: 6, callback: yFormat ? (v) => yFormat(v) : undefined },
  };
  const categoryAxis = {
    stacked,
    border: { display: false },
    grid: { display: false },
    ticks: { padding: 6, maxRotation: 0, autoSkip: true, autoSkipPadding: 12 },
  };
  return horizontal ? { x: valueAxis, y: categoryAxis } : { x: categoryAxis, y: valueAxis };
};

export const isEmptySeries = (labels, series) =>
  !labels?.length || !series?.length || series.every((s) => !s.data?.some((v) => Number(v)));
