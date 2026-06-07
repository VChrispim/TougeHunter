# AutoGaragem

Portal de acompanhamento automotivo — manutenção, histórico, pressão dos pneus, abastecimentos e serviços.

## Acesso

Login por **conta** (e-mail e senha). Cada usuário gerencia sua **garagem** com um ou mais veículos.

```bash
cd ~/pneulog
npm install
npm run db:init
npm run dev
```

Acesse http://localhost:3000 — crie uma conta, adicione veículos pela placa e abra o portal de cada carro.

## Estrutura

| Página | Descrição |
|--------|-----------|
| `index.html` | Landing + login e registro |
| `garagem.html` | Lista de veículos do usuário |
| `portal.html` | Hub principal com status dos módulos |
| `pressao.html` | Calibragem e monitoramento de pneus |
| `oleo.html` | Controle de troca de óleo |
| `abastecimento.html` | Registro de combustível e gastos |
| `servicos.html` | Histórico de manutenções |

## API

| Módulo | Base |
|--------|------|
| Auth | `POST /api/auth/registro`, `POST /api/auth/login`, `GET /api/auth/me` |
| Garagem | `GET /api/garagem`, `POST /api/garagem/veiculos`, `DELETE /api/garagem/veiculos/:placa` |
| Portal | `GET /api/portal/:placa`, `PUT /api/portal/:placa/veiculo` |
| Pressão | `/api/pressao/*` |
| Abastecimento | `/api/abastecimentos/*` |
| Serviços | `/api/servicos/*` |

Rotas antigas `/api/calibragem` etc. mantidas por compatibilidade.

## Banco de dados

- `usuarios` — contas (e-mail, senha)
- `usuario_veiculos` — vínculo usuário ↔ placa
- `veiculos` — dados do carro + controle de óleo
- `cnhs` — habilitações vinculadas ao `usuario_id`
- `sessoes_calibragem` + `medicoes_pneu` — pressão
- `abastecimentos` — combustível
- `servicos` — manutenções
