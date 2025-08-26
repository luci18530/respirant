const { BreathingTechniques, BreathingSession } = require('./breathing');
const BreathingCLI = require('./cli');
const BreathingServer = require('./server');

class RespirantApp {
  constructor() {
    this.mode = null;
  }

  async start(args = []) {
    const mode = args[0] || 'help';
    
    switch (mode) {
      case 'cli':
        await this.startCLI();
        break;
      case 'web':
        this.startWeb();
        break;
      case 'server':
        this.startWeb();
        break;
      case 'help':
      default:
        this.showHelp();
        break;
    }
  }

  async startCLI() {
    console.log('▶ Iniciando Respirant CLI...');
    const cli = new BreathingCLI();
    await cli.start();
  }

  startWeb() {
    console.log('▶ Iniciando Respirant Web Server...');
    const server = new BreathingServer();
    server.start();
  }

  showHelp() {
    console.log(`
▶ RESPIRANT - Bot de Respiração/Relaxamento

MODO DE USO:
  node src/index.js [modo]

MODOS DISPONÍVEIS:
  cli     - Interface de linha de comando interativa
  web     - Servidor web com interface visual
  help    - Mostra esta ajuda

EXEMPLOS:
  node src/index.js cli     # Inicia modo CLI
  node src/index.js web     # Inicia servidor web
  npm run cli               # Atalho para CLI
  npm run web               # Atalho para web

TÉCNICAS DISPONÍVEIS:
  • Respiração 4-7-8 - Para relaxamento e sono
  • Box Breathing - Para concentração e performance
  • Respiração Simples - Para iniciantes

BENEFÍCIOS:
  ✓ Reduz ansiedade e estresse
  ✓ Melhora qualidade do sono
  ✓ Aumenta concentração
  ✓ Promove relaxamento profundo

Para mais informações, visite: https://github.com/luciano/respirant
    `);
  }

  // Método estático para acesso às técnicas
  static getTechniques() {
    return BreathingTechniques.getAllTechniques();
  }

  static getTechnique(name) {
    return BreathingTechniques.getTechnique(name);
  }

  // Método para criar sessão programática
  static createSession(techniqueName, callbacks) {
    const technique = BreathingTechniques.getTechnique(techniqueName);
    if (!technique) {
      throw new Error(`Técnica "${techniqueName}" não encontrada`);
    }
    
    return new BreathingSession(
      technique,
      callbacks.onStepChange,
      callbacks.onCycleComplete,
      callbacks.onSessionComplete
    );
  }

  // Método utilitário para validar técnicas personalizadas
  static validateCustomTechnique(steps) {
    if (!Array.isArray(steps)) {
      return { valid: false, error: 'Steps deve ser um array' };
    }

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      
      if (!step.action || !step.duration || !step.description) {
        return { 
          valid: false, 
          error: `Step ${i + 1} deve ter action, duration e description` 
        };
      }

      if (typeof step.duration !== 'number' || step.duration <= 0) {
        return { 
          valid: false, 
          error: `Step ${i + 1} deve ter duration como número positivo` 
        };
      }

      if (!['inspire', 'expire', 'segure'].includes(step.action)) {
        return { 
          valid: false, 
          error: `Step ${i + 1} action deve ser 'inspire', 'expire' ou 'segure'` 
        };
      }
    }

    return { valid: true };
  }

  // Método para estatísticas de uso (expansão futura)
  static getStats() {
    return {
      availableTechniques: Object.keys(BreathingTechniques.techniques).length,
      totalSteps: Object.values(BreathingTechniques.techniques)
        .reduce((sum, tech) => sum + tech.steps.length, 0),
      averageCycles: Object.values(BreathingTechniques.techniques)
        .reduce((sum, tech) => sum + tech.cycles, 0) / 
        Object.keys(BreathingTechniques.techniques).length
    };
  }
}

// Executar aplicação se chamado diretamente
if (require.main === module) {
  const app = new RespirantApp();
  const args = process.argv.slice(2);
  app.start(args).catch(console.error);
}

module.exports = RespirantApp;
