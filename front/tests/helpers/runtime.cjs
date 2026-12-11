const fs = require("node:fs")

const path = require("node:path")

const ts = require("typescript")

// Executa os módulos TypeScript e os handlers React sem instalar outro test runner.

let cells = [],
  cursor = 0
let effects = []

const react = {
  createElement: (type, props, ...children) => ({
    type,
    props: props || {},
    children,
  }),

  useState(initial) {
    const index = cursor++

    if (!(index in cells))
      cells[index] = typeof initial === "function" ? initial() : initial

    return [
      cells[index],
      (value) => {
        cells[index] = typeof value === "function" ? value(cells[index]) : value
      },
    ]
  },

  useEffect(fn) { effects.push(fn) },
  useMemo: (fn) => fn(),

  useRef(initial) {
    const index = cursor++

    if (!(index in cells)) cells[index] = { current: initial }

    return cells[index]
  },
}

const modules = new Map()

function load(file) {
  file = path.resolve(file)

  if (modules.has(file)) return modules.get(file)

  const exports = {}

  modules.set(file, exports)

  const code = ts.transpileModule(fs.readFileSync(file, "utf8").replaceAll("import.meta.env.VITE_API_URL", JSON.stringify("http://api.test/api")), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText

  new Function("require", "exports", code)((name) => {
    if (name === "react") return react

    if (name === "react/jsx-runtime") {
      const jsx = (type, props) => ({
        type,
        props: props || {},
        children: [props?.children],
      })

      return { jsx, jsxs: jsx, Fragment: "fragment" }
    }

    if (name === "lucide-react") return {}

    if (/\.(png|jpe?g|webp|avif|svg|css)$/.test(name)) return name

    const base = path.resolve(path.dirname(file), name)

    return load([base + ".ts", base + ".tsx"].find(fs.existsSync))
  }, exports)

  return exports
}

function nodes(node) {
  if (!node || typeof node !== "object") return []

  if (Array.isArray(node)) return node.flatMap(nodes)

  return [node, ...(node.children || []).flatMap(nodes)]
}

function render(component, props) {
  cursor = 0
  effects = []
  return nodes(component(props))
}

function reset() {
  global.document = Object.assign(new EventTarget(), { visibilityState: "visible" })
  const session = new Map()
  global.sessionStorage = { getItem: key => session.get(key) ?? null, setItem: (key, value) => session.set(key, value), removeItem: key => session.delete(key) }
  global.fetch = async () => { throw new Error("Requisição não simulada no teste") }
  effects = []
  cells = []
  cursor = 0
}

function runEffects() {
  const pending = effects
  effects = []
  return pending.map(fn => fn()).filter(fn => typeof fn === "function")
}

module.exports = { load, nodes, render, reset, runEffects }
