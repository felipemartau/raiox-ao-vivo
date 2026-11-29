# Raio-X do Data Sync ao vivo

App da apresentação do Raio-X para a WPP Media. Quem assiste aponta a câmera para o QR code, escolhe uma das quatro empresas fictícias e um problema, recebe o laudo no celular e responde se levaria o Data Sync. A apresentação mostra o funil da sala em tempo real.

## Endereços

| Caminho | Para quê |
| --- | --- |
| `/` | O Raio-X no celular (é para onde o QR code aponta) |
| `/apresentacao` | O deck da apresentação |
| `/telao` | Funil ao vivo em tela cheia, de reserva |
| `/admin` | Zera o funil e as missões (pede a `ADMIN_KEY`) |
| `/m/1`, `/m/2` | Missões no celular (nuvem de palavras e votação) |
| `/m/1/tela`, `/m/2/tela` | Missões em tela cheia |
| `/api/funil` | Números do funil em JSON (o deck lê daqui) |
| `/healthz` | Responde `{"ok":true}` quando o servidor está no ar |

## Rodar e testar

```bash
npm install
npm run build && npm start            # http://localhost:3001
npm test                              # funil, missões e rotas
npm run bots -- --url=http://localhost:3001 --n=40   # 40 celulares simulados
```

O conteúdo das empresas, dos problemas e dos laudos fica em `shared/raiox.ts`. As perguntas das missões ficam em `server/src/missions.ts`.

## Publicação

Um único Web Service no Render, descrito em `render.yaml`. Cada push na `main` publica de novo e zera o funil, que fica na memória. No plano grátis o servidor dorme depois de 15 minutos parado: abra o deck uns 10 minutos antes de apresentar.

## Crédito

Baseado no [Kit Aula Gamificada](https://github.com/ricardo-guimaraes/kit-aula-gamificada), de ricardo-guimaraes, sob licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br). Texto completo da licença em `LICENSE`.
