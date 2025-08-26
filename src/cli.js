#!/usr/bin/env node

const chalk = require('chalk');
const figlet = require('figlet');
const inquirer = require('inquirer');
const clear = require('clear');
const { BreathingTechniques, BreathingSession } = require('./breathing');

class BreathingCLI {
  constructor() {
    this.session = null;
  }

  async start() {
    clear();
    this.showHeader();
    await this.showMainMenu();
  }

  showHeader() {
    console.log(chalk.cyan(figlet.textSync('RESPIRANT', { 
      font: 'Small',
      horizontalLayout: 'fitted'
    })));
    console.log(chalk.blue('▶ Bot de Respiração/Relaxamento\n'));
  }

  async showMainMenu() {
    const choices = [
      { name: '▶ Iniciar Sessão de Respiração', value: 'start' },
      { name: '≡ Ver Técnicas Disponíveis', value: 'techniques' },
      { name: '⚙ Personalizar Técnica', value: 'customize' },
      { name: '? Ajuda', value: 'help' },
      { name: '× Sair', value: 'exit' }
    ];

    const { action } = await inquirer.prompt([{
      type: 'list',
      name: 'action',
      message: 'O que você gostaria de fazer?',
      choices
    }]);

    switch (action) {
      case 'start':
        await this.selectTechnique();
        break;
      case 'techniques':
        await this.showTechniques();
        break;
      case 'customize':
        await this.customizeTechnique();
        break;
      case 'help':
        await this.showHelp();
        break;
      case 'exit':
        this.exit();
        break;
    }
  }

  async selectTechnique() {
    const techniques = BreathingTechniques.getAllTechniques();
    
    const choices = techniques.map(t => ({
      name: `${t.name} - ${t.description}`,
      value: t.key
    }));
    
    choices.push({ name: '← Voltar ao menu principal', value: 'back' });

    const { technique } = await inquirer.prompt([{
      type: 'list',
      name: 'technique',
      message: 'Escolha uma técnica de respiração:',
      choices
    }]);

    if (technique === 'back') {
      await this.showMainMenu();
      return;
    }

    await this.startSession(technique);
  }

  async startSession(techniqueName) {
    const technique = BreathingTechniques.getTechnique(techniqueName);
    
    console.log(chalk.green(`\n▶ Iniciando: ${technique.name}`));
    console.log(chalk.gray(technique.description));
    console.log(chalk.yellow(`≡ ${technique.cycles} ciclos • ${technique.steps.length} passos por ciclo\n`));

    // Mostrar benefícios
    console.log(chalk.blue('▲ Benefícios:'));
    technique.benefits.forEach(benefit => {
      console.log(chalk.gray(`   • ${benefit}`));
    });

    const { ready } = await inquirer.prompt([{
      type: 'confirm',
      name: 'ready',
      message: 'Está pronto para começar?',
      default: true
    }]);

    if (!ready) {
      await this.showMainMenu();
      return;
    }

    this.runBreathingSession(technique);
  }

  runBreathingSession(technique) {
    clear();
    
    let currentDisplay = '';
    
    this.session = new BreathingSession(
      technique,
      // onStepChange
      (data) => {
        this.updateBreathingDisplay(data);
      },
      // onCycleComplete
      (data) => {
        console.log(chalk.green(`\n✓ Ciclo ${data.cycle}/${data.totalCycles} concluído!`));
        if (data.cycle < data.totalCycles) {
          console.log(chalk.yellow('Prepare-se para o próximo ciclo...\n'));
        }
      },
      // onSessionComplete
      async (data) => {
        console.log(chalk.green.bold('\n★ SESSÃO CONCLUÍDA! ★'));
        console.log(chalk.blue(`Parabéns! Você completou ${data.totalCycles} ciclos da técnica ${data.technique}.`));
        console.log(chalk.gray('Você deve estar se sentindo mais relaxado agora.\n'));
        
        const { again } = await inquirer.prompt([{
          type: 'confirm',
          name: 'again',
          message: 'Gostaria de fazer outra sessão?',
          default: false
        }]);

        if (again) {
          await this.selectTechnique();
        } else {
          await this.showMainMenu();
        }
      }
    );

    console.log(chalk.yellow('Pressione Ctrl+C a qualquer momento para parar\n'));
    this.session.start();
  }

  updateBreathingDisplay(data) {
    // Limpa a tela mantendo o header
    process.stdout.write('\x1B[2J\x1B[0f');
    
    const { step, cycle, totalCycles, timeRemaining, progress } = data;
    
    // Header da sessão
    console.log(chalk.cyan('▶ RESPIRANT - Sessão Ativa\n'));
    
    // Info do ciclo
    console.log(chalk.blue(`Ciclo: ${cycle}/${totalCycles}`));
    
    // Ação atual com ícone
    const actionIcons = {
      'inspire': '↑',
      'expire': '↓',
      'segure': '■'
    };
    
    const icon = actionIcons[step.action] || '▶';
    const actionText = step.action.toUpperCase();
    const actionColor = step.action === 'inspire' ? 'green' : 
                       step.action === 'expire' ? 'blue' : 'yellow';
    
    console.log(chalk[actionColor].bold(`\n${icon} ${actionText} (${timeRemaining}s)`));
    console.log(chalk.gray(step.description));
    
    // Barra de progresso
    const progressBar = this.createProgressBar(progress, 30);
    console.log(`\n${progressBar}\n`);
    
    // Instruções visuais
    if (step.action === 'inspire') {
      console.log(chalk.green('▲ Inspire lenta e profundamente...'));
    } else if (step.action === 'expire') {
      console.log(chalk.blue('▼ Expire completamente, liberando toda tensão...'));
    } else if (step.action === 'segure') {
      console.log(chalk.yellow('■ Mantenha a respiração, relaxe...'));
    }
  }

  createProgressBar(progress, length = 20) {
    const filled = Math.round((progress / 100) * length);
    const empty = length - filled;
    
    const filledChars = '█'.repeat(filled);
    const emptyChars = '░'.repeat(empty);
    
    return chalk.cyan(`[${filledChars}${emptyChars}] ${Math.round(progress)}%`);
  }

  async showTechniques() {
    console.log(chalk.blue('\n≡ TÉCNICAS DISPONÍVEIS\n'));
    
    const techniques = BreathingTechniques.getAllTechniques();
    
    techniques.forEach((technique, index) => {
      console.log(chalk.green.bold(`${index + 1}. ${technique.name}`));
      console.log(chalk.gray(`   ${technique.description}`));
      console.log(chalk.yellow(`   Ciclos: ${technique.cycles} • Passos: ${technique.steps.length}`));
      
      console.log(chalk.blue('   Sequência:'));
      technique.steps.forEach((step, stepIndex) => {
        console.log(chalk.gray(`     ${stepIndex + 1}. ${step.description} (${step.duration}s)`));
      });
      
      console.log(chalk.cyan('   Benefícios:'));
      technique.benefits.forEach(benefit => {
        console.log(chalk.gray(`     • ${benefit}`));
      });
      
      console.log('');
    });

    await this.waitForEnter();
    await this.showMainMenu();
  }

  async customizeTechnique() {
    const techniques = BreathingTechniques.getAllTechniques();
    
    const { baseTechnique } = await inquirer.prompt([{
      type: 'list',
      name: 'baseTechnique',
      message: 'Qual técnica você quer personalizar?',
      choices: techniques.map(t => ({ name: t.name, value: t.key }))
    }]);

    const technique = BreathingTechniques.getTechnique(baseTechnique);
    
    console.log(chalk.blue(`\n⚙ Personalizando: ${technique.name}\n`));
    
    const customSteps = [];
    
    for (let i = 0; i < technique.steps.length; i++) {
      const step = technique.steps[i];
      
      const { duration } = await inquirer.prompt([{
        type: 'number',
        name: 'duration',
        message: `Duração para "${step.description}" (atual: ${step.duration}s):`,
        default: step.duration,
        validate: (input) => input > 0 || 'A duração deve ser maior que 0'
      }]);
      
      customSteps.push(duration);
    }

    const customTechnique = BreathingTechniques.customizeTechnique(baseTechnique, customSteps);
    
    console.log(chalk.green('\n✓ Técnica personalizada criada!'));
    
    const { startNow } = await inquirer.prompt([{
      type: 'confirm',
      name: 'startNow',
      message: 'Gostaria de testar a técnica personalizada agora?',
      default: true
    }]);

    if (startNow) {
      await this.runBreathingSession(customTechnique);
    } else {
      await this.showMainMenu();
    }
  }

  async showHelp() {
    console.log(chalk.blue('\n? AJUDA - RESPIRANT\n'));
    
    console.log(chalk.green.bold('≡ Como usar:'));
    console.log(chalk.gray('1. Escolha uma técnica de respiração'));
    console.log(chalk.gray('2. Siga as instruções na tela'));
    console.log(chalk.gray('3. Respire no ritmo indicado'));
    console.log(chalk.gray('4. Complete todos os ciclos para máximo benefício\n'));
    
    console.log(chalk.green.bold('▲ Dicas importantes:'));
    console.log(chalk.gray('• Encontre um local calmo e confortável'));
    console.log(chalk.gray('• Sente-se ou deite-se em posição confortável'));
    console.log(chalk.gray('• Mantenha os olhos fechados ou semicerrados'));
    console.log(chalk.gray('• Concentre-se apenas na respiração'));
    console.log(chalk.gray('• Não force - respire naturalmente dentro do ritmo\n'));
    
    console.log(chalk.green.bold('⌚ Quando usar:'));
    console.log(chalk.gray('• Momentos de ansiedade ou estresse'));
    console.log(chalk.gray('• Antes de dormir para relaxar'));
    console.log(chalk.gray('• Pausas durante o trabalho'));
    console.log(chalk.gray('• Sempre que precisar de um momento de calma\n'));
    
    console.log(chalk.green.bold('! Contraindicações:'));
    console.log(chalk.gray('• Se sentir tontura, pare e respire normalmente'));
    console.log(chalk.gray('• Pessoas com problemas respiratórios devem consultar médico'));
    console.log(chalk.gray('• Adapte os tempos conforme seu conforto\n'));

    await this.waitForEnter();
    await this.showMainMenu();
  }

  async waitForEnter() {
    await inquirer.prompt([{
      type: 'input',
      name: 'continue',
      message: 'Pressione Enter para continuar...'
    }]);
  }

  exit() {
    console.log(chalk.green('\n✓ Obrigado por usar o Respirant!'));
    console.log(chalk.blue('Lembre-se: sua saúde mental é importante. Respire bem! ♥\n'));
    process.exit(0);
  }
}

// Tratamento de interrupção (Ctrl+C)
process.on('SIGINT', () => {
  console.log(chalk.yellow('\n\n■ Sessão interrompida.'));
  console.log(chalk.green('✓ Obrigado por usar o Respirant! Respire bem! ♥\n'));
  process.exit(0);
});

// Executar CLI se chamado diretamente
if (require.main === module) {
  const cli = new BreathingCLI();
  cli.start().catch(console.error);
}

module.exports = BreathingCLI;
