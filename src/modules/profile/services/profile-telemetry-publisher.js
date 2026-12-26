/**
 * @fileoverview profile-telemetry-publisher - Publica métricas de perfil laboral en TelemetryService.
 * @module modules/profile/services/profile-telemetry-publisher
 */
import { TelemetryService } from '@/core/services/telemetry-service.js';

export function publishProfileTelemetry({ repScore = 0, shiftsCount = 0, skillsCount = 0 } = {}) {
    const hasHistory = Number(shiftsCount) > 0;
    const scoreVal = hasHistory && Number(repScore) > 0 ? `${Number(repScore).toFixed(1)} / 5.0` : '— / 5.0';

    TelemetryService.publish([
        {
            id: 'profile-reputation',
            domain: 'profile',
            title: 'Reputación Operativa',
            icon: 'bi-star-fill',
            badgeText: hasHistory && Number(repScore) >= 4 ? 'Destacada' : 'Sin evaluar',
            badgeTone: hasHistory && Number(repScore) >= 4 ? 'warning' : 'neutral',
            scope: { surfaces: ['profile-worker', 'workspace-strip'] },
            variants: [{ label: 'Valoración', value: scoreVal, sub: 'Promedio en comercios' }]
        },
        {
            id: 'profile-shifts',
            domain: 'profile',
            title: 'Turnos de Servicio',
            icon: 'bi-check2-circle',
            badgeText: hasHistory ? 'Verificados' : 'Sin turnos',
            badgeTone: hasHistory ? 'primary' : 'neutral',
            scope: { surfaces: ['profile-worker', 'workspace-strip'] },
            variants: [{ label: 'Jornadas', value: String(Number(shiftsCount) || 0), sub: 'Turnos completados' }]
        },
        {
            id: 'profile-skills',
            domain: 'profile',
            title: 'Competencias',
            icon: 'bi-award-fill',
            badgeText: skillsCount > 0 ? 'Activo' : 'Pendiente',
            badgeTone: skillsCount > 0 ? 'success' : 'neutral',
            scope: { surfaces: ['profile-worker', 'workspace-strip'] },
            variants: [{ label: 'Habilidades', value: skillsCount > 0 ? `${skillsCount} hab.` : '—', sub: 'Registradas en ficha' }]
        }
    ]);
}

export default { publishProfileTelemetry };
