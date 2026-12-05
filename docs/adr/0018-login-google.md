# 0018 — Login Google no mobile e web

Data: 2026-10-28

## Decisão

O login Google usa `signInWithPopup` no navegador e OAuth nativo com
`expo-auth-session` em Android/iOS. O `idToken` retornado pelo Google é
convertido em `GoogleAuthProvider.credential` e autenticado pelo Firebase;
nenhum segredo fica no app.

## Configuração

- Ativar o provedor Google em Firebase Authentication.
- Autorizar `localhost` para a prévia web.
- Cadastrar SHA-1 no app Android e configurar os IDs OAuth públicos em
  `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` e
  `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`.
- O ID web é opcional para o popup Firebase, mas pode ser definido em
  `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.

## Validação

Typecheck, lint, 48 testes mobile e bundle web passaram. Login Google real
continua dependente de ativar o provedor no projeto e concluir OAuth em uma
conta/dispositivo.
