// frontend/src/services/relationService.js
import api from './api';

export const relationService = {
  // Envoyer une invitation
  sendInvitation: async (contactId) => {
    const response = await api.post('/relations/invite', {
      contactId
    });
    return response.data;
  },

  // Accepter une invitation
  acceptInvitation: async (relationId) => {
    const response = await api.post('/relations/accept', {
      relationId
    });
    return response.data;
  },

  // Annuler une invitation
  cancelInvitation: async (relationId) => {
    const response = await api.delete(`/relations/invite/${relationId}`);
    return response.data;
  },

  // Récupérer les invitations en attente
  getPendingInvitations: async () => {
    const response = await api.get('/relations/invitations');
    return response.data;
  },

  // Récupérer les contacts
  getContacts: async () => {
    const response = await api.get('/relations/contacts');
    return response.data;
  },

  // Supprimer un contact
  removeContact: async (relationId) => {
    const response = await api.delete(`/relations/contact/${relationId}`);
    return response.data;
  },

  // Bloquer un utilisateur
  blockUser: async (blockedUserId) => {
    const response = await api.post('/relation/block', {
      blockedUserId
    });
    return response.data;
  },

  // Débloquer un utilisateur
  unblockUser: async (blockedUserId) => {
    const response = await api.post('/relation/unblock', {
      blockedUserId
    });
    return response.data;
  }
};