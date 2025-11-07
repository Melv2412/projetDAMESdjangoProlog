/**
 * Logique du jeu de dames en mode local
 */

// État global du jeu
const gameState = {
    board: null,
    currentPlayer: 'blanc',
    selectedPiece: null,
    validMoves: [],
    isGameOver: false,
    gameMode: 'pvp', // pvp, pve, eve
    aiLevel: 2, // 1-4
    playerColor: 'blanc',
    moveHistory: [],
    boardHistory: []
};

// Initialisation du jeu
document.addEventListener('DOMContentLoaded', function() {
    // Initialiser l'interface utilisateur
    initUI();
    
    // Démarrer une nouvelle partie par défaut
    newGame();
    
    // Gérer les événements
    setupEventListeners();
});

// Initialiser l'interface utilisateur
function initUI() {
    // Créer le plateau de jeu
    createBoard();
    
    // Mettre à jour l'interface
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
            } else {
                td.classList.add('blanc');
            }
            
            tr.appendChild(td);
        }
        
        table.appendChild(tr);
    }
    
    boardElement.appendChild(table);
}

// Initialiser une nouvelle partie
function newGame() {
    // Réinitialiser l'état du jeu
    gameState.board = createInitialBoard();
    gameState.currentPlayer = 'blanc';
    gameState.selectedPiece = null;
    gameState.validMoves = [];
    gameState.isGameOver = false;
    gameState.moveHistory = [];
    gameState.boardHistory = [];
    
    // Mettre à jour l'interface
    updateBoard();
    updateUI();
    
    // Afficher un message de statut
    updateStatusMessage('Nouvelle partie commencée. Les Blancs commencent.');
}

// Créer le plateau initial
function createInitialBoard() {
    const board = [];
    
    for (let row = 0; row < 10; row++) {
        board[row] = [];
        
        for (let col = 0; col < 10; col++) {
            // Les cases noires contiennent des pions, les blanches sont vides
            if ((row + col) % 2 === 1) {
                if (row < 4) {
                    // Lignes 0-3 : pions noirs
                    board[row][col] = { type: 'pion', color: 'noir', row, col };
                } else if (row > 5) {
                    // Lignes 6-9 : pions blancs
                    board[row][col] = { type: 'pion', color: 'blanc', row, col };
                } else {
                    // Lignes 4-5 : cases vides
                    board[row][col] = null;
                }
            } else {
                // Cases blanches (toujours vides)
                board[row][col] = null;
            }
        }
    }
    
    return board;
}

// Mettre à jour l'affichage du plateau
function updateBoard() {
    // Réinitialiser le plateau
    document.querySelectorAll('.piece').forEach(p => p.remove());
    
    // Parcourir le plateau et ajouter les pièces
    for (let row = 0; row < 10; row++) {
        for (let col = 0; col < 10; col++) {
            const piece = gameState.board[row][col];
            if (piece) {
                const cell = document.querySelector(`td[data-row="${row}"][data-col="${col}"]`);
                if (cell) {
                    const pieceElement = createPieceElement(piece);
                    cell.appendChild(pieceElement);
                }
            }
        }
    }
    
    // Mettre en surbrillance les mouvements valides
    highlightValidMoves();
}

// Créer un élément DOM pour une pièce
function createPieceElement(piece) {
    const element = document.createElement('div');
    element.className = `piece ${piece.color[0]}${piece.type === 'dame' ? ' dame' : ''}`;
    element.draggable = true;
    element.dataset.row = piece.row;
    element.dataset.col = piece.col;
    
    // Ajouter des écouteurs d'événements
    element.addEventListener('dragstart', handleDragStart);
    element.addEventListener('click', handlePieceClick);
    
    return element;
}

// Mettre à jour l'interface utilisateur
function updateUI() {
    // Mettre à jour le statut du tour
    updateStatusMessage(`Tour des ${gameState.currentPlayer === 'blanc' ? 'Blancs' : 'Noirs'}`);
    
    // Mettre à jour le bouton d'annulation
    const undoButton = document.getElementById('annulerCoup');
    if (undoButton) {
        undoButton.disabled = gameState.moveHistory.length === 0;
    }
    
    // Mettre à jour les options de l'IA
    updateAIOptions();
    
    // Si c'est le tour de l'IA, jouer automatiquement
    if (!gameState.isGameOver && 
        ((gameState.gameMode === 'pve' && gameState.currentPlayer !== gameState.playerColor) || 
         gameState.gameMode === 'eve')) {
        setTimeout(playAIMove, 1000); // Délai pour l'effet visuel
    }
}

// Mettre à jour le message de statut
function updateStatusMessage(message) {
    const statusElement = document.getElementById('statutJeu');
    if (statusElement) {
        statusElement.textContent = message;
    }
}

// Mettre à jour les options de l'IA
function updateAIOptions() {
    const aiOptions = document.getElementById('optionsIA');
    const aiLevel = document.getElementById('niveauIA');
    
    if (aiOptions && aiLevel) {
        const showAI = gameState.gameMode === 'pve' || gameState.gameMode === 'eve';
        aiOptions.style.display = showAI ? 'block' : 'none';
        
        // Mettre à jour le niveau de l'IA
        if (showAI) {
            aiLevel.value = gameState.aiLevel;
        }
    }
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
    
    // Bouton pour une nouvelle partie
    const btnNouvellePartie = document.getElementById('nouvellePartie');
    if (btnNouvellePartie) {
        btnNouvellePartie.addEventListener('click', showNewGameDialog);
    }
    
    // Bouton pour annuler le coup
    const btnAnnulerCoup = document.getElementById('annulerCoup');
    if (btnAnnulerCoup) {
        btnAnnulerCoup.addEventListener('click', undoLastMove);
    }
    
    // Sélection du mode de jeu
    const modeRadios = document.querySelectorAll('input[name="modeJeu"]');
    modeRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            gameState.gameMode = this.value;
            
            // Définir la couleur du joueur en fonction du mode
            if (gameState.gameMode === 'pve') {
                gameState.playerColor = 'blanc'; // Par défaut, le joueur est blanc
            } else if (gameState.gameMode === 'eve') {
                // En mode IA vs IA, le joueur ne joue pas
                gameState.playerColor = null;
            } else {
                // En mode J vs J, le joueur contrôle les deux couleurs
                gameState.playerColor = gameState.currentPlayer;
            }
            
            // Redémarrer la partie avec les nouveaux paramètres
            newGame();
        });
    });
    
    // Niveau de l'IA
    const niveauIA = document.getElementById('niveauIA');
    if (niveauIA) {
        niveauIA.addEventListener('change', function() {
            gameState.aiLevel = parseInt(this.value);
        });
    }
    
    // Gestion des raccourcis clavier
    document.addEventListener('keydown', handleKeyDown);
}

// Gestion des événements de glisser-déposer
function handleDragStart(e) {
    if (gameState.isGameOver) {
        e.preventDefault();
        return;
    }
    
    const piece = e.target;
    const row = parseInt(piece.dataset.row);
    const col = parseInt(piece.dataset.col);
    
    // Vérifier si c'est bien le tour du joueur
    const pieceColor = piece.classList.contains('b') ? 'noir' : 'blanc';
    if (pieceColor !== gameState.currentPlayer || 
        (gameState.gameMode === 'pve' && gameState.currentPlayer !== gameState.playerColor)) {
        e.preventDefault();
        return;
    }
    
    // Stocker la pièce sélectionnée
    gameState.selectedPiece = { row, col };
    
    // Calculer les mouvements valides
    calculateValidMoves(row, col);
    
    // Ajouter un délai pour permettre le glisser-déposer
    setTimeout(() => {
        piece.classList.add('dragging');
    }, 0);
    
    // Mettre à jour l'interface
    updateUI();
}

function handleDragEnd(e) {
    const piece = e.target;
    piece.classList.remove('dragging');
}

function handleDragOver(e) {
    e.preventDefault();
}

function handleDragEnter(e) {
    e.preventDefault();
    
    const cell = e.target.closest('td');
    if (!cell || !cell.classList.contains('noir')) {
        return;
    }
    
    cell.classList.add('drop-hover');
}

function handleDragLeave(e) {
    const cell = e.target.closest('td');
    if (cell) {
        cell.classList.remove('drop-hover');
    }
}

function handleDrop(e) {
    e.preventDefault();
    
    const cell = e.target.closest('td');
    if (!cell || !cell.classList.contains('noir')) {
        return;
    }
    
    const targetRow = parseInt(cell.dataset.row);
    const targetCol = parseInt(cell.dataset.col);
    
    // Vérifier si le mouvement est valide
    const move = gameState.validMoves.find(m => m.to.row === targetRow && m.to.col === targetCol);
    
    if (move) {
        // Effectuer le mouvement
        makeMove(move);
    }
    
    // Nettoyer la sélection
    clearSelection();
}

// Gestion des clics sur les pièces
function handlePieceClick(e) {
    e.stopPropagation();
    
    if (gameState.isGameOver) {
        return;
    }
    
    const piece = e.target;
    const row = parseInt(piece.dataset.row);
    const col = parseInt(piece.dataset.col);
    
    // Vérifier si c'est bien le tour du joueur
    const pieceColor = piece.classList.contains('b') ? 'noir' : 'blanc';
    if (pieceColor !== gameState.currentPlayer || 
        (gameState.gameMode === 'pve' && gameState.currentPlayer !== gameState.playerColor)) {
        return;
    }
    
    // Si la pièce est déjà sélectionnée, on la désélectionne
    if (gameState.selectedPiece && 
        gameState.selectedPiece.row === row && 
        gameState.selectedPiece.col === col) {
        clearSelection();
        return;
    }
    
    // Sélectionner la pièce
    gameState.selectedPiece = { row, col };
    
    // Calculer les mouvements valides
    calculateValidMoves(row, col);
    
    // Mettre à jour l'interface
    updateUI();
}

// Gestion des clics sur les cases
function handleCellClick(e) {
    if (!gameState.selectedPiece || gameState.isGameOver) {
        return;
    }
    
    const cell = e.target.closest('td');
    if (!cell || !cell.classList.contains('noir')) {
        return;
    }
    
    const targetRow = parseInt(cell.dataset.row);
    const targetCol = parseInt(cell.dataset.col);
    
    // Vérifier si le mouvement est valide
    const move = gameState.validMoves.find(m => m.to.row === targetRow && m.to.col === targetCol);
    
    if (move) {
        // Effectuer le mouvement
        makeMove(move);
    }
    
    // Nettoyer la sélection
    clearSelection();
}

// Calculer les mouvements valides pour une pièce
function calculateValidMoves(row, col) {
    const piece = gameState.board[row][col];
    if (!piece) return [];
    
    gameState.validMoves = [];
    const moves = [];
    
    // Directions de déplacement (haut-gauche, haut-droite, bas-gauche, bas-droite)
    const directions = [
        { dr: -1, dc: -1 },
        { dr: -1, dc: 1 },
        { dr: 1, dc: -1 },
        { dr: 1, dc: 1 }
    ];
    
    // Vérifier les captures obligatoires
    const captureMoves = [];
    
    // Pour chaque direction
    for (const dir of directions) {
        const capture = checkCaptureInDirection(row, col, dir.dr, dir.dc, piece);
        if (capture) {
            captureMoves.push(capture);
        }
    }
    
    // S'il y a des captures possibles, on ne retourne que celles-ci
    if (captureMoves.length > 0) {
        gameState.validMoves = captureMoves;
        return captureMoves;
    }
    
    // Sinon, on vérifie les déplacements simples
    for (const dir of directions) {
        // Pour les pions, on vérifie la direction en fonction de la couleur
        if (piece.type === 'pion') {
            if ((piece.color === 'blanc' && dir.dr === 1) || 
                (piece.color === 'noir' && dir.dr === -1)) {
                const newRow = row + dir.dr;
                const newCol = col + dir.dc;
                
                // Vérifier si la case est dans les limites du plateau
                if (newRow >= 0 && newRow < 10 && newCol >= 0 && newCol < 10) {
                    // Vérifier si la case est vide
                    if (!gameState.board[newRow][newCol]) {
                        moves.push({
                            from: { row, col },
                            to: { row: newRow, col: newCol },
                            isCapture: false,
                            captured: null
                        });
                    }
                }
            }
        } 
        // Pour les dames, on peut aller en arrière
        else if (piece.type === 'dame') {
            let newRow = row + dir.dr;
            let newCol = col + dir.dc;
            
            // Parcourir dans la direction jusqu'à trouver une case occupée ou sortir du plateau
            while (newRow >= 0 && newRow < 10 && newCol >= 0 && newCol < 10) {
                // Si la case est occupée, on s'arrête
                if (gameState.board[newRow][newCol]) {
                    break;
                }
                
                // Ajouter le mouvement
                moves.push({
                    from: { row, col },
                    to: { row: newRow, col: newCol },
                    isCapture: false,
                    captured: null
                });
                
                // Passer à la case suivante dans cette direction
                newRow += dir.dr;
                newCol += dir.dc;
            }
        }
    }
    
    gameState.validMoves = moves;
    return moves;
}

// Vérifier s'il y a une capture possible dans une direction
function checkCaptureInDirection(row, col, dr, dc, piece) {
    // Vérifier la case adjacente
    const adjRow = row + dr;
    const adjCol = col + dc;
    
    // Vérifier si on est dans les limites du plateau
    if (adjRow < 0 || adjRow >= 10 || adjCol < 0 || adjCol >= 10) {
        return null;
    }
    
    const adjPiece = gameState.board[adjRow][adjCol];
    
    // Si la case adjacente contient une pièce adverse
    if (adjPiece && adjPiece.color !== piece.color) {
        // Vérifier la case après la pièce adverse
        const captureRow = adjRow + dr;
        const captureCol = adjCol + dc;
        
        // Vérifier si on est toujours dans les limites du plateau
        if (captureRow >= 0 && captureRow < 10 && captureCol >= 0 && captureCol < 10) {
            // Si la case après est vide, c'est une capture valide
            if (!gameState.board[captureRow][captureCol]) {
                return {
                    from: { row, col },
                    to: { row: captureRow, col: captureCol },
                    isCapture: true,
                    captured: { row: adjRow, col: adjCol }
                };
            }
        }
    }
    
    return null;
}

// Mettre en surbrillance les mouvements valides
function highlightValidMoves() {
    // Supprimer les surbrillances existantes
    document.querySelectorAll('.valid-move, .capture-move').forEach(el => {
        el.classList.remove('valid-move', 'capture-move');
    });
    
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
        const cell = document.querySelector(`td[data-row="${move.to.row}"][data-col="${move.to.col}"]`);
        if (cell) {
            cell.classList.add(move.isCapture ? 'capture-move' : 'valid-move');
        }
    });
}

// Effectuer un mouvement
function makeMove(move) {
    const { from, to, isCapture, captured } = move;
    const piece = gameState.board[from.row][from.col];
    
    if (!piece) return false;
    
    // Sauvegarder l'état actuel pour l'annulation
    saveGameState();
    
    // Déplacer la pièce
    gameState.board[to.row][to.col] = { ...piece, row: to.row, col: to.col };
    gameState.board[from.row][from.col] = null;
    
    // Si c'est une capture, supprimer la pièce capturée
    if (isCapture && captured) {
        gameState.board[captured.row][captured.col] = null;
    }
    
    // Vérifier si la pièce doit être promue en dame
    if (piece.type === 'pion') {
        if ((piece.color === 'blanc' && to.row === 0) || 
            (piece.color === 'noir' && to.row === 9)) {
            gameState.board[to.row][to.col].type = 'dame';
        }
    }
    
    // Vérifier s'il y a une capture multiple
    let hasMoreCaptures = false;
    
    if (isCapture) {
        // Vérifier s'il y a d'autres captures possibles depuis la nouvelle position
        const captureMoves = [];
        const directions = [
            { dr: -1, dc: -1 },
            { dr: -1, dc: 1 },
            { dr: 1, dc: -1 },
            { dr: 1, dc: 1 }
        ];
        
        for (const dir of directions) {
            const capture = checkCaptureInDirection(to.row, to.col, dir.dr, dir.dc, gameState.board[to.row][to.col]);
            if (capture) {
                captureMoves.push(capture);
            }
        }
        
        if (captureMoves.length > 0) {
            hasMoreCaptures = true;
            gameState.validMoves = captureMoves;
            gameState.selectedPiece = { row: to.row, col: to.col };
        }
    }
    
    // Si pas de capture supplémentaire, passer au joueur suivant
    if (!hasMoreCaptures) {
        gameState.currentPlayer = gameState.currentPlayer === 'blanc' ? 'noir' : 'blanc';
        gameState.selectedPiece = null;
        gameState.validMoves = [];
    }
    
    // Mettre à jour l'affichage
    updateBoard();
    
    // Vérifier si la partie est terminée
    checkGameOver();
    
    // Mettre à jour l'historique des coups
    addToMoveHistory(move);
    
    // Mettre à jour l'interface
    updateUI();
    
    return true;
}

// Vérifier si la partie est terminée
function checkGameOver() {
    // Vérifier s'il reste des pièces pour chaque joueur
    let hasWhite = false;
    let hasBlack = false;
    let whiteCanMove = false;
    let blackCanMove = false;
    
    for (let row = 0; row < 10; row++) {
        for (let col = 0; col < 10; col++) {
            const piece = gameState.board[row][col];
            if (piece) {
                if (piece.color === 'blanc') {
                    hasWhite = true;
                    
                    // Vérifier si le joueur blanc peut bouger
                    if (!whiteCanMove) {
                        const moves = calculateValidMoves(row, col);
                        if (moves.length > 0) {
                            whiteCanMove = true;
                        }
                    }
                } else {
                    hasBlack = true;
                    
                    // Vérifier si le joueur noir peut bouger
                    if (!blackCanMove) {
                        const moves = calculateValidMoves(row, col);
                        if (moves.length > 0) {
                            blackCanMove = true;
                        }
                    }
                }
            }
        }
    }
    
    // Vérifier les conditions de fin de partie
    if (!hasWhite || (gameState.currentPlayer === 'blanc' && !whiteCanMove)) {
        // Les noirs ont gagné
        gameState.isGameOver = true;
        updateStatusMessage('Partie terminée ! Les Noirs ont gagné !');
    } else if (!hasBlack || (gameState.currentPlayer === 'noir' && !blackCanMove)) {
        // Les blancs ont gagné
        gameState.isGameOver = true;
        updateStatusMessage('Partie terminée ! Les Blancs ont gagné !');
    }
}

// Sauvegarder l'état actuel du jeu pour l'annulation
function saveGameState() {
    // Limiter l'historique à 10 états pour économiser de la mémoire
    if (gameState.boardHistory.length >= 10) {
        gameState.boardHistory.shift();
    }
    
    // Sauvegarder une copie profonde du plateau
    const boardCopy = JSON.parse(JSON.stringify(gameState.board));
    gameState.boardHistory.push({
        board: boardCopy,
        currentPlayer: gameState.currentPlayer,
        selectedPiece: gameState.selectedPiece ? { ...gameState.selectedPiece } : null
    });
}

// Annuler le dernier coup
function undoLastMove() {
    if (gameState.boardHistory.length === 0) return;
    
    // Récupérer l'état précédent
    const prevState = gameState.boardHistory.pop();
    
    // Restaurer l'état
    gameState.board = prevState.board;
    gameState.currentPlayer = prevState.currentPlayer;
    gameState.selectedPiece = prevState.selectedPiece;
    gameState.isGameOver = false;
    
    // Mettre à jour l'affichage
    updateBoard();
    updateUI();
    
    // Si c'était un coup de l'IA, annuler aussi le coup précédent
    if ((gameState.gameMode === 'pve' && gameState.currentPlayer !== gameState.playerColor) ||
        gameState.gameMode === 'eve') {
        undoLastMove();
    }
}

// Ajouter un coup à l'historique
function addToMoveHistory(move) {
    const fromNotation = `${String.fromCharCode(97 + move.from.col)}${10 - move.from.row}`;
    const toNotation = `${String.fromCharCode(97 + move.to.col)}${10 - move.to.row}`;
    const moveText = `${fromNotation}-${toNotation}`;
    
    gameState.moveHistory.push(moveText);
    
    // Mettre à jour l'affichage de l'historique
    const historyElement = document.getElementById('historiqueCoups');
    if (historyElement) {
        const moveElement = document.createElement('div');
        moveElement.className = 'coup-historique';
        moveElement.textContent = `${gameState.moveHistory.length}. ${moveText}`;
        historyElement.appendChild(moveElement);
        historyElement.scrollTop = historyElement.scrollHeight;
    }
}

// Afficher la boîte de dialogue de nouvelle partie
function showNewGameDialog() {
    const modal = new bootstrap.Modal(document.getElementById('nouvellePartieModal'));
    
    // Réinitialiser les options
    document.getElementById('couleurJoueur').value = 'aleatoire';
    document.getElementById('priseObligatoire').checked = true;
    document.getElementById('dameVolante').checked = true;
    
    // Afficher la boîte de dialogue
    modal.show();
    
    // Gérer le bouton de démarrage
    const demarrerBtn = document.getElementById('demarrerPartie');
    if (demarrerBtn) {
        demarrerBtn.onclick = function() {
            // Définir la couleur du joueur
            const couleur = document.getElementById('couleurJoueur').value;
            gameState.playerColor = couleur === 'aleatoire' 
                ? Math.random() < 0.5 ? 'blanc' : 'noir'
                : couleur;
            
            // Mettre à jour les règles du jeu
            // (à implémenter selon vos règles spécifiques)
            
            // Démarrer une nouvelle partie
            newGame();
            
            // Fermer la boîte de dialogue
            modal.hide();
        };
    }
}

// Gestion des raccourcis clavier
function handleKeyDown(e) {
    // Annuler le dernier coup avec Ctrl+Z
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        undoLastMove();
    }
    
    // Nouvelle partie avec Ctrl+N
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        showNewGameDialog();
    }
    
    // Annuler la sélection avec Échap
    if (e.key === 'Escape') {
        clearSelection();
    }
}

// Effacer la sélection actuelle
function clearSelection() {
    gameState.selectedPiece = null;
    gameState.validMoves = [];
    updateBoard();
    updateUI();
}

// Jouer un coup avec l'IA
function playAIMove() {
    if (gameState.isGameOver || gameState.gameMode === 'pvp') return;
    
    // Vérifier si c'est bien le tour de l'IA
    const currentPlayer = gameState.currentPlayer;
    if ((gameState.gameMode === 'pve' && currentPlayer === gameState.playerColor) ||
        (gameState.gameMode === 'eve' && currentPlayer !== 'blanc' && currentPlayer !== 'noir')) {
        return;
    }
    
    // Simuler un délai pour un effet plus naturel
    setTimeout(() => {
        // Trouver tous les coups possibles pour l'IA
        const allMoves = [];
        
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 10; col++) {
                const piece = gameState.board[row][col];
                if (piece && piece.color === currentPlayer) {
                    // Sélectionner la pièce
                    gameState.selectedPiece = { row, col };
                    
                    // Calculer les mouvements valides
                    const moves = calculateValidMoves(row, col);
                    
                    // Ajouter les mouvements à la liste
                    moves.forEach(move => {
                        allMoves.push({
                            from: { row, col },
                            to: move.to,
                            isCapture: move.isCapture,
                            captured: move.captured
                        });
                    });
                }
            }
        }
        
        // Si aucun coup n'est possible, passer le tour
        if (allMoves.length === 0) {
            gameState.currentPlayer = currentPlayer === 'blanc' ? 'noir' : 'blanc';
            updateUI();
            return;
        }
        
        // Choisir un mouvement en fonction du niveau de difficulté
        let move;
        
        switch (gameState.aiLevel) {
            case 1: // Facile : mouvement aléatoire
                move = allMoves[Math.floor(Math.random() * allMoves.length)];
                break;
                
            case 2: // Moyen : préfère les captures
                const captures = allMoves.filter(m => m.isCapture);
                move = captures.length > 0 
                    ? captures[Math.floor(Math.random() * captures.length)]
                    : allMoves[Math.floor(Math.random() * allMoves.length)];
                break;
                
            case 3: // Difficile : stratégie simple
                // Préfère les captures avec le plus de pièces capturées
                // (à implémenter une meilleure évaluation)
                const bestCaptures = [];
                let maxCaptures = 0;
                
                for (const m of allMoves) {
                    if (m.isCapture) {
                        // Simuler le mouvement
                        const simulatedBoard = JSON.parse(JSON.stringify(gameState.board));
                        const piece = simulatedBoard[m.from.row][m.from.col];
                        
                        // Compter les captures potentielles
                        let captureCount = 1; // La capture actuelle
                        
                        // Vérifier les captures multiples
                        let hasMoreCaptures = true;
                        let currentRow = m.to.row;
                        let currentCol = m.to.col;
                        
                        while (hasMoreCaptures) {
                            hasMoreCaptures = false;
                            const directions = [
                                { dr: -1, dc: -1 },
                                { dr: -1, dc: 1 },
                                { dr: 1, dc: -1 },
                                { dr: 1, dc: 1 }
                            ];
                            
                            for (const dir of directions) {
                                const capture = checkCaptureInDirection(
                                    currentRow, currentCol, dir.dr, dir.dc, piece
                                );
                                
                                if (capture) {
                                    captureCount++;
                                    currentRow = capture.to.row;
                                    currentCol = capture.to.col;
                                    hasMoreCaptures = true;
                                    break;
                                }
                            }
                        }
                        
                        if (captureCount > maxCaptures) {
                            maxCaptures = captureCount;
                            bestCaptures.length = 0;
                            bestCaptures.push(m);
                        } else if (captureCount === maxCaptures) {
                            bestCaptures.push(m);
                        }
                    }
                }
                
                if (bestCaptures.length > 0) {
                    move = bestCaptures[Math.floor(Math.random() * bestCaptures.length)];
                } else {
                    // Choisir un mouvement qui avance vers le côté adverse
                    const forwardMoves = allMoves.filter(m => {
                        const piece = gameState.board[m.from.row][m.from.col];
                        const direction = piece.color === 'blanc' ? -1 : 1;
                        return (m.to.row - m.from.row) * direction > 0;
                    });
                    
                    move = forwardMoves.length > 0
                        ? forwardMoves[Math.floor(Math.random() * forwardMoves.length)]
                        : allMoves[Math.floor(Math.random() * allMoves.length)];
                }
                break;
                
            case 4: // Expert : minmax avec évaluation avancée
                // Implémentation simplifiée - en réalité, il faudrait un algorithme plus sophistiqué
                const bestMoves = [];
                let bestScore = -Infinity;
                
                for (const m of allMoves) {
                    let score = 0;
                    
                    // Évaluer le mouvement
                    if (m.isCapture) {
                        score += 5; // Les captures sont bonnes
                        
                        // Les captures de dames valent plus
                        const capturedPiece = gameState.board[m.captured.row][m.captured.col];
                        if (capturedPiece?.type === 'dame') {
                            score += 10;
                        }
                        
                        // Vérifier les captures multiples
                        const simulatedBoard = JSON.parse(JSON.stringify(gameState.board));
                        const piece = simulatedBoard[m.from.row][m.from.col];
                        let currentRow = m.to.row;
                        let currentCol = m.to.col;
                        
                        // Simuler les captures multiples
                        let hasMoreCaptures = true;
                        while (hasMoreCaptures) {
                            hasMoreCaptures = false;
                            const directions = [
                                { dr: -1, dc: -1 },
                                { dr: -1, dc: 1 },
                                { dr: 1, dc: -1 },
                                { dr: 1, dc: 1 }
                            ];
                            
                            for (const dir of directions) {
                                const capture = checkCaptureInDirection(
                                    currentRow, currentCol, dir.dr, dir.dc, piece
                                );
                                
                                if (capture) {
                                    score += 5; // Bonus pour les captures multiples
                                    currentRow = capture.to.row;
                                    currentCol = capture.to.col;
                                    hasMoreCaptures = true;
                                    break;
                                }
                            }
                        }
                    }
                    
                    // Éviter de se faire capturer au tour suivant
                    const simulatedBoard = JSON.parse(JSON.stringify(gameState.board));
                    const piece = simulatedBoard[m.from.row][m.from.col];
                    simulatedBoard[m.to.row][m.to.col] = { ...piece, row: m.to.row, col: m.to.col };
                    simulatedBoard[m.from.row][m.from.col] = null;
                    
                    // Vérifier si la pièce peut être capturée au prochain tour
                    for (let r = 0; r < 10; r++) {
                        for (let c = 0; c < 10; c++) {
                            const opponentPiece = simulatedBoard[r][c];
                            if (opponentPiece && opponentPiece.color !== currentPlayer) {
                                gameState.selectedPiece = { row: r, col: c };
                                const opponentMoves = calculateValidMoves(r, c);
                                
                                for (const oppMove of opponentMoves) {
                                    if (oppMove.isCapture && 
                                        oppMove.captured.row === m.to.row && 
                                        oppMove.captured.col === m.to.col) {
                                        score -= 15; // Pénalité pour se mettre en danger
                                        break;
                                    }
                                }
                            }
                        }
                    }
                    
                    // Mettre à jour le meilleur mouvement
                    if (score > bestScore) {
                        bestScore = score;
                        bestMoves.length = 0;
                        bestMoves.push(m);
                    } else if (score === bestScore) {
                        bestMoves.push(m);
                    }
                }
                
                move = bestMoves[Math.floor(Math.random() * bestMoves.length)];
                break;
        }
        
        // Effectuer le mouvement choisi
        if (move) {
            // Sélectionner la pièce
            gameState.selectedPiece = { row: move.from.row, col: move.from.col };
            
            // Calculer les mouvements valides pour cette pièce
            calculateValidMoves(move.from.row, move.from.col);
            
            // Effectuer le mouvement
            makeMove(move);
        }
    }, 500); // Délai pour un effet plus naturel
}

// Exporter les fonctions utiles
window.localGame = {
    newGame,
    undoLastMove,
    clearSelection
};
