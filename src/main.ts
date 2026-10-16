
import './style.css';
import { register, startRouter } from './lib/router';
import { WelcomePage } from './pages/welcome';
import { LoginPage } from './pages/Login';
import { RegisterPage } from './pages/Register';
import { EventPage } from './pages/Event';
import { ForgotPasswordPage } from './pages/ForgotPassword';
import { ResetPasswordPage } from './pages/ResetPassword';
import { PerfilPage } from './pages/PerfilPage';

// ============================================
// Registro das rotas
// ============================================

// Rota raiz → tela de boas-vindas
register('/', WelcomePage);

// 🚪 Portas abertas para as próximas telas:
register('/login', LoginPage);
register('/register', RegisterPage); register('/event', EventPage);
register('/esqueci-senha', ForgotPasswordPage);
register('/reset-senha', ResetPasswordPage);
register('/perfil', PerfilPage);


// ============================================
// Liga o router
// ============================================

startRouter();