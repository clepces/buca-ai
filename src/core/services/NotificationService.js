/**
 * @fileoverview NotificationService - Re-export de retrocompatibilidad.
 * @deprecated Usa AdvisorService directamente: import { AdvisorService } from '@/core/services/AdvisorService.js';
 * Este archivo se mantiene temporalmente para no romper imports existentes.
 */
export { AdvisorService, AdvisorService as NotificationService } from './AdvisorService.js';
export { default } from './AdvisorService.js';
