/**
 * Logique principale du jeu de dames en ligne
 */

import { authAPI, gameAPI } from './api.js';

// État global du jeu
const gameState = {
    gameId: null,
    board: null,
    currentPlayer: 'blanc',
    selectedPiece: null,
    validMoves: [],
    isGameOver: false,
    isMyTurn: false,
    playerColor: null,
    opponent: null,
    gameInterval: null
};

// Initialisation du jeu
document.addEventListener('DOMContentLoaded', function() {
    // Vérifier si l'utilisateur est connecté
    if (!authAPI.isAuthenticated()) {
        window.location.href = '/';
        return;
    }
    
    // Initialiser l'interface utilisateur
    initUI();
    
    // Gérer les événements
    setupEventListeners();
    
    // Charger les parties en attente
    loadPendingGames();
});

// Initialiser l'interface utilisateur
function initUI() {
    // Créer le plateau de jeu
    createBoard();
    
    // Mettre à jour l'interface en fonction de l'état du jeu
    updateUI();
}

// Créer le plateau de jeu
function createBoard() {
    const boardElement = document.getElementById('plateau');
    boardElement.innerHTML = '';
    
    const table = document.createElement('table');
    table.className = 'plateau';
    
    for (let row = 0; row < 10; row++) {
        const tr = document.createElement('tr');
        
        // Ajouter les coordonnées de colonne (A-J)
        if (row === 0) {
            const th = document.createElement('th');
            th.textContent = '';
            tr.appendChild(th);
            
            for (let col = 0; col < 10; col++) {
                const th = document.createElement('th');
                th.textContent = String.fromCharCode(65 + col); // A, B, C, ...
                tr.appendChild(th);
            }
            
            table.appendChild(tr);
            continue;
        }
        
        // Ajouter les coordonnées de ligne (1-10)
        const th = document.createElement('th');
        th.textContent = row;
        tr.appendChild(th);
        
        // Ajouter les cases du plateau
        for (let col = 0; col < 10; col++) {
            const td = document.createElement('td');
            td.dataset.row = row - 1;
            td.dataset.col = col;
            
            // Alterner les couleurs des cases
            if ((row + col) % 2 === 1) {
                td.classList.add('noir');
                
                // Ajouter les pions initiaux
                if (row < 4) {
                    // Pions noirs en haut
                    const piece = createPiece('noir');
                    td.appendChild(piece);
                } else if (row > 7) {
                    // Pions blancs en bas
                    const piece = createPiece('blanc');
                    td.appendChild(piece);
                }
            } else {
                td.classList.add('blanc');
            }
            
            tr.appendChild(td);
        }
        
        table.appendChild(tr);
    }
    
    boardElement.appendChild(table);
}

// Créer un pion
function createPiece(color, isDame = false) {
    const piece = document.createElement('div');
    piece.className = `piece ${color[0]}${isDame ? ' dame' : ''}`;
    piece.draggable = true;
    
    // Ajouter des écouteurs d'événements pour le glisser-déposer
    piece.addEventListener('dragstart', handleDragStart);
    piece.addEventListener('dragend', handleDragEnd);
    
    // Ajouter un écouteur pour la sélection au clic
    piece.addEventListener('click', handlePieceClick);
    
    return piece;
}

// Configurer les écouteurs d'événements
function setupEventListeners() {
    // Gestion du glisser-déposer
    const cells = document.querySelectorAll('.plateau td');
    cells.forEach(cell => {
        cell.addEventListener('dragover', handleDragOver);
        cell.addEventListener('drop', handleDrop);
        cell.addEventListener('dragenter', handleDragEnter);
        cell.addEventListener('dragleave', handleDragLeave);
        cell.addEventListener('click', handleCellClick);
    });
    
    // Bouton pour créer une nouvelle partie
    const btnCreerPartie = document.getElementById('creerPartie');
    if (btnCreerPartie) {
        btnCreerPartie.addEventListener('click', createNewGame);
    }
    
    // Bouton pour rejoindre une partie
    const btnRejoindrePartie = document.getElementById('rejoindrePartie');
    if (btnRejoindrePartie) {
        btnRejoindrePartie.addEventListener('click', joinGameByCode);
    }
    
    // Champ de saisie du code de partie
    const inputCodePartie = document.getElementById('codePartie');
    if (inputCodePartie) {
        inputCodePartie.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                joinGameByCode();
            }
        });
    }
    
    // Bouton pour annuler la sélection
    const btnAnnulerSelection = document.getElementById('annulerSelection');
    if (btnAnnulerSelection) {
        btnAnnuelrSelection.addEventListener('click', clearSelection);
    }
}

// Gestion des événements de glisser-déposer
function handleDragStart(e) {
    if (!gameState.isMyTurn || gameState.isGameOver) {
        e.preventDefault();
        return;
    }
    
    const piece = e.target;
    const cell = piece.parentElement;
    
    // Vérifier si c'est bien le tour du joueur
    const pieceColor = piece.classList.contains('b') ? 'noir' : 'blanc';
    if (pieceColor !== gameState.playerColor) {
        e.preventDefault();
        return;
    }
    
    // Stocker la pièce sélectionnée et ses mouvements valides
    gameState.selectedPiece = {
        element: piece,
        row: parseInt(cell.dataset.row),
        col: parseInt(cell.dataset.col)
    };
    
    // Calculer les mouvements valides pour cette pièce
    calculateValidMoves(gameState.selectedPiece.row, gameState.selectedPiece.col);
    
    // Ajouter un délai pour permettre le glisser-déposer
    setTimeout(() => {
        piece.classList.add('dragging');
    }, 0);
    
    // Mettre à jour l'interface
    updateUI();
}

function handleDragEnd() {
    const piece = gameState.selectedPiece?.element;
    if (piece) {
        piece.classList.remove('dragging');
    }
    
    // Réinitialiser les surbrillances
    clearHighlights();
}

function handleDragOver(e) {
    e.preventDefault();
}

function handleDrop(e) {
    e.preventDefault();
    
    if (!gameState.selectedPiece || gameState.isGameOver) {
        return;
    }
    
    const targetCell = e.target.closest('td');
    if (!targetCell || !targetCell.classList.contains('noir')) {
        return;
    }
    
    const targetRow = parseInt(targetCell.dataset.row);
    const targetCol = parseInt(targetCell.dataset.col);
    
    // Vérifier si le mouvement est valide
    const isValidMove = gameState.validMoves.some(move => 
        move.row === targetRow && move.col === targetCol
    );
    
    if (isValidMove) {
        // Effectuer le mouvement
        makeMove(targetRow, targetCol);
    }
    
    // Réinitialiser la sélection
    clearSelection();
}

function handleDragEnter(e) {
    e.preventDefault();
    
    if (!gameState.selectedPiece) {
        return;
    }
    
    const targetCell = e.target.closest('td');
    if (!targetCell || !targetCell.classList.contains('noir')) {
        return;
    }
    
    const targetRow = parseInt(targetCell.dataset.row);
    const targetCol = parseInt(targetCell.dataset.col);
    
    // Vérifier si le mouvement est valide
    const isValidMove = gameState.validMoves.some(move => 
        move.row === targetRow && move.col === targetCol
    );
    
    if (isValidMove) {
        targetCell.classList.add('drop-target');
    } else {
        targetCell.classList.add('drop-invalid');
    }
}

function handleDragLeave(e) {
    const targetCell = e.target.closest('td');
    if (targetCell) {
        targetCell.classList.remove('drop-target', 'drop-invalid');
    }
}

// Gestion des clics sur les pièces
function handlePieceClick(e) {
    e.stopPropagation();
    
    if (!gameState.isMyTurn || gameState.isGameOver) {
        return;
    }
    
    const piece = e.target;
    const cell = piece.parentElement;
    
    // Vérifier si c'est bien le tour du joueur
    const pieceColor = piece.classList.contains('b') ? 'noir' : 'blanc';
    if (pieceColor !== gameState.playerColor) {
        return;
    }
    
    // Si la pièce est déjà sélectionnée, on la désélectionne
    if (gameState.selectedPiece?.element === piece) {
        clearSelection();
        return;
    }
    
    // Sélectionner la nouvelle pièce
    gameState.selectedPiece = {
        element: piece,
        row: parseInt(cell.dataset.row),
        col: parseInt(cell.dataset.col)
    };
    
    // Calculer les mouvements valides pour cette pièce
    calculateValidMoves(gameState.selectedPiece.row, gameState.selectedPiece.col);
    
    // Mettre à jour l'interface
    updateUI();
}

// Gestion des clics sur les cases
function handleCellClick(e) {
    if (!gameState.selectedPiece || gameState.isGameOver) {
        return;
    }
    
    const targetCell = e.target.closest('td');
    if (!targetCell || !targetCell.classList.contains('noir')) {
        return;
    }
    
    const targetRow = parseInt(targetCell.dataset.row);
    const targetCol = parseInt(targetCell.dataset.col);
    
    // Vérifier si le mouvement est valide
    const isValidMove = gameState.validMoves.some(move => 
        move.row === targetRow && move.col === targetCol
    );
    
    if (isValidMove) {
        // Effectuer le mouvement
        makeMove(targetRow, targetCol);
    }
    
    // Réinitialiser la sélection
    clearSelection();
}

// Calculer les mouvements valides pour une pièce
function calculateValidMoves(row, col) {
    // Réinitialiser les mouvements valides
    gameState.validMoves = [];
    
    // Ici, vous devriez implémenter la logique pour calculer les mouvements valides
    // en fonction des règles du jeu de dames
    // Pour l'instant, on va simuler des mouvements simples
    
    // Exemple : déplacement d'une case en diagonale
    const directions = [
        { dr: -1, dc: -1 }, // Haut-gauche
        { dr: -1, dc: 1 },  // Haut-droite
        { dr: 1, dc: -1 },  // Bas-gauche
        { dr: 1, dc: 1 }    // Bas-droite
    ];
    
    for (const dir of directions) {
        const newRow = row + dir.dr;
        const newCol = col + dir.dc;
        
        // Vérifier si la case est dans les limites du plateau
        if (newRow >= 0 && newRow < 10 && newCol >= 0 && newCol < 10) {
            const cell = document.querySelector(`td[data-row="${newRow}"][data-col="${newCol}"]`);
            
            // Si la case est vide, c'est un mouvement valide
            if (cell && cell.children.length === 0) {
                gameState.validMoves.push({ row: newRow, col: newCol, isCapture: false });
            }
            // Sinon, vérifier si on peut capturer
            else if (cell && cell.children.length > 0) {
                const piece = cell.children[0];
                const pieceColor = piece.classList.contains('b') ? 'noir' : 'blanc';
                
                // Si c'est une pièce adverse, vérifier la case derrière
                if (pieceColor !== gameState.playerColor) {
                    const jumpRow = newRow + dir.dr;
                    const jumpCol = newCol + dir.dc;
                    
                    // Vérifier si la case derrière est dans les limites et vide
                    if (jumpRow >= 0 && jumpRow < 10 && jumpCol >= 0 && jumpCol < 10) {
                        const jumpCell = document.querySelector(`td[data-row="${jumpRow}"][data-col="${jumpCol}"]`);
                        
                        if (jumpCell && jumpCell.children.length === 0) {
                            gameState.validMoves.push({ 
                                row: jumpRow, 
                                col: jumpCol, 
                                isCapture: true,
                                capturedRow: newRow,
                                capturedCol: newCol
                            });
                        }
                    }
                }
            }
        }
    }
}

// Effectuer un mouvement
async function makeMove(row, col) {
    if (!gameState.selectedPiece) {
        return;
    }
    
    const { element: piece, row: fromRow, col: fromCol } = gameState.selectedPiece;
    const targetCell = document.querySelector(`td[data-row="${row}"][data-col="${col}"]`);
    
    if (!targetCell) {
        return;
    }
    
    // Trouver le mouvement correspondant pour vérifier s'il s'agit d'une capture
    const move = gameState.validMoves.find(m => m.row === row && m.col === col);
    
    // Si c'est une capture, supprimer la pièce capturée
    if (move?.isCapture) {
        const capturedCell = document.querySelector(
            `td[data-row="${move.capturedRow}"][data-col="${move.capturedCol}"]`
        );
        
        if (capturedCell && capturedCell.children.length > 0) {
            capturedCell.removeChild(capturedCell.children[0]);
        }
    }
    
    // Déplacer la pièce
    targetCell.appendChild(piece);
    
    // Vérifier si la pièce atteint la dernière rangée pour la transformer en dame
    const pieceColor = piece.classList.contains('b') ? 'noir' : 'blanc';
    const isDame = piece.classList.contains('dame');
    
    if (!isDame) {
        if ((pieceColor === 'blanc' && row === 0) || (pieceColor === 'noir' && row === 9)) {
            piece.classList.add('dame');
        }
    }
    
    // Envoyer le mouvement au serveur
    try {
        const moveData = {
            from: { row: fromRow, col: fromCol },
            to: { row, col },
            isCapture: move?.isCapture || false,
            capturedPiece: move?.isCapture ? {
                row: move.capturedRow,
                col: move.capturedCol
            } : null
        };
        
        const response = await gameAPI.playMove(gameState.gameId, moveData);
        
        // Mettre à jour l'état du jeu
        gameState.currentPlayer = response.currentPlayer;
        gameState.isGameOver = response.isGameOver;
        gameState.isMyTurn = gameState.currentPlayer === gameState.playerColor;
        
        // Si la partie est terminée
        if (gameState.isGameOver) {
            showGameOver(response.winner);
        }
        
        // Mettre à jour l'interface
        updateUI();
        
    } catch (error) {
        console.error('Erreur lors du déplacement :', error);
        // Annuler le mouvement en cas d'erreur
        const originalCell = document.querySelector(
            `td[data-row="${fromRow}"][data-col="${fromCol}"]`
        );
        
        if (originalCell) {
            originalCell.appendChild(piece);
        }
        
        // Afficher un message d'erreur
        showAlert('danger', 'Erreur', 'Impossible de jouer ce coup');
    }
}

// Effacer la sélection actuelle
function clearSelection() {
    gameState.selectedPiece = null;
    gameState.validMoves = [];
    clearHighlights();
    updateUI();
}

// Effacer les surbrillances des cases
function clearHighlights() {
    document.querySelectorAll('.valid-move, .capture-move, .selected').forEach(el => {
        el.classList.remove('valid-move', 'capture-move', 'selected');
    });
    
    document.querySelectorAll('.drop-target, .drop-invalid').forEach(el => {
        el.classList.remove('drop-target', 'drop-invalid');
    });
}

// Mettre à jour l'interface utilisateur
function updateUI() {
    // Mettre à jour le message de statut
    const statusElement = document.getElementById('gameStatus');
    if (statusElement) {
        if (gameState.isGameOver) {
            statusElement.textContent = 'Partie terminée';
        } else if (gameState.isMyTurn) {
            statusElement.textContent = 'À votre tour';
            statusElement.className = 'text-success';
        } else {
            statusElement.textContent = "En attente de l'adversaire...";
            statusElement.className = 'text-warning';
        }
    }
    
    // Mettre en surbrillance la pièce sélectionnée
    if (gameState.selectedPiece) {
        const { row, col } = gameState.selectedPiece;
        const cell = document.querySelector(`td[data-row="${row}"][data-col="${col}"]`);
        if (cell) {
            cell.classList.add('selected');
        }
    }
    
    // Mettre en surbrillance les mouvements valides
    gameState.validMoves.forEach(move => {
        const cell = document.querySelector(`td[data-row="${move.row}"][data-col="${move.col}"]`);
        if (cell) {
            cell.classList.add(move.isCapture ? 'capture-move' : 'valid-move');
        }
    });
}

// Afficher l'écran de fin de partie
function showGameOver(winner) {
    const message = winner === gameState.playerColor 
        ? 'Félicitations, vous avez gagné !' 
        : winner === 'draw' 
            ? 'Match nul !' 
            : 'Dommage, vous avez perdu...';
    
    const modal = new bootstrap.Modal(document.getElementById('gameOverModal'));
    document.getElementById('gameOverMessage').textContent = message;
    modal.show();
    
    // Désactiver les interactions avec le plateau
    gameState.isGameOver = true;
    
    // Mettre à jour l'interface
    updateUI();
}

// Charger les parties en attente
async function loadPendingGames() {
    try {
        const games = await gameAPI.getPendingGames();
        const container = document.getElementById('pendingGamesList');
        
        if (!container) return;
        
        if (games.length === 0) {
            container.innerHTML = '<div class="list-group-item">Aucune partie en attente</div>';
            return;
        }
        
        container.innerHTML = games.map(game => `
            <div class="list-group-item d-flex justify-content-between align-items-center">
                <div>
                    <strong>Partie #${game.id}</strong><br>
                    <small>Créée par ${game.creator}</small>
                </div>
                <button class="btn btn-sm btn-primary join-game" data-game-id="${game.id}">
                    Rejoindre
                </button>
            </div>
        `).join('');
        
        // Ajouter les écouteurs d'événements aux boutons de rejoindre
        document.querySelectorAll('.join-game').forEach(button => {
            button.addEventListener('click', () => joinGame(button.dataset.gameId));
        });
        
    } catch (error) {
        console.error('Erreur lors du chargement des parties :', error);
        showAlert('danger', 'Erreur', 'Impossible de charger les parties en attente');
    }
}

// Créer une nouvelle partie
async function createNewGame() {
    try {
        const data = await gameAPI.createGame();
        
        // Mettre à jour l'état du jeu
        gameState.gameId = data.gameId;
        gameState.playerColor = 'blanc'; // Le créateur est toujours blanc
        gameState.currentPlayer = 'blanc';
        gameState.isMyTurn = true;
        gameState.isGameOver = false;
        gameState.opponent = null;
        
        // Mettre à jour l'interface
        updateUI();
        
        // Afficher le code de la partie
        showAlert('success', 'Partie créée', `Code de la partie : ${data.gameCode}`);
        
        // Démarrer le polling pour les mises à jour de la partie
        startGamePolling();
        
    } catch (error) {
        console.error('Erreur lors de la création de la partie :', error);
        showAlert('danger', 'Erreur', 'Impossible de créer une nouvelle partie');
    }
}

// Rejoindre une partie par son code
async function joinGameByCode() {
    const codeInput = document.getElementById('gameCodeInput');
    if (!codeInput || !codeInput.value) {
        showAlert('warning', 'Code manquant', 'Veuillez entrer un code de partie');
        return;
    }
    
    await joinGame(codeInput.value);
}

// Rejoindre une partie existante
async function joinGame(gameId) {
    try {
        const data = await gameAPI.joinGame(gameId);
        
        // Mettre à jour l'état du jeu
        gameState.gameId = data.gameId;
        gameState.playerColor = 'noir'; // Le joueur qui rejoint est toujours noir
        gameState.currentPlayer = data.currentPlayer;
        gameState.isMyTurn = gameState.currentPlayer === gameState.playerColor;
        gameState.isGameOver = false;
        gameState.opponent = data.opponent;
        
        // Mettre à jour le plateau de jeu
        updateBoard(data.board);
        
        // Mettre à jour l'interface
        updateUI();
        
        // Afficher un message de confirmation
        showAlert('success', 'Partie rejointe', 'La partie va commencer !');
        
        // Démarrer le polling pour les mises à jour de la partie
        startGamePolling();
        
    } catch (error) {
        console.error('Erreur lors de la connexion à la partie :', error);
        showAlert('danger', 'Erreur', 'Impossible de rejoindre la partie');
    }
}

// Mettre à jour le plateau de jeu
function updateBoard(boardData) {
    // Réinitialiser le plateau
    document.querySelectorAll('.piece').forEach(piece => piece.remove());
    
    // Mettre à jour chaque case
    boardData.forEach((row, rowIndex) => {
        row.forEach((cell, colIndex) => {
            if (cell) {
                const cellElement = document.querySelector(
                    `td[data-row="${rowIndex}"][data-col="${colIndex}"]`
                );
                
                if (cellElement) {
                    const piece = createPiece(cell.color, cell.isDame);
                    cellElement.appendChild(piece);
                }
            }
        });
    });
}

// Démarrer le polling pour les mises à jour de la partie
function startGamePolling() {
    // Arrêter le polling existant
    if (gameState.gameInterval) {
        clearInterval(gameState.gameInterval);
    }
    
    // Vérifier les mises à jour toutes les 3 secondes
    gameState.gameInterval = setInterval(async () => {
        try {
            const gameState = await gameAPI.getGameState(gameState.gameId);
            
            // Mettre à jour l'état du jeu
            gameState.currentPlayer = gameState.currentPlayer;
            gameState.isGameOver = gameState.isGameOver;
            gameState.isMyTurn = gameState.currentPlayer === gameState.playerColor;
            
            // Mettre à jour le plateau
            updateBoard(gameState.board);
            
            // Si la partie est terminée
            if (gameState.isGameOver) {
                clearInterval(gameState.gameInterval);
                showGameOver(gameState.winner);
            }
            
            // Mettre à jour l'interface
            updateUI();
            
        } catch (error) {
            console.error('Erreur lors de la mise à jour de la partie :', error);
        }
    }, 3000);
}

// Afficher une alerte
function showAlert(type, title, message) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.role = 'alert';
    
    alertDiv.innerHTML = `
        <strong>${title}</strong> ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Fermer"></button>
    `;
    
    const container = document.querySelector('.alerts-container') || document.body;
    container.insertBefore(alertDiv, container.firstChild);
    
    // Supprimer automatiquement l'alerte après 5 secondes
    setTimeout(() => {
        const alert = bootstrap.Alert.getOrCreateInstance(alertDiv);
        alert.close();
    }, 5000);
}

// Exposer les fonctions globales
window.gameController = {
    createNewGame,
    joinGame,
    joinGameByCode,
    loadPendingGames,
    clearSelection
};
