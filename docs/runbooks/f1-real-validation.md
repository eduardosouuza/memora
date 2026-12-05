# Validação F1 real

Execute na raiz do monorepo, com Docker Desktop e WSL2 ativos.

## Infraestrutura

```powershell
# lang · PowerShell · infraestrutura local · Windows · Docker Compose
docker compose -f infrastructure/docker-compose.yml up -d
corepack pnpm db:migrate
corepack pnpm s3:init
```

Confirme os serviços:

```powershell
# lang · PowerShell · diagnóstico · Windows · Docker CLI
docker compose -f infrastructure/docker-compose.yml ps
docker compose -f infrastructure/docker-compose.yml exec postgres pg_isready -U memora
docker compose -f infrastructure/docker-compose.yml exec redis redis-cli -a $env:REDIS_PASSWORD ping
```

## API e worker

```powershell
# lang · PowerShell · processos · Windows · Node 20+
corepack pnpm build
corepack pnpm api:start
corepack pnpm worker:start
```

Em outro terminal:

```powershell
# lang · PowerShell · verificação · Windows · curl
curl.exe http://localhost:3000/health
corepack pnpm smoke
```

## Firebase e mobile

Preencha `.env` e `apps/mobile/.env` a partir dos exemplos, habilite o
provedor de autenticação no projeto Firebase e execute:

```powershell
# lang · PowerShell · diagnóstico · Windows · Node 20+
corepack pnpm firebase:check
corepack pnpm mobile:start
```

Aceite mínimo no aparelho: criar conta, sair, entrar novamente, capturar com
consentimento, interromper e retomar, concluir upload, abrir a memória com
fonte, confirmar tarefa, receber lembrete e trocar de conta sem vazamento.

## Encerramento

```powershell
# lang · PowerShell · suíte · Windows · pnpm
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
```

Não marque a etapa como concluída se `docker info`, a autenticação real ou o
teste físico falharem. Registre o motivo em `IMPLEMENTATION_STATUS.md`.
