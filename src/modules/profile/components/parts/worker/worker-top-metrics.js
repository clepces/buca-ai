/**
 * @fileoverview worker-top-metrics - Métricas operativas honestas & Estado Operativo para Perfil Laboral
 * @module modules/profile/components/parts/worker/worker-top-metrics
 */
import { escapeHTML } from '@/shared/utils/security.js';

export function renderWorkerTopMetrics({ repScore = 0, shiftsCount = 0, skillsCount = 0, availStatus = 'available' }) {
    const hasHistory = Number(shiftsCount) > 0;
    const scoreDisplay = hasHistory && Number(repScore) > 0 ? Number(repScore).toFixed(1) : '—';
    const scoreBadge = hasHistory && Number(repScore) >= 4
        ? '<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill profile-badge-micro"><i class="bi bi-star-fill me-1"></i>Valoración Destacada</span>'
        : '<span class="badge bg-secondary-subtle text-secondary border rounded-pill profile-badge-micro"><i class="bi bi-clock me-1"></i>Sin evaluaciones aún</span>';

    const shiftsBadge = hasHistory
        ? '<span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill profile-badge-micro"><i class="bi bi-shield-check me-1"></i>Jornadas Verificadas</span>'
        : '<span class="badge bg-secondary-subtle text-secondary border rounded-pill profile-badge-micro"><i class="bi bi-journal me-1"></i>Sin turnos registrados</span>';

    const compLabel = skillsCount > 0 ? `${skillsCount} hab.` : '—';
    const compBadge = skillsCount > 0
        ? '<span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill profile-badge-micro"><i class="bi bi-award me-1"></i>Perfil Activo</span>'
        : '<span class="badge bg-secondary-subtle text-secondary border rounded-pill profile-badge-micro"><i class="bi bi-plus-circle me-1"></i>Agrega habilidades</span>';

    const statusColors = {
        available: { badge: 'bg-success-subtle text-success border-success-subtle', label: 'En Línea' },
        busy: { badge: 'bg-warning-subtle text-warning-emphasis border-warning-subtle', label: 'En Arqueo' },
        on_leave: { badge: 'bg-info-subtle text-info-emphasis border-info-subtle', label: 'Guardia' },
        offline: { badge: 'bg-secondary-subtle text-secondary', label: 'Offline' }
    };
    const st = statusColors[availStatus] || statusColors.available;

    return `
        <div class="row g-3 mb-4">
            <div class="col-12 col-sm-6 col-md-3">
                <div class="profile-top-metric-card">
                    <div>
                        <div class="d-flex align-items-center justify-content-between mb-1">
                            <span class="metric-label-title">Reputación Operativa</span>
                            <i class="bi bi-star-fill text-warning fs-5"></i>
                        </div>
                        <div class="d-flex align-items-baseline gap-1 mb-1">
                            <span class="metric-val-hero text-main">${scoreDisplay}</span>
                            <span class="small text-muted fw-bold">/ 5.0</span>
                        </div>
                    </div>
                    <div>${scoreBadge}</div>
                </div>
            </div>

            <div class="col-12 col-sm-6 col-md-3">
                <div class="profile-top-metric-card">
                    <div>
                        <div class="d-flex align-items-center justify-content-between mb-1">
                            <span class="metric-label-title">Turnos de Servicio</span>
                            <i class="bi bi-check2-circle text-primary fs-5"></i>
                        </div>
                        <div class="d-flex align-items-baseline gap-1 mb-1">
                            <span class="metric-val-hero text-primary font-monospace">${Number(shiftsCount)}</span>
                            <span class="small text-muted fw-bold">jornadas</span>
                        </div>
                    </div>
                    <div>${shiftsBadge}</div>
                </div>
            </div>

            <div class="col-12 col-sm-6 col-md-3">
                <div class="profile-top-metric-card">
                    <div>
                        <div class="d-flex align-items-center justify-content-between mb-1">
                            <span class="metric-label-title">Competencias</span>
                            <i class="bi bi-award-fill text-success fs-5"></i>
                        </div>
                        <div class="d-flex align-items-baseline gap-1 mb-1">
                            <span id="worker-comp-count" class="metric-val-hero text-success">${compLabel}</span>
                        </div>
                    </div>
                    <div id="worker-comp-badge">${compBadge}</div>
                </div>
            </div>

            <div class="col-12 col-sm-6 col-md-3">
                <div class="profile-top-metric-card">
                    <div>
                        <div class="d-flex align-items-center justify-content-between mb-1.5">
                            <span class="metric-label-title">Estado Operativo</span>
                            <span id="status-badge-pill" class="badge ${st.badge} border profile-badge-micro">${escapeHTML(st.label)}</span>
                        </div>
                        <select id="worker-avail-status" class="form-select form-select-sm glass-input fw-semibold mb-1" aria-label="Estado operativo">
                            <option value="available" ${availStatus === 'available' ? 'selected' : ''}>Disponible en Turno</option>
                            <option value="busy" ${availStatus === 'busy' ? 'selected' : ''}>Ocupado en Arqueo</option>
                            <option value="on_leave" ${availStatus === 'on_leave' ? 'selected' : ''}>Guardia / Supervisión</option>
                            <option value="offline" ${availStatus === 'offline' ? 'selected' : ''}>Fuera de Servicio</option>
                        </select>
                    </div>
                    <div class="pt-1 border-top profile-subtext-micro text-muted">
                        Visible para comercios afiliados
                    </div>
                </div>
            </div>
        </div>
    `;
}
