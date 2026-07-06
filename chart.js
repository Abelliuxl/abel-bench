// Abel Bench — 极简版渲染：4 列排名表 + 总分柱状图（带柱顶数值标签）

(function () {
  "use strict";

  const data = window.ABEL_DATA;
  if (!data) return;

  const $ = (sel) => document.querySelector(sel);

  // ===== 工具 =====
  function tierClass(t) {
    if (t === "S") return "tier-S";
    if (t === "A") return "tier-A";
    if (t === "A-") return "tier-A-";
    if (t === "B+" || t === "B") return "tier-Bplus";
    return "tier-A";
  }

  function fmt(n) {
    return Number(n).toFixed(1);
  }

  // ===== 4 列排名表 =====
  function renderTable() {
    const tbody = $("#rank-tbody");
    if (!tbody) return;
    tbody.innerHTML = data.models
      .map((m) => {
        const rankCls = m.rank <= 3 ? `rank-${m.rank}` : "";
        return `
          <tr>
            <td><span class="rank-cell ${rankCls}">${m.rank}</span></td>
            <td>
              <div class="model-cell">
                <span class="model-dot" style="background:${m.color}"></span>
                <span class="model-name">${m.model}</span>
              </div>
            </td>
            <td class="num total-cell" style="color:${m.color};">${fmt(
          m.scores.total_30
        )} <span style="color:var(--muted-2);font-weight:400;">/ 30</span></td>
            <td><span class="tier-pill ${tierClass(m.tier)}">${m.tier}</span></td>
          </tr>
        `;
      })
      .join("");
  }

  // ===== 总分柱状图：带柱顶数值标签 =====
  function renderTotalChart() {
    if (typeof Chart === "undefined") return;

    // 注册 chartjs-plugin-datalabels 的本地替代：用 afterDraw hook 自绘标签
    const valueLabelPlugin = {
      id: "valueLabel",
      afterDatasetsDraw(chart) {
        const { ctx } = chart;
        const meta = chart.getDatasetMeta(0);
        if (!meta || !meta.data) return;
        ctx.save();
        ctx.font =
          '600 13px "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        chart.data.datasets[0].data.forEach((v, i) => {
          const bar = meta.data[i];
          if (!bar) return;
          const x = bar.x;
          const y = bar.y - 8;
          // 数值白底胶囊
          const text = v.toFixed(1);
          const w = ctx.measureText(text).width + 14;
          const h = 22;
          ctx.fillStyle = "#ffffff";
          roundRect(ctx, x - w / 2, y - h, w, h, 6);
          ctx.fill();
          ctx.strokeStyle = "#e9e9ec";
          ctx.lineWidth = 1;
          roundRect(ctx, x - w / 2, y - h, w, h, 6);
          ctx.stroke();
          ctx.fillStyle = "#0b0b0f";
          ctx.fillText(text, x, y - 4);
        });
        ctx.restore();
      },
    };

    function roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    Chart.register(valueLabelPlugin);

    // 默认字体设置
    Chart.defaults.font.family =
      '"Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
    Chart.defaults.font.size = 12;
    Chart.defaults.color = "#6b6b75";
    Chart.defaults.borderColor = "#e9e9ec";

    const ctx = document.getElementById("chart-total");
    if (!ctx) return;

    const models = data.models; // 已按 rank 排好
    const labels = models.map((m) => m.model);
    const values = models.map((m) => m.scores.total_30);
    const colors = models.map((m) => m.color);

    new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "总分 / 30",
            data: values,
            backgroundColor: colors.map((c) => c + "e0"),
            hoverBackgroundColor: colors,
            borderRadius: 10,
            maxBarThickness: 64,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 36 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#0b0b0f",
            titleFont: { weight: "600", size: 13 },
            bodyFont: { size: 12 },
            padding: 10,
            cornerRadius: 8,
            displayColors: false,
            callbacks: {
              title: (items) => `#${items[0].dataIndex + 1} · ${items[0].label}`,
              label: (item) => `总分 ${item.formattedValue} / 30`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: false,
            min: 24,
            max: 30,
            ticks: {
              stepSize: 1,
              color: "#9a9aa3",
              font: { size: 11 },
              callback: (v) => v,
            },
            grid: { color: "#f1f1f3", drawBorder: false },
            border: { display: false },
          },
          x: {
            ticks: {
              color: "#2c2c34",
              font: { size: 12, weight: "500" },
              padding: 6,
              callback: function (val) {
                const lbl = this.getLabelForValue(val);
                // 长模型名换行（按 - 分）
                return lbl.length > 9 ? lbl.replace(/-/g, "-\n") : lbl;
              },
            },
            grid: { display: false, drawBorder: false },
            border: { color: "#e9e9ec" },
          },
        },
      },
    });
  }

  // ===== 启动 =====
  document.addEventListener("DOMContentLoaded", () => {
    renderTable();
    renderTotalChart();
  });
})();
