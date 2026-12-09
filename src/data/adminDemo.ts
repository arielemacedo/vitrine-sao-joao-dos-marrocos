import { Producer } from "../types"
import associationLogo from "../assets/logo-associacao.png"

// Contas fictícias usadas apenas enquanto a integração está pausada.
export const DEMO_ADMIN: Producer = {
  id: "demo-admin", name: "Administração da associação", email: "admin@marrocos.com",
  password: "123", phone: "", community: "Associação São João dos Marrocos",
  avatar: associationLogo, admin: true,
}
export const DEMO_APPLICATIONS: Producer[] = [
  { id: "demo-pending-1", name: "Ana Sousa", email: "ana.demo@example.com", password: "123", phone: "86999990001", community: "Associação São João dos Marrocos", avatar: associationLogo, bio: "Produção familiar de milho e feijão.", authorized: false, createdAt: "2026-12-08T12:00:00Z" },
  { id: "demo-pending-2", name: "Pedro Lima", email: "pedro.demo@example.com", password: "123", phone: "86999990002", community: "Associação São João dos Marrocos", avatar: associationLogo, bio: "Cultivo de banana e macaxeira.", authorized: false, createdAt: "2026-12-09T12:00:00Z" },
]
