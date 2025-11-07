/**
 * Gestion du chat en temps réel
 */

// Configuration du WebSocket
let socket = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_DELAY = 3000; // 3 secondes

// État du chat
const chatState = {
    isConnected: false,
    currentRoom: null,
    username: null,
    messages: [],
    typingUsers: new Set()
};

// Initialisation du chat
document.addEventListener('DOMContentLoaded', function() {
    // Récupérer le nom d'utilisateur depuis le stockage local ou en générer un aléatoire
    chatState.username = localStorage.getItem('chat_username') || `Joueur${Math.floor(1000 + Math.random() * 9000)}`;
    
    // Mettre à jour le champ de nom d'utilisateur
    const usernameInput = document.getElementById('chat-username');
    if (usernameInput) {
        usernameInput.value = chatState.username;
        
        // Sauvegarder le nom d'utilisateur lorsqu'il est modifié
        usernameInput.addEventListener('change', function() {
            const newUsername = this.value.trim();
            if (newUsername) {
                chatState.username = newUsername;
                localStorage.setItem('chat_username', newUsername);
                
                // Informer le serveur du changement de nom
                if (socket && socket.readyState === WebSocket.OPEN) {
                    socket.send(JSON.stringify({
                        type: 'username_update',
                        username: newUsername
                    }));
                }
            }
        });
    }
    
    // Gestion du formulaire d'envoi de message
    const chatForm = document.getElementById('chat-form');
    if (chatForm) {
        chatForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const messageInput = document.getElementById('chat-message');
            const message = messageInput.value.trim();
            
            if (message && chatState.isConnected) {
                sendMessage(message);
                messageInput.value = '';
            }
        });
    }
    
    // Gestion de la saisie pour l'indicateur "en train d'écrire"
    const messageInput = document.getElementById('chat-message');
    if (messageInput) {
        let typingTimeout;
        
        messageInput.addEventListener('input', function() {
            if (!chatState.isConnected) return;
            
            // Informer le serveur que l'utilisateur est en train d'écrire
            socket.send(JSON.stringify({
                type: 'typing',
                isTyping: true
            }));
            
            // Réinitialiser le délai d'attente
            clearTimeout(typingTimeout);
            
            // Après 2 secondes d'inactivité, indiquer que l'utilisateur a arrêté d'écrire
            typingTimeout = setTimeout(() => {
                if (chatState.isConnected) {
                    socket.send(JSON.stringify({
                        type: 'typing',
                        isTyping: false
                    }));
                }
            }, 2000);
        });
        
        // Gestion de la touche Entrée pour envoyer le message
        messageInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                chatForm.dispatchEvent(new Event('submit'));
            }
        });
    }
    
    // Gestion du changement de salle
    const roomSelect = document.getElementById('chat-room');
    if (roomSelect) {
        roomSelect.addEventListener('change', function() {
            const room = this.value;
            if (room && room !== chatState.currentRoom) {
                joinRoom(room);
            }
        });
    }
    
    // Initialiser la connexion WebSocket
    initWebSocket();
    
    // Charger les messages précédents
    loadPreviousMessages();
});

// Initialiser la connexion WebSocket
function initWebSocket() {
    // Vérifier si le protocole est sécurisé pour utiliser wss:// ou ws://
    const protocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
    const host = window.location.host;
    const path = '/ws/chat/';
    
    try {
        socket = new WebSocket(protocol + host + path);
        
        socket.onopen = function() {
            console.log('Connexion WebSocket établie');
            chatState.isConnected = true;
            reconnectAttempts = 0;
            updateConnectionStatus(true);
            
            // Rejoindre la salle actuelle si elle est définie
            if (chatState.currentRoom) {
                joinRoom(chatState.currentRoom);
            }
        };
        
        socket.onmessage = function(event) {
            const data = JSON.parse(event.data);
            handleMessage(data);
        };
        
        socket.onclose = function() {
            console.log('Connexion WebSocket fermée');
            chatState.isConnected = false;
            updateConnectionStatus(false);
            
            // Tentative de reconnexion
            if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
                reconnectAttempts++;
                const delay = RECONNECT_DELAY * Math.pow(2, reconnectAttempts - 1);
                console.log(`Tentative de reconnexion ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS} dans ${delay/1000}s...`);
                
                setTimeout(() => {
                    initWebSocket();
                }, delay);
            } else {
                console.error('Nombre maximum de tentatives de reconnexion atteint');
            }
        };
        
        socket.onerror = function(error) {
            console.error('Erreur WebSocket :', error);
            chatState.isConnected = false;
            updateConnectionStatus(false);
        };
        
    } catch (error) {
        console.error('Erreur lors de l\'initialisation de la connexion WebSocket :', error);
        chatState.isConnected = false;
        updateConnectionStatus(false);
    }
}

// Mettre à jour l'état de la connexion dans l'interface
function updateConnectionStatus(isConnected) {
    const statusElement = document.getElementById('chat-status');
    if (statusElement) {
        statusElement.textContent = isConnected ? 'Connecté' : 'Déconnecté';
        statusElement.className = `badge ${isConnected ? 'bg-success' : 'bg-danger'}`;
    }
    
    // Activer/désactiver les contrôles en fonction de l'état de la connexion
    const controls = ['chat-message', 'chat-send', 'chat-room'];
    controls.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.disabled = !isConnected;
        }
    });
}

// Rejoindre une salle de discussion
function joinRoom(room) {
    if (!chatState.isConnected || !socket) return;
    
    // Quitter la salle actuelle si nécessaire
    if (chatState.currentRoom) {
        socket.send(JSON.stringify({
            type: 'leave_room',
            room: chatState.currentRoom
        }));
    }
    
    // Rejoindre la nouvelle salle
    socket.send(JSON.stringify({
        type: 'join_room',
        room: room,
        username: chatState.username
    }));
    
    // Mettre à jour l'état
    chatState.currentRoom = room;
    chatState.messages = [];
    
    // Mettre à jour l'interface
    updateRoomTitle(room);
    clearChatMessages();
    
    // Sauvegarder la salle dans le stockage local
    localStorage.setItem('chat_last_room', room);
    
    // Charger l'historique des messages de la salle
    loadRoomHistory(room);
}

// Envoyer un message
function sendMessage(message) {
    if (!chatState.isConnected || !socket || !chatState.currentRoom) return;
    
    const messageData = {
        type: 'message',
        room: chatState.currentRoom,
        username: chatState.username,
        message: message,
        timestamp: new Date().toISOString()
    };
    
    socket.send(JSON.stringify(messageData));
    
    // Ajouter le message à l'interface (sera également ajouté via la réponse du serveur)
    addMessageToChat({
        ...messageData,
        isCurrentUser: true
    });
    
    // Faire défiler vers le bas
    scrollChatToBottom();
}

// Gérer les messages entrants
function handleMessage(data) {
    if (!data || !data.type) return;
    
    switch (data.type) {
        case 'message':
            // Vérifier si le message provient de l'utilisateur actuel
            data.isCurrentUser = data.username === chatState.username;
            addMessageToChat(data);
            scrollChatToBottom();
            break;
            
        case 'user_joined':
            addSystemMessage(`${data.username} a rejoint la discussion`);
            break;
            
        case 'user_left':
            addSystemMessage(`${data.username} a quitté la discussion`);
            break;
            
        case 'typing':
            updateTypingIndicator(data.username, data.isTyping);
            break;
            
        case 'room_users':
            updateOnlineUsers(data.users);
            break;
            
        case 'error':
            showChatError(data.message);
            break;
            
        case 'room_history':
            // Ajouter les messages historiques
            if (Array.isArray(data.messages)) {
                data.messages.forEach(msg => {
                    msg.isCurrentUser = msg.username === chatState.username;
                    chatState.messages.push(msg);
                });
                
                // Mettre à jour l'affichage
                renderChatMessages();
                scrollChatToBottom();
            }
            break;
    }
}

// Ajouter un message au chat
function addMessageToChat(messageData) {
    // Vérifier si le message existe déjà (pour éviter les doublons)
    const messageExists = chatState.messages.some(msg => 
        msg.timestamp === messageData.timestamp && 
        msg.username === messageData.username
    );
    
    if (!messageExists) {
        chatState.messages.push(messageData);
        
        // Limiter le nombre de messages en mémoire
        if (chatState.messages.length > 100) {
            chatState.messages = chatState.messages.slice(-100);
        }
        
        // Mettre à jour l'affichage
        renderChatMessages();
    }
}

// Afficher un message système
function addSystemMessage(text) {
    const messageData = {
        type: 'system',
        message: text,
        timestamp: new Date().toISOString()
    };
    
    addMessageToChat(messageData);
}

// Mettre à jour l'affichage des messages
function renderChatMessages() {
    const chatMessages = document.getElementById('chat-messages');
    if (!chatMessages) return;
    
    // Trier les messages par date (du plus ancien au plus récent)
    const sortedMessages = [...chatState.messages].sort((a, b) => 
        new Date(a.timestamp) - new Date(b.timestamp)
    );
    
    // Générer le HTML des messages
    chatMessages.innerHTML = sortedMessages.map(msg => {
        const messageDate = new Date(msg.timestamp);
        const timeString = messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        if (msg.type === 'system') {
            return `
                <div class="system-message">
                    <span class="message-time">${timeString}</span>
                    <span class="message-text">${escapeHtml(msg.message)}</span>
                </div>
            `;
        }
        
        const messageClass = msg.isCurrentUser ? 'message-current' : 'message-other';
        const usernameClass = msg.isCurrentUser ? 'message-username-current' : 'message-username';
        
        return `
            <div class="message ${messageClass}">
                <div class="message-header">
                    <span class="${usernameClass}">${escapeHtml(msg.username)}</span>
                    <span class="message-time">${timeString}</span>
                </div>
                <div class="message-content">${formatMessage(msg.message)}</div>
            </div>
        `;
    }).join('');
}

// Effacer les messages du chat
function clearChatMessages() {
    const chatMessages = document.getElementById('chat-messages');
    if (chatMessages) {
        chatMessages.innerHTML = '';
    }
    chatState.messages = [];
}

// Faire défiler le chat vers le bas
function scrollChatToBottom() {
    const chatMessages = document.getElementById('chat-messages');
    if (chatMessages) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

// Mettre à jour l'indicateur "en train d'écrire"
function updateTypingIndicator(username, isTyping) {
    if (isTyping) {
        chatState.typingUsers.add(username);
    } else {
        chatState.typingUsers.delete(username);
    }
    
    const typingIndicator = document.getElementById('typing-indicator');
    if (typingIndicator) {
        const users = Array.from(chatState.typingUsers);
        
        if (users.length > 0) {
            let text = '';
            if (users.length === 1) {
                text = `${users[0]} est en train d'écrire...`;
            } else if (users.length === 2) {
                text = `${users[0]} et ${users[1]} sont en train d'écrire...`;
            } else {
                text = `${users[0]} et ${users.length - 1} autres sont en train d'écrire...`;
            }
            
            typingIndicator.textContent = text;
            typingIndicator.style.display = 'block';
        } else {
            typingIndicator.style.display = 'none';
        }
    }
}

// Mettre à jour la liste des utilisateurs en ligne
function updateOnlineUsers(users) {
    const onlineUsersList = document.getElementById('online-users');
    if (!onlineUsersList) return;
    
    // Filtrer l'utilisateur actuel
    const otherUsers = users.filter(user => user !== chatState.username);
    
    if (otherUsers.length === 0) {
        onlineUsersList.innerHTML = '<div class="text-muted">Vous êtes seul dans ce salon</div>';
    } else {
        onlineUsersList.innerHTML = `
            <div class="small text-muted mb-2">En ligne (${otherUsers.length})</div>
            <ul class="list-unstyled">
                ${otherUsers.map(user => 
                    `<li class="d-flex align-items-center mb-1">
                        <span class="online-indicator"></span>
                        <span>${escapeHtml(user)}</span>
                    </li>`
                ).join('')}
            </ul>
        `;
    }
}

// Afficher une erreur dans le chat
function showChatError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'alert alert-danger alert-dismissible fade show';
    errorDiv.role = 'alert';
    errorDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Fermer"></button>
    `;
    
    const chatContainer = document.querySelector('.chat-container');
    if (chatContainer) {
        chatContainer.insertBefore(errorDiv, chatContainer.firstChild);
    }
    
    // Supprimer automatiquement après 5 secondes
    setTimeout(() => {
        const alert = bootstrap.Alert.getOrCreateInstance(errorDiv);
        alert.close();
    }, 5000);
}

// Charger l'historique des messages d'une salle
function loadRoomHistory(room) {
    if (!chatState.isConnected || !socket) return;
    
    // Demander l'historique des messages
    socket.send(JSON.stringify({
        type: 'get_room_history',
        room: room,
        limit: 50 // Nombre de messages à charger
    }));
}

// Charger les messages précédents (défilement vers le haut)
function loadPreviousMessages() {
    if (!chatState.isConnected || !socket || !chatState.currentRoom) return;
    
    // Vérifier si nous avons atteint le début de l'historique
    if (chatState.messages.length > 0) {
        const firstMessage = chatState.messages[0];
        
        // Demander les messages plus anciens
        socket.send(JSON.stringify({
            type: 'get_older_messages',
            room: chatState.currentRoom,
            before: firstMessage.timestamp,
            limit: 20
        }));
    }
}

// Mettre à jour le titre de la salle
function updateRoomTitle(room) {
    const roomTitle = document.getElementById('chat-room-title');
    if (roomTitle) {
        // Mettre en forme le nom de la salle (remplacer les _ par des espaces et mettre en majuscule la première lettre)
        const formattedName = room
            .replace(/_/g, ' ')
            .replace(/\b\w/g, l => l.toUpperCase());
            
        roomTitle.textContent = `Salon : ${formattedName}`;
    }
}

// Formater le message (liens, emojis, etc.)
function formatMessage(text) {
    if (!text) return '';
    
    // Échapper le HTML pour éviter les injections
    let formatted = escapeHtml(text);
    
    // Remplacer les retours à la ligne par des <br>
    formatted = formatted.replace(/\n/g, '<br>');
    
    // Mettre en forme les liens (http(s)://...)
    formatted = formatted.replace(
        /(https?:\/\/[^\s]+)/g, 
        '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
    );
    
    // Remplacer les émoticônes textuelles par des emojis
    const emojiMap = {
        ':\)': '😊',
        ':\(': '😢',
        ';-\)': '😉',
        ':-D': '😃',
        ':-O': '😮',
        ':-P': '😛',
        ';-P': '😜',
        ':-\|': '😐',
        ':-\\': '😕',
        ':-/': '😕',
        ':\'\(': '😢',
        ':\'-\)': '😂',
        '\^\.\^': '😊',
        '\^_\^': '😊',
        '\*\*': '😊',
        '\*\_\*': '😊',
        '\*\*\*': '😊',
        '\*\_\_\*': '😊',
        '\*\*\*\*': '😊',
        '\*\_\_\_\*': '😊',
        '\*\*\*\*\*': '😊',
        '\*\_\_\_\_\*': '😊',
    };
    
    for (const [pattern, emoji] of Object.entries(emojiMap)) {
        const regex = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
        formatted = formatted.replace(regex, emoji);
    }
    
    return formatted;
}

// Échapper le HTML pour éviter les injections
function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
        .toString()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Exposer les fonctions utiles
window.chatManager = {
    joinRoom,
    sendMessage,
    loadPreviousMessages,
    updateTypingIndicator
};
