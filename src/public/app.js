// Estado global da aplicação
let currentSession = null;
let techniques = [];
let sessionStartTime = null;

// Classe para gerenciar sessões de respiração no frontend
class WebBreathingSession {
    constructor(technique, callbacks = {}) {
        this.technique = technique;
        this.callbacks = callbacks;
        this.currentCycle = 0;
        this.currentStep = 0;
        this.isRunning = false;
        this.isPaused = false;
        this.timeRemaining = 0;
        this.interval = null;
        this.stepStartTime = null;
    }

    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.isPaused = false;
        sessionStartTime = Date.now();
        this.runCurrentStep();
    }

    pause() {
        this.isPaused = true;
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
        this.callbacks.onPause?.();
    }

    resume() {
        if (!this.isPaused) return;
        
        this.isPaused = false;
        this.runCurrentStep();
        this.callbacks.onResume?.();
    }

    stop() {
        this.isRunning = false;
        this.isPaused = false;
        
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
        
        this.currentCycle = 0;
        this.currentStep = 0;
        this.callbacks.onStop?.();
    }

    runCurrentStep() {
        if (!this.isRunning || this.isPaused) return;

        const step = this.technique.steps[this.currentStep];
        this.timeRemaining = step.duration;
        this.stepStartTime = Date.now();

        this.callbacks.onStepChange?.({
            step,
            stepIndex: this.currentStep,
            cycle: this.currentCycle + 1,
            totalCycles: this.technique.cycles,
            timeRemaining: this.timeRemaining,
            progress: 0
        });

        this.interval = setInterval(() => {
            this.timeRemaining--;
            const progress = ((step.duration - this.timeRemaining) / step.duration) * 100;

            this.callbacks.onStepChange?.({
                step,
                stepIndex: this.currentStep,
                cycle: this.currentCycle + 1,
                totalCycles: this.technique.cycles,
                timeRemaining: this.timeRemaining,
                progress
            });

            if (this.timeRemaining <= 0) {
                clearInterval(this.interval);
                this.nextStep();
            }
        }, 1000);
    }

    nextStep() {
        this.currentStep++;
        
        if (this.currentStep >= this.technique.steps.length) {
            this.currentStep = 0;
            this.currentCycle++;
            
            this.callbacks.onCycleComplete?.({
                cycle: this.currentCycle,
                totalCycles: this.technique.cycles
            });
            
            if (this.currentCycle >= this.technique.cycles) {
                const sessionDuration = Math.round((Date.now() - sessionStartTime) / 1000);
                this.stop();
                this.callbacks.onSessionComplete?.({
                    technique: this.technique.name,
                    totalCycles: this.technique.cycles,
                    duration: sessionDuration
                });
                return;
            }
        }
        
        // Pequena pausa entre steps
        setTimeout(() => {
            if (this.isRunning && !this.isPaused) {
                this.runCurrentStep();
            }
        }, 500);
    }
}

// Funções de navegação
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

function showMainMenu() {
    showScreen('main-menu');
}

function showTechniques() {
    loadTechniques();
    showScreen('techniques-screen');
}

function showTechniquesList() {
    loadTechniquesInfo();
    showScreen('techniques-info-screen');
}

function showCustomize() {
    loadCustomizeOptions();
    showScreen('customize-screen');
}

function showHelp() {
    showScreen('help-screen');
}

// Carregar técnicas da API
async function loadTechniques() {
    try {
        const response = await fetch('/api/techniques');
        techniques = await response.json();
        
        const container = document.getElementById('techniques-list');
        container.innerHTML = '';
        
        techniques.forEach(technique => {
            const card = createTechniqueCard(technique);
            container.appendChild(card);
        });
    } catch (error) {
        console.error('Erro ao carregar técnicas:', error);
        showError('Erro ao carregar técnicas');
    }
}

function createTechniqueCard(technique) {
    const card = document.createElement('div');
    card.className = 'technique-card';
    card.onclick = () => startTechnique(technique);
    
    const benefitsList = technique.benefits.map(benefit => 
        `<li><i class="material-icons">check</i>${benefit}</li>`
    ).join('');
    
    card.innerHTML = `
        <div class="technique-title">${technique.name}</div>
        <div class="technique-description">${technique.description}</div>
        <div class="technique-stats">
            <span><i class="material-icons">analytics</i> ${technique.cycles} ciclos</span>
            <span><i class="material-icons">schedule</i> ${technique.steps.length} passos</span>
        </div>
        <ul class="technique-benefits">
            ${benefitsList}
        </ul>
    `;
    
    return card;
}

// Carregar informações detalhadas das técnicas
async function loadTechniquesInfo() {
    try {
        const response = await fetch('/api/techniques');
        techniques = await response.json();
        
        const container = document.getElementById('techniques-info-list');
        container.innerHTML = '';
        
        techniques.forEach(technique => {
            const card = createTechniqueInfoCard(technique);
            container.appendChild(card);
        });
    } catch (error) {
        console.error('Erro ao carregar informações das técnicas:', error);
    }
}

function createTechniqueInfoCard(technique) {
    const card = document.createElement('div');
    card.className = 'technique-info-card';
    
    const stepsList = technique.steps.map((step, index) => 
        `<li>${step.description} (${step.duration}s)</li>`
    ).join('');
    
    const benefitsList = technique.benefits.map(benefit => 
        `<li><i class="material-icons">check</i>${benefit}</li>`
    ).join('');
    
    card.innerHTML = `
        <div class="technique-title">${technique.name}</div>
        <div class="technique-description">${technique.description}</div>
        <div class="technique-stats">
            <span><i class="material-icons">analytics</i> ${technique.cycles} ciclos • <i class="material-icons">schedule</i> ${technique.steps.length} passos</span>
        </div>
        
        <div class="technique-steps">
            <h4><i class="material-icons">refresh</i> Sequência:</h4>
            <ol>${stepsList}</ol>
        </div>
        
        <div class="technique-benefits">
            <h4><i class="material-icons">lightbulb</i> Benefícios:</h4>
            <ul>${benefitsList}</ul>
        </div>
    `;
    
    return card;
}

// Carregar opções de personalização
async function loadCustomizeOptions() {
    try {
        const response = await fetch('/api/techniques');
        techniques = await response.json();
        
        const select = document.getElementById('base-technique');
        select.innerHTML = '<option value="">Selecione uma técnica base...</option>';
        
        techniques.forEach(technique => {
            const option = document.createElement('option');
            option.value = technique.key;
            option.textContent = technique.name;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Erro ao carregar opções de personalização:', error);
    }
}

function loadCustomizeForm() {
    const select = document.getElementById('base-technique');
    const form = document.getElementById('customize-form');
    
    if (!select.value) {
        form.style.display = 'none';
        return;
    }
    
    const technique = techniques.find(t => t.key === select.value);
    if (!technique) return;
    
    form.innerHTML = `
        <h3>Personalizar: ${technique.name}</h3>
        <p>Ajuste a duração de cada passo:</p>
        <div id="custom-steps"></div>
        <button type="button" onclick="previewCustomTechnique()" class="menu-btn primary">
            <i class="material-icons">visibility</i> Visualizar Técnica
        </button>
        <button type="button" onclick="startCustomTechnique()" class="menu-btn">
            <i class="material-icons">self_improvement</i> Iniciar Sessão
        </button>
    `;
    
    const stepsContainer = document.getElementById('custom-steps');
    
    technique.steps.forEach((step, index) => {
        const stepDiv = document.createElement('div');
        stepDiv.className = 'customize-step';
        stepDiv.innerHTML = `
            <label>${step.description}:</label>
            <input 
                type="number" 
                id="step-${index}" 
                value="${step.duration}" 
                min="1" 
                max="30"
            > segundos
        `;
        stepsContainer.appendChild(stepDiv);
    });
    
    form.style.display = 'block';
}

function previewCustomTechnique() {
    const technique = getCustomTechnique();
    if (!technique) return;
    
    alert(`Técnica personalizada criada!\n\nSequência:\n${
        technique.steps.map((step, i) => 
            `${i + 1}. ${step.description} (${step.duration}s)`
        ).join('\n')
    }\n\nTotal por ciclo: ${
        technique.steps.reduce((sum, step) => sum + step.duration, 0)
    } segundos`);
}

function startCustomTechnique() {
    const technique = getCustomTechnique();
    if (!technique) return;
    
    startTechnique(technique);
}

function getCustomTechnique() {
    const select = document.getElementById('base-technique');
    const baseTechnique = techniques.find(t => t.key === select.value);
    
    if (!baseTechnique) {
        alert('Selecione uma técnica base primeiro');
        return null;
    }
    
    const customSteps = baseTechnique.steps.map((step, index) => {
        const input = document.getElementById(`step-${index}`);
        return {
            ...step,
            duration: parseInt(input.value) || step.duration
        };
    });
    
    return {
        ...baseTechnique,
        name: `${baseTechnique.name} (Personalizada)`,
        steps: customSteps
    };
}

// Iniciar sessão de respiração
function startTechnique(technique) {
    showScreen('session-screen');
    
    // Configurar interface da sessão
    document.getElementById('session-technique-name').textContent = technique.name;
    document.getElementById('session-cycle').textContent = `Ciclo 1/${technique.cycles}`;
    
    // Criar nova sessão
    currentSession = new WebBreathingSession(technique, {
        onStepChange: updateSessionUI,
        onCycleComplete: (data) => {
            showCycleComplete(data);
        },
        onSessionComplete: (data) => {
            showSessionComplete(data);
        },
        onPause: () => {
            document.getElementById('pause-btn').innerHTML = '<i class="material-icons">play_arrow</i> Continuar';
        },
        onResume: () => {
            document.getElementById('pause-btn').innerHTML = '<i class="material-icons">pause</i> Pausar';
        }
    });
    
    // Iniciar sessão
    setTimeout(() => {
        currentSession.start();
    }, 1000);
}

// Atualizar interface da sessão
function updateSessionUI(data) {
    const { step, cycle, totalCycles, timeRemaining, progress } = data;
    
    // Atualizar textos
    document.getElementById('action-text').textContent = step.action.toUpperCase();
    document.getElementById('time-remaining').textContent = timeRemaining;
    document.getElementById('instruction-text').textContent = step.description;
    document.getElementById('session-cycle').textContent = `Ciclo ${cycle}/${totalCycles}`;
    
    // Atualizar círculo de respiração
    const circle = document.getElementById('breathing-circle');
    circle.className = 'breathing-circle ' + step.action;
    circle.style.setProperty('--duration', step.duration + 's');
    
    // Atualizar barra de progresso
    document.getElementById('progress-fill').style.width = progress + '%';
    document.getElementById('progress-text').textContent = 
        `${step.description} • ${timeRemaining}s restantes`;
}

// Mostrar conclusão de ciclo
function showCycleComplete(data) {
    // Feedback visual/sonoro opcional
    navigator.vibrate?.(200); // Vibração se disponível
    
    // Pequena animação no círculo
    const circle = document.getElementById('breathing-circle');
    circle.style.transform = 'scale(1.1)';
    setTimeout(() => {
        circle.style.transform = 'scale(1)';
    }, 300);
}

// Mostrar conclusão da sessão
function showSessionComplete(data) {
    const { technique, totalCycles, duration } = data;
    
    document.getElementById('completion-technique').textContent = technique;
    document.getElementById('completion-cycles').textContent = totalCycles;
    document.getElementById('completion-time').textContent = formatDuration(duration);
    
    const message = `Parabéns! Você completou ${totalCycles} ciclos da técnica "${technique}". ` +
                   `Você deve estar se sentindo mais relaxado e centrado agora.`;
    document.getElementById('completion-message').textContent = message;
    
    showScreen('completion-screen');
    
    // Limpar sessão atual
    currentSession = null;
}

// Controles da sessão
function togglePause() {
    if (!currentSession) return;
    
    if (currentSession.isPaused) {
        currentSession.resume();
    } else {
        currentSession.pause();
    }
}

function stopSession() {
    if (!currentSession) return;
    
    if (confirm('Tem certeza que deseja parar a sessão?')) {
        currentSession.stop();
        showMainMenu();
    }
}

// Utilitários
function formatDuration(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    
    if (minutes > 0) {
        return `${minutes}m ${remainingSeconds}s`;
    } else {
        return `${remainingSeconds}s`;
    }
}

function showError(message) {
    alert('Erro: ' + message);
}

// Tratamento de teclas
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        if (currentSession && currentSession.isRunning) {
            togglePause();
        } else {
            showMainMenu();
        }
    } else if (event.key === ' ' || event.key === 'Space') {
        event.preventDefault();
        if (currentSession && currentSession.isRunning) {
            togglePause();
        }
    }
});

// Prevenir saída acidental durante sessão
window.addEventListener('beforeunload', (event) => {
    if (currentSession && currentSession.isRunning) {
        event.preventDefault();
        event.returnValue = 'Você tem uma sessão de respiração ativa. Tem certeza que deseja sair?';
    }
});

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    console.log('Respirant Web App carregado');
    
    // Carregar técnicas iniciais para cache
    loadTechniques();
});
