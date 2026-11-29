import { buildServer, optionsFromEnv } from './http.ts';

const PORT = Number(process.env.PORT) || 3001;
const opts = optionsFromEnv();
const { httpServer } = buildServer(opts);

httpServer.listen(PORT, () => {
  console.log(`Raio-X ao vivo ouvindo na porta ${PORT}`);
  console.log(`Apresentação em ${opts.deckPath}`);
});
