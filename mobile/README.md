# ForçaMax mobile

Aplicativo React Native com Expo para Android e iOS. Usa a mesma API e o mesmo banco do site; o frontend web permanece em `../frontend`. A organização em `src/pages`, `components`, `contexts`, `routes`, `services` e `dtos` acompanha o padrão do projeto existente.

## Funcionalidades desta versão

- Cadastro, login, restauração de sessão e logout.
- Token no SecureStore do Android/iOS; dados de identificação no AsyncStorage.
- Listagem e detalhes dos treinos da própria conta.
- Criação de fichas em três etapas, com catálogo, músculos, séries e prescrição.
- Início e retomada da sessão, instruções, séries concluídas/puladas, repetições e carga realizadas.
- Cronômetro de treino e descanso, com atualização ao retornar do segundo plano.
- Finalização e cancelamento com confirmação; histórico das últimas 50 sessões e resultados.
- Perfil com os dados reais da conta.

Dashboard, agenda, progresso e conquistas ainda dependem do desenvolvimento desses módulos na API e não são apresentados como funcionalidades prontas no aplicativo.

O tema reutiliza as cores e as fontes do site. Os ícones do aplicativo foram derivados de `frontend/src/assets/icon-zap.svg`. A referência visual do produto continua sendo o [Academy app no Figma Make](https://www.figma.com/make/Bt412KgsEysoraaWg1CtsC/Academy-app). A comparação visual direta com o arquivo Make ainda está pendente; esta implementação se baseia no visual já disponível no código web.

## Executar no celular

Requisitos: Node.js LTS compatível com o Expo SDK 58, npm e Expo Go atualizado no Android/iPhone.

```bash
cd mobile
npm ci
```

Copie `.env.example` para `.env` e configure `EXPO_PUBLIC_API_URL` com a URL da API acessível pelo aparelho. Essa variável é pública e não deve conter senhas ou chaves privadas.

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.10:3333
```

Use o IP real do computador e conecte o aparelho à mesma rede. `localhost` no celular aponta para o próprio celular. Para um emulador Android padrão, a API do computador normalmente fica em `http://10.0.2.2:3333`; no simulador iOS de um Mac, em `http://localhost:3333`.

Sem configuração explícita, em desenvolvimento o app tenta usar o endereço do computador fornecido pelo servidor Expo; os endereços de emulador são usados como alternativa. Para conexão via túnel do Expo, configure uma API pública acessível pelo aparelho: o túnel do Metro não publica a API.

```bash
npm start
```

Escaneie o QR code com o Expo Go no Android ou com a câmera do iPhone. Nesta etapa não é necessário gerar APK/IPA nem cadastrar contas de loja.

### API no Docker e acesso pela rede local

O Compose da raiz mantém a API em `127.0.0.1` por padrão. Para permitir acesso por um aparelho na rede local, configure no `.env` da raiz:

```dotenv
API_BIND_ADDRESS=0.0.0.0
```

Depois recrie o serviço:

```bash
docker compose up -d --build backend
```

O banco continua restrito à interface local. O endereço do app deve apontar para a porta da API, normalmente `3333`. A porta precisa estar acessível na rede privada do computador.

O aplicativo depende das rotas de treinos e sessões implementadas na branch de correções, inclusive da migration que adiciona `TrainingExercise.position`.

## Prévia no navegador

```bash
npm run web
```

É uma prévia do código React Native e não substitui o site em `../frontend`. Para usá-la com a API real, inclua a origem informada pelo Expo em `APP_ORIGIN` do backend, junto da origem do site. Na prévia web, a sessão fica em `sessionStorage`; Android/iOS continuam usando SecureStore.

## Verificação

```bash
npm run typecheck
npm run lint
npm test
npx expo-doctor
npm run export
```

`export` gera os bundles de Android, iOS e da prévia web. Isso valida o empacotamento JavaScript e dos recursos, mas não produz um APK/IPA assinado e não substitui testes em aparelhos nativos.

Os testes verificam restauração após perda de conexão, expiração, persistência de login/logout e validação dos resultados das séries.

O lockfile mantém as versões compatíveis com o SDK. A auditoria atual ainda aponta alertas moderados transitivos na cadeia de ferramentas do Expo/Jest; não foi aplicado `npm audit fix --force`, que propõe trocas incompatíveis de versões principais.

## Gerar aplicativos instaláveis

Os perfis em `eas.json` estão preparados para desenvolvimento, distribuição de teste e produção. Antes do primeiro build, vincule o projeto à sua conta Expo e confirme os identificadores `com.robertokpp.forcamax` no `app.config.ts`.

```bash
npx eas-cli login
npx eas-cli init
npx eas-cli build --platform android --profile preview
```

O perfil `preview` gera APK para Android. Para iOS, use `--platform ios`; a distribuição em aparelhos requer as credenciais e o provisionamento correspondentes da Apple.

Configure `EXPO_PUBLIC_API_URL` no ambiente `preview` ou `production` do Expo conforme o perfil. Produção exige uma API HTTPS pública; o `app.config.ts` rejeita builds de produção sem essa configuração. O app de produção não habilita as exceções HTTP usadas no desenvolvimento local.

```bash
npx eas-cli build --platform all --profile production
```

Os builds em nuvem dependem da sua conta Expo e das credenciais de cada plataforma. Para compilar localmente, Android exige o SDK/Android Studio e iOS exige macOS/Xcode. A publicação nas lojas é uma etapa posterior e não é executada automaticamente por este projeto.

As pastas nativas `android/` e `ios/` são geradas pelo Expo durante o prebuild e não são mantidas manualmente no Git.
