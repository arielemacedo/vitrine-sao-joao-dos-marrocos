import { Producer, Product, ProductImageAttribution } from "../types"

export const INITIAL_PRODUCERS: Producer[] = [
  {
    id: "prod-1",
    name: "Seu João Ferreira",
    email: "joao@marrocos.com",
    password: "123",
    phone: "89999123456",
    community: "Associação São João dos Marrocos",
    bio: "Agricultor familiar há mais de 25 anos, produzindo hortaliças e verduras sem agrotóxicos com irrigação sustentável.",
    avatar:
      "https://images.unsplash.com/photo-1537721664796-76f77222a5d0?auto=format&fit=crop&w=500&q=80",
    coverImage:
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80",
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
      "https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?auto=format&fit=crop&w=500&q=80",
    coverImage:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "prod-3",
    name: "Seu Francisco Sales",
    email: "francisco@marrocos.com",
    password: "123",
    phone: "89994433221",
    community: "Associação São João dos Marrocos",
    bio: "Produz frutas tropicais nativas, mel silvestre e farinha de mandioca na casa de farinha comunitária.",
    avatar:
      "https://images.unsplash.com/photo-1545830790-68595959c491?auto=format&fit=crop&w=500&q=80",
    coverImage:
      "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1200&q=80",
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
      "https://images.unsplash.com/photo-1693234923854-f770fa33e587?auto=format&fit=crop&crop=faces&w=400&h=400&q=80",
    coverImage:
      "https://images.unsplash.com/photo-1746014929708-fcb859fd3185?auto=format&fit=crop&w=1200&q=80",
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
      "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80",
    status: "Ativo",
    tag: "Colhido Hoje",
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
      "https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?auto=format&fit=crop&w=800&q=80",
    status: "Ativo",
    tag: "Orgânico",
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
      "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80",
    status: "Ativo",
    tag: "Destaque",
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
      "https://images.unsplash.com/photo-1518843875459-f738682238a6?auto=format&fit=crop&w=800&q=80",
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
      "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80",
    status: "Ativo",
    tag: "Mais Pedido",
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
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Cashew_Fruit_and_Nuts.jpg/500px-Cashew_Fruit_and_Nuts.jpg",
    imageAttribution: {
      author: "Charipearl",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Cashew_Fruit_and_Nuts.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
    status: "Ativo",
    tag: "Da Estação",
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
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/Papaya_Ripe_Red_and_the_best_of_fruits-1_%285326118966%29.jpg/500px-Papaya_Ripe_Red_and_the_best_of_fruits-1_%285326118966%29.jpg",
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
    category: "Doces",
    price: 18.0,
    unit: "UN",
    description:
      "Pote 500g feito em tacho de cobre no fogo a lenha com leite puro de vaca.",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Dulce_de_leche_in_the_glass_jar.jpg/500px-Dulce_de_leche_in_the_glass_jar.jpg",
    imageAttribution: {
      author: "Lets.Custodio",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Dulce_de_leche_in_the_glass_jar.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
    status: "Ativo",
    tag: "Artesanal",
  },
  {
    id: "p-9",
    producerId: "prod-2",
    name: "Rapadura com Castanha de Caju",
    type: "Rapadura Batida",
    category: "Doces",
    price: 8.0,
    unit: "UN",
    description:
      "Produzida com garapa selecionada e castanhas torradas artesanalmente.",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Rapadura_de_Boa_Hora-PI.JPG/500px-Rapadura_de_Boa_Hora-PI.JPG",
    status: "Ativo",
  },
  {
    id: "p-10",
    producerId: "prod-3",
    name: "Mel Silvestre da Caatinga",
    type: "Mel Puro de Abelha",
    category: "Doces",
    price: 25.0,
    unit: "UN",
    description:
      "Garrafa 500ml de mel puro de florada silvestre, não filtrado termicamente.",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/A_honey_in_bottle.JPG/500px-A_honey_in_bottle.JPG",
    imageAttribution: {
      author: "Thamizhpparithi Maari",
      license: "CC BY-SA 3.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:A_honey_in_bottle.JPG",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    status: "Ativo",
    tag: "100% Puro",
  },

  // Polpas
  {
    id: "p-11",
    producerId: "prod-2",
    name: "Polpa de Caju Congelada",
    type: "Polpa de Caju Integral",
    category: "Polpas",
    price: 5.5,
    unit: "UN",
    description:
      "Pacote 400g 100% fruta pura, sem adição de água nem conservantes.",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Cashew_Fruit_and_Nuts.jpg/500px-Cashew_Fruit_and_Nuts.jpg",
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
    category: "Polpas",
    price: 6.0,
    unit: "UN",
    description: "Rica em vitamina C natural, colhida no pomar da associação.",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2b/Acerola_Malpighia_glabra.jpg/500px-Acerola_Malpighia_glabra.jpg",
    status: "Ativo",
  },

  // Cereais
  {
    id: "p-13",
    producerId: "prod-2",
    name: "Feijão de Corda Novo",
    type: "Feijão Caupi Macassar",
    category: "Cereais",
    price: 9.0,
    unit: "KG",
    description:
      "Grãos novos, cozinha rápido e tem caldo saboroso. Safra recente.",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Black-eyed-pea.jpg/500px-Black-eyed-pea.jpg",
    imageAttribution: {
      author: "Sanjay ach",
      license: "CC BY-SA 3.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Black-eyed-pea.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    status: "Ativo",
    tag: "Safra Nova",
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
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Cassava_-dried_tuber_pieces_and_ground_flour.jpg/500px-Cassava_-dried_tuber_pieces_and_ground_flour.jpg",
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
      "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80",
    status: "Ativo",
    tag: "Da Horta",
  },
]

export const PRESET_IMAGES: {
  label: string
  url: string
  attribution?: ProductImageAttribution
}[] = [
  {
    label: "Verduras / Folhas",
    url: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Alface / Hortaliça",
    url: "https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Tomate Cereja",
    url: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Pimentões Coloridos",
    url: "https://images.unsplash.com/photo-1669754839259-04d3abecfee6?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Banana Prata",
    url: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80",
  },
  {
    label: "Caju Fresco",
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Cashew_Fruit_and_Nuts.jpg/500px-Cashew_Fruit_and_Nuts.jpg",
    attribution: {
      author: "Charipearl",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Cashew_Fruit_and_Nuts.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
  },
  {
    label: "Mamão Papaya",
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/Papaya_Ripe_Red_and_the_best_of_fruits-1_%285326118966%29.jpg/500px-Papaya_Ripe_Red_and_the_best_of_fruits-1_%285326118966%29.jpg",
    attribution: {
      author: "Sheba_Also",
      license: "CC BY-SA 2.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Papaya_Ripe_Red_and_the_best_of_fruits-1_(5326118966).jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
    },
  },
  {
    label: "Doce de Leite",
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Dulce_de_leche_in_the_glass_jar.jpg/500px-Dulce_de_leche_in_the_glass_jar.jpg",
    attribution: {
      author: "Lets.Custodio",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Dulce_de_leche_in_the_glass_jar.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
  },
  {
    label: "Rapadura",
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Rapadura_de_Boa_Hora-PI.JPG/500px-Rapadura_de_Boa_Hora-PI.JPG",
  },
  {
    label: "Mel Silvestre",
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/A_honey_in_bottle.JPG/500px-A_honey_in_bottle.JPG",
    attribution: {
      author: "Thamizhpparithi Maari",
      license: "CC BY-SA 3.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:A_honey_in_bottle.JPG",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
  },
  {
    label: "Acerola",
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2b/Acerola_Malpighia_glabra.jpg/500px-Acerola_Malpighia_glabra.jpg",
  },
  {
    label: "Polpas de Caju",
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Cashew_Fruit_and_Nuts.jpg/500px-Cashew_Fruit_and_Nuts.jpg",
    attribution: {
      author: "Charipearl",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Cashew_Fruit_and_Nuts.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
  },
  {
    label: "Feijão de Corda",
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Black-eyed-pea.jpg/500px-Black-eyed-pea.jpg",
    attribution: {
      author: "Sanjay ach",
      license: "CC BY-SA 3.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Black-eyed-pea.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
  },
  {
    label: "Farinha de Mandioca",
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Cassava_-dried_tuber_pieces_and_ground_flour.jpg/500px-Cassava_-dried_tuber_pieces_and_ground_flour.jpg",
    attribution: {
      author: "T.K. Naliaka",
      license: "CC BY-SA 4.0",
      sourceUrl:
        "https://commons.wikimedia.org/wiki/File:Cassava_-dried_tuber_pieces_and_ground_flour.jpg",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
  },
]
