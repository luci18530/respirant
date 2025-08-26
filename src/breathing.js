class BreathingTechniques {
  static techniques = {
    '4-7-8': {
      name: 'Respiração 4-7-8',
      description: 'Técnica calmante para relaxamento e sono',
      steps: [
        { action: 'inspire', duration: 4, description: 'Inspire pelo nariz' },
        { action: 'segure', duration: 7, description: 'Segure a respiração' },
        { action: 'expire', duration: 8, description: 'Expire pela boca' }
      ],
      cycles: 4,
      benefits: ['Reduz ansiedade', 'Melhora o sono', 'Relaxamento profundo']
    },
    
    'box': {
      name: 'Box Breathing (Respiração Quadrada)',
      description: 'Técnica usada por militares e atletas',
      steps: [
        { action: 'inspire', duration: 4, description: 'Inspire pelo nariz' },
        { action: 'segure', duration: 4, description: 'Segure a respiração' },
        { action: 'expire', duration: 4, description: 'Expire pela boca' },
        { action: 'segure', duration: 4, description: 'Pause antes do próximo ciclo' }
      ],
      cycles: 5,
      benefits: ['Aumenta concentração', 'Reduz estresse', 'Melhora performance']
    },
    
    'simple': {
      name: 'Respiração Simples',
      description: 'Técnica básica e personalizável',
      steps: [
        { action: 'inspire', duration: 6, description: 'Inspire suavemente' },
        { action: 'expire', duration: 6, description: 'Expire completamente' }
      ],
      cycles: 6,
      benefits: ['Fácil de aprender', 'Reduz ansiedade', 'Sempre disponível']
    }
  };

  static getTechnique(name) {
    return this.techniques[name] || null;
  }

  static getAllTechniques() {
    return Object.keys(this.techniques).map(key => ({
      key,
      ...this.techniques[key]
    }));
  }

  static customizeTechnique(techniqueName, customSteps) {
    const technique = { ...this.techniques[techniqueName] };
    if (customSteps) {
      technique.steps = technique.steps.map((step, index) => ({
        ...step,
        duration: customSteps[index] || step.duration
      }));
    }
    return technique;
  }
}

class BreathingSession {
  constructor(technique, onStepChange, onCycleComplete, onSessionComplete) {
    this.technique = technique;
    this.onStepChange = onStepChange || (() => {});
    this.onCycleComplete = onCycleComplete || (() => {});
    this.onSessionComplete = onSessionComplete || (() => {});
    
    this.currentCycle = 0;
    this.currentStep = 0;
    this.isRunning = false;
    this.isPaused = false;
    this.timeRemaining = 0;
    this.interval = null;
  }

  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    this.isPaused = false;
    this.runCurrentStep();
  }

  pause() {
    this.isPaused = true;
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  resume() {
    if (!this.isPaused) return;
    
    this.isPaused = false;
    this.runCurrentStep();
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
  }

  runCurrentStep() {
    if (!this.isRunning || this.isPaused) return;

    const step = this.technique.steps[this.currentStep];
    this.timeRemaining = step.duration;

    this.onStepChange({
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

      this.onStepChange({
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
      
      this.onCycleComplete({
        cycle: this.currentCycle,
        totalCycles: this.technique.cycles
      });
      
      if (this.currentCycle >= this.technique.cycles) {
        this.stop();
        this.onSessionComplete({
          technique: this.technique.name,
          totalCycles: this.technique.cycles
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

  getStatus() {
    return {
      isRunning: this.isRunning,
      isPaused: this.isPaused,
      currentCycle: this.currentCycle + 1,
      totalCycles: this.technique.cycles,
      currentStep: this.currentStep,
      technique: this.technique.name
    };
  }
}

module.exports = {
  BreathingTechniques,
  BreathingSession
};
