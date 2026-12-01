/**
 * @fileoverview advisor-data - Constructor en vivo de hallazgos y notificaciones para Advisor Center
 * @module shared/ui/components/header/advisor-data
 */

const TYPE_TO_SEVERITY = {
    error: { severity: 'error', label: 'ERROR' },
    warning: { severity: 'warning', label: 'AUDITORÍA' },
    success: { severity: 'success', label: 'ÓPTIMO' },
    info: { severity: 'info', label: 'INFORMACIÓN' }
};

function buildPromptText({ title, entity, issue, desc, category }) {
    return [
        `[BUCA AI Advisor] ${title}`,
        `Categoría: ${category} | Entidad: ${entity}`,
        issue ? `Hallazgo: ${issue}` : '',
        desc && desc !== issue ? `Detalle: ${desc}` : '',
        'Indícame los pasos recomendados para diagnosticar o resolver este aviso en BUCA AI.'
    ].filter(Boolean).join('\n');
}

function mapNotificationToAdvisor(notif, currentUid) {
    const meta = notif.metadata && typeof notif.metadata === 'object' ? notif.metadata : {};
    const isRead = Boolean(currentUid && Array.isArray(notif.read_by) && notif.read_by.includes(currentUid));
    const sev = TYPE_TO_SEVERITY[notif.type] || TYPE_TO_SEVERITY.info;
    const category = meta.category || 'Sistema';
    const entity = meta.entity || 'Notificación de Cuenta';
    const desc = notif.message || 'Evento registrado en public.notifications.';
    const issue = meta.issue && meta.issue !== desc ? meta.issue : '';

    const item = {
        id: String(notif.id),
        isRemote: true,
        timestamp: notif.timestamp || null,
        category,
        categoryKey: meta.categoryKey || (notif.type === 'warning' || notif.type === 'error' ? 'Security' : 'Health'),
        status: isRead ? 'archived' : 'unread',
        severity: meta.severity || sev.severity,
        severityLabel: meta.severityLabel || sev.label,
        title: notif.title || 'Aviso del Sistema',
        entity,
        entityIcon: meta.entityIcon || 'bi-bell',
        issue,
        desc,
        resolveAction: meta.resolveAction || 'ui:open_activity_log',
        resolveLabel: meta.resolveLabel || 'Ver Bitácora',
        resolveTab: meta.resolveTab || ''
    };
    item.prompt = meta.prompt || buildPromptText(item);
    return item;
}

function buildSystemDiagnostics(session = {}) {
    const hasMfa = Boolean(session.isAAL2Verified);
    const tenantId = session.tenantId || null;
    const bnePerf = typeof document !== 'undefined'
        ? (document.documentElement.getAttribute('bne-perf') || 'L2')
        : 'L2';

    const items = [
        {
            id: 'sys-mfa-status',
            isRemote: false,
            category: 'Autenticación',
            categoryKey: 'Security',
            status: hasMfa ? 'archived' : 'unread',
            severity: hasMfa ? 'success' : 'warning',
            severityLabel: hasMfa ? 'ÓPTIMO' : 'RECOMENDADO',
            title: hasMfa ? 'Protección Multi-Factor AAL2 Activa' : 'Doble Factor 2FA pendiente',
            entity: 'Supabase Auth',
            entityIcon: 'bi-shield-lock',
            issue: hasMfa
                ? 'La sesión actual cuenta con verificación TOTP AAL2 activa conforme a NIST SP 800-63B.'
                : 'Tu sesión opera en nivel AAL1. Configura Google Authenticator (TOTP) en Seguridad para proteger cierres de caja.',
            desc: hasMfa
                ? 'Autenticación en dos pasos verificada en la sesión actual.'
                : 'Activa 2FA TOTP en Perfil > Seguridad & 2FA para elevar a AAL2.',
            resolveAction: 'profile:open',
            resolveTab: 'security',
            resolveLabel: hasMfa ? 'Revisar Seguridad' : 'Configurar 2FA'
        },
        {
            id: 'sys-tenant-isolation',
            isRemote: false,
            category: 'Multi-Tenant',
            categoryKey: 'Health',
            status: 'archived',
            severity: 'success',
            severityLabel: 'ÓPTIMO',
            title: 'Aislamiento RLS por Unidad Activo',
            entity: tenantId ? `Tenant: ${String(tenantId).slice(0, 12)}` : 'Contexto Personal',
            entityIcon: 'bi-diagram-3',
            issue: 'Las consultas y políticas RLS en PostgreSQL aíslan los registros por tenant_id y user_id.',
            desc: tenantId
                ? 'Operando dentro de unidad comercial aislada mediante RLS.'
                : 'Sin unidad comercial seleccionada; operando en espacio personal.',
            resolveAction: 'ui:open_activity_log',
            resolveLabel: 'Auditar Actividad'
        },
        {
            id: 'sys-bne-perf',
            isRemote: false,
            category: 'Rendimiento',
            categoryKey: 'Performance',
            status: 'archived',
            severity: 'info',
            severityLabel: `BENE ${bnePerf}`,
            title: `Motor Gráfico BENE en Modo ${bnePerf}`,
            entity: 'BENE (Balanced Effect Neural Engine)',
            entityIcon: 'bi-speedometer2',
            issue: `El motor gráfico opera actualmente en perfil ${bnePerf} con respaldo sólido L0 disponible para GPUs integradas.`,
            desc: 'Calibración automática de desenfoque y animaciones activa.',
            resolveAction: 'ui:open_performance',
            resolveLabel: 'Calibrar Motor BENE'
        }
    ];

    return items.map(item => ({ ...item, prompt: buildPromptText(item) }));
}

export function buildLiveAdvisors(notifications = [], session = {}) {
    const uid = session?.user?.uid || null;
    const remoteItems = (Array.isArray(notifications) ? notifications : []).map(n => mapNotificationToAdvisor(n, uid));
    const systemItems = buildSystemDiagnostics(session);
    return [...remoteItems, ...systemItems];
}
