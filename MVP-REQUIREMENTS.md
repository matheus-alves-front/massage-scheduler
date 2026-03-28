# MVP-REQUIREMENTS.md
Plataforma de Agendamento – Casa de Massagem (MVP)

> Objetivo do MVP: permitir que clientes descubram profissionais e serviços, agendem com base em disponibilidade real, paguem e confirmem; permitir que massoterapeutas/admin operem agenda, disponibilidade e catálogo individual (serviços/preços); e coletar reviews pós-atendimento.

---

## 0) Visão geral do produto

### 0.1 Canais / “Apps” previstos no produto
- **Site público (Landing Institucional)**: páginas institucionais e de SEO, com CTAs para iniciar agendamento e prova social.
- **Plataforma do Cliente (Catálogo + Agendamento + Área do Cliente)**: navegação por profissionais/serviços, escolha de horário, criação do agendamento, pagamento, consulta/cancelamento/reagendamento e reviews.
- **Plataforma de Operação (Admin + Massoterapeutas)**:
  - Admin: gerencia parceiros (massoterapeutas), catálogo global mínimo e governança.
  - Massoterapeutas: gerenciam disponibilidade, catálogo individual (serviços/preços), e agenda.

> Observação: “Mobile” pode existir, mas **não é obrigatório no MVP**. Se houver, deve replicar o comportamento essencial da Plataforma do Cliente e/ou Operação.

---

## 1) Conceitos e regras centrais (negócio)

### 1.1 Entidades do domínio (conceitual)
> Este bloco guia a modelagem do banco (sem falar de setup). Campos exatos podem variar, mas os comportamentos precisam ser suportados.

- **Usuário**: credenciais e dados básicos; associado a um ou mais perfis/roles.
- **Role/Perfil**: `ADMIN`, `PROFESSIONAL` (massoterapeuta), `CLIENT` (opcional no MVP).
- **Massoterapeuta (Profissional)**:
  - Dados públicos: nome, foto, bio, especialidades, links/canais (WhatsApp etc.), slug/identificador público.
  - Dados operacionais: status (ativo/inativo), usuário associado (para login), configurações de buffer/duração (se por profissional).
- **Serviço (Catálogo global mínimo)**:
  - Nome, descrição, slug (SEO), duração sugerida (base), etc.
- **ServiçoPorProfissional (Catálogo individual)**:
  - Relação Profissional x Serviço
  - Campos: `ativo`, `preço`, `duração (override opcional)`, `descrição (override opcional)`
  - Regra: **o preço exibido e cobrado é o do profissional**.
- **Disponibilidade**:
  - Recorrências (ex.: dias da semana, intervalos)
  - Exceções (folgas)
  - Bloqueios manuais (intervalos específicos indisponíveis)
- **Agendamento**:
  - Profissional, serviço, data/hora início, data/hora fim (derivado), buffer aplicado, valores, dados do cliente, status.
- **Pagamento**:
  - Gateway provider, ids externos, método (PIX/cartão/Apple Pay quando suportado), status, valor, timestamps, payload mínimo.
- **Review (Avaliação)**:
  - Vinculada a agendamento concluído, nota e comentário, data/hora, identificação do autor (cliente).

### 1.2 Regra estrutural: disponibilidade é por profissional (não há “horário de funcionamento” global)
- A listagem de horários disponíveis ao cliente deve ser calculada **exclusivamente** a partir de:
  1) disponibilidade do profissional,  
  2) duração do serviço (base ou override),  
  3) buffer entre atendimentos (por profissional e/ou global),  
  4) bloqueios e folgas,  
  5) agendamentos existentes (evitar colisão).

### 1.3 Regra estrutural: preço é do profissional (não há sobrescrita global no MVP)
- O catálogo do cliente deve exibir apenas serviços prestados pelo profissional e seus **preços** e **durações** definidos pelo profissional.

### 1.4 Status do agendamento (mínimo do MVP)
Estados mínimos:
- `PENDENTE` (criado, aguardando pagamento ou confirmação)
- `CONFIRMADO` (pagamento aprovado e reserva efetiva)
- `CONCLUÍDO` (atendimento realizado)
- `CANCELADO` (cancelado por cliente/admin/profissional conforme regras)
- `NO_SHOW` (cliente não compareceu; regra/política a definir)

Regras de transição (mínimas):
- Não permitir `CONCLUÍDO` a partir de `CANCELADO`.
- Não permitir `CANCELADO` após `CONCLUÍDO`.
- `CONFIRMADO` só deve ocorrer após pagamento aprovado (salvo exceção explicitamente definida pelo negócio – não prevista como padrão no MVP).
- `NO_SHOW` só deve ocorrer após janela/tolerância definida (política).

### 1.5 Políticas (dependem de decisão do cliente, mas o MVP deve suportar)
O MVP deve suportar parametrização para:
- Política de cancelamento (janela em horas/dias e se há taxa ou bloqueio).
- Política de reagendamento (janela e restrições).
- Janela de tolerância para atraso e regra de `NO_SHOW`.
- Expiração de pagamento (opcional): agendamentos pendentes podem expirar após X minutos/horas (definição do negócio).

> Enquanto os valores finais não forem definidos, implementar com placeholders configuráveis (ex.: defaults conservadores) e mensagens claras na UI.

### 1.6 Autenticação do cliente (decisão em aberto)
O MVP precisa funcionar em um destes modelos (escolha no ARCHITECTURE.md, mas o requisito é suportar o fluxo):
- **Sem login**: acesso à área “Meus agendamentos” via token (magic link por e-mail/WhatsApp).
- **Com login simples**: cliente cria conta/sessão.

---

## 2) Jornadas principais do usuário (UX)

### 2.1 Jornada A — Descoberta → Agendamento → Pagamento → Confirmação
1) Usuário chega pela Landing (CTA) ou entra direto no catálogo do cliente.
2) Navega por profissionais/serviços e abre perfil.
3) Seleciona serviço do profissional.
4) Seleciona data/horário disponível (disponibilidade real).
5) Preenche dados mínimos do cliente e aceita políticas/termos (quando aplicável).
6) Realiza checkout e pagamento.
7) Recebe confirmação; profissional também recebe notificação.
8) Agendamento aparece na área do cliente e na agenda do profissional/admin.

### 2.2 Jornada B — Cliente gerencia agendamento (cancelar/reagendar)
1) Cliente acessa “Meus agendamentos”.
2) Visualiza próximos e histórico.
3) Abre detalhes e solicita cancelamento/reagendamento.
4) Sistema aplica política e:
   - executa e notifica, ou
   - bloqueia e explica motivo.

### 2.3 Jornada C — Operação do profissional
1) Profissional acessa painel (login).
2) Configura disponibilidade (recorrência, folgas, bloqueios).
3) Configura catálogo individual (serviços, preços, duração/buffer).
4) Visualiza agenda (dia/semana, no mínimo).
5) Atualiza status operacional (ex.: marcar concluído, registrar no-show, se permitido).

### 2.4 Jornada D — Admin gerencia parceiros
1) Admin acessa painel (login).
2) Cadastra/edita/ativa/inativa profissionais.
3) Ajusta informações públicas.
4) Revisa governança mínima do catálogo individual quando necessário.
5) Consulta auditoria básica de ações críticas.

---

## 3) Requisitos por área do produto (features)

# 3.1 Landing Page Institucional (Site Público)

## L1 — Home institucional com CTA e reviews
**Objetivo:** apresentar proposta de valor e converter para o fluxo de agendamento.
- Conteúdo mínimo:
  - Hero (logo/slogan), seções institucionais, imagens.
  - CTA principal para iniciar agendamento.
  - Seção de prova social com cards de reviews (mínimo 3 quando existirem).
- Regras:
  - Se não houver reviews suficientes, exibir fallback (estado vazio elegante).
- UX:
  - Mobile-first, sem overflow horizontal.
  - CTA deve permitir iniciar agendamento em até 2 cliques.
- Critérios de aceite (exemplos):
  - Dado que o usuário acessa a Home, quando clica no CTA, então é redirecionado ao catálogo/agendamento.
  - Dado que existam reviews cadastrados, então a Home exibe ao menos 3 cards (ou fallback).
  - Em mobile, layout permanece legível.

## L2 — CTA captação de massoterapeutas (formulário interno com token)
**Objetivo:** captar novos parceiros.
- Conteúdo mínimo:
  - CTA visível (Home e/ou seção dedicada).
  - Ao clicar, redireciona para formulário de cadastro **com token especial**.
  - O link do formulário deve ter botão “copiar link”.
- Regras:
  - O token diferencia este formulário de outros fluxos (ex.: acesso restrito/convite).
- UX:
  - Botão responsivo em mobile/desktop.
- Critérios de aceite:
  - Ao clicar no CTA, usuário vai ao formulário com token.
  - Há botão de copiar link do formulário.

## L3 — Páginas de Serviços com foco em SEO
**Objetivo:** descoberta orgânica e detalhamento por serviço.
- Conteúdo mínimo:
  - Listagem de serviços públicos.
  - Página individual por serviço: título, descrição, CTA.
  - SEO básico: title/meta description/headings.
  - URL amigável por slug.
- Regras:
  - Cada serviço do catálogo público deve ter uma página acessível.
- UX:
  - Links internos entre página do serviço e catálogo/agendamento.
- Critérios de aceite:
  - Dado que um serviço exista, então existe página por URL.
  - Página exibe descrição e CTA.
  - Title e meta configurados por página.

## L4 — Catálogo público de massoterapeutas (com deep link)
**Objetivo:** descoberta pública de profissionais.
- Conteúdo mínimo:
  - Lista de profissionais ativos (cards): foto, nome, especialidades/serviços.
  - Filtro simples por serviço/especialidade (quando aplicável).
  - Deep link: parâmetro/slug/id para abrir um profissional específico (uso em Ads).
- Regras:
  - Profissionais inativos nunca aparecem no catálogo público.
  - Deep link deve abrir o perfil/seleção correspondente diretamente.
- Critérios de aceite:
  - Dado que existam profissionais ativos, então são listados.
  - Ao clicar em profissional, abre perfil público ou inicia agendamento.
  - URL com identificador abre diretamente o profissional.

## L5 — Página Sobre
- Conteúdo mínimo: história, diferenciais, CTA para agendamento/contato.
- Critérios de aceite:
  - Página acessível via menu e CTA funciona.

## L6 — Página Contato/Local
- Conteúdo mínimo:
  - Links WhatsApp/Instagram, telefone/e-mail (se houver).
  - Mapa/embed opcional + texto “área de atuação”.
- Critérios de aceite:
  - Ao clicar em WhatsApp/Instagram, abre app/URL correto.
  - Conteúdo claro em mobile/desktop.

## L7 — FAQ e Políticas
- Conteúdo mínimo:
  - FAQ (accordion/lista).
  - Texto das políticas (cancelamento/reagendamento/no-show) alinhado com regras reais do agendamento.
- Regras:
  - O conteúdo exibido deve refletir o comportamento implementado em “Políticas e status” e na área do cliente.
- Critérios de aceite:
  - FAQ expande/colapsa corretamente.
  - Política exibida corresponde ao que o sistema aplica.

## L8 — Identidade visual e UI base (consistência)
- Requisito funcional de UI/UX:
  - Tokens básicos (cores/tipografia/espaçamento).
  - Componentes base consistentes: botões, inputs, cards, headers, modais, estados vazios/erro.
- Critérios de aceite:
  - Componentes repetidos têm comportamento consistente entre Landing/Cliente/Admin.

## L9 — SEO local básico
- Conteúdo mínimo:
  - Titles/meta por página, headings corretos.
  - Open Graph básico.
  - Sitemap/robots “quando aplicável”.
- Critérios de aceite:
  - Páginas principais com title/meta description.
  - Sem bloqueio indevido de indexação.

## L10 — Métricas (GA4/Pixel) e eventos
**Objetivo:** mensurar conversão e comportamento.
- Eventos mínimos:
  - Clique em CTA principal
  - Clique WhatsApp/Instagram
  - Início do agendamento
  - Pagamento aprovado (quando aplicável)
- Regras:
  - IDs/contas de analytics serão fornecidos pelo cliente.
- Critérios de aceite:
  - Eventos disparáveis e verificáveis em ambiente de testes.
  - Pagamento aprovado gera evento correspondente.

---

# 3.2 Plataforma do Cliente (Descoberta e Agendamento)

## C1 — Catálogo de serviços e massoterapeutas com filtros
- Conteúdo mínimo:
  - Listagem com cards (profissionais/serviços).
  - Filtro por serviço/especialidade.
  - Busca simples (por nome/serviço) se aplicável.
  - Link para perfil do profissional.
- Regras:
  - Somente profissionais ativos aparecem.
  - Filtros devem respeitar catálogo individual: não mostrar serviço que o profissional não presta.
- UX:
  - Navegação rápida, estados vazios claros, carregamento e paginação simples se necessário.
- Critérios de aceite:
  - Filtro atualiza listagem corretamente.
  - Profissional inativo não aparece.
  - Card abre perfil do profissional.

## C2 — Serviços por profissional (catálogo individual)
- Conteúdo mínimo:
  - No perfil do profissional (ou etapa de seleção), exibir serviços daquele profissional com:
    - nome, duração, preço, descrição.
- Regras:
  - Exibir **apenas** serviços cadastrados/ativos para aquele profissional.
  - Preço exibido é **o do profissional**.
  - Se o serviço for removido/inativado no profissional, deixa de aparecer para o cliente.
- Critérios de aceite:
  - Cliente vê somente serviços do profissional.
  - Nenhuma sobrescrita global de preço no MVP.

## C3 — Seleção de data/horário por disponibilidade real (anti-colisão)
- Conteúdo mínimo:
  - Calendário com dias e slots disponíveis.
  - Bloquear visualmente horários indisponíveis.
  - Considerar duração do serviço + buffer.
- Regras:
  - A lista de slots deve refletir disponibilidade, bloqueios, folgas, buffers e agendamentos já existentes.
  - Ao confirmar um horário, o slot deve ficar indisponível para outros clientes (anti-colisão).
  - Quando não houver horários, exibir estado vazio com orientação (ex.: escolher outra data/profissional).
- Observação de negócio:
  - Como não há horário global, permitir (se necessário) “marcação manual/negociação” — porém no MVP o padrão é usar disponibilidade.
- Critérios de aceite:
  - Dados serviço+profissional → mostra apenas horários que comportam duração+buffer.
  - Tentativas concorrentes não geram dupla reserva.

## C4 — Perfil do profissional + reviews + canal para dúvidas
- Conteúdo mínimo:
  - Foto, bio, especialidades.
  - Lista de serviços (C2) com preço/duração.
  - Reviews (C8) com nota e comentário; paginação simples se necessário.
  - CTA para iniciar agendamento.
  - Canal para dúvidas: link WhatsApp (ou canal configurado).
- Regras:
  - Deep link deve abrir diretamente o perfil quando URL contiver identificador.
  - Canal de dúvidas não substitui confirmação/pagamento: agendamento só confirma conforme C6/B4.
- Critérios de aceite:
  - Perfil mostra serviços e preços do profissional.
  - Reviews exibidas quando existirem, com média (quando aplicável).
  - Link de contato abre canal correto.

## C5 — Criar agendamento + cadastro do cliente (mínimo)
- Conteúdo mínimo do formulário:
  - Nome (obrigatório)
  - Telefone (obrigatório)
  - E-mail (opcional)
  - Observações (opcional)
  - Checkbox de aceite de políticas/termos (quando aplicável)
- Regras:
  - Ao concluir o formulário, criar agendamento em `PENDENTE`.
  - Agendamento referencia: profissional, serviço, data/hora, valores (preço do profissional), duração e buffer aplicados.
  - Validar campos obrigatórios e exibir erros de forma clara.
- Critérios de aceite:
  - Submissão válida cria agendamento pendente no backend.
  - Submissão inválida não cria agendamento e exibe mensagens.

## C6 — Checkout + pagamento + confirmação (PIX, cartão, Apple Pay)
- Conteúdo mínimo:
  - Tela de checkout com método(s): PIX, cartão e Apple Pay (quando suportado pelo gateway e dispositivo).
  - Geração de cobrança (QR code e copia-e-cola para PIX quando aplicável).
  - Tela de confirmação após sucesso.
- Regras:
  - Status do agendamento muda para `CONFIRMADO` somente após pagamento aprovado.
  - Gateway é “a definir”, mas o sistema deve suportar:
    - criação de pagamento,
    - atualização via webhook,
    - registro de id/valor/método/status.
  - Em falha/expiração: agendamento permanece `PENDENTE` e cliente é informado.
- Critérios de aceite:
  - Pagamento concluído → agendamento confirmado.
  - Webhook aprovado → pagamento persistido e status atualizado.
  - PIX exibe QR e “copia e cola” quando aplicável.
  - Apple Pay aparece somente quando suportado.

## C7 — Área do cliente: meus agendamentos, reagendar/cancelar
- Conteúdo mínimo:
  - Lista de agendamentos “próximos” e “histórico”.
  - Detalhe do agendamento: profissional, serviço, data/hora, status, pagamento.
  - Ações: cancelar e/ou reagendar (dependendo da política).
- Regras:
  - Ações devem respeitar a política (B3):
    - dentro da janela permitida: executar e notificar;
    - fora da política: bloquear e explicar motivo.
  - Autenticação do cliente: login simples OU token (a definir), mas o requisito é permitir acesso seguro ao histórico.
- Critérios de aceite:
  - Cliente vê próximos e histórico.
  - Cancelamento dentro da política atualiza status e notifica.
  - Cancelamento fora da política é bloqueado com motivo claro.

## C8 — Avaliações (reviews) pós-atendimento
- Conteúdo mínimo:
  - Formulário de review após agendamento `CONCLUÍDO`:
    - nota (ex.: 1–5)
    - comentário (opcional ou obrigatório, a definir)
  - Exibir reviews no perfil do profissional (C4) e usar na prova social da Home (L1).
- Regras anti-spam mínimas:
  - **1 review por agendamento**.
  - Não permitir review para agendamento cancelado ou no-show.
  - Exibir média de nota do profissional quando houver volume mínimo (configurável).
  - Reviews negativos: recomendação do MVP é manter público (sem moderação avançada).
- Critérios de aceite:
  - Dado agendamento concluído, cliente pode avaliar 1 vez.
  - Review enviada aparece no perfil do profissional.
  - Review não pode ser criada para cancelados/no-show.

---

# 3.3 Plataforma da Clínica / Massoterapeutas (Operação)

## M1 — Autenticação e perfis (Cliente, Massoterapeuta, Admin)
- Conteúdo mínimo:
  - Login para Admin e Massoterapeuta.
  - Cliente: opcional (ver decisão em C7/1.6).
  - Recuperação de senha ou magic link (a definir).
- Regras:
  - Permissões mínimas por role:
    - Admin: módulos administrativos + visão geral
    - Massoterapeuta: agenda, disponibilidade, catálogo próprio
  - Usuário sem permissão não acessa rotas protegidas.
  - Sessão expira conforme política (segurança básica).
- Critérios de aceite:
  - Admin acessa módulos admin; profissional acessa módulos de operação.
  - Rotas protegidas negam acesso indevido.

## M2 — Admin: gestão de parceiros (CRUD + ativar/inativar)
- Conteúdo mínimo:
  - CRUD de massoterapeutas (dados públicos e operacionais).
  - Ativar/inativar profissional (controla visibilidade e recebimento de novos agendamentos).
  - Upload/registro de foto e links/canais básicos.
- Regras:
  - Profissional inativo:
    - não aparece no catálogo público/cliente
    - não recebe novos agendamentos
  - Agendamentos já confirmados ao inativar: **regra precisa ser definida** pelo negócio. MVP deve suportar ao menos um comportamento configurável:
    - manter e permitir conclusão, OU
    - cancelar e notificar, OU
    - realocar manualmente (fase posterior)
- Critérios de aceite:
  - Inativar remove do catálogo e bloqueia novos agendamentos.
  - Admin edita e salva informações públicas.

## M3 — Agenda (visão dia/semana/mês; mínimo dia e semana)
- Conteúdo mínimo:
  - Visões: dia e semana (mês opcional).
  - Cards de agendamento com status (pendente/confirmado/concluído/cancelado/no-show).
  - Filtro por status e período.
- Regras:
  - Agendamentos aparecem no dia/horário corretos.
  - Mudanças de status refletem imediatamente.
  - Pode existir visão Admin para monitorar/ajustar (mínimo: visualizar).
- Critérios de aceite:
  - Agenda exibe corretamente e atualiza com mudanças de status.
  - Responsiva em telas menores.

## M4 — Disponibilidade: slots, bloqueios e folgas
- Conteúdo mínimo:
  - Cadastro de disponibilidade recorrente (dias da semana + intervalos).
  - Cadastro de exceções/folgas.
  - Bloqueio manual de horários específicos.
- Regras:
  - Folga remove slots para novos agendamentos.
  - Bloqueio manual remove slots.
  - Não permitir configurações impossíveis/conflitantes (ex.: sobreposição em recorrências sem regra).
- Critérios de aceite:
  - Alterar disponibilidade impacta imediatamente a listagem de horários do cliente (C3).
  - Bloqueios e folgas se refletem na disponibilidade.

## M5 — Gestão de serviços e preços por massoterapeuta (catálogo individual)
- Conteúdo mínimo:
  - Associar serviços do catálogo global ao profissional (ativar/desativar).
  - Definir preço por serviço (por profissional).
  - Definir descrição e duração sugerida/override (quando aplicável).
  - Governança mínima: Admin pode revisar/ajustar quando necessário.
- Regras:
  - Alteração de preço deve refletir imediatamente no catálogo do cliente.
  - Serviços inativos não aparecem para cliente.
- Critérios de aceite:
  - Profissional atualiza preço → cliente vê imediatamente.
  - Serviços inativos somem do C2.

## M6 — Buffers e durações (por serviço + regra global)
- Conteúdo mínimo:
  - Duração por serviço (base e/ou override por profissional).
  - Buffer entre atendimentos (por profissional e/ou global).
- Regras:
  - Motor de agendamento (C3/B2) deve considerar duração+buffer sempre.
  - Não permitir dois agendamentos que se sobreponham considerando buffers.
  - Duração e buffer visíveis para operação.
- Critérios de aceite:
  - Alterar buffer reflete nos horários disponíveis.
  - Sistema impede sobreposição.

---

# 3.4 Backend / Core (Regras e Integrações) — requisitos funcionais

## B1 — APIs base e validações (catálogo, usuários, agendamentos)
- Requisitos funcionais:
  - CRUD essencial (com permissões) para:
    - profissionais (admin)
    - serviços (admin, no mínimo catálogo global)
    - serviços por profissional (profissional/admin)
    - disponibilidade (profissional/admin)
    - agendamentos (cliente cria; operação gerencia)
    - pagamentos (criação/consulta; atualização via webhook)
    - reviews (cliente cria 1 por agendamento; público consulta)
  - Paginação simples para listas grandes (reviews, profissionais).
  - Respostas consistentes e erros com códigos apropriados + mensagens claras para UI.
- Segurança:
  - Autenticação/Autorização coerente com M1.

## B2 — Motor de agendamento (anti-colisão, disponibilidade, buffers)
- Requisitos funcionais:
  - Dado profissional+serviço, retornar slots válidos de horário.
  - Aplicar regras: disponibilidade + exceções + bloqueios + duração + buffer + agendamentos existentes.
  - Anti-colisão em concorrência:
    - Ao tentar criar dois agendamentos conflitantes, rejeitar o segundo.
- Resultado esperado:
  - Nenhum “double booking” para o mesmo profissional.

## B3 — Políticas e status do agendamento
- Requisitos funcionais:
  - Implementar estados mínimos do agendamento.
  - Implementar regras de transição válidas.
  - Implementar política de cancelamento/reagendamento na área do cliente e também respeitar em ações administrativas.
  - (Opcional) expiração de pendência de pagamento.
- Mensagens:
  - Ao bloquear ação fora da política, retornar motivo claro e acionável para UI.

## B4 — Pagamentos: integração com gateway + webhooks
- Requisitos funcionais:
  - Camada abstrata/provider para gateway (decisão posterior).
  - Criar pagamento para PIX/cartão/Apple Pay quando suportado.
  - Webhooks:
    - validação/autenticidade do webhook (mecanismo depende do gateway)
    - idempotência (não duplicar eventos)
    - atualização de status de pagamento e agendamento
  - Conciliação básica: persistir status de pagamento e vincular ao agendamento.
- Regra:
  - Agendamento só confirma após pagamento aprovado.

## B5 — Notificações mínimas (confirmação e lembretes)
- Requisitos funcionais:
  - Enviar confirmação ao cliente e ao profissional quando agendamento for confirmado.
  - (Opcional) lembrete 24h/2h antes.
  - Canal a definir (e-mail/WhatsApp/SMS). MVP deve suportar ao menos 1 canal.
- Conteúdo mínimo da mensagem:
  - data/hora, serviço, profissional, política de cancelamento.
- Resiliência:
  - Falha no envio não pode quebrar o agendamento; deve registrar falha.

## B6 — Logs e auditoria básica (requisito funcional)
- Requisitos funcionais:
  - Registrar ações críticas:
    - criação/cancelamento
    - mudança de status
    - alterações de preço
    - alterações de disponibilidade/bloqueios
  - Registrar quem fez, quando, e qual entidade foi afetada.
  - Admin deve conseguir visualizar auditoria básica (lista simples) OU exportar/consultar via interface mínima.

---

## 4) Requisitos transversais de UX e qualidade (MVP)

### 4.1 Responsividade e estados de UI
- Todas as interfaces do MVP devem ser usáveis em mobile.
- Estados obrigatórios:
  - carregando
  - vazio (sem dados)
  - erro (mensagens claras)
  - sucesso (confirmações)

### 4.2 Deep links (campanhas/ads)
- Catálogo público e perfil do profissional devem suportar abertura direta via URL (slug/id/parâmetro).
- O deep link deve levar ao contexto correto (profissional já selecionado, pronto para agendar).

### 4.3 Performance mínima percebida
- Não travar navegação entre catálogo → perfil → horários.
- Paginação simples em reviews se volume crescer.

---

## 5) Fora do escopo do MVP (não implementar agora)
> Itens explicitamente indicados como “Não inclui” ou “Fase 2+” no documento base.

- CMS avançado, blog, múltiplos idiomas.
- Ranking/recomendação inteligente avançada.
- Chat interno na plataforma (usar link/WhatsApp como canal de dúvidas).
- Pacotes/assinaturas/cupons (Fase 2+).
- Ranking avançado de reputação (Fase 2+).
- Recorrência/favoritos (Fase 2+).
- No-show com taxas automatizadas avançadas (Fase 2+).
- Relatórios avançados (Fase 2+).
- Integrações avançadas (Google Calendar sync etc.).

---

## 6) Pontos em aberto (precisam ser decididos, mas não impedem iniciar)
> Estes pontos impactam implementação e critérios finais.

1) Gateway de pagamento (compatibilidade com Apple Pay pode exigir Stripe ou equivalente).
2) Canal de notificações no MVP (e-mail vs WhatsApp vs SMS) e fornecedor (custos).
3) Políticas finais: cancelamento/reagendamento, janela de tolerância e regra de no-show.
4) Fluxo de autenticação do cliente: token (sem login) vs login simples.
5) Tratamento de agendamentos futuros se um profissional for desativado (manter/cancelar/realocar).

---

## 7) Critérios globais de aceite do MVP
- Um cliente consegue:
  - descobrir um profissional,
  - ver serviços e preços do profissional,
  - selecionar horário disponível real,
  - criar agendamento,
  - pagar e confirmar,
  - ver agendamento na área do cliente,
  - cancelar/reagendar dentro da política,
  - avaliar após conclusão.
- Um profissional consegue:
  - configurar disponibilidade e bloqueios,
  - configurar serviços e preços,
  - ver agenda dia/semana.
- Um admin consegue:
  - cadastrar/editar/ativar/inativar profissionais,
  - garantir que inativos não apareçam e não recebam novos agendamentos,
  - acessar auditoria básica de ações críticas.
