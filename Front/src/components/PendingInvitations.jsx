import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Loader2, Bell } from 'lucide-react';
import { relationService } from '../services/relationService';

export default function PendingInvitations({ onAccepted }) {
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [accepting, setAccepting] = useState(null);
  const [show, setShow] = useState(false);

  // Charger les invitations en attente
  useEffect(() => {
    const loadInvitations = async () => {
      try {
        setLoading(true);
        const data = await relationService.getPendingInvitations();
        setInvitations(data || []);
      } catch (error) {
        console.error('Erreur chargement invitations:', error);
      } finally {
        setLoading(false);
      }
    };

    if (show) {
      loadInvitations();
    }
  }, [show]);

  const handleAccept = async (relationId) => {
    try {
      setAccepting(relationId);
      await relationService.acceptInvitation(relationId);
      setInvitations(invitations.filter(inv => inv._id !== relationId));
      onAccepted?.();
    } catch (error) {
      console.error('Erreur acceptation:', error);
      alert('Erreur: ' + error.message);
    } finally {
      setAccepting(null);
    }
  };

  const handleReject = async (relationId) => {
    try {
      setAccepting(relationId);
      await relationService.cancelInvitation(relationId);
      setInvitations(invitations.filter(inv => inv._id !== relationId));
    } catch (error) {
      console.error('Erreur rejet:', error);
      alert('Erreur: ' + error.message);
    } finally {
      setAccepting(null);
    }
  };

  if (!show) {
    return (
      <button
        onClick={() => setShow(true)}
        className="relative px-4 py-2 rounded-lg bg-myYellow hover:bg-yellow-500 text-black font-semibold transition flex items-center gap-2"
      >
        <Bell size={18} />
        Invitations
        {invitations.length > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {invitations.length}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-2xl w-full max-w-md mx-4 max-h-[80vh] flex flex-col">
        
        {/* HEADER */}
        <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            ✉️ Invitations en attente
          </h2>
          <button
            onClick={() => setShow(false)}
            className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            ✕
          </button>
        </div>

        {/* LISTE DES INVITATIONS */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex justify-center items-center py-8">
              <Loader2 className="animate-spin text-myYellow" size={32} />
            </div>
          ) : invitations.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <p>✨ Aucune invitation</p>
            </div>
          ) : (
            <div className="space-y-3">
              {invitations.map((inv) => (
                <div
                  key={inv._id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-700 border border-yellow-200 dark:border-yellow-600"
                >
                  <img
                    src={inv.userId?.profilePicture || '/default-avatar.png'}
                    alt={inv.userId?.username}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white truncate">
                      {inv.userId?.username}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Veut discuter avec toi
                    </p>
                  </div>

                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => handleAccept(inv._id)}
                      disabled={accepting === inv._id}
                      className="p-2 bg-green-500 hover:bg-green-600 text-white rounded-full transition disabled:opacity-50"
                    >
                      {accepting === inv._id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <CheckCircle size={16} />
                      )}
                    </button>
                    
                    <button
                      onClick={() => handleReject(inv._id)}
                      disabled={accepting === inv._id}
                      className="p-2 bg-red-500 hover:bg-red-600 text-white rounded-full transition disabled:opacity-50"
                    >
                      {accepting === inv._id ? null : <XCircle size={16} />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="p-4 border-t dark:border-gray-700">
          <button
            onClick={() => setShow(false)}
            className="w-full bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white font-semibold py-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
