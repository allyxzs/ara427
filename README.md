<div align="center">
  <img src="assets/ara427.webp" width="360" alt="ARA 427" />
  <h1>ARA 427 · Seu dia, em movimento</h1>
  <p><strong>Um agente pessoal para transformar listas longas em próximos passos possíveis.</strong></p>
  <p>
    <img src="https://img.shields.io/badge/vers%C3%A3o-1.0.0-cff36b?style=flat-square&labelColor=17181b" alt="Versão 1.0.0" />
    <img src="https://img.shields.io/badge/feito%20para-allyxzs-17181b?style=flat-square" alt="Feito para allyxzs" />
    <img src="https://img.shields.io/badge/privacidade-local%20first-ae9bff?style=flat-square&labelColor=17181b" alt="Local first" />
    <img src="https://img.shields.io/badge/licen%C3%A7a-MIT-17181b?style=flat-square" alt="Licença MIT" />
  </p>
</div>

<br />

![Prévia animada do ARA 427](screenshots/ara427-demo.gif)

## Um plano que cabe no seu dia

O ARA 427 é um agente de planejamento pessoal que ajuda a decidir por onde começar. Ele considera prioridade e prazo para sugerir uma próxima ação, enquanto você acompanha o progresso e reserva tempo para se concentrar.

Não precisa de conta, chave de API ou servidor. As tarefas ficam salvas no armazenamento local do navegador.

## Visão geral

![Painel do ARA 427 em tema escuro](screenshots/ara427-dashboard.png)

<p align="center"><img src="screenshots/ara427-mobile.png" alt="ARA 427 em tela de celular" width="300"></p>

## O que você pode fazer

- **Organizar tarefas** por categoria, prazo e prioridade, com filtros e estado de conclusão.
- **Receber uma sugestão de próximo passo** com base no prazo e na prioridade das tarefas abertas (atrasadas primeiro).
- **Entrar no modo foco** com cronômetro de 25, 15 ou 5 minutos, pausa e reinício.
- **Acompanhar o progresso** do plano e sessões de foco concluídas.
- **Continuar de onde parou**: os dados são preservados neste navegador.
- **Usar em telas pequenas**: o painel se adapta a celular e tablet.

## Como rodar

Não há build nem dependências. Abra `index.html` em um navegador moderno — o plano de demonstração aparece na primeira visita e pode ser restaurado pelo botão `···` na barra lateral.

Se preferir servir a pasta como site estático:

```bash
python3 -m http.server 4270
# depois abra http://127.0.0.1:4270/
```

## Como funciona

<p align="center"><img src="assets/grafico.svg" alt="Diagrama do fluxo do ARA 427" width="100%"></p>

## Privacidade

**Privacidade local explícita:** o ARA 427 executa as regras de recomendação diretamente no navegador e não faz nenhuma requisição de rede. Nenhuma tarefa é enviada a um serviço externo, não há conta nem chave de API. Os dados permanecem no `localStorage` do navegador atual (chaves `ara427.v1.tasks`, `ara427.focusSessions` e `ara427.focusMinutes`); limpar os dados do site também apaga o plano salvo.

## Testes

```bash
node tests/run-tests.js
```

Os testes (sem dependências, só Node) carregam `app.js` de verdade com um `localStorage` em memória e exercitam o plano inicial, a ordenação e a recomendação, o escape de HTML nos títulos, a criação de tarefa pelo formulário e uma sessão completa do cronômetro de foco — além de conferir que o app não faz requisições de rede. O CI (`.github/workflows/ci.yml`, Ubuntu 24.04) roda sintaxe, testes, validação de HTML/SVG e um smoke test servindo o site com GET 200.

## Estrutura

```text
ara427/
├── index.html
├── styles.css
├── app.js
├── tests/run-tests.js
├── assets/
│   ├── ara427.webp
│   └── grafico.svg
├── screenshots/
│   ├── ara427-demo.gif
│   ├── ara427-dashboard.png
│   └── ara427-mobile.png
├── .github/workflows/ci.yml
├── CHANGELOG.md
└── LICENSE
```

## Limitações

- O plano vive em um único navegador: não há sincronização entre dispositivos nem backup automático.
- Limpar os dados do site apaga tarefas e minutos de foco salvos.
- A recomendação é uma regra simples (atrasadas, prioridade, prazo) — ela sugere, quem decide é você.

## Tecnologias

HTML · CSS · JavaScript · Web Storage API — sem etapa de compilação.

## Licença

MIT — veja [LICENSE](LICENSE). Copyright (c) 2026 allyxzs.

<div align="center">
  <sub>Construído para ajudar você a avançar com clareza — uma tarefa de cada vez.</sub>
</div>
