# Publicação da loja no Cloudflare Pages

## Vitrine com links individuais

Em uma sessão autenticada no Wrangler, execute `./scripts/deploy-pages.sh main`. O script verifica o vínculo de **loja.jrbctech.com.br** com **jrbc-tech-store**, prepara os arquivos estáticos e publica a função junto da vitrine. Os arquivos de importação da Shopee ficam fora do upload.

Deixe `INFINITEPAY_CHECKOUT_ENABLED` ausente ou com valor `false` em produção enquanto o checkout estiver em validação. Nessa configuração, o contador permanece em zero e os controles de adição ficam ocultos, a função recusa a criação de links e os dois links individuais continuam disponíveis na vitrine.

## Validação do carrinho

1. Na conta empresarial da JRBC Tech, confirme a InfiniteTag e se o Checkout Integrado está habilitado. Defina `INFINITEPAY_HANDLE` sem o caractere `$`, `STOCK_NVME_256` e `STOCK_SATA_256` com o estoque confirmado. Zero impede a inclusão daquele SKU no carrinho. Esses limites são configurados manualmente e não reservam unidades.
2. Configure essas variáveis no ambiente de preview do Pages e habilite `INFINITEPAY_CHECKOUT_ENABLED=true` nesse ambiente. Gere um deploy de preview com `./scripts/deploy-pages.sh validacao-checkout`.
3. No celular, adicione um combo de cada tipo, confira R$ 937,52 e abra o checkout. Valide o vendedor, os itens e as quantidades. Pare antes de pagar.
4. Quando o teste passar, configure as mesmas variáveis de produção com os estoques vigentes, habilite o carrinho e repita o teste após `./scripts/deploy-pages.sh main`. Preserve os links individuais.

- [Documentação do Checkout Integrado da InfinitePay](https://www.infinitepay.io/checkout-documentacao)
- [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/get-started/)

## Verificação local antes da publicação

Execute `./scripts/validate-store.sh` com Bash e Python 3. O script monta o pacote em uma pasta temporária, verifica os contatos, os destinos exatos dos links no HTML e a lista de arquivos permitidos, e remove a pasta ao terminar. A verificação funciona sem rede e não publica a loja.

Para inspecionar uma pasta já montada, use `./scripts/validate-store.sh caminho/da/pasta`. O script de deploy usa `--build` em uma pasta vazia e interrompe a publicação se a validação falhar. Atualize a lista de arquivos em `scripts/validate-store.sh` ao incluir novos recursos públicos.
