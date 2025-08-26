const express = require('express');
const path = require('path');
const { BreathingTechniques, BreathingSession } = require('./breathing');

class BreathingServer {
  constructor() {
    this.app = express();
    this.port = process.env.PORT || 3001;
    this.sessions = new Map(); // Para gerenciar múltiplas sessões
    
    this.setupMiddleware();
    this.setupRoutes();
  }

  setupMiddleware() {
    this.app.use(express.static(path.join(__dirname, 'public')));
    this.app.use(express.json());
  }

  setupRoutes() {
    // Página principal
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    });

    // API para obter técnicas
    this.app.get('/api/techniques', (req, res) => {
      const techniques = BreathingTechniques.getAllTechniques();
      res.json(techniques);
    });

    // API para obter uma técnica específica
    this.app.get('/api/techniques/:name', (req, res) => {
      const technique = BreathingTechniques.getTechnique(req.params.name);
      if (!technique) {
        return res.status(404).json({ error: 'Técnica não encontrada' });
      }
      res.json(technique);
    });

    // API para criar sessão personalizada
    this.app.post('/api/techniques/:name/customize', (req, res) => {
      const { customSteps } = req.body;
      const technique = BreathingTechniques.customizeTechnique(req.params.name, customSteps);
      
      if (!technique) {
        return res.status(404).json({ error: 'Técnica não encontrada' });
      }
      
      res.json(technique);
    });

    // Health check
    this.app.get('/health', (req, res) => {
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });
  }

  start() {
    this.app.listen(this.port, () => {
      console.log(`▶ Respirant Web Server rodando em http://localhost:${this.port}`);
      console.log('▲ Acesse no seu navegador para a interface web');
      console.log('■ Pressione Ctrl+C para parar o servidor');
    });
  }
}

// Executar servidor se chamado diretamente
if (require.main === module) {
  const server = new BreathingServer();
  server.start();
}

module.exports = BreathingServer;
