/**
 * @fileoverview ui-telemetry-sparkline - Gráfico SVG vectorial ligero con línea Target y tooltip flotante.
 * @module shared/ui/templates/ui-telemetry-sparkline
 */
import { escapeHTML } from '@/shared/utils/security.js';
import { $on } from '@/shared/utils/dom.js';

function buildSmoothPath(coords) {
    if (coords.length === 0) return '';
    if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
    let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 0; i < coords.length - 1; i++) {
        const p0 = coords[i];
        const p1 = coords[i + 1];
        const cx = ((p0.x + p1.x) / 2).toFixed(1);
        d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
}

export function renderTelemetrySparkline(sparkline, id = 'spark') {
    const points = Array.isArray(sparkline?.points) ? sparkline.points : [];
    if (points.length < 2) return '';

    const w = 240;
    const h = 50;
    const padX = 6;
    const padY = 8;
    const vals = points.map((p) => Number(p.value) || 0);
    const target = typeof sparkline.target === 'number' ? sparkline.target : null;
    const min = Math.min(...vals, target ?? Infinity);
    const max = Math.max(...vals, target ?? -Infinity);
    const span = max - min || 1;

    const mapY = (v) => padY + ((max - v) / span) * (h - padY * 2);
    const coords = points.map((p, idx) => ({
        x: padX + (idx / (points.length - 1)) * (w - padX * 2),
        y: mapY(Number(p.value) || 0),
        label: String(p.label || ''),
        value: Number(p.value) || 0
    }));

    const projIdx = typeof sparkline.projectionStartIdx === 'number'
        ? Math.max(0, Math.min(coords.length - 1, sparkline.projectionStartIdx))
        : null;
    const histCoords = projIdx !== null ? coords.slice(0, projIdx + 1) : coords;
    const projCoords = projIdx !== null && projIdx < coords.length - 1 ? coords.slice(projIdx) : [];

    const linePath = buildSmoothPath(histCoords);
    const projPath = projCoords.length > 1 ? buildSmoothPath(projCoords) : '';
    const areaPath = `${linePath} L ${histCoords[histCoords.length - 1].x.toFixed(1)} ${h} L ${histCoords[0].x.toFixed(1)} ${h} Z`;
    const gradId = `tel-grad-${escapeHTML(String(id).replace(/[^a-zA-Z0-9_-]/g, '_'))}`;
    const targetY = target !== null ? mapY(target) : null;
    const unit = escapeHTML(sparkline.unit || '');

    const toneColors = {
        success: '#10b981',
        primary: '#2563eb',
        warning: '#f59e0b',
        danger: '#ef4444'
    };
    const strokeHex = toneColors[sparkline.tone] || toneColors.success;

    const dots = coords.map((c) => {
        const below = target !== null && c.value < target;
        return `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="2.6" fill="${below ? '#f59e0b' : strokeHex}" stroke="#fff" stroke-width="1"/>`;
    }).join('');

    const serialized = escapeHTML(JSON.stringify(coords.map((c) => ({ x: Number(c.x.toFixed(1)), y: Number(c.y.toFixed(1)), label: c.label, value: c.value, unit }))));

    return `
        <div class="ui-telemetry-spark" data-spark-points="${serialized}">
            <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="ui-telemetry-spark__svg" aria-hidden="true">
                <defs>
                    <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="${strokeHex}" stop-opacity="0.18"/>
                        <stop offset="100%" stop-color="${strokeHex}" stop-opacity="0"/>
                    </linearGradient>
                </defs>
                ${targetY !== null ? `<line x1="0" y1="${targetY.toFixed(1)}" x2="${w}" y2="${targetY.toFixed(1)}" stroke="rgba(148,163,184,0.65)" stroke-width="1" stroke-dasharray="3 3"/>` : ''}
                <path d="${areaPath}" fill="url(#${gradId})"/>
                <path d="${linePath}" fill="none" stroke="${strokeHex}" stroke-width="1.8" stroke-linecap="round"/>
                ${projPath ? `<path d="${projPath}" fill="none" stroke="${strokeHex}" stroke-width="1.6" stroke-dasharray="3 3" stroke-linecap="round"/>` : ''}
                ${dots}
                <circle class="ui-telemetry-spark__cursor" cx="0" cy="0" r="3.5" fill="${strokeHex}" stroke="#fff" stroke-width="1.5" hidden/>
            </svg>
            ${target !== null ? `<span class="ui-telemetry-spark__target">Target ${escapeHTML(String(target))}${unit}</span>` : ''}
            <div class="ui-telemetry-spark__tip" hidden></div>
        </div>
    `;
}

export function bindTelemetrySparklines(container, signal) {
    if (!container) return;
    $on(container, 'pointermove', (e) => {
        const box = e.target.closest('.ui-telemetry-spark');
        if (!box) return;
        let pts;
        try { pts = JSON.parse(box.dataset.sparkPoints || '[]'); } catch { return; }
        if (!pts.length) return;
        const rect = box.getBoundingClientRect();
        const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / (rect.width || 1)));
        const idx = Math.round(relX * (pts.length - 1));
        const pt = pts[idx];
        if (!pt) return;
        const cursor = box.querySelector('.ui-telemetry-spark__cursor');
        const tip = box.querySelector('.ui-telemetry-spark__tip');
        if (cursor) {
            cursor.setAttribute('cx', String(pt.x));
            cursor.setAttribute('cy', String(pt.y));
            cursor.removeAttribute('hidden');
        }
        if (tip) {
            tip.textContent = `${pt.label ? `${pt.label}  ` : ''}${pt.value}${pt.unit || ''}`;
            tip.style.left = `${Math.min(78, Math.max(12, relX * 100))}%`;
            tip.hidden = false;
        }
    }, { signal });

    $on(container, 'pointerout', (e) => {
        const box = e.target.closest('.ui-telemetry-spark');
        if (!box || box.contains(e.relatedTarget)) return;
        box.querySelector('.ui-telemetry-spark__cursor')?.setAttribute('hidden', '');
        const tip = box.querySelector('.ui-telemetry-spark__tip');
        if (tip) tip.hidden = true;
    }, { signal });
}

export default { renderTelemetrySparkline, bindTelemetrySparklines };
