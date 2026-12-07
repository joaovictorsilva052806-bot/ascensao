# Atalho "Ascension · Saúde" (iPhone)

Traz **passos** e **água** do app Saúde para o card **Corpo de hoje** do Ascension. Custo zero, sem servidor, sem conta.
Os números ficam só no seu aparelho: não vão para planilha, ranking nem Mural.

## Por que um Atalho
O Ascension é um app da web. App da web não lê o Saúde, e o app da tela de início do iPhone guarda os dados separado do Safari.
Então o Atalho **copia uma linha curta** e o app lê essa linha quando você toca em **📲 Trazer do Saúde**.

## Montar (uma vez, ~3 min)
Abra o app **Atalhos** → **+** → dê o nome `Ascension · Saúde` e adicione, nesta ordem:

1. **Buscar amostras de saúde** · tipo **Passos** · data **é hoje** → **Calcular estatísticas**: **Soma**.
2. **Buscar amostras de saúde** · tipo **Água** · data **é hoje** → **Soma** · unidade **mL**.
3. **Se** a Soma de passos **não tem valor** → **Mostrar alerta** `Permita Passos e Água em Ajustes → Saúde → Acesso a dados → Atalhos` → **Parar este atalho** (assim nada é copiado sem permissão).
4. **Data atual** → **Formatar data** · formato personalizado `yyyy-MM-dd`. Depois **Data atual** de novo → **Formatar data** · `HH:mm` (a hora da leitura).
5. **Texto**: `ASC1|[data]|p=[passos]|a=[água]|h=[hora]` (troque os colchetes pelas variáveis; números inteiros, sem ponto de milhar).
6. **Copiar para a área de transferência**.
7. **Mostrar notificação**: `Copiado. Abra o Ascension e toque em 📲.`

Exemplo do texto final: `ASC1|2026-12-07|p=6230|a=1800|h=14:02`

O Atalho antigo, sem `|h=`, continua valendo. Com a hora, o card mostra "Última leitura: Saúde, às 14h02".

Na primeira vez o iPhone pede para o Atalho ler Passos e Água no Saúde. Toque em **Permitir**.

## Sono e peso (opcional, Painel Corpo)
Só valem se você ligou **"Importar do app Saúde pelo Atalho"** no aceite do Painel Corpo (ou em Ajustes do painel). Sem isso, o app ignora esses dois campos.

8. **Buscar amostras de saúde** · tipo **Análise do sono** · data **é hoje** → **Calcular estatísticas**: **Soma** da duração em **minutos** (só "Dormindo").
9. **Buscar amostras de saúde** · tipo **Peso** · data **é hoje** · **Limite 1** (o mais recente) → **Calcular**: valor em **kg × 10**, sem casas (ex.: 81,2 kg vira `812`).
10. No **Texto** do passo 5, acrescente no fim: `|s=[minutos de sono]|k=[peso×10]`. Se um dos dois não tiver valor hoje, apague o pedaço dele.

Exemplo: `ASC1|2026-12-07|p=6230|a=1800|h=07:40|s=450|k=812` (7h30 de sono, 81,2 kg).
O Saúde só preenche sono e peso do dia que **ainda não têm** registro feito no app. Peso e sono nunca saem do aparelho.

## Rodar (escolha 1)
- **Toque nas costas** (recomendado): Ajustes → Acessibilidade → Toque → Toque nas costas → Toque duplo → `Ascension · Saúde`.
- **Widget** do Atalhos na tela de início.
- **Automação** às 21h: Atalhos → Automação → Horário do dia → Executar imediatamente.

Depois abra o Ascension e toque em **📲 Trazer do Saúde**. Se o iPhone não deixar ler, aparece um campo: segure e cole.

## Regras do app
- Água do dia = o **maior** entre o que você marcou no app e o Saúde (nunca soma, então marcar nos dois não conta em dobro).
- Passos importados só sobem no dia; o ✎ corrige para menos.
- Números de ontem entram em ontem, sem XP. Data mais velha é recusada.
- Limites: até 100.000 passos e 10 L de água; fora disso nada é gravado.

## Opcional: "💧 +250 no Saúde"
Atalho com uma ação só: **Registrar amostra de saúde** · Água · 250 mL. Serve para o Saúde também saber.

Sem iPhone (Android ou computador): use **✎ Passos de hoje** no card. Mesma meta, mesmo XP.
