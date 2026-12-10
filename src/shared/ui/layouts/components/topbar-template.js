/**
 * @fileoverview topbar-template - Header Corporativo BUCA AI (Supabase Studio Pattern)
 * @module shared/ui/layouts/components/topbar-template
 */
import { sessionState } from '@/core/state/session.js';
import { FeedbackPanel } from '@/shared/ui/components/header/feedback-panel.js';
import { HelpPanel } from '@/shared/ui/components/header/help-panel.js';
import { AdvisorPanel } from '@/shared/ui/components/header/advisor-panel.js';
import { ProfilePanel } from '@/shared/ui/components/header/ProfilePanel.js';
import { resolveBreadcrumbData, renderWsNavPanel, renderBizSelectorPanel } from '@/shared/ui/components/header/breadcrumb-panels.js';
import { escapeHTML } from '@/shared/utils/security.js';
import { ENV } from '@/core/config/environment.js';

export function renderTopBar() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const logoSrc = `/assets/icons/logo-${currentTheme === 'dark' ? 'light' : 'dark'}.svg`;
    const state = sessionState.get();
    const user = state.user || {};
    const displayName = user.displayName || user.username || (user.email ? user.email.split('@')[0] : 'Usuario');
    const initials = displayName.split(/[\s._-]+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'U';
    const versionTag = `v${ENV.APP_VERSION}`;
    const { bizName, hasBiz, bizStatus, roleLabel } = resolveBreadcrumbData(state);

    /* Header Breadcrumb (Estilo Supabase):
     * Logo / [Workspace (ROL) ↨] / [NombreNegocio (ESTADO) ↨] */
    const bizSelector = `
        <div class="dropdown-wrapper position-relative d-inline-flex align-items-center gap-1.5 ${hasBiz ? '' : 'd-none'}" id="dw-panel-biz-selector" data-align="left">
            <span class="header-breadcrumb-sep text-muted opacity-40">/</span>
            <button type="button" class="header-crumb-selector d-inline-flex align-items-center gap-1.5" data-action="header:open_biz_selector" data-target="panel-biz-selector" data-tooltip="Cambiar unidad comercial (Ctrl + B)">
                <i class="bi bi-shop text-primary flex-shrink-0"></i>
                <span class="header-crumb-selector__label text-truncate" id="header-biz-name" style="max-width:190px">${escapeHTML(bizName)}</span>
                <span class="badge bg-warning-subtle text-warning rounded-pill x-small flex-shrink-0 ${bizStatus === 'PAUSADA' ? '' : 'd-none'}" id="header-biz-status">${bizStatus}</span>
                <i class="bi bi-chevron-expand header-crumb-selector__chevron flex-shrink-0" id="header-biz-chevron"></i>
            </button>
            ${renderBizSelectorPanel(state)}
        </div>`;

    return `
        <header class="app-header header--solid shadow-2xs">
            <div class="container-fluid">
                <div class="header-left-identity d-flex align-items-center gap-2">
                    <a href="/workspace" class="navbar-brand-premium d-flex align-items-center gap-2 m-0 text-decoration-none" data-action="router:navigate" data-payload='{"path":"/workspace"}' aria-label="BUCA AI - Inicio">
                        <div class="logo-neural-container d-flex align-items-center justify-content-center p-1.5 rounded-2 bg-subtle border">
                            <img id="app-logo" src="${logoSrc}" alt="Logo BUCA" class="logo-img-premium" width="20" height="20">
                        </div>
                        <div class="brand-collapsible" aria-hidden="true">
                            <span class="brand-name-main fw-bold text-main">BUCA <span class="text-primary">AI</span></span>
                            <span class="badge bg-secondary-subtle text-muted rounded-pill px-2 py-0.5 x-small font-monospace brand-version-badge">${versionTag}</span>
                        </div>
                        <div class="brand-hover-tooltip" role="tooltip" aria-hidden="true">
                            <strong class="brand-hover-tooltip__name">BUCA AI</strong>
                            <span class="brand-hover-tooltip__version">${versionTag}</span>
                        </div>
                    </a>

                    <span class="header-breadcrumb-sep text-muted opacity-40 d-none d-md-inline">/</span>
                    <div class="header-breadcrumb-ctx d-none d-md-flex align-items-center gap-1.5">
                        <div class="dropdown-wrapper position-relative d-inline-flex align-items-center" id="dw-panel-ws-nav" data-align="left">
                            <button type="button" class="header-crumb-selector d-inline-flex align-items-center gap-1.5" data-action="header:toggle_panel" data-target="panel-ws-nav" data-tooltip="Contexto de Cuenta y Workspace">
                                <i class="bi bi-grid-1x2-fill text-primary flex-shrink-0"></i>
                                <span class="flex-shrink-0">Workspace</span>
                                <span class="badge bg-primary-subtle text-primary rounded-pill x-small flex-shrink-0" id="header-ws-role">${roleLabel}</span>
                                <i class="bi bi-chevron-expand header-crumb-selector__chevron flex-shrink-0"></i>
                            </button>
                            ${renderWsNavPanel(state)}
                        </div>
                        ${bizSelector}
                    </div>
                </div>

                <div class="header-center-zone flex-grow-1"></div>

                <div class="header-right d-flex align-items-center gap-1.5">
                    <div class="dropdown-wrapper position-relative" id="dw-panel-feedback">
                        <button type="button" class="btn btn-sm header-btn-feedback d-flex align-items-center gap-1.5 px-2.5 py-1" data-action="header:toggle_panel" data-target="panel-feedback" data-tooltip="Compartir Feedback">
                            <i class="bi bi-chat-square-text"></i>
                            <span class="d-none d-sm-inline">Feedback</span>
                        </button>
                        ${FeedbackPanel.render()}
                    </div>
                    <button type="button" class="btn btn-sm header-btn-search d-flex align-items-center gap-2 px-2.5 py-1" data-action="ui:open_search_palette" data-tooltip="Buscar o comandos (Ctrl + K)">
                        <i class="bi bi-search"></i>
                        <span class="d-none d-md-inline">Buscar...</span>
                        <kbd class="d-none d-lg-inline-block px-1.5 py-0.2 rounded border x-small">Ctrl K</kbd>
                    </button>
                    <span class="header-divider d-none d-sm-inline-block"></span>
                    <div class="dropdown-wrapper position-relative" id="dw-panel-help">
                        <button type="button" class="btn btn-sm header-circle-btn" data-action="header:toggle_panel" data-target="panel-help" data-tooltip="Centro de Ayuda (Ctrl + /)">
                            <i class="bi bi-question-circle fs-6"></i>
                        </button>
                        ${HelpPanel.render()}
                    </div>
                    <div class="dropdown-wrapper position-relative" id="dw-panel-advisor">
                        <button type="button" class="btn btn-sm header-circle-btn position-relative" data-action="header:toggle_panel" data-target="panel-advisor" data-tooltip="Advisor Center (Ctrl + .)">
                            <i class="bi bi-lightbulb fs-6"></i>
                            <span class="position-absolute top-1 end-1 p-1 bg-warning rounded-circle notif-glow-dot d-none"></span>
                        </button>
                        ${AdvisorPanel.render()}
                    </div>
                    <button type="button" class="btn btn-sm header-circle-btn d-none d-sm-inline-flex" data-action="ui:open_activity_log" data-tooltip="Consola de Auditoría (Ctrl + L)">
                        <i class="bi bi-terminal fs-6"></i>
                    </button>
                    <button type="button" class="btn btn-sm header-circle-btn text-primary" data-action="ui:open_ai_assistant" data-tooltip="BUCA AI Copilot (Ctrl + I)">
                        <i class="bi bi-stars fs-6"></i>
                    </button>
                    <span class="header-divider d-none d-sm-inline-block"></span>
                    <div class="dropdown-wrapper position-relative ms-0.5" id="dw-panel-profile">
                        <button type="button" class="btn btn-sm p-0 rounded-circle border-0 header-avatar-trigger" data-action="header:toggle_panel" data-target="panel-profile" data-tooltip="Ajustes de Cuenta (Ctrl + ,)">
                            <div class="user-avatar-circle bg-primary text-white d-flex align-items-center justify-content-center rounded-circle position-relative topbar-avatar">
                                <span class="fw-bold x-small">${initials}</span>
                                <span class="position-absolute bottom-0 end-0 profile-status-dot bg-success border rounded-circle"></span>
                            </div>
                        </button>
                        ${ProfilePanel.render()}
                    </div>
                </div>
            </div>
        </header>
    `;
}

export default renderTopBar;
