# 🏥 PlantãoFácil — Gestão de Escalas e Permutas

Aplicação web desenvolvida para ajudar profissionais de saúde (técnicos de enfermagem, enfermeiros e médicos) a organizar e visualizar escalas de plantão em múltiplos hospitais ou unidades, com controle de permutas, lembretes e detecção automática de conflitos de horário.

🔗 **Acesse o projeto publicado:** https://tataker.github.io/plantao-facil/

---

## 🎯 Objetivo do Projeto

O **PlantãoFácil** nasceu de uma necessidade real da rotina de quem trabalha por plantão em mais de um hospital. O objetivo é oferecer uma ferramenta simples, visual e gratuita para gerar a escala mensal automaticamente, identificar turnos diurnos e noturnos com facilidade e manter o registro de trocas (permutas) e observações sempre à mão.

## 🚀 Principais Funcionalidades

- **Cadastro de até 3 estabelecimentos** (ex.: HTO, UPA, UBS ou clínicas), cada um com nome, cor identificadora e horário de início.
- **Múltiplos tipos de escala:** suporte para `12x60`, `12x36`, `24x48`, `24x72`, `6x18` e opção **personalizada** (definindo horas de trabalho e folga).
- **Turnos fixos e alternados:** identificação visual com **sol** para plantão diurno, **lua** para noturno, **relógio** para integral (24h) e suporte a escala **alternada (Diurno / Noturno)**.
- **Calendário mensal automático:** calcula os dias de serviço e folga a partir da data inicial de cada unidade.
- **Detecção de conflito de horário:** destaca automaticamente caso duas escalas coincidam no mesmo dia e turno.
- **Gestão de permutas e lembretes:** ao clicar em qualquer dia, é possível registrar trocas de plantão (nome do colega, se entregou ou cobriu, data de devolução e status *Pendente* / *Batida*), além de observações pessoais.
- **Persistência local e privacidade:** os dados ficam salvos no `localStorage` do próprio navegador de quem acessa — ninguém tem acesso à escala de outra pessoa.
- **Exportação:** botão para imprimir ou salvar a escala mensal em PDF.

## 🛠️ Tecnologias Utilizadas

- **HTML5**
- **CSS3** (layout responsivo e estilização personalizada)
- **JavaScript** (manipulação do DOM, cálculo de ciclos de datas e `localStorage`)
- **Font Awesome** (ícones)
- **Git & GitHub / GitHub Pages**

## 💻 Como Executar o Projeto Localmente

1. Clone este repositório:
   ```bash
   git clone [https://github.com/tataker/plantao-facil.git](https://github.com/tataker/plantao-facil.git)
