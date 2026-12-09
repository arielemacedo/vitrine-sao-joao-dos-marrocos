import { catalogImages } from "./catalogImages"
import { Producer, Product } from "../types"

export const INITIAL_PRODUCERS: Producer[] = [
  {
    id: "prod-1",
    name: "Seu João Ferreira",
    email: "joao@marrocos.com",
    password: "123",
    phone: "86994419240",
    community: "Associação São João dos Marrocos",
    bio: "Agricultor familiar há mais de 25 anos, produzindo hortaliças e verduras sem agrotóxicos com irrigação sustentável.",
    avatar:
      catalogImages.joaoAvatar,
    coverImage:
      catalogImages.joaoCover,
  },
  {
    id: "prod-2",
    name: "Dona Maria das Graças",
    email: "maria@marrocos.com",
    password: "123",
    phone: "89998877665",
    community: "Associação São João dos Marrocos",
    bio: "Especialista em doces tradicionais da região, polpas de frutas colhidas no tempo certo e feijão de corda novo.",
    avatar:
      catalogImages.mariaAvatar,
    coverImage:
      catalogImages.mariaCover,
  },
  {
    id: "prod-3",
    name: "Seu Francisco Sales",
    email: "francisco@marrocos.com",
    password: "123",
    phone: "99985071314",
    community: "Associação São João dos Marrocos",
    bio: "Produz frutas tropicais nativas, mel silvestre e farinha de mandioca na casa de farinha comunitária.",
    avatar:
      catalogImages.franciscoAvatar,
    coverImage:
      catalogImages.franciscoCover,
  },
  {
    id: "prod-4",
    name: "Dona Rita Gomes",
    email: "rita@marrocos.com",
    password: "123",
    phone: "89990000000",
    community: "Associação São João dos Marrocos",
    bio: "Cultiva hortaliças frescas em família, com cuidado desde o plantio até a colheita.",
    avatar:
      catalogImages.ritaAvatar,
    coverImage:
      catalogImages.ritaCover,
  },
]

export const INITIAL_PRODUCTS: Product[] = [
  // Hortaliças & Verduras
  {
    id: "p-1",
    producerId: "prod-1",
    name: "Couve Manteiga Fresca",
    type: "Couve Manteiga",
    category: "Verdura",
    price: 4.5,
    unit: "UN",
    description:
      "Folhas graúdas, colhidas no início da manhã. Sem agrotóxicos.",
    image:
      catalogImages.leafyGreens,
    status: "Ativo",
  },
  {
    id: "p-2",
    producerId: "prod-1",
    name: "Alface Crespa Hidropônica",
    type: "Alface Crespa",
    category: "Hortaliças",
    price: 3.5,
    unit: "UN",
    description:
      "Maço crocante e bem lavado, cultivado com água de nascente tratada.",
    image:
      catalogImages.lettuce,
    status: "Ativo",
  },
  {
    id: "p-3",
    producerId: "prod-1",
    name: "Tomate Cereja Doce",
    type: "Tomate Cereja",
    category: "Hortaliças",
    price: 7.0,
    unit: "KG",
    description: "Tomates docinhos e firmes, perfeitos para saladas e molhos.",
    image:
      catalogImages.tomato,
    status: "Ativo",
  },
  {
    id: "p-4",
    producerId: "prod-1",
    name: "Cheiro Verde & Coentro",
    type: "Coentro e Cebolinha",
    category: "Verdura",
    price: 2.5,
    unit: "UN",
    description: "Tempero verde regional com aroma forte e frescor garantido.",
    image:
      catalogImages.herbs,
    status: "Ativo",
  },

  // Frutas
  {
    id: "p-5",
    producerId: "prod-3",
    name: "Banana Prata Climatizada",
    type: "Banana Prata",
    category: "Fruta",
    price: 5.0,
    unit: "KG",
    description:
      "Palma doce e macia, colhida no ponto ideal para consumo familiar.",
    image:
      catalogImages.banana,
    status: "Ativo",
  },
  {
    id: "p-6",
    producerId: "prod-3",
    name: "Caju Fresco da Roça",
    type: "Caju Vermelho/Amarelo",
    category: "Fruta",
    price: 6.5,
    unit: "KG",
    description:
      "Fruto suculento e castanha graúda, excelente para suco e consumo in natura.",
    image:
      catalogImages.cashew,
    imageAttribution: {
      author: "Charipearl",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Cashew_Fruit_and_Nuts.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
    status: "Ativo",
  },
  {
    id: "p-7",
    producerId: "prod-3",
    name: "Mamão Papaya Orgânico",
    type: "Mamão Papaya",
    category: "Fruta",
    price: 4.0,
    unit: "UN",
    description:
      "Polpa alaranjada bem doce, cultivado em consórcio agroflorestal.",
    image:
      catalogImages.papaya,
    imageAttribution: {
      author: "Sheba_Also",
      license: "CC BY-SA 2.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Papaya_Ripe_Red_and_the_best_of_fruits-1_(5326118966).jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
    },
    status: "Ativo",
  },

  // Doces
  {
    id: "p-8",
    producerId: "prod-2",
    name: "Doce de Leite Pastoso da Fazenda",
    type: "Doce de Leite Caseiro",
    category: "Artesanal",
    price: 18.0,
    unit: "UN",
    description:
      "Pote 500g feito em tacho de cobre no fogo a lenha com leite puro de vaca.",
    image:
      catalogImages.milkJam,
    imageAttribution: {
      author: "Lets.Custodio",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Dulce_de_leche_in_the_glass_jar.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
    status: "Ativo",
  },
  {
    id: "p-9",
    producerId: "prod-2",
    name: "Rapadura com Castanha de Caju",
    type: "Rapadura Batida",
    category: "Artesanal",
    price: 8.0,
    unit: "UN",
    description:
      "Produzida com garapa selecionada e castanhas torradas artesanalmente.",
    image:
      catalogImages.rapadura,
    status: "Ativo",
  },
  {
    id: "p-10",
    producerId: "prod-3",
    name: "Mel Silvestre da Caatinga",
    type: "Mel Puro de Abelha",
    category: "Artesanal",
    price: 25.0,
    unit: "UN",
    description:
      "Garrafa 500ml de mel puro de florada silvestre, não filtrado termicamente.",
    image:
      catalogImages.honey,
    imageAttribution: {
      author: "Thamizhpparithi Maari",
      license: "CC BY-SA 3.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:A_honey_in_bottle.JPG",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    status: "Ativo",
  },

  // Polpas
  {
    id: "p-11",
    producerId: "prod-2",
    name: "Polpa de Caju Congelada",
    type: "Polpa de Caju Integral",
    category: "Artesanal",
    price: 5.5,
    unit: "UN",
    description:
      "Pacote 400g 100% fruta pura, sem adição de água nem conservantes.",
    image:
      catalogImages.cashew,
    imageAttribution: {
      author: "Charipearl",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Cashew_Fruit_and_Nuts.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
    status: "Ativo",
  },
  {
    id: "p-12",
    producerId: "prod-2",
    name: "Polpa de Acerola Concentrada",
    type: "Polpa de Acerola",
    category: "Artesanal",
    price: 6.0,
    unit: "UN",
    description: "Rica em vitamina C natural, colhida no pomar da associação.",
    image:
      catalogImages.acerola,
    status: "Ativo",
  },

  // Cereais
  {
    id: "p-13",
    producerId: "prod-2",
    name: "Feijão de Corda Novo",
    type: "Feijão Caupi Macassar",
    category: "Grãos",
    price: 9.0,
    unit: "KG",
    description:
      "Grãos novos, cozinha rápido e tem caldo saboroso. Safra recente.",
    image:
      catalogImages.beans,
    imageAttribution: {
      author: "Sanjay ach",
      license: "CC BY-SA 3.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Black-eyed-pea.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    status: "Ativo",
  },
  {
    id: "p-14",
    producerId: "prod-3",
    name: "Farinha de Mandioca Torrada Artesanal",
    type: "Farinha Amarela Crocante",
    category: "Cereais",
    price: 8.5,
    unit: "KG",
    description:
      "Torrada no forno a lenha na casa de farinha de São João dos Marrocos.",
    image:
      catalogImages.cassavaFlour,
    imageAttribution: {
      author: "T.K. Naliaka",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Cassava_-dried_tuber_pieces_and_ground_flour.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
    status: "Ativo",
  },
  {
    id: "p-15",
    producerId: "prod-4",
    name: "Tomate Fresco da Horta",
    type: "Tomate",
    category: "Hortaliças",
    price: 6.5,
    unit: "KG",
    description:
      "Tomates frescos, colhidos no ponto certo para saladas e receitas caseiras.",
    image:
      catalogImages.tomato,
    status: "Ativo",
  },
]
