import { useEffect, useMemo, useState } from "react";
import { Producer, Product, ProductStatus } from "../types";
import {
  carregarProdutos,
  carregarProdutores,
  salvarProdutos,
  salvarProdutores,
} from "../data/catalogoLocal";
import { CATEGORIAS_PRODUTO, obterCategoriaDoTipo } from "../data/tiposProduto";
import { listarProdutosPublicos, produtorPublico } from "../utils/catalogo";
import {
  contaProdutoraAutorizada,
  produtoPertenceAConta,
} from "../utils/permissoes";
import {
  interpretarPrecoProduto,
  normalizarTelefone,
} from "../utils/validacao";
import { EVENTO_SESSAO_ENCERRADA } from "../services/sessao";
import { sair } from "../services/autenticacao";
import {
  aprovarSolicitacaoAdmin,
  listarProdutoresAdmin,
} from "../services/admin";

interface UseCatalogoManagerOptions {
  onToast: (message: string) => void;
  onAccountSwitch: (contaId: string | null) => void;
  onRemoveFromCart: (productId: string) => void;
}

export function useCatalogoManager({
  onToast,
  onAccountSwitch,
  onRemoveFromCart,
}: UseCatalogoManagerOptions) {
  // Gestão privada ainda local até a etapa da Pessoa 3; a vitrine usa useCatalogoPublico.
  const [producers, setProducers] = useState<Producer[]>(carregarProdutores);
  const [products, setProducts] = useState<Product[]>(carregarProdutos);
  const [authenticatedProducer, setAuthenticatedProducer] =
    useState<Producer | null>(null);

  const [produtoresAdmin, setProdutoresAdmin] = useState<Producer[]>([])
  const [carregandoAdmin, setCarregandoAdmin] = useState(false)
  const [erroAdmin, setErroAdmin] = useState("")
  const [revisaoAdmin, setRevisaoAdmin] = useState(0)
  const recarregarAdmin = () => setRevisaoAdmin(valor => valor + 1)

  useEffect(() => {
    const encerrar = () => {
      setAuthenticatedProducer(null)
      onAccountSwitch(null)
      onToast("Sua sessão expirou. Entre novamente.")
    }
    window.addEventListener(EVENTO_SESSAO_ENCERRADA, encerrar)
    return () => window.removeEventListener(EVENTO_SESSAO_ENCERRADA, encerrar)
  }, [onAccountSwitch, onToast])

  useEffect(() => {
    if (!authenticatedProducer?.admin) {
      setProdutoresAdmin([])
      return
    }
    let ativo = true
    setCarregandoAdmin(true)
    setErroAdmin("")
    listarProdutoresAdmin()
      .then(lista => {
        if (ativo) setProdutoresAdmin(lista)
      })
      .catch((erro: unknown) => {
        if (ativo) setErroAdmin(erro instanceof Error ? erro.message : "Não foi possível carregar os cadastros.")
      })
      .finally(() => { if (ativo) setCarregandoAdmin(false) })
    return () => { ativo = false }
  }, [authenticatedProducer?.id, authenticatedProducer?.admin, revisaoAdmin])

  const publicProducers = useMemo(
    () => producers.filter(produtorPublico),
    [producers],
  );

  const activeProducts = useMemo(
    () => listarProdutosPublicos(products, producers),
    [products, producers],
  );

  const producerById = useMemo(
    () => new Map(publicProducers.map((producer) => [producer.id, producer])),
    [publicProducers],
  );

  const salvarProdutosLocalmente = (nextProducts: Product[]) => {
    try {
      salvarProdutos(nextProducts);
    } catch {
      throw new Error(
        "O armazenamento do navegador está cheio. Escolha uma foto menor ou remova produtos que não usa.",
      );
    }
    setProducts(nextProducts);
  };

  const salvarProdutoresLocalmente = (
    nextProducers: Producer[],
    errorMessage: string,
  ) => {
    try {
      salvarProdutores(nextProducers);
    } catch {
      throw new Error(errorMessage);
    }
    setProducers(nextProducers);
  };

  const entrarNaConta = (producer: Producer): boolean => {
    onAccountSwitch(producer.id);
    setAuthenticatedProducer(producer);
    onToast(`Bem-vindo(a), ${producer.name}!`);
    return true;
  };

const sairDaConta = async () => {
  try {
    await sair()
    onToast("Sessão encerrada.")
  } catch {
    onToast(
      "Você saiu neste navegador, mas não foi possível encerrar a sessão no servidor.",
    )
  } finally {
    onAccountSwitch(null)
    setAuthenticatedProducer(null)
  }
}

  const aprovarCadastro = async (id: string) => {
    if (!authenticatedProducer?.admin) {
      throw new Error("Apenas a administração pode aprovar cadastros.");
    }

    const producer = produtoresAdmin.find((item) => item.id === id && !item.admin);
    if (!producer) throw new Error("Cadastro não encontrado.");
    if (producer.authorized !== false) {
      throw new Error("Este produtor já está aprovado.");
    }

    await aprovarSolicitacaoAdmin(id);

    setProdutoresAdmin((atual) =>
      atual.map((item) =>
        item.id === id ? { ...item, authorized: true } : item,
      ),
    );
  };

  const atualizarPerfil = (updated: Producer) => {
    if (
      !contaProdutoraAutorizada(authenticatedProducer) ||
      updated.id !== authenticatedProducer.id
    ) {
      throw new Error(
        "Entre com o perfil deste produtor para editar seus dados.",
      );
    }

    if (!updated.name.trim()) throw new Error("Informe o nome do produtor.");

    const nextProducer = {
      ...authenticatedProducer,
      name: updated.name.trim(),
      phone: normalizarTelefone(updated.phone).slice(2),
      bio: updated.bio,
    };

    const nextProducers = producers.map((producer) =>
      producer.id === updated.id ? nextProducer : producer,
    );

    salvarProdutoresLocalmente(
      nextProducers,
      "Não foi possível salvar o perfil. O armazenamento do navegador pode estar cheio.",
    );

    setAuthenticatedProducer(nextProducer);
    onToast("Perfil atualizado com sucesso!");
  };

  const produtoDaConta = (produtoId: string) =>
    produtoPertenceAConta(
      products.find((produto) => produto.id === produtoId),
      authenticatedProducer,
    );

  const alternarSituacaoProduto = (productId: string) => {
    if (!produtoDaConta(productId)) return;

    const product = products.find((item) => item.id === productId)!;
    const status: ProductStatus =
      product.status === "Ativo" ? "Inativo" : "Ativo";

    try {
      salvarProdutosLocalmente(
        products.map((item) =>
          item.id === productId ? { ...item, status } : item,
        ),
      );
      onToast(`Produto agora está ${status.toLowerCase()} na vitrine.`);
    } catch (error) {
      onToast((error as Error).message);
    }
  };

  const excluirProduto = (productId: string) => {
    if (!produtoDaConta(productId)) return;

    try {
      salvarProdutosLocalmente(
        products.filter((product) => product.id !== productId),
      );
      onRemoveFromCart(productId);
      onToast("Produto excluído.");
    } catch (error) {
      onToast((error as Error).message);
    }
  };

  const salvarProduto = (product: Product) => {
    if (
      !contaProdutoraAutorizada(authenticatedProducer) ||
      product.producerId !== authenticatedProducer.id
    ) {
      throw new Error(
        "Entre com o perfil deste produtor para salvar o produto.",
      );
    }

    const exists = products.some((item) => item.id === product.id);

    if (exists && !produtoDaConta(product.id)) {
      throw new Error("Você só pode editar seus próprios produtos.");
    }

    if (
      !product.name.trim() ||
      !product.type.trim() ||
      !product.image.trim() ||
      !Number.isFinite(interpretarPrecoProduto(String(product.price)))
    ) {
      throw new Error("Confira nome, tipo, foto e preço do produto.");
    }

    if (
      !CATEGORIAS_PRODUTO.includes(product.category) ||
      !["KG", "UN"].includes(product.unit) ||
      !["Ativo", "Inativo"].includes(product.status)
    ) {
      throw new Error(
        "Confira a categoria, a unidade e a situação do produto.",
      );
    }

    const category = obterCategoriaDoTipo(product.type);
    if (!category) throw new Error("Selecione um tipo da lista de produtos.");

    const original = products.find((item) => item.id === product.id);

    const savedProduct = {
      ...product,
      category,
      createdAt: original ? original.createdAt : new Date().toISOString(),
      status: exists ? product.status : ("Ativo" as ProductStatus),
    };

    salvarProdutosLocalmente(
      exists
        ? products.map((item) => (item.id === product.id ? savedProduct : item))
        : [savedProduct, ...products],
    );

    onToast(
      exists
        ? `Produto "${product.name}" atualizado!`
        : `Novo produto "${product.name}" cadastrado!`,
    );
  };

  return {
    produtoresAdmin, carregandoAdmin, erroAdmin, recarregarAdmin,
    producers,
    products,
    authenticatedProducer,
    publicProducers,
    activeProducts,
    producerById,
    entrarNaConta,
    sairDaConta,
    aprovarCadastro,
    atualizarPerfil,
    alternarSituacaoProduto,
    excluirProduto,
    salvarProduto,
  };
}
