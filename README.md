# Poukas Team | Gestão

Sistema administrativo da academia em HTML, CSS e JavaScript. O app usa Firebase Authentication para login e recuperação de senha e Cloud Firestore para alunos, modalidades e cadastros públicos.

A demonstração continua usando somente dados fictícios locais. Nenhum dado demonstrativo é enviado ao Firebase. As cobranças abrem `wa.me` para revisão e envio manual.

## Projeto Firebase configurado

O projeto `poukas-7b6fd` já tem o app Web **Poukas Team**, Authentication por e-mail/senha, Firestore padrão na região `southamerica-east1`, regras de acesso publicadas e as cinco modalidades iniciais cadastradas. O arquivo `.firebaserc` já seleciona esse projeto.

Para usar o login, crie uma conta de administrador em Firebase Authentication e um documento `users/{UID}` no Firestore com `full_name` e `role: "mestre"`. Os perfis são administrados pelo Console, não pelo app. Os demais usuários usam `role: "funcionario"`.

## Dados

Alunos ficam em `students`; cadastros do link público ficam em `registrationRequests`; modalidades em `modalities`; e cliques em cobranças em `chargeClicks`. Cadastros enviados pelo link público ficam pendentes para revisão e não criam acesso de aluno.

As estruturas das coleções estão descritas em `firebase-service.js`.

## Executar localmente

Na pasta do projeto, rode `npx serve .` e abra o endereço local informado. Não abra `index.html` diretamente: o navegador precisa carregar os módulos ES do Firebase por HTTP/HTTPS.

## Publicar

O `firebase.json` já prepara o site estático, os headers, a autenticação e as regras do Firestore. Depois de autenticar no Firebase CLI com `firebase login`, publique tudo com:

```powershell
& "$env:APPDATA\npm\firebase.cmd" deploy
```

Inclua o domínio `web.app` ou o domínio próprio em Firebase Authentication > Authorized domains para login e recuperação de senha.

## Limites atuais

- O app cria alunos com a primeira mensalidade pendente; confirmação de pagamentos, geração recorrente e Pix não estão implementados.
- O cadastro público grava um pedido pendente. Não há tela para aprovar esses pedidos ainda.
- As regras permitem que funcionários autenticados leiam e gerenciem alunos. A lista de modalidades é pública para alimentar o formulário de cadastro.
- PicPay e WhatsApp Business Platform não estão integrados. O sistema não envia mensagens pelo WhatsApp.
