import React, { useMemo } from "react";
import { Line } from "react-chartjs-2";
import ChartFrame from "./ChartFrame";
import { cartesianScales, isEmptySeries, resolveColor, tooltipStyle, withAlpha } from "./chartSetup";

const gradient = (color) => (ctx) => {
  const { chart } = ctx;
  const area = chart.chartArea;
  if (!area) return withAlpha(color, 0.12);
  const g = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
  g.addColorStop(0, withAlpha(color, 0.2));
  g.addColorStop(1, withAlpha(color, 0));
  return g;
};

/**
 * Line / area chart.
 * labels: x labels; series: [{ label, data: number[], color?, fill?: bool, dashed?: bool }]
 *   color: hex or a palette name (blue, sky, teal, amber, violet, slate); default = palette order
 * height (px, default 260); yFormat(value) -> string for axis + tooltip; yMax; beginAtZero (default true)
 * loading; emptyText; legend (default: shown when 2+ series); ariaLabel; options: Chart.js overrides
 */
const LineChart = ({
  labels = [],
  series = [],
  height = 260,
  yFormat,
  yMax,
  beginAtZero = true,
  loading = false,
  emptyText,
  legend = true,
  ariaLabel,
  options: extra,
  className,
}) => {
  const data = useMemo(
    () => ({
      labels,
      datasets: series.map((s, i) => {
        const color = resolveColor(s.color, i, s.label);
        return {
          label: s.label,
          data: s.data,
          borderColor: color,
          backgroundColor: s.fill ? gradient(color) : color,
          fill: Boolean(s.fill),
          borderWidth: 2,
          borderDash: s.dashed ? [5, 4] : undefined,
          tension: 0.35,
          pointRadius: 0,
          pointHoverRadius: 5,
          pointHitRadius: 12,
          pointBackgroundColor: color,
          pointBorderColor: "#FFFFFF",
          pointBorderWidth: 2,
          spanGaps: true,
        };
      }),
    }),
    [labels, series]
  );

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { display: false }, tooltip: tooltipStyle(yFormat) },
      scales: cartesianScales({ yFormat, beginAtZero, yMax }),
      ...extra,
    }),
    [yFormat, beginAtZero, yMax, extra]
  );

  const legendItems = legend
    ? series.map((s, i) => ({ label: s.label, color: resolveColor(s.color, i, s.label), kind: s.dashed ? "dashed" : "line" }))
    : null;

  return (
    <ChartFrame
      height={height}
      loading={loading}
      empty={isEmptySeries(labels, series)}
      emptyText={emptyText}
      legend={legendItems}
      ariaLabel={ariaLabel}
      className={className}
    >
      <Line data={data} options={options} />
    </ChartFrame>
  );
};

export default LineChart;
