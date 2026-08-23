/* Small dependency-free SVG chart primitives. Colours are applied via CSS classes
   (see style.css) so they react live to the light/dark theme toggle without a re-render. */

const Charts = (() => {

  function fmtShort(n) {
    const sign = n < 0 ? '-' : '';
    n = Math.abs(n);
    if (n >= 1000) return sign + '£' + (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return sign + '£' + Math.round(n);
  }

  // ---------------- line / area trend chart ----------------
  // series: [{ values:number[12], cls:'series-a', area:true }]
  function lineChart(series, months, opts) {
    opts = opts || {};
    const W = opts.width || 320, H = opts.height || 160;
    const padL = 6, padR = 6, padT = 14, padB = 22;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const n = months.length;
    const allVals = series.flatMap(s => s.values);
    let max = Math.max(...allVals, 0);
    let min = Math.min(...allVals, 0);
    if (max === min) max = min + 1;
    const range = max - min;
    const x = i => padL + (plotW * i) / (n - 1);
    const y = v => padT + plotH - ((v - min) / range) * plotH;

    const gridY = [0, 0.5, 1].map(f => padT + plotH * f);

    let svg = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" preserveAspectRatio="none" role="img">`;
    gridY.forEach(gy => {
      svg += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" class="chart-grid"/>`;
    });

    series.forEach(s => {
      const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
      if (s.area) {
        const areaPts = `${x(0)},${y(min)} ${pts} ${x(n - 1)},${y(min)}`;
        svg += `<polygon points="${areaPts}" class="chart-area ${s.cls}"/>`;
      }
      svg += `<polyline points="${pts}" class="chart-line ${s.cls}" fill="none"/>`;
      s.values.forEach((v, i) => {
        const emphasised = opts.selectedIndex === i;
        svg += `<circle cx="${x(i)}" cy="${y(v)}" r="${emphasised ? 3.6 : 2.2}" class="chart-dot ${s.cls}${emphasised ? ' chart-dot-active' : ''}"/>`;
      });
    });

    if (opts.selectedIndex != null) {
      const sx = x(opts.selectedIndex);
      svg += `<line x1="${sx}" y1="${padT}" x2="${sx}" y2="${padT + plotH}" class="chart-marker"/>`;
    }

    // month initials along the bottom
    months.forEach((m, i) => {
      if (n > 12 && i % 2 === 1) return;
      svg += `<text x="${x(i)}" y="${H - 4}" class="chart-axis-label" text-anchor="middle">${m[0]}</text>`;
    });

    svg += `</svg>`;
    return svg;
  }

  // ---------------- donut chart ----------------
  // segments: [{label, value, cls}]
  function donutChart(segments, opts) {
    opts = opts || {};
    const size = opts.size || 140;
    const stroke = opts.thickness || 20;
    const r = (size - stroke) / 2;
    const c = size / 2;
    const circumference = 2 * Math.PI * r;
    const total = segments.reduce((s, seg) => s + Math.max(0, seg.value), 0);

    let svg = `<svg viewBox="0 0 ${size} ${size}" class="donut-svg" role="img">`;
    svg += `<circle cx="${c}" cy="${c}" r="${r}" class="donut-track" stroke-width="${stroke}" fill="none"/>`;

    if (total > 0) {
      let offset = 0;
      segments.forEach(seg => {
        const val = Math.max(0, seg.value);
        if (val <= 0) return;
        const len = (val / total) * circumference;
        const gap = circumference - len;
        svg += `<circle cx="${c}" cy="${c}" r="${r}" class="donut-seg ${seg.cls}" stroke-width="${stroke}" fill="none"
          stroke-dasharray="${len} ${gap}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${c} ${c})"/>`;
        offset += len;
      });
    }

    svg += `</svg>`;
    return { svg, total, segments: segments.map(s => ({ ...s, pct: total > 0 ? (Math.max(0, s.value) / total) * 100 : 0 })) };
  }

  // ---------------- simple bar chart ----------------
  // values: number[12]
  function barChart(values, months, opts) {
    opts = opts || {};
    const W = opts.width || 320, H = opts.height || 140;
    const padL = 4, padR = 4, padT = 10, padB = 20;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const n = values.length;
    const max = Math.max(...values, 0.0001);
    const gap = opts.gap != null ? opts.gap : 4;
    const barW = (plotW - gap * (n - 1)) / n;

    let svg = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" preserveAspectRatio="none" role="img">`;
    svg += `<line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" class="chart-grid"/>`;
    values.forEach((v, i) => {
      const bh = Math.max(1.5, (v / max) * plotH);
      const bx = padL + i * (barW + gap);
      const by = padT + plotH - bh;
      const active = opts.selectedIndex === i;
      svg += `<rect x="${bx}" y="${by}" width="${barW}" height="${bh}" rx="2.5" class="bar-rect${active ? ' bar-rect-active' : ''}"/>`;
      if (n <= 12) svg += `<text x="${bx + barW / 2}" y="${H - 4}" class="chart-axis-label" text-anchor="middle">${months[i][0]}</text>`;
    });
    svg += `</svg>`;
    return svg;
  }

  return { lineChart, donutChart, barChart, fmtShort };
})();
