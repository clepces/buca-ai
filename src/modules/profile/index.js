/**
 * Módulo de Perfil & Identidad BUSA-I
 * =========================================================================
 * Responsable de la gestión del perfil del operador, ficha laboral,
 * configuración de seguridad, PIN universal y dispositivos confiables.
 */
import { eventBus } from '@/core/eventBus/index.js';
import { Logger } from '@/shared/utils/logger.js';
import ProfileController from './ProfileController.js';

export const ProfileModule = {
    isInitialized: false,

    async init() {
        if (this.isInitialized) return;
        this.isInitialized = true;
        Logger.info({ layer: 'MODULE', role: 'CLASS', target: 'Profile', message: 'Módulo de perfil inicializado.' });

        // Escuchar eventos de apertura del perfil
        eventBus.on('profile:open_modal', (data) => {
            ProfileController.init(data?.tab || 'general');
        });
        eventBus.on('profile:open', (p) => {
            ProfileController.init(p?.tab || 'general');
        });
    },

    ProfileController
};

export default ProfileModule;
