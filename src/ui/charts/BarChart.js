import React, { useMemo } from "react";
import { Bar } from "react-chartjs-2";
import ChartFrame from "./ChartFrame";
import { cartesianScales, isEmptySeries, resolveColor, tooltipStyle } from "./chartSetup";

/**
 * Bar chart - grouped (default), stacked, or horizontal.
 * labels; series: [{ label, data: number[], color? }] (colour: hex or palette name)
 * stacked: stack the series (tooltip footer shows the total); horizontal: bars go sideways
 * height (default 260); yFormat(value) for value axis + tooltip; loading; emptyText;
 * legend (default: shown when 2+ series); ariaLabel; options: Chart.js overrides
 */
const BarChart = ({
  labels = [],
  series = [],
  stacked = false,
  horizontal = false,
  height = 260,
  yFormat,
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
          backgroundColor: color,
          hoverBackgroundColor: color,
          borderRadius: stacked ? 4 : 6,
          borderSkipped: stacked ? false : "start",
          borderColor: "#FFFFFF",
          borderWidth: stacked ? { top: 1, bottom: 1, left: 0, right: 0 } : 0,
          maxBarThickness: stacked || series.length === 1 ? 32 : 18,
          categoryPercentage: 0.62,
          barPercentage: series.length > 1 && !stacked ? 0.9 : 0.8,
        };
      }),
    }),
    [labels, series, stacked]
  );

  const options = useMemo(() => {
    const tooltip = tooltipStyle(yFormat);
    if (stacked && series.length > 1) {
      tooltip.callbacks = {
        ...(tooltip.callbacks || {}),
        footer: (items) => {
          const total = items.reduce((sum, item) => sum + (Number(horizontal ? item.parsed.x : item.parsed.y) || 0), 0);
          return `Total: ${yFormat ? yFormat(total) : total}`;
        },
      };
      tooltip.footerColor = "#0F172A";
      tooltip.footerFont = { weight: "600" };
    }
    return {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: horizontal ? "y" : "x",
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { display: false }, tooltip },
      scales: cartesianScales({ yFormat, stacked, horizontal }),
      ...extra,
    };
  }, [yFormat, stacked, horizontal, series.length, extra]);

  const legendItems = legend
    ? series.map((s, i) => ({ label: s.label, color: resolveColor(s.color, i, s.label), kind: "box" }))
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
      <Bar data={data} options={options} />
    </ChartFrame>
  );
};

export default BarChart;
