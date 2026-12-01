/**
 * @fileoverview AuditTerminalModal - Consola de Auditoría y Trazabilidad sobre ModalServiceV2 (nav-top)
 * @module shared/ui/components/audit/audit-terminal-modal
 */
import { modalServiceV2 } from '@/shared/ui/services/modal/modal-service-v2.js';
import { renderButton } from '@/shared/ui/primitives/ui-button.js';
import { renderField } from '@/shared/ui/primitives/ui-field.js';
import { terminalTemplate, auditWhatsNewTemplate, auditDocsTemplate, auditLogsRowsTemplate } from './terminal-template.js';
import { ActivityLogService } from '@/core/services/ActivityLogService.js';
import { sessionState } from '@/core/state/session.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { $id, $mount, $on } from '@/shared/utils/dom.js';

export const AuditTerminalModal = {
    async show(initialView = 'logs') {
        const tenant = sessionState.get()?.tenantId || 'personal';
        const bnePerf = typeof document !== 'undefined'
            ? (document.documentElement.getAttribute('bne-perf') || 'L2')
            : 'L2';
        let logs = [];
        let category = 'all';
        let search = '';
        let modalCtx = null;
        const cmdHistory = [];
        let historyIdx = -1;

        const fetchLogs = async () => {
            logs = await ActivityLogService.getRecentActivities(25, category);
        };

        const renderLogsView = (panel) => {
            const q = search.trim().toLowerCase();
            const filtered = logs.filter(l => !q || `${l.action} ${l.title} ${l.description}`.toLowerCase().includes(q));
            const catSelect = renderField({
                id: 'audit-cat-filter',
                type: 'select',
                value: category,
                options: [
                    { value: 'all', label: 'Todas las categorías' },
                    { value: 'operaciones', label: 'Operaciones' },
                    { value: 'seguridad', label: 'Seguridad' }
                ],
                className: 'mb-0'
            });
            const refreshBtn = renderButton({
                id: 'btn-audit-refresh',
                variant: 'outline',
                size: 'sm',
                iconLeft: 'bi-arrow-clockwise',
                label: 'Actualizar',
                attrs: { 'data-tooltip': 'Recargar bitácora (R)' }
            });

            $mount(panel, `
                <div class="audit-toolbar">
                    <div class="d-flex align-items-center gap-2 flex-wrap">
                        <div>${catSelect}</div>
                        <span class="badge bg-body-tertiary text-muted border rounded-pill px-2 py-1 x-small font-monospace d-inline-flex align-items-center gap-1">
                            <i class="bi bi-building" aria-hidden="true"></i>Tenant: ${escapeHTML(tenant)}
                        </span>
                    </div>
                    <div class="d-flex align-items-center gap-2">
                        <span class="x-small text-muted">${filtered.length} registro(s)</span>
                        ${refreshBtn}
                    </div>
                </div>
                <div class="d-flex flex-column gap-2">${auditLogsRowsTemplate(filtered)}</div>
            `);
        };

        const appendShellLine = (text, tone = 'info') => {
            const out = $id('bene-shell-output');
            if (!out) return;
            const row = document.createElement('div');
            row.className = `bene-shell__line--${tone}`;
            row.textContent = text;
            out.appendChild(row);
            out.scrollTop = out.scrollHeight;
        };

        const runShellCommand = async (rawCmd) => {
            const cmd = String(rawCmd || '').trim().toLowerCase();
            if (!cmd) return;
            cmdHistory.push(cmd);
            historyIdx = cmdHistory.length;
            appendShellLine(`buca@bene:~$ ${cmd}`, 'cmd');
            if (cmd === 'clear') {
                const out = $id('bene-shell-output');
                if (out) out.replaceChildren();
                appendShellLine('sys.shell: Consola limpiada.', 'muted');
                return;
            }
            if (cmd === 'help') {
                appendShellLine('Comandos disponibles: help, bene, session, logs, storage, clear', 'ok');
                return;
            }
            if (cmd === 'bene') {
                const lvl = document.documentElement.getAttribute('bne-perf') || 'L2';
                const mem = performance?.memory?.usedJSHeapSize
                    ? `${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB`
                    : 'N/D';
                appendShellLine(`bene.perf=${lvl} | online=${navigator.onLine} | jsHeap=${mem}`, 'ok');
                return;
            }
            if (cmd === 'session') {
                const sess = sessionState.get() || {};
                appendShellLine(`user=${sess.userId || 'anon'} | tenant=${sess.tenantId || 'personal'} | role=${sess.role || 'user'}`, 'ok');
                return;
            }
            if (cmd === 'logs') {
                await fetchLogs();
                appendShellLine(`public.activity_log: ${logs.length} registro(s) recientes cargados (${category}).`, 'ok');
                return;
            }
            if (cmd === 'storage') {
                const lsCount = typeof localStorage !== 'undefined' ? localStorage.length : 0;
                const ssCount = typeof sessionStorage !== 'undefined' ? sessionStorage.length : 0;
                appendShellLine(`localStorage=${lsCount} clave(s) | sessionStorage=${ssCount} clave(s)`, 'ok');
                return;
            }
            appendShellLine(`Comando no reconocido: "${cmd}". Usa "help".`, 'warn');
        };

        const searchCenter = renderField({
            id: 'audit-header-search',
            type: 'search',
            placeholder: 'Buscar evento, acción o detalle...',
            icon: 'bi-search',
            kbd: '/',
            className: 'mb-0'
        });

        modalServiceV2.showModal({
            id: 'audit-terminal-modal',
            scope: 'global',
            size: 'lg',
            layout: 'nav-top',
            mobileMode: 'sheet',
            loading: true,
            header: {
                left: {
                    icon: 'bi-terminal',
                    title: 'Consola de Auditoría & Trazabilidad',
                    subtitle: 'Registro inmutable de eventos y telemetría BENE',
                    badge: { text: 'ONLINE', tone: 'success' }
                },
                center: { html: searchCenter },
                right: { showGlobalControls: { ai: true, help: true, resize: true, more: false } }
            },
            body: {
                activeView: ['logs', 'terminal'].includes(initialView) ? initialView : 'logs',
                preserveState: false,
                whatsNew: {
                    label: 'Novedades',
                    tooltip: 'Novedades de Consola & Shell',
                    render: () => auditWhatsNewTemplate()
                },
                docs: {
                    label: 'Documentación',
                    tooltip: 'Documentación de Consola',
                    render: () => auditDocsTemplate()
                },
                views: [
                    {
                        id: 'logs',
                        label: 'Bitácora Supabase',
                        icon: 'bi-clock-history',
                        render: () => '<div class="audit-logs-mount"></div>',
                        onEnter: ({ panel }) => {
                            renderLogsView(panel);
                        }
                    },
                    {
                        id: 'terminal',
                        label: 'Shell BENE',
                        icon: 'bi-cpu',
                        render: () => {
                            const memMb = performance?.memory?.usedJSHeapSize
                                ? `${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB`
                                : 'N/D';
                            return terminalTemplate({
                                profile: bnePerf,
                                online: typeof navigator !== 'undefined' ? navigator.onLine : true,
                                memory: memMb,
                                tenant,
                                uptime: Math.floor(performance.now() / 1000)
                            });
                        }
                    }
                ]
            },
            footer: {
                scope: 'view',
                left: '<span class="x-small text-muted"><i class="bi bi-shield-lock me-1"></i>Tabla inmutable: <code>public.activity_log</code></span>',
                right: `${renderButton({ variant: 'ghost', size: 'sm', pill: true, iconLeft: 'bi-lightbulb', label: 'Asesores', action: 'ui:open_advisors_modal' })}${renderButton({ variant: 'primary', size: 'sm', pill: true, label: 'Cerrar', action: 'ui:close_modal' })}`
            },
            onHelp: () => modalCtx?.notifyHeader('info', 'Atajos: / Buscar · R Actualizar bitácora · Esc Cerrar', 4000),
            onOpen: async (ctx) => {
                modalCtx = ctx;
                await fetchLogs();
                if (!modalServiceV2.isOpen('audit-terminal-modal')) return;
                ctx.setLoading(false);
                if (ctx.contentEl?.querySelector('.audit-logs-mount, .audit-toolbar, .ui-modal__state')) {
                    renderLogsView(ctx.contentEl);
                }

                const searchInput = $id('audit-header-search');
                if (searchInput) {
                    $on(searchInput, 'input', () => {
                        search = searchInput.value;
                        if ($id('audit-cat-filter')) renderLogsView(ctx.contentEl);
                    }, { signal: ctx.signal });
                }
                $on(ctx.contentEl, 'change', async (e) => {
                    if (e.target.id === 'audit-cat-filter') {
                        category = e.target.value;
                        await fetchLogs();
                        renderLogsView(ctx.contentEl);
                    }
                }, { signal: ctx.signal });
                $on(ctx.contentEl, 'click', async (e) => {
                    const shellBtn = e.target.closest('[data-shell-cmd]');
                    if (shellBtn) {
                        await runShellCommand(shellBtn.dataset.shellCmd);
                        return;
                    }
                    if (e.target.closest('#bene-shell-copy')) {
                        const out = $id('bene-shell-output');
                        if (out && navigator.clipboard?.writeText) {
                            await navigator.clipboard.writeText(out.innerText || '');
                            ctx.notifyHeader('success', 'Salida copiada al portapapeles.', 2000);
                        }
                        return;
                    }
                    if (e.target.closest('#btn-audit-refresh')) {
                        ctx.setLoading(true);
                        await fetchLogs();
                        ctx.setLoading(false);
                        renderLogsView(ctx.contentEl);
                        ctx.notifyHeader('success', 'Bitácora actualizada.', 2000);
                    }
                }, { signal: ctx.signal });
                $on(ctx.contentEl, 'keydown', (e) => {
                    if (e.target.id !== 'bene-shell-input' || cmdHistory.length === 0) return;
                    if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        historyIdx = Math.max(0, historyIdx - 1);
                        e.target.value = cmdHistory[historyIdx] || '';
                    } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        historyIdx = Math.min(cmdHistory.length, historyIdx + 1);
                        e.target.value = cmdHistory[historyIdx] || '';
                    }
                }, { signal: ctx.signal });
                $on(ctx.contentEl, 'submit', async (e) => {
                    if (e.target.id !== 'bene-shell-form') return;
                    e.preventDefault();
                    const input = $id('bene-shell-input');
                    if (!input) return;
                    const cmd = input.value;
                    input.value = '';
                    await runShellCommand(cmd);
                }, { signal: ctx.signal });
                $on(ctx.modalEl, 'keydown', (e) => {
                    const tag = document.activeElement?.tagName;
                    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
                    if (e.key === '/') { e.preventDefault(); searchInput?.focus(); }
                    else if (e.key.toLowerCase() === 'r') { $id('btn-audit-refresh')?.click(); }
                }, { signal: ctx.signal });
            }
        });
    }
};

export default AuditTerminalModal;
