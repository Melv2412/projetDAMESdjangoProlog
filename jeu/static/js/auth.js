/**
 * Gestion de l'authentification côté client
 */

document.addEventListener('DOMContentLoaded', function() {
    // Gestion du formulaire de connexion
    const formConnexion = document.getElementById('formConnexion');
    if (formConnexion) {
        formConnexion.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            try {
                const data = await authAPI.login(username, password);
                
                // Stocker les tokens et les informations utilisateur
                localStorage.setItem('access_token', data.access);
                localStorage.setItem('refresh_token', data.refresh);
                localStorage.setItem('user', JSON.stringify(data.user));
                
                // Recharger la page pour mettre à jour l'interface
                window.location.reload();
            } catch (error) {
                showAlert('danger', 'Erreur de connexion', error.message);
            }
        });
    }
    
    // Gestion du formulaire d'inscription
    const formInscription = document.getElementById('formInscription');
    if (formInscription) {
        formInscription.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('newUsername').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('newPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            
            if (password !== confirmPassword) {
                showAlert('danger', 'Erreur', 'Les mots de passe ne correspondent pas');
                return;
            }
            
            try {
                await authAPI.register(username, email, password);
                showAlert('success', 'Inscription réussie', 'Vous pouvez maintenant vous connecter');
                
                // Fermer la modal d'inscription et ouvrir celle de connexion
                const modalInscription = bootstrap.Modal.getInstance(document.getElementById('inscriptionModal'));
                modalInscription.hide();
                
                const modalConnexion = new bootstrap.Modal(document.getElementById('connexionModal'));
                modalConnexion.show();
                
                // Pré-remplir le formulaire de connexion
                document.querySelector('#connexionModal #username').value = username;
                document.querySelector('#connexionModal #password').value = '';
                document.querySelector('#connexionModal #password').focus();
            } catch (error) {
                showAlert('danger', "Erreur d'inscription", error.message);
            }
        });
    }
    
    // Gestion de la déconnexion
    const btnDeconnexion = document.getElementById('deconnexion');
    if (btnDeconnexion) {
        btnDeconnexion.addEventListener('click', function(e) {
            e.preventDefault();
            authAPI.logout();
        });
    }
    
    // Afficher/cacher les champs de mot de passe
    const togglePasswordButtons = document.querySelectorAll('.toggle-password');
    togglePasswordButtons.forEach(button => {
        button.addEventListener('click', function() {
            const input = this.previousElementSibling;
            const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
            input.setAttribute('type', type);
            this.querySelector('i').classList.toggle('bi-eye');
            this.querySelector('i').classList.toggle('bi-eye-slash');
        });
    });
    
    // Vérifier l'état de connexion et mettre à jour l'interface
    updateAuthUI();
});

// Fonction pour mettre à jour l'interface en fonction de l'état d'authentification
function updateAuthUI() {
    const isAuthenticated = authAPI.isAuthenticated();
    const authElements = document.querySelectorAll('.auth-only');
    const unauthElements = document.querySelectorAll('.unauth-only');
    
    authElements.forEach(element => {
        element.style.display = isAuthenticated ? 'block' : 'none';
    });
    
    unauthElements.forEach(element => {
        element.style.display = isAuthenticated ? 'none' : 'block';
    });
    
    // Mettre à jour le nom d'utilisateur affiché
    const usernameElements = document.querySelectorAll('.username-display');
    if (isAuthenticated) {
        const user = authAPI.getCurrentUser();
        usernameElements.forEach(element => {
            element.textContent = user.username;
        });
    }
}

// Fonction utilitaire pour afficher des alertes
function showAlert(type, title, message) {
    // Créer l'élément d'alerte
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.role = 'alert';
    
    alertDiv.innerHTML = `
        <strong>${title}</strong> ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Fermer"></button>
    `;
    
    // Ajouter l'alerte en haut de la page
    const container = document.querySelector('.container') || document.body;
    container.insertBefore(alertDiv, container.firstChild);
    
    // Supprimer automatiquement l'alerte après 5 secondes
    setTimeout(() => {
        const alert = bootstrap.Alert.getOrCreateInstance(alertDiv);
        alert.close();
    }, 5000);
}

// Fonction pour vérifier si l'utilisateur est connecté et rediriger si nécessaire
function requireAuth(redirectTo = '/connexion') {
    if (!authAPI.isAuthenticated()) {
        // Stocker l'URL actuelle pour rediriger après la connexion
        localStorage.setItem('redirect_after_login', window.location.pathname);
        window.location.href = redirectTo;
        return false;
    }
    return true;
}

// Fonction pour vérifier si l'utilisateur est un invité et rediriger si nécessaire
function requireGuest(redirectTo = '/') {
    if (authAPI.isAuthenticated()) {
        window.location.href = redirectTo;
        return false;
    }
    return true;
}

// Gestion de la redirection après connexion
document.addEventListener('DOMContentLoaded', function() {
    const redirectTo = localStorage.getItem('redirect_after_login');
    if (redirectTo && authAPI.isAuthenticated()) {
        localStorage.removeItem('redirect_after_login');
        window.location.href = redirectTo;
    }
});

// Exporter les fonctions utiles
window.authUtils = {
    showAlert,
    requireAuth,
    requireGuest,
    updateAuthUI
};
