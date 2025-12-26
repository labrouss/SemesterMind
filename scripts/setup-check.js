// scripts/setup-check.js
// First-run setup checker for SemesterMind

const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

class SetupChecker {
  constructor() {
    this.checks = [];
    this.ollamaUrl = 'http://localhost:11434';
  }

  addCheck(name, checkFn) {
    this.checks.push({ name, checkFn });
  }

  async runAllChecks() {
    console.log('🔍 Running SemesterMind Setup Checks...\n');
    
    const results = [];
    for (const check of this.checks) {
      process.stdout.write(`Checking ${check.name}... `);
      try {
        const result = await check.checkFn();
        console.log(result.success ? '✓' : '✗');
        results.push({ name: check.name, ...result });
      } catch (error) {
        console.log('✗');
        results.push({
          name: check.name,
          success: false,
          message: error.message,
          fix: 'Check error logs for details'
        });
      }
    }
    
    this.printReport(results);
    return results;
  }

  printReport(results) {
    console.log('\n' + '='.repeat(60));
    console.log('SETUP REPORT');
    console.log('='.repeat(60) + '\n');
    
    results.forEach(result => {
      const status = result.success ? '✓ PASS' : '✗ FAIL';
      console.log(`${status}: ${result.name}`);
      console.log(`   ${result.message}`);
      if (!result.success && result.fix) {
        console.log(`   Fix: ${result.fix}`);
      }
      console.log('');
    });
    
    const allPassed = results.every(r => r.success);
    if (allPassed) {
      console.log('🎉 All checks passed! You\'re ready to use SemesterMind.\n');
    } else {
      console.log('⚠️  Some checks failed. Please follow the fix instructions above.\n');
    }
  }

  // Check if Ollama is installed
  async checkOllamaInstalled() {
    try {
      await execPromise('ollama --version');
      return {
        success: true,
        message: 'Ollama is installed'
      };
    } catch (error) {
      return {
        success: false,
        message: 'Ollama is not installed',
        fix: 'Install Ollama from https://ollama.ai'
      };
    }
  }

  // Check if Ollama service is running
  async checkOllamaRunning() {
    try {
      const response = await fetch(`${this.ollamaUrl}/api/tags`);
      if (response.ok) {
        return {
          success: true,
          message: 'Ollama service is running'
        };
      }
      throw new Error('Service not responding');
    } catch (error) {
      return {
        success: false,
        message: 'Ollama service is not running',
        fix: 'Start Ollama by running: ollama serve'
      };
    }
  }

  // Check if required models are installed
  async checkRequiredModels() {
    const requiredModels = ['llama3.1', 'nomic-embed-text'];
    
    try {
      const response = await fetch(`${this.ollamaUrl}/api/tags`);
      const data = await response.json();
      const installedModels = data.models.map(m => m.name.split(':')[0]);
      
      const missingModels = requiredModels.filter(m => !installedModels.includes(m));
      
      if (missingModels.length === 0) {
        return {
          success: true,
          message: `All required models are installed: ${requiredModels.join(', ')}`
        };
      } else {
        return {
          success: false,
          message: `Missing models: ${missingModels.join(', ')}`,
          fix: `Run: ${missingModels.map(m => `ollama pull ${m}`).join(' && ')}`
        };
      }
    } catch (error) {
      return {
        success: false,
        message: 'Could not check installed models',
        fix: 'Ensure Ollama is running and try again'
      };
    }
  }

  // Check Node.js version
  async checkNodeVersion() {
    try {
      const { stdout } = await execPromise('node --version');
      const version = stdout.trim();
      const majorVersion = parseInt(version.slice(1).split('.')[0]);
      
      if (majorVersion >= 16) {
        return {
          success: true,
          message: `Node.js ${version} is installed (>= 16 required)`
        };
      } else {
        return {
          success: false,
          message: `Node.js ${version} is too old`,
          fix: 'Install Node.js 16 or higher from https://nodejs.org'
        };
      }
    } catch (error) {
      return {
        success: false,
        message: 'Node.js is not installed',
        fix: 'Install Node.js from https://nodejs.org'
      };
    }
  }

  // Check if required npm packages are installed
  async checkNpmPackages() {
    const requiredPackages = ['vectordb', 'pdf-parse'];
    
    try {
      const { stdout } = await execPromise('npm list --depth=0 --json');
      const installed = JSON.parse(stdout);
      const dependencies = installed.dependencies || {};
      
      const missing = requiredPackages.filter(pkg => !dependencies[pkg]);
      
      if (missing.length === 0) {
        return {
          success: true,
          message: 'All required npm packages are installed'
        };
      } else {
        return {
          success: false,
          message: `Missing packages: ${missing.join(', ')}`,
          fix: `Run: npm install ${missing.join(' ')}`
        };
      }
    } catch (error) {
      return {
        success: false,
        message: 'Could not check npm packages',
        fix: 'Run: npm install'
      };
    }
  }
}

// Main execution
async function main() {
  const checker = new SetupChecker();
  
  // Add all checks
  checker.addCheck('Node.js Version', () => checker.checkNodeVersion());
  checker.addCheck('Ollama Installation', () => checker.checkOllamaInstalled());
  checker.addCheck('Ollama Service', () => checker.checkOllamaRunning());
  checker.addCheck('Required Models', () => checker.checkRequiredModels());
  checker.addCheck('NPM Packages', () => checker.checkNpmPackages());
  
  // Run all checks
  const results = await checker.runAllChecks();
  
  // Exit with error code if any check failed
  const allPassed = results.every(r => r.success);
  process.exit(allPassed ? 0 : 1);
}

// Run if executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('Setup check failed:', error);
    process.exit(1);
  });
}

module.exports = { SetupChecker };
