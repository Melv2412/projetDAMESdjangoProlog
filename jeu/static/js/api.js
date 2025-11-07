/**
 * Gestion des appels API pour le jeu de dames
 */

const API_BASE_URL = '/api';

// En-têtes par défaut pour les requêtes JSON
const defaultHeaders = {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
};

// Gestion des erreurs de l'API
async function handleResponse(response) {
    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || 'Une erreur est survenue');
    }
    return response.json();
}

// Fonction pour ajouter le token d'authentification aux en-têtes
function getAuthHeaders() {
    const token = localStorage.getItem('access_token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}

// API d'authentification
const authAPI = {
    // Inscription d'un nouvel utilisateur
    async register(username, email, password) {
        const response = await fetch(`${API_BASE_URL}/inscription/`, {
            method: 'POST',
            headers: defaultHeaders,
            body: JSON.stringify({ username, email, password })
        });
        return handleResponse(response);
    },
    
    // Connexion d'un utilisateur
    async login(username, password) {
        const response = await fetch(`${API_BASE_URL}/connexion/`, {
            method: 'POST',
            headers: defaultHeaders,
            body: JSON.stringify({ username, password })
        });
        return handleResponse(response);
    },
    
    // Rafraîchir le token d'accès
    async refreshToken() {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
            throw new Error('Aucun token de rafraîchissement disponible');
        }
        
        const response = await fetch(`${API_BASE_URL}/token/refresh/`, {
            method: 'POST',
            headers: defaultHeaders,
            body: JSON.stringify({ refresh: refreshToken })
        });
        
        const data = await handleResponse(response);
        localStorage.setItem('access_token', data.access);
        return data.access;
    },
    
    // Déconnexion
    logout() {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        window.location.href = '/';
    },
    
    // Vérifier si l'utilisateur est connecté
    isAuthenticated() {
        return !!localStorage.getItem('access_token');
    },
    
    // Récupérer l'utilisateur connecté
    getCurrentUser() {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    }
};

// API des parties
const gameAPI = {
    // Créer une nouvelle partie
    async createGame() {
        const response = await fetch(`${API_BASE_URL}/partie/creer/`, {
            method: 'POST',
            headers: {
                ...defaultHeaders,
                ...getAuthHeaders()
            }
        });
        return handleResponse(response);
    },
    
    // Rejoindre une partie existante
    async joinGame(code) {
        const response = await fetch(`${API_BASE_URL}/partie/rejoindre/${code}/`, {
            method: 'POST',
            headers: {
                ...defaultHeaders,
                ...getAuthHeaders()
            }
        });
        return handleResponse(response);
    },
    
    // Jouer un coup
    async playMove(gameId, move) {
        const response = await fetch(`${API_BASE_URL}/partie/${gameId}/jouer/`, {
            method: 'POST',
            headers: {
                ...defaultHeaders,
                ...getAuthHeaders()
            },
            body: JSON.stringify({ coup: move })
        });
        return handleResponse(response);
    },
    
    // Obtenir l'état d'une partie
    async getGameState(gameId) {
        const response = await fetch(`${API_BASE_URL}/partie/${gameId}/etat/`, {
            headers: {
                ...defaultHeaders,
                ...getAuthHeaders()
            }
        });
        return handleResponse(response);
    },
    
    // Obtenir la liste des parties en attente
    async getPendingGames() {
        const response = await fetch(`${API_BASE_URL}/parties/en-attente/`, {
            headers: {
                ...defaultHeaders,
                ...getAuthHeaders()
            }
        });
        return handleResponse(response);
    }
};

// API du profil utilisateur
const profileAPI = {
    // Récupérer le profil de l'utilisateur
    async getProfile() {
        const response = await fetch(`${API_BASE_URL}/profil/`, {
            headers: {
                ...defaultHeaders,
                ...getAuthHeaders()
            }
        });
        return handleResponse(response);
    },
    
    // Mettre à jour le profil
    async updateProfile(profileData) {
        const response = await fetch(`${API_BASE_URL}/profil/`, {
            method: 'PUT',
            headers: {
                ...defaultHeaders,
                ...getAuthHeaders()
            },
            body: JSON.stringify(profileData)
        });
        return handleResponse(response);
    },
    
    // Changer le mot de passe
    async changePassword(currentPassword, newPassword) {
        const response = await fetch(`${API_BASE_URL}/profil/changer-mot-de-passe/`, {
            method: 'POST',
            headers: {
                ...defaultHeaders,
                ...getAuthHeaders()
            },
            body: JSON.stringify({ current_password: currentPassword, new_password: newPassword })
        });
        return handleResponse(response);
    },
    
    // Supprimer le compte
    async deleteAccount() {
        const response = await fetch(`${API_BASE_URL}/profil/supprimer/`, {
            method: 'DELETE',
            headers: {
                ...defaultHeaders,
                ...getAuthHeaders()
            }
        });
        
        if (response.status === 204) {
            return true;
        }
        
        return handleResponse(response);
    }
};

// Intercepteur pour gérer les tokens expirés
async function fetchWithAuth(url, options = {}) {
    // Si l'utilisateur n'est pas authentifié, on ne fait rien de spécial
    if (!authAPI.isAuthenticated()) {
        return fetch(url, options);
    }
    
    // On ajoute le token d'accès aux en-têtes
    const headers = {
        ...defaultHeaders,
        ...options.headers,
        ...getAuthHeaders()
    };
    
    // On effectue la requête
    let response = await fetch(url, { ...options, headers });
    
    // Si le token a expiré, on tente de le rafraîchir
    if (response.status === 401) {
        try {
            const newToken = await authAPI.refreshToken();
            
            // On met à jour le token dans les en-têtes
            headers['Authorization'] = `Bearer ${newToken}`;
            
            // On réessaye la requête avec le nouveau token
            response = await fetch(url, { ...options, headers });
        } catch (error) {
            // Si le rafraîchissement échoue, on déconnecte l'utilisateur
            console.error('Échec du rafraîchissement du token :', error);
            authAPI.logout();
            throw error;
        }
    }
    
    return response;
}

// Surcharge de fetch pour utiliser notre intercepteur
const originalFetch = window.fetch;
window.fetch = async function(url, options = {}) {
    // On n'intercepte que les appels à notre API
    if (typeof url === 'string' && url.startsWith('/api/')) {
        return fetchWithAuth(url, options);
    }
    // Pour les autres requêtes, on utilise l'implémentation par défaut
    return originalFetch(url, options);
};

// Exporter les API
export { authAPI, gameAPI, profileAPI };
