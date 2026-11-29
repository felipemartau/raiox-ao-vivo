# Raio-X do Data Sync ao vivo

App da apresentação do Raio-X para a WPP Media, com um teste A/B ao vivo. No começo da apresentação, quem assiste entra pelo QR code como diretor(a) de marketing de uma rede de farmácias fictícia e abre a caixa de entrada de segunda de manhã. Metade recebe um convite para reunião (A) e a outra metade, o Raio-X (B). No fim, a apresentação revela o resultado dos dois grupos.

## Endereços

| Caminho | Para quê |
| --- | --- |
| `/` | O teste no celular (é para onde o QR code aponta) |
| `/raiox` | Raio-X livre das quatro empresas, fora do teste |
| `/apresentacao` | O deck da apresentação |
| `/telao` | QR e resultado do teste em tela cheia, de reserva |
| `/admin` | Salva a `ADMIN_KEY` no navegador; fecha, revela e zera o teste |
| `/m/1`, `/m/2` | Missões no celular (nuvem de palavras e votação) |
| `/m/1/tela`, `/m/2/tela` | Missões em tela cheia |
| `/api/teste` | Números do teste em JSON (o deck lê daqui) |
| `/qr.svg` | QR code do endereço do servidor |
| `/healthz` | Responde `{"ok":true}` quando o servidor está no ar |

## Rodar e testar

```bash
npm install
npm run build && npm start            # http://localhost:3001
npm test                              # teste A/B, missões e rotas
npm run bots -- --url=http://localhost:3001 --n=40   # 40 celulares simulados
```

A caixa de entrada, os dois e-mails e as perguntas ficam em `shared/teste.ts`. As empresas, os problemas e os laudos ficam em `shared/raiox.ts`. As perguntas das missões ficam em `server/src/missions.ts`.

## Publicação

Um único Web Service no Render, descrito em `render.yaml`. Cada push na `main` publica de novo e zera o teste, que fica na memória. No plano grátis o servidor dorme depois de 15 minutos parado: abra o deck uns 10 minutos antes de apresentar.

## Crédito

Baseado no [Kit Aula Gamificada](https://github.com/ricardo-guimaraes/kit-aula-gamificada), de ricardo-guimaraes, sob licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br). Texto completo da licença em `LICENSE`.
