class CifrasYLetrasGame {
    constructor() {
        this.config = {
            theme: '',
            course: '',
            groups: 2,
            groupNames: [],
            timeDuration: 60
        };
        this.scores = {};
        this.currentGameType = '';
        this.timer = null;
        this.timeLeft = 60;
        this.challengeHistory = [];
        
        this.initializeEventListeners();
    }
    
    initializeEventListeners() {
        // Setup screen
        document.getElementById('start-config').addEventListener('click', () => this.startConfiguration());
        
        // Selection screen
        document.getElementById('play-numbers').addEventListener('click', () => this.startGame('numbers'));
        document.getElementById('play-letters').addEventListener('click', () => this.startGame('letters'));
        document.getElementById('back-to-setup').addEventListener('click', () => this.showScreen('setup-screen'));
        
        // Game screen
        document.getElementById('new-round').addEventListener('click', () => this.newRound());
        document.getElementById('back-to-selection').addEventListener('click', () => this.showScreen('selection-screen'));
        document.getElementById('start-timer').addEventListener('click', () => this.initiatePreCountdown());
        document.getElementById('add-point').addEventListener('click', () => this.addPoint());
    }
    
    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenId).classList.add('active');
    }
    
    startConfiguration() {
        const theme = document.getElementById('theme').value.trim();
        const course = document.getElementById('course').value;
        const groups = parseInt(document.getElementById('groups').value);
        const timeDuration = parseInt(document.getElementById('time-duration').value);
        
        if (!theme || !course) {
            alert('Por favor, completa todos los campos');
            return;
        }
        
        this.config.theme = theme;
        this.config.course = course;
        this.config.groups = groups;
        this.config.timeDuration = timeDuration;
        
        // Generar nombres de grupos
        this.config.groupNames = [];
        for (let i = 1; i <= groups; i++) {
            this.config.groupNames.push(`Grupo ${i}`);
        }
        
        // Inicializar puntuaciones
        this.scores = {};
        this.config.groupNames.forEach(group => {
            this.scores[group] = 0;
        });
        
        this.challengeHistory = [];

        // Mostrar información en la pantalla de selección
        document.getElementById('current-theme').textContent = theme;
        document.getElementById('current-course').textContent = course;
        
        this.showScreen('selection-screen');
    }
    
    async startGame(gameType) {
        this.currentGameType = gameType;
        this.showScreen('game-screen');
        
        // Actualizar header del juego
        document.getElementById('game-type').textContent = gameType === 'numbers' ? 'CIFRAS' : 'LETRAS';
        document.getElementById('theme-badge').textContent = this.config.theme;
        
        // Initialize timer display with correct duration immediately
        this.timeLeft = this.config.timeDuration;
        document.getElementById('time-left').textContent = this.timeLeft;
        
        // Make sure timer is visible and properly initialized
        const timerElement = document.getElementById('timer');
        timerElement.classList.remove('warning');
        
        // Reset timer button to initial state
        const startButton = document.getElementById('start-timer');
        startButton.disabled = false;
        startButton.innerHTML = '<i class="fas fa-play"></i> Iniciar Timer';
        startButton.onclick = () => this.initiatePreCountdown();
        
        // Crear scoreboard
        this.updateScoreboard();
        
        // Generar desafío
        await this.generateChallenge();
    }
    
    updateScoreboard() {
        const container = document.getElementById('scores-container');
        const winnerSelect = document.getElementById('winner-select');
        
        // Limpiar contenedores
        container.innerHTML = '';
        winnerSelect.innerHTML = '<option value="">¿Quién acertó?</option>';
        
        // Crear elementos de puntuación
        this.config.groupNames.forEach(group => {
            // Score display
            const scoreItem = document.createElement('div');
            scoreItem.className = 'score-item';
            scoreItem.innerHTML = `
                <span class="group-name">${group}</span>
                <span class="score">${this.scores[group]}</span>
            `;
            container.appendChild(scoreItem);
            
            // Winner select option
            const option = document.createElement('option');
            option.value = group;
            option.textContent = group;
            winnerSelect.appendChild(option);
        });
    }
    
    async generateChallenge() {
        const challengeTitle = document.getElementById('challenge-title');
        const challengeContent = document.getElementById('challenge-content');
        
        challengeTitle.textContent = 'Generando desafío...';
        challengeContent.innerHTML = `
            <div class="loading">
                <i class="fas fa-spinner fa-spin"></i>
                <p>Preparando tu desafío personalizado...</p>
            </div>
        `;
        
        try {
            let historyConstraint = '';
            if (this.challengeHistory.length > 0) {
                historyConstraint = `\n\nIMPORTANTE: No repitas los desafíos anteriores. Los desafíos ya usados son: "${this.challengeHistory.join('; ')}". Crea uno nuevo y diferente.`;
            }

            let prompt = '';
            if (this.currentGameType === 'numbers') {
                prompt = `Crea un desafío de números para el tema "${this.config.theme}" dirigido a estudiantes de "${this.config.course}". 
                         Incluye:
                         1. Un número objetivo a alcanzar (entre 100 y 999)
                         2. 6 números que se pueden usar (mezcla de números pequeños 1-10 y algunos más grandes 25, 50, 75, 100)
                         3. Una breve explicación temática relacionada con "${this.config.theme}"
                         4. Las operaciones básicas permitidas son suma, resta, multiplicación y división
                         Responde en formato JSON con: {"target": número, "numbers": [array de 6 números], "explanation": "explicación temática", "title": "título del desafío"}${historyConstraint}`;
            } else {
                prompt = `Crea un desafío de letras para el tema "${this.config.theme}" dirigido a estudiantes de "${this.config.course}".
                         El objetivo del juego es que los jugadores formen la palabra más larga posible con las letras dadas.
                         Incluye:
                         1. 9 letras aleatorias (con una buena mezcla de vocales y consonantes comunes en español).
                         2. Un título para el desafío relacionado con el tema "${this.config.theme}".
                         Responde en formato JSON con: {"letters": [array de 9 letras], "title": "título del desafío"}${historyConstraint}`;
            }
            
            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: "Eres un profesor creativo que diseña desafíos educativos. Responde solo en JSON válido."
                    },
                    {
                        role: "user",
                        content: prompt
                    }
                ],
                json: true
            });
            
            const challenge = JSON.parse(completion.content);
            
            const challengeIdentifier = this.currentGameType === 'numbers' 
                ? `Cifra objetivo: ${challenge.target}` 
                : `Letras: ${challenge.letters.join('')}`;
            this.challengeHistory.push(challengeIdentifier);

            this.displayChallenge(challenge);
            
        } catch (error) {
            console.error('Error generating challenge:', error);
            this.displayErrorChallenge();
        }
    }
    
    displayChallenge(challenge) {
        const challengeTitle = document.getElementById('challenge-title');
        const challengeContent = document.getElementById('challenge-content');
        
        challengeTitle.textContent = challenge.title || `Desafío de ${this.currentGameType === 'numbers' ? 'Cifras' : 'Letras'}`;
        
        if (this.currentGameType === 'numbers') {
            challengeContent.innerHTML = `
                <div class="numbers-challenge">
                    <div class="challenge-text">${challenge.explanation}</div>
                    <div class="target-number">${challenge.target}</div>
                    <p><strong>Número objetivo</strong></p>
                    <p>Usa estos números para llegar al objetivo:</p>
                    <div class="available-numbers">
                        ${challenge.numbers.map(num => `<div class="number-tile">${num}</div>`).join('')}
                    </div>
                    <p><em>Operaciones permitidas: +, -, ×, ÷</em></p>
                </div>
            `;
        } else {
            challengeContent.innerHTML = `
                <div class="letters-challenge">
                    <div class="challenge-text"><strong>Forma la palabra más larga posible</strong></div>
                    <p>Usa estas letras para formar la palabra:</p>
                    <div class="available-letters">
                        ${challenge.letters.map(letter => `<div class="letter-tile">${letter}</div>`).join('')}
                    </div>
                </div>
            `;
        }
        
        // Reset timer and update display with correct duration
        this.timeLeft = this.config.timeDuration;
        this.resetTimer();
    }
    
    displayErrorChallenge() {
        const challengeTitle = document.getElementById('challenge-title');
        const challengeContent = document.getElementById('challenge-content');
        
        challengeTitle.textContent = `Desafío de ${this.currentGameType === 'numbers' ? 'Cifras' : 'Letras'}`;
        
        if (this.currentGameType === 'numbers') {
            challengeContent.innerHTML = `
                <div class="numbers-challenge">
                    <div class="challenge-text">Encuentra la operación para llegar al número objetivo usando los números disponibles.</div>
                    <div class="target-number">547</div>
                    <p><strong>Número objetivo</strong></p>
                    <p>Usa estos números:</p>
                    <div class="available-numbers">
                        ${[7, 3, 25, 100, 8, 2].map(num => `<div class="number-tile">${num}</div>`).join('')}
                    </div>
                    <p><em>Operaciones permitidas: +, -, ×, ÷</em></p>
                </div>
            `;
        } else {
            challengeContent.innerHTML = `
                <div class="letters-challenge">
                    <div class="challenge-text"><strong>Forma la palabra más larga posible</strong></div>
                    <p>Usa estas letras:</p>
                    <div class="available-letters">
                        ${['E', 'D', 'U', 'C', 'A', 'R', 'S', 'I', 'O'].map(letter => `<div class="letter-tile">${letter}</div>`).join('')}
                    </div>
                </div>
            `;
        }
        
        // Reset timer and update display with correct duration
        this.timeLeft = this.config.timeDuration;
        this.resetTimer();
    }
    
    initiatePreCountdown() {
        const startButton = document.getElementById('start-timer');
        startButton.disabled = true;

        const overlay = document.getElementById('pre-countdown-overlay');
        const display = document.getElementById('pre-countdown-display');
        overlay.classList.add('active');
        
        let count = 3;
        
        const preCountdownInterval = setInterval(() => {
            if (count > 0) {
                display.textContent = count;
                // Re-trigger animation
                display.style.animation = 'none';
                void display.offsetWidth; // Trigger reflow
                display.style.animation = 'countdown-tick 1s forwards';
                count--;
            } else {
                clearInterval(preCountdownInterval);
                display.textContent = '¡YA!';
                 // Re-trigger animation
                display.style.animation = 'none';
                void display.offsetWidth; // Trigger reflow
                display.style.animation = 'countdown-tick 1s forwards';
                setTimeout(() => {
                    overlay.classList.remove('active');
                    this.startTimer();
                }, 1000);
            }
        }, 1000);
    }
    
    startTimer() {
        if (this.timer) {
            clearInterval(this.timer);
        }
        
        const timerDisplay = document.getElementById('time-left');
        const timerElement = document.getElementById('timer');
        const startButton = document.getElementById('start-timer');
        
        // Ensure we start with the correct time
        if (this.timeLeft !== this.config.timeDuration) {
            this.timeLeft = this.config.timeDuration;
        }
        
        // Update display immediately
        timerDisplay.textContent = this.timeLeft;
        timerElement.classList.remove('warning');
        
        startButton.innerHTML = '<i class="fas fa-pause"></i> Timer en marcha';
        startButton.onclick = () => this.pauseTimer();
        startButton.disabled = false;

        this.timer = setInterval(() => {
            this.timeLeft--;
            timerDisplay.textContent = this.timeLeft;
            
            if (this.timeLeft <= 10) {
                timerElement.classList.add('warning');
            }
            
            if (this.timeLeft <= 0) {
                this.stopTimer();
                alert('¡Tiempo agotado!');
            }
        }, 1000);
    }
    
    pauseTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
            
            const startButton = document.getElementById('start-timer');
            startButton.innerHTML = '<i class="fas fa-play"></i> Continuar Timer';
            startButton.onclick = () => this.startTimer();
        }
    }
    
    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        
        const timerElement = document.getElementById('timer');
        const startButton = document.getElementById('start-timer');
        
        timerElement.classList.remove('warning');
        startButton.innerHTML = '<i class="fas fa-redo"></i> Reiniciar Timer';
        startButton.onclick = () => this.resetTimer();
    }
    
    resetTimer() {
        this.stopTimer();
        this.timeLeft = this.config.timeDuration;
        const timerDisplay = document.getElementById('time-left');
        const timerElement = document.getElementById('timer');
        const startButton = document.getElementById('start-timer');
        
        // Update display with correct time
        timerDisplay.textContent = this.timeLeft;
        timerElement.classList.remove('warning');
        
        startButton.disabled = false;
        startButton.innerHTML = '<i class="fas fa-play"></i> Iniciar Timer';
        startButton.onclick = () => this.initiatePreCountdown();
    }
    
    addPoint() {
        const winnerSelect = document.getElementById('winner-select');
        const winner = winnerSelect.value;
        
        if (!winner) {
            alert('Selecciona qué grupo acertó');
            return;
        }
        
        this.scores[winner]++;
        this.updateScoreboard();
        winnerSelect.value = '';
        
        // Animación de éxito
        const scoreItems = document.querySelectorAll('.score-item');
        scoreItems.forEach(item => {
            if (item.querySelector('.group-name').textContent === winner) {
                item.style.background = '#d4edda';
                item.style.borderLeftColor = '#28a745';
                setTimeout(() => {
                    item.style.background = '#f8f9fa';
                    item.style.borderLeftColor = '#667eea';
                }, 1000);
            }
        });
    }
    
    async newRound() {
        // Stop any running timer first
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        this.timeLeft = this.config.timeDuration;
        await this.generateChallenge();
    }
}

// Inicializar el juego cuando se carga la página
document.addEventListener('DOMContentLoaded', () => {
    new CifrasYLetrasGame();
});