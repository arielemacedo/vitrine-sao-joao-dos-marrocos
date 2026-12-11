import { useEffect, useRef, useState } from "react";
import { Producer, Product, ProductStatus } from "../types";
import { obterCategoriaDoTipo } from "../data/tiposProduto";
import {
  contaProdutoraAutorizada,
  produtoPertenceAConta,
} from "../utils/permissoes";
import {
  interpretarPrecoProduto,
  normalizarTelefone,
} from "../utils/validacao";
import { EVENTO_SESSAO_ENCERRADA } from "../services/sessao";
import { recuperarPerfil, sair } from "../services/autenticacao";
import {
  aprovarSolicitacaoAdmin,
  listarProdutoresAdmin,
} from "../services/admin";
import {
  alterarSituacaoProduto,
  atualizarProduto,
  criarProduto,
  excluirProdutoApi,
  listarMeusProdutos,
} from "../services/produtos";
import {
  atualizarMeuPerfil,
  removerMinhaFoto,
  trocarMinhaFoto,
  trocarMinhaSenha,
} from "../services/perfil";

// Chaves usadas quando produtos e produtores eram salvos só no navegador.
const CHAVES_LOCAIS_ANTIGAS = ["marrocos_products", "marrocos_producers"];

interface UseCatalogoManagerOptions {
  onToast: (message: string) => void;
  onAccountSwitch: (contaId: string | null) => void;
  onRemoveFromCart: (productId: string) => void;
  /** Chamado depois de mudanças em produtos ou no perfil, para a vitrine refletir a API. */
  onVitrineAlterada?: () => void;
}

export function useCatalogoManager({
  onToast,
  onAccountSwitch,
  onRemoveFromCart,
  onVitrineAlterada,
}: UseCatalogoManagerOptions) {
  // Perfil vem de /meu-perfil e produtos do painel vêm de /meus-produtos.
  const [products, setProducts] = useState<Product[]>([]);
  const [carregandoProdutos, setCarregandoProdutos] = useState(false);
  const [erroProdutos, setErroProdutos] = useState("");
  const [revisaoProdutos, setRevisaoProdutos] = useState(0);
  const recarregarProdutos = () => setRevisaoProdutos((valor) => valor + 1);
  // Evita enviar duas vezes a mesma ação (ex.: clique duplo em ativar/excluir).
  const produtosEmAndamento = useRef(new Set<string>());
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

  useEffect(() => {
    // Dados antigos do modo demonstração não são mais usados.
    for (const chave of CHAVES_LOCAIS_ANTIGAS) {
      try {
        localStorage.removeItem(chave);
      } catch {
        /* Armazenamento indisponível: nada a limpar. */
      }
    }
  }, []);

  const contaProdutoraId = contaProdutoraAutorizada(authenticatedProducer)
    ? authenticatedProducer.id
    : null;

  useEffect(() => {
    setProducts([]);
    setErroProdutos("");
    if (!contaProdutoraId) {
      setCarregandoProdutos(false);
      return;
    }
    let ativo = true;
    setCarregandoProdutos(true);
    listarMeusProdutos()
      .then((lista) => {
        if (ativo) setProducts(lista);
      })
      .catch((erro: unknown) => {
        if (ativo) {
          setErroProdutos(
            erro instanceof Error
              ? erro.message
              : "Não foi possível carregar seus produtos.",
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregandoProdutos(false);
      });
    return () => {
      ativo = false;
    };
  }, [contaProdutoraId, revisaoProdutos]);

  async function executarUmaVez(produtoId: string, acao: () => Promise<void>) {
    if (produtosEmAndamento.current.has(produtoId)) return;
    produtosEmAndamento.current.add(produtoId);
    try {
      await acao();
    } finally {
      produtosEmAndamento.current.delete(produtoId);
    }
  }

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

  /**
   * Busca de novo o perfil na API para saber se a associação já aprovou o cadastro.
   * Devolve true quando aprovado; o painel é liberado ao atualizar a conta aberta.
   */
  const atualizarStatusCadastro = async (): Promise<boolean> => {
    const contaAtual = authenticatedProducer;
    if (!contaAtual) throw new Error("Entre na sua conta novamente.");
    const perfil = await recuperarPerfil();
    if (!perfil) throw new Error("Entre na sua conta novamente.");
    if (perfil.id !== contaAtual.id) throw new Error("A sessão mudou. Tente novamente.");
    setAuthenticatedProducer((atual) => (atual?.id === perfil.id ? perfil : atual));
    const aprovado = perfil.authorized !== false;
    if (aprovado) onToast("Cadastro aprovado! Seu painel foi liberado.");
    return aprovado;
  };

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

  const exigirContaProdutora = (id?: string) => {
    if (
      !contaProdutoraAutorizada(authenticatedProducer) ||
      (id !== undefined && id !== authenticatedProducer.id)
    ) {
      throw new Error(
        "Entre com o perfil deste produtor para editar seus dados.",
      );
    }
    return authenticatedProducer;
  };

  /** Aplica o perfil devolvido pela API, se a mesma conta ainda estiver aberta. */
  const aplicarPerfil = (perfil: Producer) => {
    setAuthenticatedProducer((atual) =>
      atual?.id === perfil.id ? perfil : atual,
    );
    onVitrineAlterada?.();
  };

  const atualizarPerfil = async (updated: Producer) => {
    exigirContaProdutora(updated.id);

    const nome = updated.name.trim();
    if (!nome) throw new Error("Informe o nome do produtor.");

    // Só nome, telefone e bio são enviados; permissões e e-mail nunca saem do front.
    const perfil = await atualizarMeuPerfil({
      nome,
      telefone: normalizarTelefone(updated.phone).slice(2),
      bio: updated.bio,
    });

    aplicarPerfil(perfil);
    onToast("Perfil atualizado com sucesso!");
  };

  const trocarFotoPerfil = async (foto: Blob) => {
    exigirContaProdutora();
    aplicarPerfil(await trocarMinhaFoto(foto));
    onToast("Foto do perfil atualizada!");
  };

  const removerFotoPerfil = async () => {
    exigirContaProdutora();
    aplicarPerfil(await removerMinhaFoto());
    onToast("Foto do perfil removida.");
  };

  const trocarSenha = async (senhaAtual: string, novaSenha: string) => {
    exigirContaProdutora();
    if (!senhaAtual) throw new Error("Informe a senha atual.");
    if (novaSenha.length < 8 || novaSenha.length > 72) {
      throw new Error("A nova senha deve ter de 8 a 72 caracteres.");
    }
    if (novaSenha === senhaAtual) {
      throw new Error("A nova senha deve ser diferente da atual.");
    }
    await trocarMinhaSenha(senhaAtual, novaSenha);
    onToast("Senha alterada com sucesso!");
  };

  const produtoDaConta = (produtoId: string) =>
    produtoPertenceAConta(
      products.find((produto) => produto.id === produtoId),
      authenticatedProducer,
    );

  const alternarSituacaoProduto = (productId: string) => {
    const product = products.find((item) => item.id === productId);
    if (!product || !produtoDaConta(productId)) return Promise.resolve();

    const status: ProductStatus =
      product.status === "Ativo" ? "Inativo" : "Ativo";

    return executarUmaVez(productId, async () => {
      try {
        const atualizado = await alterarSituacaoProduto(productId, status);
        setProducts((atual) =>
          atual.map((item) => (item.id === productId ? atualizado : item)),
        );
        onVitrineAlterada?.();
        onToast(`Produto agora está ${atualizado.status.toLowerCase()} na vitrine.`);
      } catch (error) {
        onToast((error as Error).message);
      }
    });
  };

  const excluirProduto = (productId: string) => {
    if (!produtoDaConta(productId)) return Promise.resolve();

    return executarUmaVez(productId, async () => {
      try {
        await excluirProdutoApi(productId);
        setProducts((atual) => atual.filter((item) => item.id !== productId));
        onRemoveFromCart(productId);
        onVitrineAlterada?.();
        onToast("Produto excluído.");
      } catch (error) {
        onToast((error as Error).message);
      }
    });
  };

  const salvarProduto = async (product: Product, imagem?: Blob) => {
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

    const preco = interpretarPrecoProduto(String(product.price));

    if (
      !product.name.trim() ||
      !product.type.trim() ||
      (!exists && !imagem) ||
      (exists && !imagem && !product.image.trim()) ||
      !Number.isFinite(preco)
    ) {
      throw new Error("Confira nome, tipo, foto e preço do produto.");
    }

    if (
      !["KG", "UN"].includes(product.unit) ||
      !["Ativo", "Inativo"].includes(product.status)
    ) {
      throw new Error("Confira a unidade e a situação do produto.");
    }

    // A categoria é definida pelo backend; aqui só confirmamos que o tipo é da lista.
    if (!obterCategoriaDoTipo(product.type)) {
      throw new Error("Selecione um tipo da lista de produtos.");
    }

    const dados = {
      nome: product.name.trim(),
      tipo: product.type,
      preco,
      unidade: product.unit,
      descricao: product.description?.trim() || undefined,
      // Produto novo sempre entra ativo na vitrine.
      situacao: exists ? product.status : ("Ativo" as ProductStatus),
    };

    const salvo = exists
      ? await atualizarProduto(product.id, dados, imagem)
      : await criarProduto(dados, imagem!);

    setProducts((atual) =>
      exists
        ? atual.map((item) => (item.id === salvo.id ? salvo : item))
        : [salvo, ...atual],
    );

    onVitrineAlterada?.();

    onToast(
      exists
        ? `Produto "${salvo.name}" atualizado!`
        : `Novo produto "${salvo.name}" cadastrado!`,
    );
  };

  return {
    produtoresAdmin, carregandoAdmin, erroAdmin, recarregarAdmin,
    products,
    carregandoProdutos,
    erroProdutos,
    recarregarProdutos,
    authenticatedProducer,
    entrarNaConta,
    sairDaConta,
    atualizarStatusCadastro,
    aprovarCadastro,
    atualizarPerfil,
    trocarFotoPerfil,
    removerFotoPerfil,
    trocarSenha,
    alternarSituacaoProduto,
    excluirProduto,
    salvarProduto,
  };
}
