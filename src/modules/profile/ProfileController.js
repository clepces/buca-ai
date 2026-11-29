/**
 * ProfileController - Facade de compatibilidad del módulo de perfil
 * @module modules/profile/ProfileController
 */
import { ProfileModal } from './components/profile-modal.js';
import { Logger } from '@/shared/utils/logger.js';

export const ProfileController = {
    init(initialTab = 'general') {
        Logger.debug({ layer: 'UI', role: 'CLASS', target: 'ProfileController', message: `Abriendo perfil en "${initialTab}".` });
        return ProfileModal.show(initialTab);
    }
};

export default ProfileController;
