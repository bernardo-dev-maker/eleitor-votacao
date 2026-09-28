
import './style.css';
import { register, startRouter } from './lib/router';
import { WelcomePage } from './pages/welcome';
import { LoginPage } from './pages/Login';
import { RegisterPage } from './pages/Register';
import { EventPage } from './pages/Event';

// ============================================
// Registro das rotas
// ============================================

// Rota raiz → tela de boas-vindas
register('/', WelcomePage);

// 🚪 Portas abertas para as próximas telas:
 register('/login', LoginPage);
 register('/register', RegisterPage);
 register('/event', EventPage);

// ============================================
// Liga o router
// ============================================

startRouter();