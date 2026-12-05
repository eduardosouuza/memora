export function authErrorMessage(error: unknown): string {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
  switch (code) {
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized': return 'O serviço de contas ainda precisa ser configurado. Tente novamente mais tarde.';
    case 'auth/invalid-email': return 'Digite um e-mail válido.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found': return 'Não foi possível entrar. Confira seu e-mail e senha.';
    case 'auth/email-already-in-use': return 'Não foi possível criar a conta. Tente entrar ou recuperar sua senha.';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements': return 'A senha não atende aos requisitos. Use uma senha mais forte.';
    case 'auth/too-many-requests': return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.';
    case 'auth/network-request-failed': return 'Sem conexão. Confira sua internet e tente novamente.';
    case 'auth/user-disabled': return 'Esta conta está desativada.';
    case 'auth/operation-not-allowed': return 'O acesso por e-mail ainda não está habilitado. Tente novamente mais tarde.';
    case 'auth/configuration-not-found': return 'O Firebase ainda não tem uma configuração de autenticação válida para este app.';
    case 'auth/unauthorized-domain': return 'Este endereço local não está autorizado no Firebase. Adicione localhost aos domínios autorizados.';
    case 'auth/internal-error': return 'O Firebase devolveu um erro interno. Confira a configuração do projeto e tente novamente.';
    default: return 'Não foi possível concluir. Tente novamente.';
  }
}

export function authErrorCode(error: unknown): string {
  return error && typeof error === 'object' && 'code' in error && typeof error.code === 'string' ? error.code : 'unknown';
}
