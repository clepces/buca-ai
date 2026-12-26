/**
 * @fileoverview base-forex-adapter - Contrato base extensible para adaptadores monetarios
 * @module core/services/forex/adapters/base-forex-adapter
 */

export class BaseForexAdapter {
    /**
     * @param {string} name - Nombre identificador del proveedor
     * @param {number} priority - Orden de prioridad en la cascada (menor número = mayor prioridad)
     */
    constructor(name, priority = 10) {
        this.name = name;
        this.priority = priority;
    }

    /**
     * Verifica si el adaptador tiene la configuración requerida para operar.
     * @returns {Promise<boolean>|boolean}
     */
    isAvailable() {
        return true;
    }

    /**
     * Ejecuta fetch con AbortController y timeout de seguridad (8000 ms por defecto).
     * @param {string} url
     * @param {RequestInit} [options={}]
     * @param {number} [timeoutMs=8000]
     * @returns {Promise<Response>}
     */
    async fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            return await fetch(url, { ...options, signal: controller.signal });
        } finally {
            clearTimeout(timer);
        }
    }

    /**
     * Consulta las tasas oficiales BCV (USD y EUR).
     * @returns {Promise<Object>}
     */
    async fetchBCV() {
        throw new Error(`[${this.name}] Método fetchBCV() no implementado.`);
    }

    /**
     * Consulta la tasa de referencia paralela o cripto (USDT/VES).
     * @returns {Promise<Object>}
     */
    async fetchParallel() {
        throw new Error(`[${this.name}] Método fetchParallel() no implementado.`);
    }

    /**
     * Consulta las intervenciones cambiarias del BCV (opcional).
     * @returns {Promise<{ current: Object|null, list: Array }>}
     */
    async fetchInterventions() {
        return { current: null, list: [] };
    }

    /**
     * Consulta el histórico de tasas BCV por año (opcional).
     * @param {number} year
     * @returns {Promise<Array>}
     */
    async fetchHistory(_year) {
        return [];
    }
}

export default BaseForexAdapter;
