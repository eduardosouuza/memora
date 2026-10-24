# ADR 0003 — Autenticação por JWT (JWKS) e HS256 apenas em dev/test
Status: aceito provisoriamente. Decisão: API valida JWT via JWKS (RS256/ES256) checando iss/aud/exp; `sub` é o userId. Segredo HS256 só é aceito com NODE_ENV development/test (padrão: production). Pendente: escolha do provedor OIDC (Auth0/Cognito/Clerk/próprio) e fluxo de login no app.
