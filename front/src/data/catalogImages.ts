import joaoAvatar from "../assets/catalogo/joao-avatar.jpg";
import joaoCover from "../assets/catalogo/joao-cover.jpg";
import mariaAvatar from "../assets/catalogo/maria-avatar.jpg";
import mariaCover from "../assets/catalogo/maria-cover.jpg";
import franciscoAvatar from "../assets/catalogo/francisco-avatar.jpg";
import franciscoCover from "../assets/catalogo/francisco-cover.jpg";
import ritaAvatar from "../assets/catalogo/rita-avatar.jpg";
import ritaCover from "../assets/catalogo/rita-cover.jpg";
import leafyGreens from "../assets/catalogo/leafy-greens.jpg";
import lettuce from "../assets/catalogo/lettuce.jpg";
import tomato from "../assets/catalogo/tomato.jpg";
import herbs from "../assets/catalogo/herbs.jpg";
import banana from "../assets/catalogo/banana.jpg";
import cashew from "../assets/catalogo/cashew.jpg";
import papaya from "../assets/catalogo/papaya.jpg";
import milkJam from "../assets/catalogo/milk-jam.jpg";
import rapadura from "../assets/catalogo/rapadura.jpg";
import honey from "../assets/catalogo/honey.jpg";
import acerola from "../assets/catalogo/acerola.jpg";
import beans from "../assets/catalogo/beans.jpg";
import cassavaFlour from "../assets/catalogo/cassava-flour.jpg";
import bannerBackground from "../assets/catalogo/banner-background.jpg";

export const catalogImages = {
  joaoAvatar,
  joaoCover,
  mariaAvatar,
  mariaCover,
  franciscoAvatar,
  franciscoCover,
  ritaAvatar,
  ritaCover,
  leafyGreens,
  lettuce,
  tomato,
  herbs,
  banana,
  cashew,
  papaya,
  milkJam,
  rapadura,
  honey,
  acerola,
  beans,
  cassavaFlour,
  bannerBackground,
};

// Usado só para migrar fotos de demonstração já salvas no navegador.
const localImageBySource: Record<string, string> = {
  "https://images.unsplash.com/photo-1537721664796-76f77222a5d0?auto=format&fit=crop&w=500&q=80":
    joaoAvatar,
  "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80":
    joaoCover,
  "https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?auto=format&fit=crop&w=500&q=80":
    mariaAvatar,
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80":
    mariaCover,
  "https://images.unsplash.com/photo-1545830790-68595959c491?auto=format&fit=crop&w=500&q=80":
    franciscoAvatar,
  "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1200&q=80":
    franciscoCover,
  "https://images.unsplash.com/photo-1693234923854-f770fa33e587?auto=format&fit=crop&crop=faces&w=400&h=400&q=80":
    ritaAvatar,
  "https://images.unsplash.com/photo-1746014929708-fcb859fd3185?auto=format&fit=crop&w=1200&q=80":
    ritaCover,
  "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80":
    leafyGreens,
  "https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?auto=format&fit=crop&w=800&q=80":
    lettuce,
  "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80":
    tomato,
  "https://images.unsplash.com/photo-1518843875459-f738682238a6?auto=format&fit=crop&w=800&q=80":
    herbs,
  "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80":
    banana,
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Cashew_Fruit_and_Nuts.jpg/500px-Cashew_Fruit_and_Nuts.jpg":
    cashew,
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/Papaya_Ripe_Red_and_the_best_of_fruits-1_%285326118966%29.jpg/500px-Papaya_Ripe_Red_and_the_best_of_fruits-1_%285326118966%29.jpg":
    papaya,
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Dulce_de_leche_in_the_glass_jar.jpg/500px-Dulce_de_leche_in_the_glass_jar.jpg":
    milkJam,
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Rapadura_de_Boa_Hora-PI.JPG/500px-Rapadura_de_Boa_Hora-PI.JPG":
    rapadura,
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/A_honey_in_bottle.JPG/500px-A_honey_in_bottle.JPG":
    honey,
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2b/Acerola_Malpighia_glabra.jpg/500px-Acerola_Malpighia_glabra.jpg":
    acerola,
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Black-eyed-pea.jpg/500px-Black-eyed-pea.jpg":
    beans,
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Cassava_-dried_tuber_pieces_and_ground_flour.jpg/500px-Cassava_-dried_tuber_pieces_and_ground_flour.jpg":
    cassavaFlour,
  "https://images.unsplash.com/photo-1668548205385-da1bdd1a0459?auto=format&fit=crop&w=1200&q=80":
    bannerBackground,
};

const localImageByFile: Record<string, string> = {
  "joao-avatar": joaoAvatar,
  "joao-cover": joaoCover,
  "maria-avatar": mariaAvatar,
  "maria-cover": mariaCover,
  "francisco-avatar": franciscoAvatar,
  "francisco-cover": franciscoCover,
  "rita-avatar": ritaAvatar,
  "rita-cover": ritaCover,
  "leafy-greens": leafyGreens,
  lettuce: lettuce,
  tomato: tomato,
  herbs: herbs,
  banana: banana,
  cashew: cashew,
  papaya: papaya,
  "milk-jam": milkJam,
  rapadura: rapadura,
  honey: honey,
  acerola: acerola,
  beans: beans,
  "cassava-flour": cassavaFlour,
  "banner-background": bannerBackground,
};

export function localCatalogImage(source: string): string {
  if (Object.prototype.hasOwnProperty.call(localImageBySource, source))
    return localImageBySource[source];
  // URLs do Vite e hashes de builds antigos não são endereços permanentes.
  const arquivo = source.match(
    /^\/(?:EXTENSAO\/)?(?:src\/assets\/catalogo|assets)\/([^/?#]+)(?:[?#].*)?$/,
  )?.[1];
  if (!arquivo) return source;
  const nome = arquivo.replace(/\.jpg$/i, "");
  const registro = Object.entries(localImageByFile).find(
    ([base]) => nome === base || nome.startsWith(`${base}-`),
  );
  return registro?.[1] || source;
}
