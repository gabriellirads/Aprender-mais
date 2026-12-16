# Aprende+ · V4 com painéis de aluno e professor

Uma instalação em esquema vazio começa sem contas, professores, aulas, favoritos ou avaliações. Cada cadastro depende de uma ação do usuário. O projeto usa Next.js com App Router, TypeScript, Tailwind CSS, shadcn/ui, Better Auth, Prisma 6.19 e PostgreSQL.

## Instalar

Use Node.js 24 e Bun 1.3.14. Extraia o ZIP em uma pasta nova, abra o terminal nela e execute

```sh
bun run configurar
bun install
```

O primeiro comando gera o arquivo `.env` com uma chave aleatória. A configuração local usa o banco `aprender`, porta `5433` e esquema `aprende_v3`. Confira o usuário e a senha do PostgreSQL antes de continuar. Guarde a chave em segredo.

**Para atualizar da V3**, use a mesma `DATABASE_URL` e a mesma chave do arquivo `.env` anterior. O comando de configuração preserva um arquivo `.env` existente. A segunda migração classifica cada conta que já publicou um perfil docente como Professor e as demais como Aluno. Se uma conta já usou os dois lados da plataforma, suas aulas como aluno continuam no banco, mas o painel de professor mostra apenas as aulas que ela ministra.

**Para começar do zero**, mantenha `?schema=aprende_v3` se esse esquema estiver vazio. Se já estiver em uso, escolha um novo nome, como `?schema=aprende_v4`, antes de executar `bun run db:setup`. Os dados anteriores permanecem no esquema antigo. Verifique se o terminal ou o arquivo `.env.local` está substituindo a URL.

Se o servidor PostgreSQL já estiver rodando com o banco `aprender`, pule a etapa do Docker. Para iniciar um servidor local novo com Docker Compose, rode

```sh
docker compose up -d --wait
```

Com o banco disponível, execute

```sh
bun run db:setup
bun dev
```

O usuário do banco precisa de permissão para criar o esquema e as tabelas. O comando `db:setup` aplica as migrações incluídas e gera o cliente Prisma. Pode ser repetido sem apagar ou incluir cadastros. Não é necessário criar uma nova migração.

## Primeiro acesso

Abra http://localhost:3000. A mensagem “Ainda não há professores cadastrados” indica que o catálogo está vazio.

Clique em **Cadastrar-se** e escolha **Aluno** ou **Professor**. Cada conta usa um e-mail próprio e tem um único tipo. Ao entrar, o servidor direciona o usuário ao painel correspondente. O botão **Meu painel** permite voltar ao painel a partir da busca.

- **Professor** · Em `/painel/professor`, clique em **Criar meu perfil**, informe a disciplina, cidade, preço, apresentação e pelo menos um horário. Publique para aparecer na busca. Edite horários e consulte a agenda, alunos, avaliações e repasses simulados.
- **Aluno** · Em `/painel/aluno`, encontre professores, acompanhe as aulas, veja favoritos, horas estudadas e observações do professor. Se criar a conta durante uma reserva, você seguirá para o pagamento com o horário escolhido.
- As aulas avulsas e os pacotes de quatro encontros semanais usam o horário de Brasília. Clique em uma aula na agenda para ver detalhes, cancelar ou acessar as mensagens.
- O botão **Pagar** confirma a reserva sem cobrança ou dados bancários. Os repasses, a comissão de 10% e os estornos são simulados.
- Em **Minhas aulas**, os participantes podem trocar mensagens e acessar a sala do Jitsi ou combinar o local presencial. O Jitsi é externo e pode exigir login do anfitrião. Após a confirmação do professor, o aluno pode avaliar a aula.

## Desenvolvimento

Use `bun run test` para conferir os tipos e `bun run build` para compilar. Para futuras alterações no esquema, use `bunx prisma migrate dev --name nome_da_alteracao` com permissões de criação do banco temporário do Prisma.

Use apenas dados de teste. O atendimento por e-mail é ilustrativo. Antes de operar com menores, implemente consentimento dos responsáveis, verificação de identidade, moderação e políticas de privacidade e retenção de dados.
