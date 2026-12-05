# Configurar login Firebase da Memora

1. No console Firebase, crie ou selecione o projeto da Memora. Em Authentication → Sign-in method, habilite E-mail/senha.
   Para Google, habilite também o provedor Google, defina o nome público e o
   e-mail de suporte. O botão web usa o popup Firebase; os builds nativos
   precisam dos IDs OAuth Android/iOS em `apps/mobile/.env`.
2. Em Configurações do projeto → Seus apps, registre um app Web. O SDK JS do Expo usa a configuração desse app também em Android/iOS. Copie `apiKey`, `projectId`, `appId` e `authDomain` para `apps/mobile/.env`, seguindo `apps/mobile/.env.example`. Esses campos são públicos; não use JSON de conta de serviço.
3. No `.env` da raiz, defina `AUTH_PROVIDER=firebase`, `FIREBASE_PROJECT_ID` com o mesmo projeto e deixe `AUTH_DEV_HS256_SECRET` vazio. `AUTH_ISSUER_URL`, `AUTH_AUDIENCE` e `AUTH_JWKS_URL` são derivados pelo servidor nesse modo.
4. Na prévia web, autorize o domínio em Authentication → Settings → Authorized domains. Defina `CORS_ORIGINS` da API com origens exatas separadas por vírgula; exemplo `http://localhost:8081`. Não usar `*`.
5. Inicie a infraestrutura conforme README, rode as migrações e compile API/worker. Carregue `.env` ao iniciar os serviços. Com Node compatível: `node --env-file=.env services/api/dist/main.js` e, em outro terminal, `node --env-file=.env services/worker/dist/main.js`.
6. Reinicie o Metro com `corepack pnpm mobile:clear`. Vá a Ajustes → Entrar ou criar conta. Crie sua própria conta e use “Verificar conexão com minha conta”; isso chama `GET /v1/me` com ID token verificado.
7. No aparelho físico, `EXPO_PUBLIC_API_URL` deve apontar ao IP LAN do computador ou à API HTTPS. A URL S3 assinada também deve ser acessível pelo aparelho. A configuração local atual em loopback precisa de planejamento de rede antes de testar uploads físicos; não exponha Postgres/Redis à rede pública.
8. Abra Gravar, confirme consentimento, grave e conclua. A fila envia somente áudio da conta que iniciou a sessão. STT/LLM ainda são mock: não interpretar o resultado como uma transcrição real de áudio.

## Login Google nativo

O Android precisa da impressão SHA-1 cadastrada no app Android do projeto
Firebase. Para o keystore de desenvolvimento:

```powershell
# lang · PowerShell · SHA-1 · Android debug keystore · Windows · JDK keytool
keytool -list -v -alias androiddebugkey `
  -keystore "$env:USERPROFILE\.android\debug.keystore" `
  -storepass android -keypass android | Select-String "SHA1"
```

Cadastre a impressão em Configurações do projeto → Seus apps → Android. Copie
os IDs OAuth públicos para `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` e
`EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`. O login web funciona com o popup e exige
`localhost` em Authentication → Settings → Authorized domains.

## Verificação

Na raiz, após `corepack pnpm -r --if-present build`, execute:

```powershell
# PowerShell · terminal · backend Firebase · Windows · Node >=20.19 / pnpm
corepack pnpm firebase:check
corepack pnpm api:start
# Em outro terminal, com a API em execução:
corepack pnpm firebase:check --online
# Para processar uploads via Redis, em outro terminal:
corepack pnpm worker:start
```

`firebase:check` confere os arquivos locais sem imprimir valores, detecta projetos divergentes e configurações ausentes. `--online` também consulta as chaves públicas Google e `/v1/health`, com timeout de 10 segundos por chamada. Código de saída 1 indica pendências. O diagnóstico não cria contas, não envia e-mails e não prova autenticação real: use a verificação autenticada no app para isso. Os atalhos dos serviços carregam `.env` explicitamente, inclusive no Windows. Docker/Postgres/Redis/S3 precisam estar ativos para o fluxo de upload; configurar Firebase não inicia esses serviços.

- Login inválido deve mostrar mensagem legível, sem imprimir senha/token.
- Logout limpa o acesso local; em aparelho nativo, a sessão válida é
  restaurada pelo Firebase após reiniciar o processo.
- Entrar com B não envia nem lista os detalhes de áudios pendentes de A. Ao voltar a A, abrir Gravar retoma a fila.
- `GET /v1/me` rejeita token de outro projeto. A API não aceita tokens sem assinatura do emulador.
- Login usa Firebase, mas a consulta “Verificar conexão” depende da API e do banco. Login bem-sucedido não significa que infraestrutura está disponível.
- Recuperação de senha só envia e-mail quando o usuário solicita no app. Nenhum e-mail real é enviado pelos testes automatizados.

Credenciais privadas não são necessárias para validar os ID tokens via chaves públicas Google. A API precisa de acesso HTTPS ao endpoint de chaves. Ainda não há verificação de revogação antecipada no servidor; ID tokens emitidos podem valer até expirar.
